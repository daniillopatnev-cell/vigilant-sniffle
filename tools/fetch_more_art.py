#!/usr/bin/env python3
"""Добавляет художникам картины с изображениями, если их на странице мало (меньше MAX_IMG).

Источники (всё свободно для показа):
  1) Wikidata: все работы художника (P170) с изображением (P18) — с названиями на ru/uk/en и годом;
  2) Wikimedia Commons: категория «Paintings by <художник>» (категория художника — P373 в Wikidata).
Новые работы дописываются в data/pages/<язык>/*.json (в конец списка работ). Запускается в GitHub Actions.
"""
import json, os, re, sys, time, glob, urllib.request, urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"user-agent": "FolioStudySite/1.0 (https://folio.folioatlas.workers.dev; educational, non-commercial)"}
MAX_IMG = int(os.environ.get("MAX_IMG", 12))
LANGS = ["ru", "uk", "en"]
IMG_EXT = re.compile(r"\.(jpe?g|png|tiff?|webp)$", re.I)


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
    t = re.sub(r"\s*-\s*Google Art Project.*$|\s*\(\d+\)$|\s*-\s*WGA\d+.*$|\s+MET\s+\w+.*$|\s*-\s*Rijksmuseum.*$", "", t)
    for n in painter_names:
        if n: t = re.sub(r"(?i)^\s*" + re.escape(n) + r"\s*[-–,:.]\s*|\s*[-–,]\s*" + re.escape(n) + r"\s*$|\s*by\s+" + re.escape(n) + r"\s*$", "", t)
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
          VALUES ?p {{ {vals} }} ?w wdt:P170 ?p; wdt:P18 ?img.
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
    names = {}
    for f, d in pages["en"].items():
        for q, p in d.items():
            if q in need: names[q] = p.get("name", "")
    for n, q in enumerate(qs):
        if need[q] + len(found[q]) >= MAX_IMG or q not in cats: continue
        cat = cats[q]
        d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
            "action": "query", "list": "categorymembers", "cmtitle": f"Category:Paintings by {cat}", "cmtype": "file",
            "cmlimit": 40, "format": "json", "maxlag": 5}))
        for m in (d or {}).get("query", {}).get("categorymembers", []):
            img = m["title"][5:]
            if not IMG_EXT.search(img): continue
            t = clean_title(img, [names.get(q), cat])
            if len(t) < 3: continue
            m_y = re.search(r"\b(1[3-9]\d\d|20[0-2]\d)\b", img)
            y = m_y.group(1) if m_y else ""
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
                    works.append({"t": t, "y": w["y"], "img": w["img"]}); have.add(w["img"]); room -= 1; changed = True
                    if l == "en": added += 1
            if changed: json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("добавлено картин:", added)


if __name__ == "__main__":
    main()
