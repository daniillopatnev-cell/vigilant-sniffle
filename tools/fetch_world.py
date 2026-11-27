#!/usr/bin/env python3
"""Собирает «мировую» базу мастеров из Wikidata: самые известные художники, писатели и композиторы.

Известность = число статей о человеке в разных Википедиях (sitelinks). Для каждого берутся
имя на русском, украинском и английском, годы жизни, направление и фото (файл на Wikimedia Commons).
Результат — data/world.json (сайт подгружает его при поиске).

Запуск из корня проекта:
    python tools/fetch_world.py                 # по умолчанию: 900 художников, 1000 писателей, 600 композиторов
    python tools/fetch_world.py --art 1500 --lit 1500 --music 800
"""
import json, os, re, sys, time, urllib.parse, urllib.request

UA = "FolioStudySite/1.0 (educational, non-commercial)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENDPOINT = "https://query.wikidata.org/sparql"

# профессии в Wikidata для каждой области сайта
OCCUPATIONS = {
    "art": ["Q1028181", "Q11569986"],                          # художник, гравёр
    "lit": ["Q36180", "Q49757", "Q6625963", "Q214917"],        # писатель, поэт, романист, драматург
    "music": ["Q36834"],                                        # композитор
}
# «посторонние» профессии (политики, певцы, учёные и т. п.). Решает не этот список, а описание (см. disc_from):
# у Гёте, Гюго и Верди тоже указана политика. Список нужен, только когда описание ничего не говорит («Persian polymath»)
EXCLUDE = ["Q82955", "Q48352", "Q372436", "Q116", "Q43845", "Q169470", "Q33999", "Q10800557", "Q177220", "Q2252262",
           "Q488205", "Q130857", "Q947873", "Q2066131", "Q189290", "Q2526255", "Q3282637",
           "Q937857", "Q11063", "Q170790", "Q188094", "Q864503", "Q18805", "Q901", "Q15995642", "Q3242115", "Q205375",
           "Q81096", "Q593644", "Q193391", "Q11631", "Q82594", "Q10833314", "Q1028181_never"]
# направление из Wikidata (английское название) -> ключ направления на сайте
GENRE_WORDS = [
    ("post-impressionism", "postimpressionism"), ("impressionism", "impressionism"), ("ukiyo", "ukiyoe"),
    ("magic realism", "magicrealism"), ("magical realism", "magicrealism"), ("acmeism", "acmeism"),
    ("renaissance", "renaissance"), ("baroque", "baroque"), ("neoclassicism", "classicism"), ("classical period", "classicism"),
    ("classicism", "classicism"), ("romanticism", "romanticism"), ("romantic music", "romanticism"),
    ("realism", "realism"), ("art nouveau", "artnouveau"), ("jugendstil", "artnouveau"), ("expressionism", "expressionism"),
    ("cubism", "avantgarde"), ("fauvism", "avantgarde"), ("suprematism", "avantgarde"), ("futurism", "avantgarde"),
    ("constructivism", "avantgarde"), ("avant-garde", "avantgarde"), ("surrealism", "surrealism"), ("pop art", "popart"),
    ("naïve art", "naive"), ("naive art", "naive"), ("modernism", "modernism"), ("modernist", "modernism"),
    ("symbolism", "modernism"), ("minimalism", "contemporary"), ("contemporary", "contemporary"), ("postmodern", "contemporary"),
]


def sparql(query):
    data = urllib.parse.urlencode({"query": query}).encode()
    req = urllib.request.Request(ENDPOINT, data=data, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)["results"]["bindings"]
        except Exception as e:  # noqa: BLE001
            if attempt == 4:
                raise
            print("   повтор:", e)
            time.sleep(10 * (attempt + 1))


def top(disc, n):
    occ = " ".join("wd:" + o for o in OCCUPATIONS[disc])
    rows = sparql(f"""SELECT DISTINCT ?p ?sl WHERE {{
      VALUES ?occ {{ {occ} }} ?p wdt:P106 ?occ; wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl >= 25)
    }} ORDER BY DESC(?sl) LIMIT {n * 3}""")
    seen, out = set(), []
    for r in rows:
        q = r["p"]["value"].rsplit("/", 1)[1]
        if q not in seen:
            seen.add(q); out.append((q, int(r["sl"]["value"])))
    # отмечаем тех, у кого есть «посторонняя» профессия (проверка небольшими порциями — так запрос не падает)
    bad, ids = set(), [q for q, _ in out]
    for k in range(0, len(ids), 200):
        vals = " ".join("wd:" + q for q in ids[k:k + 200])
        excl = " ".join("wd:" + o for o in EXCLUDE if not o.endswith("_never"))
        for r in sparql(f"SELECT DISTINCT ?p WHERE {{ VALUES ?p {{ {vals} }} VALUES ?o {{ {excl} }} ?p wdt:P106 ?o }}"):
            bad.add(r["p"]["value"].rsplit("/", 1)[1])
        time.sleep(1)
    return out, bad


