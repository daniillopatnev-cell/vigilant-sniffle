#!/usr/bin/env python3
"""Добавляет художникам картины с изображениями, если их на странице мало (меньше MAX_IMG).

Источники (всё свободно для показа):
  1) Wikidata: все работы художника (P170) с изображением (P18) — с названиями на ru/uk/en и годом;
  2) Wikimedia Commons: категория «Paintings by <художник>» (категория художника — P373 в Wikidata).
Новые работы дописываются в data/pages/<язык>/*.json (в конец списка работ). Запускается в GitHub Actions.
"""
import json, os, re, sys, time, glob, difflib, urllib.request, urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"user-agent": "FolioStudySite/1.0 (https://folio.folioatlas.workers.dev; educational, non-commercial)"}
MAX_IMG = int(os.environ.get("MAX_IMG", 12))
LANGS = ["ru", "uk", "en"]
IMG_EXT = re.compile(r"\.(jpe?g|png|tiff?|webp)$", re.I)
# что считаем произведением художника: картина, рисунок, гравюра, фреска, акварель, икона, мозаика, скульптура, плакат…
ART_CLASSES = " ".join("wd:" + c for c in [
    "Q3305213", "Q93184", "Q11060274", "Q134194", "Q18761202", "Q132137", "Q133067", "Q860861", "Q219423", "Q838948",
    "Q79218", "Q429785", "Q178659", "Q170593", "Q18218093", "Q15123870", "Q2647254",
    "Q21281546", "Q4502142", "Q179700", "Q11835431", "Q12043905", "Q46686", "Q20437094"])
# файлы Commons с «техническими» именами: фото с выставок, аукционов, фестивалей, номера камер и Flickr
JUNK = re.compile(r"\(\d{7,}\)|\b(IMG|DSC|DSCF|DSCN|P\d{7}|CKS|NYCC|cosplay|pics?|exhibition|exposition|installation view|"
                  r"museum of modern art|biennale|auction|sotheby|christie|lot \d+|mural|street art|graffiti|photo by|"
                  r"photograph of|selfie|wikimania|wiki loves|signature|signatur|grave|tomb|house of|monument to|tentoonstelling|bestand|bestanddeelnr|"
                  r"tentoonstellingen|ausstellung|vernissage|stamp|stamps|postage|MiNr|briefmarke|banknote|coin)\b", re.I)


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, "accept": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except Exception as e:
            wait = 5 * (k + 1)
            if hasattr(e, "headers") and e.headers.get("retry-after"): wait = max(wait, int(e.headers["retry-after"]))
            print("  повтор", str(e)[:80], "через", wait, flush=True); time.sleep(wait)
    return None


def sparql(q):
    return get("https://query.wikidata.org/sparql", urllib.parse.urlencode({"query": q, "format": "json"}).encode())


def load_pages():
    pages = {l: {} for l in LANGS}
    for l in LANGS:
        for f in glob.glob(os.path.join(ROOT, "data", "pages", l, "*.json")):
            pages[l][f] = json.load(open(f, encoding="utf-8"))
    return pages


def clean_title(file, painter_names):
    t = IMG_EXT.sub("", file).replace("_", " ")
    t = re.sub(r"\s*-\s*Google Art Project.*$|\s*\(\d+\)$|\s*-\s*WGA\d+.*$|\s+MET\s+\w+.*$|\s*-\s*Rijksmuseum.*$|\s*-\s*\d{4}\.\d+.*$", "", t)
    names = [n for n in painter_names if n]
    for n in sorted(names, key=len, reverse=True):
        t = re.sub(r"(?i)^\s*" + re.escape(n) + r"\s*[-–,:.]\s*|\s*[-–,]\s*" + re.escape(n) + r"\s*$|\s*\(?\bby\s+" + re.escape(n) + r"\)?\s*$", "", t)
    # имя в другом порядке или с инициалами в начале: «Lagorio Lev. …», «Виктор И. Зарубин - …»
    words = {w.lower() for n in names for w in re.findall(r"[\w’']+", n) if len(w) > 2}
    toks = t.split()
    k = 0
    while k < len(toks) and (toks[k].strip(",.-–:").lower() in words or re.fullmatch(r"[A-ZА-ЯІЇЄҐ]\.?,?", toks[k])): k += 1
    if 0 < k < len(toks): t = " ".join(toks[k:]).lstrip("-–,: ")
    t = re.sub(r"\s*\((?:[A-ZА-Я]\.\s*)?[\w’']+\)$", lambda m: "" if any(w in m.group(0).lower() for w in words) else m.group(0), t)
    t = re.sub(r"\s{2,}", " ", t).strip(" -–,.")
    return t


