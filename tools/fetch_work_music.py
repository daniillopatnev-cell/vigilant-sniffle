#!/usr/bin/env python3
"""Записи для конкретных произведений: у каждого произведения композитора на странице — своя свободная запись
с Wikimedia Commons, если она есть (общественное достояние, CC0, CC BY, CC BY-SA).

Произведения берутся из английских страниц data/pages/en (порядок работ одинаковый на всех языках)
и из встроенных мастеров (src/data/masters.js). Запись принимается, только если в ней есть фамилия композитора
и почти все значимые слова названия произведения.
Выход: data/music_works/<q%32>.json  {Q: {номер_работы: запись}}  и  data/music_works/builtin.json  {id: {…}}.
Запускается в GitHub Actions (workflow «Медиа: записи произведений»).
"""
import json, os, re, subprocess, time, glob, urllib.request, urllib.parse, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"user-agent": "FolioStudySite/1.0 (https://folio.folioatlas.workers.dev; educational, non-commercial)"}
SHARDS = 32
OK_LIC = re.compile(r"^(public domain|pd|cc0|cc[- ]by)", re.I)
BAD = re.compile(r"midi|pronunciation|spoken|speech|interview|ringtone|lecture|podcast|excerpt from a film|karaoke|test", re.I)
STOP = set("the of in for and a an no op nr nos from on to with major minor de la le les der die das und en el il di da del des du op. bwv k kv hob d b c e f g h flat sharp version arr arranged".split())


def get(url, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                return json.load(r)
        except Exception as e:
            wait = 5 * (k + 1)
            if hasattr(e, "headers") and e.headers and e.headers.get("retry-after"): wait = max(wait, int(e.headers["retry-after"]))
            print("  повтор", str(e)[:70], "через", wait, flush=True); time.sleep(wait)
    return None


def commons(**p):
    p.update(format="json", formatversion=2, maxlag=5)
    return get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p))


def plain(s, n=80):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()[:n]


def norm(s):
    s = s.lower().replace("’", "'").replace("ü", "u").replace("ö", "o").replace("ä", "a").replace("é", "e").replace("è", "e").replace("á", "a").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n").replace("ß", "ss")
    return re.findall(r"[a-z]+|\d+", s)


def sig(title):
    out = []
    for w in norm(title):
        if w in STOP or (len(w) < 3 and not w.isdigit()): continue
        out.append(w[:-1] if w.endswith("s") and len(w) > 4 else w)   # concertos → concerto
    return out


def score(title_words, text):
    have = set(w[:-1] if w.endswith("s") and len(w) > 4 else w for w in norm(text))
    if not title_words: return 0
    return sum(1 for w in title_words if w in have) / len(title_words)


def builtins():
    js = """const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);
    vm.runInContext(fs.readFileSync('src/data/masters.js','utf8')+';this.M=M',c);
    const out={};for(const [id,m] of Object.entries(c.M)) if(m.disc==='music') out[id]={name:m.en.name,works:m.en.works.map(w=>Array.isArray(w)?{y:w[0],t:w[1]}:w)};
    console.log(JSON.stringify(out))"""
    try: return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
    except Exception as e: print("встроенные мастера не прочитаны:", e); return {}


def info(titles):
    out = {}
    for i in range(0, len(titles), 40):
        d = commons(action="query", titles="|".join(titles[i:i + 40]), prop="videoinfo",
                    viprop="url|size|mime|extmetadata|derivatives", viextmetadatafilter="LicenseShortName|Artist|ObjectName")
        for pg in (d or {}).get("query", {}).get("pages", []):
            vi = (pg.get("videoinfo") or [{}])[0]
            if not vi: continue
            md = vi.get("extmetadata", {})
            mp3 = next((x["src"] for x in vi.get("derivatives", []) if "mp3" in (x.get("type") or "") or x.get("src", "").endswith(".mp3")), None)
            out[pg["title"]] = {"src": mp3 or vi.get("url"), "mime": vi.get("mime", ""), "d": float(vi.get("duration") or 0),
                                "lic": plain(md.get("LicenseShortName", {}).get("value"), 40), "by": plain(md.get("Artist", {}).get("value"), 70),
                                "name": plain(md.get("ObjectName", {}).get("value"), 160)}
        time.sleep(0.4)
    return out


def main():
    todo = {}     # ключ -> {name, works}
    for f in glob.glob(os.path.join(ROOT, "data", "pages", "en", "*.json")):
        for q, p in json.load(open(f, encoding="utf-8")).items():
            if p.get("disc") == "music" and p.get("works"): todo[q] = {"name": p["name"], "works": p["works"]}
    bi = builtins()
    todo.update({"b:" + k: v for k, v in bi.items()})
    keys = [k for k in todo if k.startswith("b:")] if os.environ.get("ONLY_BUILTIN") else list(todo)[:int(os.environ.get("LIMIT", 100000))]
    print("композиторов:", len(keys), "произведений:", sum(len(todo[k]["works"]) for k in keys), flush=True)
    res = {}
    for n, key in enumerate(keys):
        name, works = todo[key]["name"], todo[key]["works"][:12]
        surname = (norm(name) or [""])[-1]
        cand = {}
        for i, w in enumerate(works):
            sw = sig(w.get("t", ""))
            if not sw: continue
            d = commons(action="query", list="search", srsearch=f"filetype:audio {w['t']} {name.split()[-1]}", srnamespace=6, srlimit=10)
            for h in (d or {}).get("query", {}).get("search", []):
                if not BAD.search(h["title"]): cand.setdefault(i, []).append(h["title"])
            time.sleep(0.3)
        allf = sorted({f for v in cand.values() for f in v})
        inf = info(allf) if allf else {}
        picked, used = {}, set()
        for i, files in cand.items():
            sw, best = sig(works[i]["t"]), None
            for f in files:
                x = inf.get(f)
                if not x or f in used or not x["src"] or not x["mime"].startswith(("audio/", "application/ogg", "video/webm")): continue
                if not OK_LIC.search(x["lic"] or "") or not (40 <= x["d"] <= 3600) or BAD.search(x["name"]): continue
                text = f + " " + x["name"] + " " + x["by"]
                if surname and surname not in norm(text): continue
                sc = score(sw, f + " " + x["name"])
                if sc < (1.0 if len(sw) <= 2 else 0.75): continue
                rank = (sc, 120 <= x["d"] <= 1500, -abs(x["d"] - 420))
                if not best or rank > best[0]: best = (rank, f, x)
            if best:
                _, f, x = best; used.add(f)
                picked[str(i)] = {"src": x["src"], "d": round(x["d"]), "by": x["by"], "lic": x["lic"], "f": f}
        if picked: res[key] = picked
        if n % 25 == 0: print(f"{n}/{len(keys)}: с записями {len(res)}, записей {sum(len(v) for v in res.values())}", flush=True)
    os.makedirs(os.path.join(ROOT, "data", "music_works"), exist_ok=True)
    shards = [{} for _ in range(SHARDS)]; bout = {}
    for k, v in res.items():
        if k.startswith("b:"): bout[k[2:]] = v
        else: shards[int(k[1:]) % SHARDS][k] = v
    for i, s in enumerate(shards):
        json.dump(s, open(os.path.join(ROOT, "data", "music_works", f"{i}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(bout, open(os.path.join(ROOT, "data", "music_works", "builtin.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("итого: композиторов с записями", len(res), "записей", sum(len(v) for v in res.values()))


if __name__ == "__main__":
    main()
