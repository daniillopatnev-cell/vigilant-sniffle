#!/usr/bin/env python3
"""Скачивает картины и портреты для Folio с Wikimedia Commons (общественное достояние).

Запуск из корня проекта:
    pip install pillow
    python tools/fetch_images.py

Скрипт пропускает файлы, которые уже есть. Флаг --force скачивает всё заново.
"""
import io, json, os, sys, time, urllib.parse, urllib.request

try:
    from PIL import Image
except ImportError:
    sys.exit("Нужна библиотека Pillow: pip install pillow")

Image.MAX_IMAGE_PIXELS = None
UA = "FolioStudySite/1.0 (educational, non-commercial)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ключ -> имя файла на Wikimedia Commons
FILES = {
    "monet-impression": "Monet - Impression, Sunrise.jpg",
    "monet-parasol": "Claude Monet - Woman with a Parasol - Madame Monet and Her Son - Google Art Project.jpg",
    "monet-saintlazare": "Claude Monet - The Saint-Lazare Station - Google Art Project.jpg",
    "monet-haystacks": "Wheatstacks (End of Summer), 1890-91 (190 Kb); Oil on canvas, 60 x 100 cm (23 5-8 x 39 3-8 in), The Art Institute of Chicago.jpg",
    "monet-rouen": "Claude Monet - Rouen Cathedral, West Façade, Sunlight - Google Art Project.jpg",
    "monet-lilies": "Claude Monet - Water Lilies - Google Art Project.jpg",
    "monet-portrait": "Claude Monet 1899 Nadar crop.jpg",
    "hokusai-wave": "Tsunami by hokusai 19th century.jpg",
    "hokusai-redfuji": "Katsushika Hokusai - Fine Wind, Clear Morning (Gaifū kaisei) - Google Art Project.jpg",
    "hokusai-ejiri": "冨嶽三十六景 駿州江尻-Ejiri in Suruga Province (Sunshū Ejiri), from the series Thirty-six Views of Mount Fuji (Fugaku sanjūrokkei) MET DP141030.jpg",
    "hokusai-kirifuri": "Kirifuri Waterfall at Kurokami Mountain in Shimotsuke MET DP141256.jpg",
    "hokusai-manga": "Hokusai sketches - hokusai manga vol6.jpg",
    "hokusai-portrait": "Hokusai portrait.png",
    "vangogh-potato": "Vincent van Gogh - The potato eaters - Google Art Project.jpg",
    "vangogh-sunflowers": "Vincent van Gogh - Sunflowers (1888, National Gallery London).jpg",
    "vangogh-cafe": "Van Gogh - Terrasse des Cafés an der Place du Forum in Arles am Abend1.jpeg",
    "vangogh-bedroom": "Vincent van Gogh - Van Gogh's Bedroom in Arles - Google Art Project.jpg",
    "vangogh-starry": "Vincent van Gogh - Starry Night - Google Art Project.jpg",
    "vangogh-crows": "Korenveld met kraaien - s0149V1962 - Van Gogh Museum.jpg",
    "vangogh-portrait": "Vincent van Gogh - Self-Portrait - Google Art Project (454045).jpg",
    "kahlo-portrait": "Frida Kahlo, by Guillermo Kahlo.jpg",
    "dostoevsky-portrait": "Vasily Perov - Портрет Ф.М.Достоевского - Google Art Project.jpg",
    "akhmatova-portrait": "Anna Akhmatova (1912).jpg",
    "bach-portrait": "Johann Sebastian Bach.jpg",
    "tchaikovsky-portrait": "Tchaikovsky by Reutlinger (cropped).jpg",
    "shevchenko-portrait": "search:Taras Shevchenko self-portrait 1840"
}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            time.sleep(10 * (attempt + 1))


def thumb_url(title, width):
    """Ссылка на уменьшенную копию. «search:запрос» — найти первый файл в общественном достоянии."""
    if title.startswith("search:"):
        params = {"action": "query", "generator": "search", "gsrsearch": title[7:] + " filetype:bitmap",
                  "gsrnamespace": 6, "gsrlimit": 8, "prop": "imageinfo", "iiprop": "url|extmetadata",
                  "iiurlwidth": width, "format": "json"}
    else:
        params = {"action": "query", "titles": "File:" + title, "prop": "imageinfo",
                  "iiprop": "url|extmetadata", "iiurlwidth": width, "format": "json"}
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    for page in pages:
        info = (page.get("imageinfo") or [{}])[0]
        lic = info.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "")
        if lic in ("Public domain", "CC0") and (info.get("thumburl") or info.get("url")):
            if title.startswith("search:"):
                print("   найден", page["title"], "—", lic)
            return info.get("thumburl") or info["url"]
    raise RuntimeError("нет подходящего файла в общественном достоянии")


def main():
    force = "--force" in sys.argv
    ok = failed = 0
    for key, title in FILES.items():
        portrait = key.endswith("-portrait")
        name = key.split("-")[0] if portrait else key
        dest = os.path.join(ROOT, "img", "people" if portrait else "art", name + ".webp")
        if os.path.exists(dest) and not force:
            with Image.open(dest) as cur:
                small = not portrait and max(cur.size) < 900
            if not small:
                print("есть      ", dest)
                continue
        try:
            raw = get(thumb_url(title, 960 if portrait else 1600))
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            im.thumbnail((600, 800) if portrait else (1400, 1400), Image.LANCZOS)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            im.save(dest, "WEBP", quality=80, method=6)
            print("скачано   ", dest, im.size)
            ok += 1
        except Exception as e:  # noqa: BLE001
            print("ошибка    ", key, e)
            failed += 1
        time.sleep(1)
    print(f"Готово: скачано {ok}, ошибок {failed}.")


if __name__ == "__main__":
    main()
