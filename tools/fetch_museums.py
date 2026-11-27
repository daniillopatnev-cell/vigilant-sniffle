#!/usr/bin/env python3
"""Добирает картины из открытой коллекции Art Institute of Chicago (CC0) художникам,
у которых в Wikidata меньше 6 работ с изображениями.

Берутся только работы в общественном достоянии (is_public_domain), художник сверяется по имени
и годам жизни. Результат — data/museum.json: {"Q296": [{"id": "aic:16568", "t": "...", "y": "1906",
"img": "<image_id>", "link": "https://www.artic.edu/artworks/16568"}, ...]}.
Картинки потом скачивает и упаковывает tools/fetch_media.py.

Запуск из корня проекта:  python tools/fetch_museums.py
"""
import glob, json, os, re, time, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "museum.json")
UA = "FolioStudySite/1.0 (educational, non-commercial)"
API = "https://api.artic.edu/api/v1"
WANT = 6


def req(url, body=None):
    for attempt in range(5):
        try:
            data = json.dumps(body).encode() if body else None
            r = urllib.request.Request(url, data=data, headers={"User-Agent": UA, "AIC-User-Agent": UA, "Content-Type": "application/json"})
            with urllib.request.urlopen(r, timeout=60) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                time.sleep(20 * (attempt + 1)); continue
            return None
        except Exception:  # noqa: BLE001
            time.sleep(5)
    return None


def plain(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z ]+", " ", s).split()


def years(p):
    m = re.findall(r"-?\d{3,4}", p.get("years", ""))
    return (int(m[0]) if m else None, int(m[1]) if len(m) > 1 else None)


def find_agent(p):
    words = plain(p["name"])
    if not words:
        return None
    r = req(f"{API}/agents/search?q={urllib.parse.quote(p['name'])}&limit=5&fields=id,title,birth_date,death_date")
    born, died = years(p)
    for a in (r or {}).get("data", []):
        aw = plain(a.get("title"))
        if words[-1] not in aw:                      # фамилия должна совпасть
            continue
        if born and a.get("birth_date") and abs(int(a["birth_date"]) - born) > 2:
            continue
        if died and a.get("death_date") and abs(int(a["death_date"]) - died) > 2:
            continue
        if not (born and a.get("birth_date")) and not (died and a.get("death_date")) and len(words) > 1 and words[0] not in aw:
            continue
        return a["id"]
    return None


def artworks(agent):
    body = {"query": {"bool": {"must": [{"term": {"artist_id": agent}}, {"term": {"is_public_domain": True}}, {"exists": {"field": "image_id"}}]}},
            "fields": ["id", "title", "date_display", "image_id", "artwork_type_title", "has_not_been_viewed_much"], "limit": 40}
    r = req(f"{API}/artworks/search", body)
    items = [x for x in (r or {}).get("data", []) if x.get("image_id")]
    # сначала живопись, потом то, что музей показывает чаще
    items.sort(key=lambda x: (x.get("artwork_type_title") != "Painting", bool(x.get("has_not_been_viewed_much"))))
    return items


def main():
    pages = {}
    for f in glob.glob(os.path.join(ROOT, "data", "pages", "en", "*.json")):
        pages.update(json.load(open(f, encoding="utf-8")))
    old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    todo = []
    for q, p in pages.items():
        have = sum(1 for w in p["works"] if w.get("img"))
        born, died = years(p)
        # только художники, чьи работы уже в общественном достоянии (умерли до 1955 или жили давно)
        if p["disc"] == "art" and have < WANT and ((died and died < 1955) or (not died and born and born < 1860)) and q not in old:
            todo.append((q, p, have))
    print(f"Художников, которым не хватает картин: {len(todo)}")
    found = 0
    for k, (q, p, have) in enumerate(todo, 1):
        agent = find_agent(p)
        time.sleep(1.1)
        res = []
        if agent:
            known = {" ".join(plain(w["t"])) for w in p["works"]}
            for x in artworks(agent):
                if " ".join(plain(x["title"])) in known:
                    continue
                res.append({"id": f"aic:{x['id']}", "t": x["title"], "y": x.get("date_display") or "", "img": x["image_id"],
                            "link": f"https://www.artic.edu/artworks/{x['id']}"})
                if have + len(res) >= WANT:
                    break
            time.sleep(1.1)
        old[q] = res
        found += bool(res)
        if k % 20 == 0:
            print(f"  {k}/{len(todo)}, найдено у {found}", flush=True)
            json.dump(old, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(old, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    total = sum(len(v) for v in old.values())
    print(f"Готово: картины из музея у {sum(1 for v in old.values() if v)} художников, всего {total} -> data/museum.json")


if __name__ == "__main__":
    main()
