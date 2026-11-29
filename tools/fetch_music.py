#!/usr/bin/env python3
"""Настоящие записи для композиторов мировой базы — со свободными лицензиями с Wikimedia Commons.

Источники: 1) Wikidata — произведения композитора (P86) с аудиофайлом (P51), с названиями на ru/uk/en;
           2) поиск аудиофайлов на Commons по имени композитора (Musopen и другие свободные исполнения).
Берём только общественное достояние, CC0, CC BY, CC BY-SA; длительность 30 с – 30 мин; без MIDI и озвучек.
Выход: data/music/<q%32>.json  {Q: [{t:{ru,uk,en}|строка, y, src, d, by, lic, f}]}  — не больше PER записей.
Звук не скачиваем: сайт играет его прямо с upload.wikimedia.org (mp3-версия, если Commons её сделал).
Запускается в GitHub Actions (workflow «Медиа: картины и музыка»).
"""
import json, os, re, time, urllib.request, urllib.parse, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"user-agent": "FolioStudySite/1.0 (https://folio.folioatlas.workers.dev; educational, non-commercial)"}
PER = int(os.environ.get("PER", 8))
SHARDS = 32
LANGS = ["ru", "uk", "en"]
OK_LIC = re.compile(r"^(public domain|pd|cc0|cc[- ]by(-sa)?[- ]?\d|cc[- ]by(-sa)?$|cc by|cc-by)", re.I)
BAD = re.compile(r"midi|pronunciation|spoken|speech|interview|ringtone|lecture|podcast|wikipedia|voice|vocal exercise|test tone", re.I)


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, "accept": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except Exception as e:
            wait = 5 * (k + 1)
            if hasattr(e, "headers") and e.headers and e.headers.get("retry-after"): wait = max(wait, int(e.headers["retry-after"]))
            print("  повтор", str(e)[:80], "через", wait, flush=True); time.sleep(wait)
    return None


def commons(**p):
    p.update(format="json", formatversion=2, maxlag=5)
    return get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p))


def plain(s, n=80):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or "")); s = re.sub(r"\s+", " ", s).strip()
    return s[:n]


def clean_title(file, names):
    t = re.sub(r"\.(ogg|oga|opus|mp3|flac|wav|webm)$", "", file, flags=re.I).replace("_", " ")
    t = re.sub(r"(?i)\b(musopen|performed by .*|played by .*|recording|audio)\b", "", t)
    for n in names:
        for part in [n, n.split()[-1] if n else ""]:
            if part and len(part) > 3: t = re.sub(r"(?i)^\s*" + re.escape(part) + r"(\s*[-–,:.'’s]+\s*|\s+)", "", t)
    t = re.sub(r"\s{2,}", " ", t).strip(" -–,._()")
    return t


def info(titles):
    """сведения о файлах: адрес, mp3-версия, длительность, лицензия, исполнитель"""
    out = {}
    for i in range(0, len(titles), 40):
        d = commons(action="query", titles="|".join(titles[i:i + 40]), prop="videoinfo",
                    viprop="url|size|mime|extmetadata|derivatives", viextmetadatafilter="LicenseShortName|Artist|ObjectName|Credit")
        for pg in (d or {}).get("query", {}).get("pages", []):
            vi = (pg.get("videoinfo") or [{}])[0]
            if not vi: continue
            md = vi.get("extmetadata", {})
            mp3 = next((x["src"] for x in vi.get("derivatives", []) if "mp3" in (x.get("type") or "") or x.get("src", "").endswith(".mp3")), None)
            out[pg["title"]] = {"src": mp3 or vi.get("url"), "orig": vi.get("url"), "mime": vi.get("mime", ""), "d": float(vi.get("duration") or 0),
                                "lic": plain(md.get("LicenseShortName", {}).get("value"), 40), "by": plain(md.get("Artist", {}).get("value"), 70),
                                "name": plain(md.get("ObjectName", {}).get("value"), 120)}
        time.sleep(0.5)
    return out


