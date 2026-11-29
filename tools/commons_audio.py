"""Общие правила для записей с Wikimedia Commons (tools/fetch_music.py, tools/fetch_work_music.py).

Запись годится, если: свободная лицензия (PD, CC0, CC BY, CC BY-SA), длительность в пределах, это звук,
и файл лежит в музыкальных категориях Commons (музыка, сонаты, оркестры, фортепиано…), а не в аудиокнигах,
озвучке Википедии, интервью или произношении слов.
"""
import html, json, re, time, unicodedata, urllib.parse, urllib.request

UA = {"user-agent": "FolioStudySite/1.0 (https://folio.folioatlas.workers.dev; educational, non-commercial)"}
OK_LIC = re.compile(r"^(public domain|pd|cc0|cc[- ]by)", re.I)
BAD_NAME = re.compile(r"midi|\.mid\b|pronunciation|spoken|speech|interview|ringtone|lecture|podcast|audiobook|librivox|karaoke|"
                      r"\btest\b|wikipedia|^[a-z]{2,3}(-[a-z]{2,4})?-[^ ]", re.I)
MUSIC_CAT = re.compile(r"music|musique|musik|song|lied|chanson|sonata|symphon|concert|opera|oper\b|aria|piano|organ|orgel|"
                       r"violin|cello|guitar|flute|harpsichord|orchestra|choir|choral|chorus|quartet|quintet|trio|"
                       r"compositions|works by|recordings|musopen|cylinder|phonograph|gramophone|78 rpm|waltz|mass|requiem|"
                       r"cantata|motet|hymn|anthem|march|overture|prelude|fugue|etude|nocturne|mazurka|polonaise|dance|ballet|"
                       r"composers|performances|audio files of", re.I)
NOT_MUSIC = re.compile(r"spoken|pronunciation|librivox|audiobook|speech|interview|lecture|poetry read|wikipedia|"
                       r"bird|animal|sound effect|field recording|lingua libre|voice of", re.I)
MUSIC_WORD = re.compile(r"sonat|symphon|sinfon|concert|op\.|opus|prelud|fugu|waltz|valse|walzer|mass|missa|requiem|aria|"
                        r"quartet|quintet|trio|[eé]tude|nocturn|suite|march|overture|ouverture|variation|rhapsod|toccata|"
                        r"fantas|scherzo|minuet|menuet|polonaise|mazurka|ballade|impromptu|serenad|song|lied|chanson|cantata|"
                        r"motet|psalm|hymn|dance|danse|tanz|allegro|adagio|andante|largo|presto|moderato|movement|"
                        r"\bno\.|\bbwv|\bkv|\bk\.\s?\d|\bhob|\bd\.\s?\d|\bop\b", re.I)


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


def audio_info(titles):
    """адрес (mp3-версия, если есть), длительность, лицензия, исполнитель, название и категории файлов"""
    out = {}
    for i in range(0, len(titles), 25):
        d = commons(action="query", titles="|".join(titles[i:i + 25]), prop="videoinfo|categories", clshow="!hidden", cllimit="max",
                    viprop="url|size|mime|extmetadata|derivatives", viextmetadatafilter="LicenseShortName|Artist|ObjectName")
        for pg in (d or {}).get("query", {}).get("pages", []):
            vi = (pg.get("videoinfo") or [{}])[0]
            if not vi: continue
            md = vi.get("extmetadata", {})
            mp3 = next((x["src"] for x in vi.get("derivatives", []) if "mp3" in (x.get("type") or "") or x.get("src", "").endswith(".mp3")), None)
            out[pg["title"]] = {"src": mp3 or vi.get("url"), "mime": vi.get("mime", ""), "d": float(vi.get("duration") or 0),
                                "lic": plain(md.get("LicenseShortName", {}).get("value"), 40), "by": plain(md.get("Artist", {}).get("value"), 70),
                                "name": plain(md.get("ObjectName", {}).get("value"), 160),
                                "cats": [c["title"][9:] for c in pg.get("categories", [])]}
        time.sleep(0.5)
    return out


def good(title, x, dmin=30, dmax=1800, need_cat=True):
    """годится ли запись: лицензия, длительность, звук, музыкальные категории (need_cat=False — для файлов,
    которые сама Wikidata указала как запись произведения)"""
    if not x or not x["src"] or not x["mime"].startswith(("audio/", "application/ogg", "video/webm")): return False
    if not OK_LIC.search(x["lic"] or "") or not (dmin <= x["d"] <= dmax): return False
    name = title[5:] if title.startswith("File:") else title
    if BAD_NAME.search(name) or BAD_NAME.search(x["name"] or ""): return False
    cats = " | ".join(x["cats"])
    if NOT_MUSIC.search(cats): return False
    return bool(MUSIC_CAT.search(cats)) or not need_cat


