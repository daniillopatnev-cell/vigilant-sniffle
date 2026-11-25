#!/usr/bin/env python3
"""Скачивает настоящие записи для музыкальных фрагментов Folio с Wikimedia Commons.

Берутся только файлы со свободной лицензией (общественное достояние, CC0, CC BY, CC BY-SA).
Каждая запись сохраняется как audio/<композитор>-<номер>.mp3, а длительность, исполнитель и лицензия
записываются в src/data/recordings.js — сайт сам показывает их под фрагментом.

Запуск из корня проекта:
    python tools/fetch_audio.py           # скачать недостающие записи
    python tools/fetch_audio.py --force   # скачать всё заново

Нужен ffmpeg (переводит запись в mp3, который играет любой браузер, и ограничивает размер файла).
После скачивания скрипт сам пересобирает сайт (нужен Node.js), иначе запусти: npm run build
"""
import html, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.parse, urllib.request

UA = "FolioStudySite/1.0 (educational, non-commercial)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FREE = re.compile(r"^(public domain|pd|cc0|cc by)", re.I)
MAX_SECONDS = 600  # длиннее 10 минут — обрезаем: сайту нужен узнаваемый фрагмент, а не весь концерт

# фрагмент сайта -> файл на Wikimedia Commons (живое исполнение со свободной лицензией)
SOURCES = {
    "bach:0": {
        "file": "Kimiko Ishizaka - Bach - Well-Tempered Clavier, Book 1 - 01 Prelude No. 1 in C major, BWV 846.ogg",
        "performer": "Kimiko Ishizaka"
    },
    "bach:1": {
        "file": "Toccata and Fugue in D Minor (ISRC USUAN1100350).mp3",
        "performer": "Kevin MacLeod",
        "length": 200
    },
    "tchaikovsky:0": {
        "file": "Peter Ilyich Tchaikovsky- Swan Lake- Extract from Act 2.ogg",
        "performer": "Ballet Française Symphony Orchestra",
        "length": 240,
        "t": {
            "ru": "«Лебединое озеро» — фрагмент второго акта",
            "uk": "«Лебедине озеро» — фрагмент другої дії",
            "en": "Swan Lake — extract from Act 2"
        }
    },
    "beethoven:0": {
        "file": "For Elise (Für Elise) Beethoven JMC Han.ogg",
        "performer": "JMC Han"
    },
    "beethoven:1": {
        "file": "Ludwig van Beethoven - symphony no. 5 in c minor, op. 67 - i. allegro con brio.ogg",
        "performer": "",
        "t": {
            "ru": "Симфония № 5 — I. Allegro con brio",
            "uk": "Симфонія № 5 — I. Allegro con brio",
            "en": "Symphony No. 5 — I. Allegro con brio"
        }
    },
    "beethoven:2": {
        "file": "Ode to Joy - Concert Band - United States Air Force Band of the Rockies.mp3",
        "performer": "United States Air Force Band of the Rockies",
        "t": {
            "ru": "«Ода к радости» — духовой оркестр",
            "uk": "«Ода до радості» — духовий оркестр",
            "en": "“Ode to Joy” — concert band"
        }
    },
    "mozart:0": {
        "file": "Mozart K525 Serenade in G Major 1 - Allegro.ogg",
        "performer": "",
        "t": {
            "ru": "«Маленькая ночная серенада» — I. Allegro",
            "uk": "«Маленька нічна серенада» — I. Allegro",
            "en": "Eine kleine Nachtmusik — I. Allegro"
        }
    },
    "vivaldi:0": {
        "file": "Vivaldi - Four Seasons 1 Spring mvt 1 Allegro - John Harrison violin.oga",
        "performer": "John Harrison (violin)",
        "t": {
            "ru": "«Весна» — I. Allegro",
            "uk": "«Весна» — I. Allegro",
            "en": "“Spring” — I. Allegro"
        }
    },
    "grieg:0": {
        "file": "Grieg - Peer Gynt Suite No. 1, Op. 46 - IV. In the Hall of the Mountain King (Musopen Symphony).flac",
        "performer": "Musopen Symphony"
    },
    "rimsky:0": {
        "file": "Flight of the Bumblebee - Concert Band - United States Air Force Band of the Rockies.mp3",
        "performer": "United States Air Force Band of the Rockies"
    },
    "satie:0": {
        "file": "Erik Satie - gymnopedies - la 1 ere. lent et douloureux.ogg",
        "performer": "Robin Alciatore"
    },
    "leontovych:0": {
        "file": "Shchedryk's \"Carol of the Bells\" (1922).oga",
        "performer": {
            "ru": "Хор Александра Кошица, 1922",
            "uk": "Хор Олександра Кошиця, 1922",
            "en": "Oleksandr Koshyts Chorus, 1922"
        },
        "t": {
            "ru": "«Щедрик» — историческая запись 1922 года",
            "uk": "«Щедрик» — історичний запис 1922 року",
            "en": "Shchedryk — historic 1922 recording"
        }
    }
}


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read() if binary else r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            time.sleep(15 * (attempt + 1))