def main():
    world = json.load(open(os.path.join(ROOT, "data", "world.json"), encoding="utf-8"))
    comp = [r for r in world if r[1] == "music"][:int(os.environ.get("LIMIT", 100000))]
    print("композиторов:", len(comp), flush=True)
    cand = {r[0]: [] for r in comp}          # q -> [(title_file, t, y)]
    # 1) Wikidata P51
    qs = list(cand)
    for i in range(0, len(qs), 60):
        vals = " ".join("wd:" + q for q in qs[i:i + 60])
        d = get("https://query.wikidata.org/sparql", urllib.parse.urlencode({"format": "json", "query": f"""SELECT ?c ?a ?date ?sl ?en ?uk ?ru WHERE {{
          VALUES ?c {{ {vals} }} ?w wdt:P86 ?c; wdt:P51 ?a. OPTIONAL {{ ?w wdt:P577 ?date }} OPTIONAL {{ ?w wikibase:sitelinks ?sl }}
          OPTIONAL {{ ?w rdfs:label ?en FILTER(lang(?en)="en") }} OPTIONAL {{ ?w rdfs:label ?uk FILTER(lang(?uk)="uk") }}
          OPTIONAL {{ ?w rdfs:label ?ru FILTER(lang(?ru)="ru") }} }}"""}).encode())
        for b in sorted((d or {}).get("results", {}).get("bindings", []), key=lambda b: -int(b.get("sl", {}).get("value", 0))):
            q = b["c"]["value"].rsplit("/", 1)[1]
            f = "File:" + urllib.parse.unquote(b["a"]["value"].rsplit("/", 1)[1]).replace("_", " ")
            t = {l: b[l]["value"] for l in LANGS if l in b}
            y = (b.get("date", {}).get("value", "") or "")[:4]
            if len(cand[q]) < 30 and all(c[0] != f for c in cand[q]): cand[q].append((f, t or None, y if y.isdigit() else ""))
        print(f"Wikidata {min(i + 60, len(qs))}/{len(qs)}", flush=True); time.sleep(1)
    # 2) поиск на Commons по имени
    for n, r in enumerate(comp):
        q, en = r[0], r[2]
        if len(cand[q]) >= PER * 2: continue
        d = commons(action="query", list="search", srsearch=f'filetype:audio "{en}"', srnamespace=6, srlimit=30)
        for h in (d or {}).get("query", {}).get("search", []):
            f = h["title"]
            if BAD.search(f) or any(c[0] == f for c in cand[q]): continue
            cand[q].append((f, None, ""))
        if n % 50 == 0: print(f"Commons поиск {n}/{len(comp)}", flush=True)
        time.sleep(0.4)
    # 3) сведения о файлах и отбор
    out = {}
    for n, r in enumerate(comp):
        q = r[0]
        if not cand[q]: continue
        inf = info([c[0] for c in cand[q]])
        picked, titles = [], set()
        surname = (r[2].split() or [""])[-1].lower()
        for f, t, y in cand[q]:
            x = inf.get(f)
            if not x or not x["src"] or not x["mime"].startswith(("audio/", "application/ogg", "video/webm")): continue
            if not OK_LIC.search(x["lic"] or "") or not (30 <= x["d"] <= 1800) or BAD.search(f + " " + x["name"]): continue
            if t is None and surname and surname not in (f + " " + x["name"]).lower(): continue    # из поиска — только где есть фамилия
            title = t or clean_title(x["name"] or f[5:], [r[2], r[3], r[4]])
            key = json.dumps(title, ensure_ascii=False).lower()
            if not title or key in titles: continue
            titles.add(key)
            picked.append({"t": title, "y": y, "src": x["src"], "d": round(x["d"]), "by": x["by"], "lic": x["lic"], "f": f})
            if len(picked) >= PER: break
        if picked: out[q] = picked
        if n % 50 == 0: print(f"отбор {n}/{len(comp)}: с записями {len(out)}", flush=True)
    os.makedirs(os.path.join(ROOT, "data", "music"), exist_ok=True)
    shards = [{} for _ in range(SHARDS)]
    for q, v in out.items(): shards[int(q[1:]) % SHARDS][q] = v
    for i, s in enumerate(shards):
        json.dump(s, open(os.path.join(ROOT, "data", "music", f"{i}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("композиторов с записями:", len(out), "записей:", sum(len(v) for v in out.values()))


if __name__ == "__main__":
    main()