def details(qids):
    values = " ".join("wd:" + q for q in qids)
    rows = sparql(f"""SELECT ?p ?en ?ru ?uk ?b ?d ?img ?mov ?desc WHERE {{
      VALUES ?p {{ {values} }}
      OPTIONAL {{ ?p rdfs:label ?en FILTER(lang(?en)="en") }}
      OPTIONAL {{ ?p schema:description ?desc FILTER(lang(?desc)="en") }}
      OPTIONAL {{ ?p rdfs:label ?ru FILTER(lang(?ru)="ru") }}
      OPTIONAL {{ ?p rdfs:label ?uk FILTER(lang(?uk)="uk") }}
      OPTIONAL {{ ?p wdt:P569 ?b }} OPTIONAL {{ ?p wdt:P570 ?d }} OPTIONAL {{ ?p wdt:P18 ?img }}
      OPTIONAL {{ ?p wdt:P135 ?m. ?m rdfs:label ?mov FILTER(lang(?mov)="en") }}
    }}""")
    info = {}
    for r in rows:
        q = r["p"]["value"].rsplit("/", 1)[1]
        it = info.setdefault(q, {"movs": set()})
        for k in ("en", "ru", "uk", "desc"):
            if k in r and k not in it:
                it[k] = r[k]["value"]
        for k in ("b", "d"):
            if k in r and k not in it and r[k]["value"][:1] in "-0123456789":
                y = r[k]["value"].lstrip("+")[:5].split("-")[0] if not r[k]["value"].startswith("-") else "-" + r[k]["value"][1:].split("-")[0]
                it[k] = int(y) if y.strip("-").isdigit() else None
        if "img" in r and "img" not in it:
            it["img"] = urllib.parse.unquote(r["img"]["value"].rsplit("/", 1)[1])
        if "mov" in r:
            it["movs"].add(r["mov"]["value"].lower())
    return info


# область по короткому описанию в Wikidata («German composer», «Bengali poet»): решает первое «творческое» слово
DESC_WORDS = {"music": ["composer"],
              "lit": ["poet", "writer", "novelist", "playwright", "dramatist", "author", "essayist", "storyteller", "satirist", "fabulist"],
              "art": ["painter", "printmaker", "illustrator", "artist", "sculptor", "engraver", "draughtsman"]}


# если одно из этих слов стоит в описании раньше «творческого» — человек известен не этим («physicist and author»)
OTHER_WORDS = ["architect", "physicist", "scientist", "philosopher", "politician", "statesman", "singer", "actor", "actress",
               "rapper", "biologist", "naturalist", "mathematician", "astronomer", "psychiatrist", "psychologist", "theologian",
               "priest", "monk", "reformer", "king", "queen", "emperor", "president", "businessman", "businesswoman",
               "film director", "filmmaker", "director", "photographer", "designer", "chemist", "physician", "economist", "historian",
               "minister", "prime minister", "diplomat", "general", "pope", "saint", "sociologist", "inventor", "engineer",
               "footballer", "athlete", "comedian", "television", "youtuber", "model", "rapper", "dj", "guitarist", "drummer",
               "martial artist", "recording artist", "make-up artist", "tattoo artist", "dancer", "choreographer", "neuroscientist",
               "archaeologist", "lawyer", "jurist", "prosecutor", "judge", "entrepreneur", "founder", "explorer", "geographer",
               "anthropologist", "linguist", "lexicographer", "orientalist", "egyptologist", "art historian", "art critic",
               "musicologist", "conductor", "pianist", "violinist", "cellist", "organist", "harpsichordist", "jazz"]


def disc_from(desc):
    desc = (desc or "").lower()
    best = None
    for disc, words in list(DESC_WORDS.items()) + [("other", OTHER_WORDS)]:
        for w in words:
            m = re.search(r"\b" + w + r"s?\b", desc)
            if m and (best is None or m.start() < best[0]):
                best = (m.start(), disc)
    return best[1] if best else None


def human_order(label):
    """«Білокур Катерина Василівна» -> «Катерина Білокур» (фамилия, имя, отчество -> имя фамилия)."""
    w = label.split()
    if len(w) == 3 and w[2].endswith(("вич", "вна", "ична", "ич", "іч", "івна", "ївна")):
        return w[1] + " " + w[0]
    return label


NOT_EUROPEAN_RENAISSANCE = ("bengal", "harlem", "celtic", "irish", "scottish", "bulgarian", "arab", "nahda")