KNOWN = set()          # фамилии всех композиторов базы (заполняют сборщики)
NAMES = {}             # фамилия -> полные имена композиторов с этой фамилией, самый известный первым (set_names)
COMMON_WORDS = set("young brown white black green gray grey field bell rose hill wood day may king price page glass love "
                   "little long short rich strong hope joy son best new old cook baker taylor smith miller carpenter mason "
                   "walker hunter fisher porter cole lane bush moon star sun".split())


def toks(s):
    """слова без диакритики: Nørgård → norgard, Dvořák → dvorak"""
    s = (s or "").lower().replace("ø", "o").replace("æ", "ae").replace("œ", "oe").replace("ß", "ss").replace("ł", "l").replace("đ", "d")
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))
    return re.findall(r"[a-z]+|\d+", s)


def set_names(full_names):
    """full_names — английские имена композиторов в порядке известности"""
    NAMES.clear()
    for n in full_names:
        t = toks(n)
        if t: NAMES.setdefault(t[-1], []).append(n)


def is_by(text, name):
    """запись про этого композитора? фамилия есть; у однофамильцев — их имя; фамилия-слово — с именем"""
    words, mine = set(toks(text)), toks(name)
    if not mine or mine[-1] not in words: return False
    sur, given = mine[-1], set(mine[:-1]) - {"von", "van", "de", "der", "di", "da", "le", "la"}
    gl = [w for w in mine[:-1] if w not in {"von", "van", "de", "der", "di", "da", "le", "la"}]
    if len(gl) >= 2: given |= {"".join(w[0] for w in gl)}        # инициалы: CPE, JS, WF
    others = [o for o in NAMES.get(sur, []) if o != name]
    if others:
        theirs = set().union(*(set(toks(o)[:-1]) for o in others)) - given
        if words & theirs: return False                      # в записи имя другого композитора с той же фамилией
        if NAMES[sur][0] != name and not (words & (given - set().union(*(set(toks(o)[:-1]) for o in others)))): return False
    if (sur in COMMON_WORDS or len(sur) <= 3) and not (words & given): return False
    return True


def other_composer(file, surname):
    """файл начинается с фамилии другого композитора («Buxtehude -- Variations on an Aria by Lully») — не его сочинение"""
    name = file[5:] if file.startswith("File:") else file
    first = re.split(r"\s+-{1,2}\s+|\s+–\s+|;|,", name)[0].strip().lower()
    if not surname or surname in first: return False
    words = re.findall(r"[\w'’]+", first)
    return bool(words) and len(words) <= 4 and any(w in KNOWN for w in words)


def clean_title(raw, names):
    """название записи из имени файла: без композитора, годов жизни, расширения и служебных пометок"""
    t = re.sub(r"\.(ogg|oga|opus|mp3|flac|wav|webm)$", "", raw, flags=re.I).replace("_", " ")
    t = re.sub(r"\s+", " ", t).strip()
    names = [n for n in names if n]
    sur = {n.split()[-1].lower() for n in names}
    segs = [s.strip() for s in re.split(r"\s+[-–—]+\s+|\s*--\s*|;\s+", t) if s.strip()]
    keep = []
    for s in segs:
        s2 = re.sub(r"\(\s*(ca\.?\s*)?\d{3,4}\s*[-–]\s*\d{3,4}\s*\)", "", s).strip(" ,.")   # (1656-1728)
        low = s2.lower()
        if not s2 or re.fullmatch(r"pdp-\w+", low) or low in sur or any(low == n.lower() for n in names): continue
        for n in sorted(names + list(sur), key=len, reverse=True):        # «Chopin Nocturne» → «Nocturne»
            s2 = re.sub(r"(?i)^" + re.escape(n) + r"(?:'s)?\s*[,:.]?\s+", "", s2)
            s2 = re.sub(r"(?i),?\s+(?:by\s+)?" + re.escape(n) + r"$", "", s2)
        if s2: keep.append(s2)
    # с первого «музыкального» куска до конца: «Symphony No. 5 - I. Allegro»
    first = next((i for i, s in enumerate(keep) if MUSIC_WORD.search(s)), None)
    if first is not None: keep = keep[first:first + 2]
    title = " — ".join(keep[:2]) if keep else t
    title = re.sub(r"\s{2,}", " ", title).strip(" -–—,.")
    return (title[:1].upper() + title[1:])[:110]