def main():
    pages = load_pages()
    # какие художники нуждаются в картинах (по английской версии)
    need = {}
    for f, d in pages["en"].items():
        for q, p in d.items():
            if p.get("disc") != "art": continue
            have = sum(1 for w in p.get("works", []) if w.get("img"))
            if have < MAX_IMG: need[q] = have
    qs = list(need)[:int(os.environ.get("LIMIT", 100000))]
    print("художников, кому добавить картин:", len(qs), flush=True)
    found = {q: [] for q in qs}      # q -> [{img, t:{l:..}, y}]
    cats = {}
    # 1) Wikidata: работы с изображением + категория Commons художника
    for i in range(0, len(qs), 25):
        part = qs[i:i + 25]
        vals = " ".join("wd:" + q for q in part)
        d = sparql(f"""SELECT ?p ?w ?img ?date ?sl ?en ?uk ?ru WHERE {{
          VALUES ?p {{ {vals} }} VALUES ?cls {{ {ART_CLASSES} }} ?w wdt:P170 ?p; wdt:P18 ?img; wdt:P31 ?cls.
          OPTIONAL {{ ?w wdt:P571 ?date }} OPTIONAL {{ ?w wikibase:sitelinks ?sl }}
          OPTIONAL {{ ?w rdfs:label ?en FILTER(lang(?en)="en") }} OPTIONAL {{ ?w rdfs:label ?uk FILTER(lang(?uk)="uk") }}
          OPTIONAL {{ ?w rdfs:label ?ru FILTER(lang(?ru)="ru") }} }} LIMIT 6000""")
        rows = (d or {}).get("results", {}).get("bindings", [])
        seen = set()
        for b in sorted(rows, key=lambda b: -int(b.get("sl", {}).get("value", 0))):
            q = b["p"]["value"].rsplit("/", 1)[1]
            img = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1]).replace("_", " ")
            if (q, img) in seen or not IMG_EXT.search(img): continue
            seen.add((q, img))
            t = {l: b[l]["value"] for l in LANGS if l in b}
            if not t: continue
            y = (b.get("date", {}).get("value", "") or "")[:4].lstrip("+")
            found[q].append({"img": img, "t": t, "y": y if y.isdigit() else ""})
        c = sparql(f"SELECT ?p ?c WHERE {{ VALUES ?p {{ {vals} }} ?p wdt:P373 ?c }}")
        for b in (c or {}).get("results", {}).get("bindings", []):
            cats[b["p"]["value"].rsplit("/", 1)[1]] = b["c"]["value"]
        print(f"Wikidata {min(i + 25, len(qs))}/{len(qs)}", flush=True)
        time.sleep(1)
    # 2) Commons: «Paintings by …» — тем, кому всё ещё мало
    names, died, alln = {}, {}, {}
    for l in LANGS:
        for f, d in pages[l].items():
            for q, p in d.items():
                if q in need: alln.setdefault(q, set()).add(p.get("name", ""))
    for f, d in pages["en"].items():
        for q, p in d.items():
            if q in need:
                names[q] = p.get("name", "")
                yy = re.findall(r"\d{3,4}", p.get("years", "") or "")
                if len(yy) >= 2: died[q] = int(yy[-1])
    for n, q in enumerate(qs):
        if need[q] + len(found[q]) >= MAX_IMG or q not in cats: continue
        cat = cats[q]
        d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
            "action": "query", "list": "categorymembers", "cmtitle": f"Category:Paintings by {cat}", "cmtype": "file",
            "cmlimit": 40, "format": "json", "maxlag": 5}))
        for m in (d or {}).get("query", {}).get("categorymembers", []):
            img = m["title"][5:]
            if not IMG_EXT.search(img) or JUNK.search(img): continue
            if img.count("-") >= 4 and " " not in img: continue          # «Hopkins-Center-for-the-Arts-…» — обычно фото здания
            t = clean_title(img, [names.get(q), cat, *alln.get(q, ())])
            if len(t) < 4 or len(re.sub(r"[^A-Za-zÀ-žА-Яа-яІіЇїЄєҐґ]", "", t)) < 4 or re.search(r"\d{5,}", t): continue
            if re.search(r"\d{3}-\d{3,}", t) or difflib.SequenceMatcher(None, t.lower(), (names.get(q) or "").lower()).ratio() > .75: continue
            if t.lower() in {(names.get(q) or "").lower(), cat.lower()} or (names.get(q) or "x").split()[-1].lower() == t.lower().split()[0] and len(t.split()) <= 2: continue
            m_y = re.search(r"\b(1[3-9]\d\d|20[0-2]\d)\b", img)
            y = m_y.group(1) if m_y else ""
            if y and died.get(q) and int(y) > died[q] + 1: y = ""
            found[q].append({"img": img, "t": {"en": t}, "y": y})
        if n % 50 == 0: print(f"Commons {n}/{len(qs)}", flush=True)
        time.sleep(0.3)
    # 3) дописываем в страницы
    added = 0
    for l in LANGS:
        for f, d in pages[l].items():
            changed = False
            for q, p in d.items():
                if q not in found or not found[q]: continue
                works = p.setdefault("works", [])
                have = {w.get("img") for w in works if w.get("img")}
                room = MAX_IMG - len(have)
                for w in found[q]:
                    if room <= 0: break
                    if w["img"] in have: continue
                    t = w["t"].get(l) or w["t"].get("en") or next(iter(w["t"].values()))
                    if JUNK.search(t) or re.search(r"\(\d{7,}\)|\d{3}-\d{3,}", t): continue
                    if w["y"] and died.get(q) and int(w["y"]) > died[q] + 1: w["y"] = ""
                    works.append({"t": t, "y": w["y"], "img": w["img"]}); have.add(w["img"]); room -= 1; changed = True
                    if l == "en": added += 1
            if changed: json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("добавлено картин:", added)


if __name__ == "__main__":
    main()