def genre(movs):
    for word, key in GENRE_WORDS:
        for m in movs:
            if word in m and not (key == "renaissance" and any(x in m for x in NOT_EUROPEAN_RENAISSANCE)):
                return key
    return ""


def ukrainian(n):
    """Украинские мастера: граждане Украины или УССР либо родившиеся на территории нынешней Украины,
    со статьёй в украинской Википедии (и ещё хотя бы в 5). Два отдельных запроса — один общий слишком медленный."""
    occ = " ".join("wd:" + o for disc in OCCUPATIONS.values() for o in disc)
    found = {}
    for where in ("VALUES ?c { wd:Q212 wd:Q133356 } ?p wdt:P27 ?c.", "?p wdt:P19 ?place. ?place wdt:P17 wd:Q212."):
        rows = sparql(f"""SELECT DISTINCT ?p ?sl WHERE {{
          VALUES ?occ {{ {occ} }}
          ?p wdt:P106 ?occ; wdt:P31 wd:Q5. {where}
          ?art schema:about ?p; schema:isPartOf <https://uk.wikipedia.org/>.
          ?p wikibase:sitelinks ?sl. FILTER(?sl >= 6)
        }} ORDER BY DESC(?sl) LIMIT {n}""")
        for r in rows:
            found[r["p"]["value"].rsplit("/", 1)[1]] = int(r["sl"]["value"])
        time.sleep(2)
    return sorted(found.items(), key=lambda x: -x[1])


def append_ukrainian(n):
    """Дополнить готовый data/world.json украинскими мастерами, которых в нём ещё нет."""
    path = os.path.join(ROOT, "data", "world.json")
    world = json.load(open(path, encoding="utf-8"))
    have = {r[0] for r in world}
    cand = [q for q, _ in ukrainian(n) if q not in have]
    print(f"Украинских кандидатов: {len(cand)}")
    added = {"art": [], "lit": [], "music": []}
    for k in range(0, len(cand), 150):
        chunk = cand[k:k + 150]
        info = details(chunk)
        for q in chunk:
            it = info.get(q, {})
            disc = disc_from(it.get("desc"))
            if disc in (None, "other") or not it.get("en") or it["en"].startswith("Q"):
                continue
            years = f'{it.get("b", "")}–{it.get("d", "")}' if it.get("b") or it.get("d") else ""
            added[disc].append([q, disc, it["en"], human_order(it.get("ru", "")), human_order(it.get("uk", "")), years, genre(it["movs"]), it.get("img", "")])
        time.sleep(1)
    # новые — в конец своей области (порядок внутри области — по известности)
    out = []
    for disc in ("art", "lit", "music"):
        out += [r for r in world if r[1] == disc] + added[disc]
    with open(path, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]\n")
    print("Добавлено:", {d: len(v) for d, v in added.items()}, "всего", len(out))


def main():
    if "--append-ua" in sys.argv:
        return append_ukrainian(int(sys.argv[sys.argv.index("--append-ua") + 1]))
    want = {"art": 900, "lit": 1000, "music": 600}
    for i, a in enumerate(sys.argv):
        if a in ("--art", "--lit", "--music"):
            want[a[2:]] = int(sys.argv[i + 1])
    cand, src, bad = {}, {}, set()
    for disc, n in want.items():
        print(f"{disc}: кандидаты…")
        found, b = top(disc, n)
        bad |= b
        for q, sl in found:
            cand[q] = max(sl, cand.get(q, 0))
            src.setdefault(q, disc)
    ids = sorted(cand, key=lambda q: -cand[q])
    rows = {"art": [], "lit": [], "music": []}
    for k in range(0, len(ids), 150):
        chunk = ids[k:k + 150]
        info = details(chunk)
        for q in chunk:
            it = info.get(q, {})
            disc = disc_from(it.get("desc"))
            if disc is None and q not in bad:  # описание молчит («polymath») — берём область по профессии
                disc = src[q]
            if disc in (None, "other") or not it.get("en") or it["en"].startswith("Q"):
                continue
            years = f'{it.get("b", "")}–{it.get("d", "")}' if it.get("b") or it.get("d") else ""
            rows[disc].append([q, disc, it["en"], human_order(it.get("ru", "")), human_order(it.get("uk", "")), years, genre(it["movs"]), it.get("img", "")])
        print(f"   {min(k + 150, len(ids))}/{len(ids)}")
        time.sleep(1)
    out = [r for disc in ("art", "lit", "music") for r in rows[disc][:want[disc]]]
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    path = os.path.join(ROOT, "data", "world.json")
    with open(path, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]\n")
    print(f"Готово: {len(out)} мастеров -> data/world.json ({os.path.getsize(path) // 1024} КБ)")


if __name__ == "__main__":
    main()