def info(title):
    q = urllib.parse.urlencode({"action": "query", "format": "json", "titles": "File:" + title,
                                "prop": "imageinfo|videoinfo", "iiprop": "url|extmetadata|size",
                                "viprop": "derivatives"})
    page = next(iter(json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"].values()))
    ii = (page.get("imageinfo") or [{}])[0]
    md = ii.get("extmetadata", {})
    clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", v or ""))).strip()[:80]
    derivs = (page.get("videoinfo") or [{}])[0].get("derivatives", [])
    mp3 = next((d["src"] for d in derivs if d.get("type", "").startswith("audio/mpeg")), None)
    return {"url": ii.get("url"), "mp3": mp3, "license": clean(md.get("LicenseShortName", {}).get("value")),
            "author": clean(md.get("Artist", {}).get("value"))}


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    return round(float(out.strip()), 2)


def main():
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        sys.exit("Нужен ffmpeg: https://ffmpeg.org/download.html (Windows: winget install ffmpeg, macOS: brew install ffmpeg)")
    force = "--force" in sys.argv
    out_js = os.path.join(ROOT, "src", "data", "recordings.js")
    known = {}
    try:
        txt = open(out_js, encoding="utf-8").read()
        known = json.loads(txt[txt.index("{"):txt.rindex("}") + 1])
    except Exception:  # noqa: BLE001
        pass
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    ok = failed = 0
    for key, src in SOURCES.items():
        name = key.replace(":", "-") + ".mp3"
        dest = os.path.join(ROOT, "audio", name)
        if key in known and os.path.exists(dest) and not force:
            print("есть      ", key)
            continue
        try:
            meta = info(src["file"])
            if not FREE.match(meta["license"]):
                print("несвободно", key, "—", meta["license"]); failed += 1; continue
            with tempfile.TemporaryDirectory() as tmp:
                raw = os.path.join(tmp, "in")
                open(raw, "wb").write(get(meta["mp3"] or meta["url"], binary=True))
                cmd = ["ffmpeg", "-v", "error", "-y", "-i", raw]
                if src.get("start"):
                    cmd += ["-ss", str(src["start"])]
                # одинаковая громкость у всех записей (EBU R128) и плавное затухание в конце
                length = src.get("length", MAX_SECONDS)
                cmd += ["-t", str(length), "-af", f"loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=out:st={max(0, length - 3)}:d=3" if src.get("length") else "loudnorm=I=-18:TP=-1.5:LRA=11",
                        "-ac", "2", "-ar", "44100", "-b:a", "128k", dest]
                subprocess.run(cmd, check=True)
            known[key] = {"src": "./audio/" + name, "dur": duration(dest), "performer": src.get("performer", ""),
                          "license": meta["license"], "file": src["file"]}
            if src.get("t"):
                known[key]["t"] = src["t"]
            print("скачано   ", key, known[key]["dur"], "с", "—", meta["license"])
            ok += 1
        except Exception as e:  # noqa: BLE001
            print("ошибка    ", key, e); failed += 1
        time.sleep(1)
    body = json.dumps(dict(sorted(known.items())), ensure_ascii=False, indent=1)
    open(out_js, "w", encoding="utf-8").write(
        "/* Настоящие записи для фрагментов (ключ \"композитор:номер\", как в TRACKS).\n"
        "   Файл создаёт tools/fetch_audio.py: он скачивает свободные записи с Wikimedia Commons\n"
        "   (общественное достояние, CC0, CC BY, CC BY-SA) в папку audio/ и записывает сюда длительность,\n"
        "   исполнителя и лицензию. Если записи нет или она не загрузилась, играет синтезатор по нотам. */\n"
        f"const RECORDINGS={body};\n")
    print(f"Записи: скачано {ok}, ошибок {failed}, всего {len(known)}.")
    try:
        subprocess.run(["node", os.path.join(ROOT, "tools", "build.mjs")], check=True)
    except Exception:  # noqa: BLE001
        print("Пересобери сайт: npm run build")


if __name__ == "__main__":
    main()
