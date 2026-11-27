#!/usr/bin/env python3
"""Скачивает портреты всех мастеров и главные картины художников с Wikimedia Commons
и упаковывает их в файлы media/p/<0..63>.wasm (портреты) и media/a/<0..127>.wasm (картины).

Зачем пакеты: claude.ai не показывает картинки с чужих сайтов и принимает не больше 511 файлов,
поэтому тысячи картинок лежат по нескольку в одном файле. Формат .wasm выбран потому, что claude.ai
его раздаёт как есть: это настоящий модуль WebAssembly, в «пользовательском разделе» folio которого
лежат оглавление и сами картинки (WebP). Код в нём не запускается — сайт просто читает байты.

Раздел: [4 байта — длина оглавления][оглавление JSON {ключ: [смещение, длина]}][картинки подряд]
Ключ портрета — номер в Wikidata (Q762), ключ картины — "Q762|Имя файла.jpg".

Запуск из корня проекта (нужен Pillow: pip install pillow):
    python tools/fetch_media.py            # докачать недостающее и пересобрать пакеты
    python tools/fetch_media.py --pack     # только пересобрать пакеты из уже скачанного
Скачанное копится в tools/.cache/media/ — можно прерывать и запускать снова.
"""
import concurrent.futures as cf, glob, hashlib, io, json, os, sys, threading, time, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "tools", ".cache", "media")
OUT = os.path.join(ROOT, "media")
UA = "FolioStudySite/1.0 (educational, non-commercial; image cache, polite)"
P_SHARDS, A_SHARDS = 64, 128
WORKS_PER_PAINTER = 6
# claude.ai хранит не больше 256 МБ на версию, поэтому картины в пакетах — у самых известных художников
# (порядок data/world.json — по известности); у остальных на своём сайте галерея грузится прямо с Commons
WORK_PAINTERS = int(os.environ.get("WORK_PAINTERS", 900))
PORTRAIT_BOX, WORK_BOX = (240, 300), (480, 600)   # уменьшаем до этих размеров (ширина, высота)
lock = threading.Lock()
calm = [0.0]


def cache_path(kind, file):
    return os.path.join(CACHE, kind, hashlib.sha1(file.encode()).hexdigest() + ".webp")


def direct_urls(file, width):
    """Миниатюра напрямую с CDN thumb.wikimedia.org (без страниц Википедии, которые ограничивают частоту), запасной путь — Special:FilePath."""
    name = file.replace(" ", "_")
    h = hashlib.md5(name.encode()).hexdigest()
    ext = name.rsplit(".", 1)[-1].lower()
    urls = []
    if ext in ("jpg", "jpeg", "png", "gif", "webp"):
        urls.append(f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}/{width}px-{urllib.parse.quote(name)}")
    elif ext == "svg":
        urls.append(f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}/{width}px-{urllib.parse.quote(name)}.png")
    # запасной путь (маленький оригинал, другой формат): через страницу Commons
    urls.append("https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(file) + f"?width={width}")
    return urls


def fetch(file, width):
    for url in direct_urls(file, width):
        data = fetch_url(url)
        if data:
            return data
    return None


def fetch_url(url):
    for attempt in range(6):
        wait = calm[0] - time.time()
        if wait > 0:
            time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (400, 404):   # нет такой миниатюры (например, оригинал меньше) — попробуем следующий адрес
                return None
            if e.code == 429 or e.code >= 500:
                pause = min(60, int(e.headers.get("Retry-After") or 0) or 10 * (attempt + 1))
                print(f"  Wikimedia просит паузу {pause} с ({e.code})", flush=True)
                with lock:
                    calm[0] = max(calm[0], time.time() + pause)   # все потоки ждут вместе
                continue
            return None
        except Exception:  # noqa: BLE001
            time.sleep(3 * (attempt + 1))
    return None


def get(kind, file, url=None):
    dest = cache_path(kind, file)
    if os.path.exists(dest):
        return True
    raw = fetch_url(url) if url else fetch(file, 330 if kind == "p" else 500)
    if not raw:
        return False
    try:
        im = Image.open(io.BytesIO(raw))
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        if im.mode == "RGBA":  # прозрачный фон — на светлую бумагу
            bg = Image.new("RGB", im.size, (243, 238, 228)); bg.paste(im, mask=im.split()[3]); im = bg
        im.thumbnail(PORTRAIT_BOX if kind == "p" else WORK_BOX, Image.LANCZOS)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        im.save(dest + ".tmp", "WEBP", quality=72 if kind == "p" else 64, method=6)
        os.replace(dest + ".tmp", dest)
        return True
    except Exception:  # noqa: BLE001 — не картинка (например, видео или битый файл)
        return False


def wanted():
    """Что нужно: портрет каждого мастера и до 6 работ каждого художника (сначала самая известная)."""
    jobs, pages = [], {}
    for f in glob.glob(os.path.join(ROOT, "data", "pages", "en", "*.json")):
        pages.update(json.load(open(f, encoding="utf-8")))
    world = json.load(open(os.path.join(ROOT, "data", "world.json"), encoding="utf-8"))
    top = {r[0] for r in [r for r in world if r[1] == "art"][:WORK_PAINTERS]}
    for q, p in pages.items():
        if p.get("image"):
            jobs.append(("p", q, p["image"]))
        works_cached = any(os.path.exists(cache_path("a", w["img"])) for w in p.get("works", []) if w.get("img"))
        if p.get("disc") == "art" and (q in top or works_cached):
            works = [w for w in p.get("works", []) if w.get("img")]
            works.sort(key=lambda w: w["t"] != p.get("coverT"))   # обложка — первой
            for w in works[:WORKS_PER_PAINTER]:
                jobs.append(("a", q, w["img"]))
    # картины из открытых коллекций музеев (tools/fetch_museums.py)
    museum = os.path.join(ROOT, "data", "museum.json")
    for q, items in (json.load(open(museum, encoding="utf-8")) if os.path.exists(museum) else {}).items():
        for m in items:
            jobs.append(("a", q, m["id"], f"https://www.artic.edu/iiif/2/{m['img']}/full/843,/0/default.jpg"))
    return jobs


def leb(n):
    out = bytearray()
    while True:
        b = n & 0x7F; n >>= 7
        out.append(b | 0x80 if n else b)
        if not n:
            return bytes(out)


def write_pack(path, items):
    index, blobs, off = {}, [], 0
    for key, data in items:
        index[key] = [off, len(data)]; blobs.append(data); off += len(data)
    head = json.dumps(index, ensure_ascii=False, separators=(",", ":")).encode()
    payload = len(head).to_bytes(4, "little") + head + b"".join(blobs)
    name = b"folio"
    body = leb(len(name)) + name + payload
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(b"\0asm\x01\0\0\0" + b"\x00" + leb(len(body)) + body)


def pack(jobs):
    shards = {"p": [[] for _ in range(P_SHARDS)], "a": [[] for _ in range(A_SHARDS)]}
    for kind, q, file, *_ in jobs:
        src = cache_path(kind, file)
        if not os.path.exists(src):
            continue
        n = int(q[1:]) % (P_SHARDS if kind == "p" else A_SHARDS)
        shards[kind][n].append((q if kind == "p" else q + "|" + file, open(src, "rb").read()))
    total = 0
    for kind, lst in shards.items():
        for n, items in enumerate(lst):
            path = os.path.join(OUT, kind, f"{n}.wasm")
            write_pack(path, items)
            total += os.path.getsize(path)
    counts = {k: sum(len(x) for x in v) for k, v in shards.items()}
    print(f"Пакеты: портретов {counts['p']}, картин {counts['a']}, всего {total / 1e6:.1f} МБ -> media/")


def main():
    jobs = wanted()
    if "--pack" not in sys.argv:
        todo = [j for j in jobs if not os.path.exists(cache_path(j[0], j[2]))]
        print(f"Нужно картинок: {len(jobs)}, уже есть: {len(jobs) - len(todo)}, скачать: {len(todo)}")
        done = fail = 0
        t0 = time.time()
        with cf.ThreadPoolExecutor(int(os.environ.get("WORKERS", 4))) as ex:
            for ok in ex.map(lambda j: get(j[0], j[2], j[3] if len(j) > 3 else None), todo):
                done += 1; fail += not ok
                if done % 200 == 0:
                    rate = done / (time.time() - t0) * 60
                    print(f"  {done}/{len(todo)}  не вышло {fail}, {rate:.0f} в минуту, осталось ~{(len(todo) - done) / max(rate, 1):.0f} мин", flush=True)
        print(f"Скачано {done - fail}, не вышло {fail} (нет файла или не картинка)")
    pack(jobs)


if __name__ == "__main__":
    main()
