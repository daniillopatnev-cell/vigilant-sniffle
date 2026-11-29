/* =====================================================================
   СБОРКА СТРАНИЦЫ МАСТЕРА ИЗ НАСТОЯЩИХ ИСТОЧНИКОВ: Wikidata + Википедия
   Один и тот же код работает на сервере (Cloudflare, server/worker.js — результат сохраняется
   в базе и дальше отдаётся всем мгновенно) и в браузере (GitHub Pages, локальный просмотр).
   В браузерную сборку файл попадает без слов export (их убирает tools/build.mjs).
   ===================================================================== */
const WB_SPARQL = "https://query.wikidata.org/sparql";
// профессии -> область сайта (для поиска по имени, когда область неизвестна)
const WB_OCC = { Q1028181: "art", Q11569986: "art", Q1281618: "art", Q483501: "art", Q36180: "lit", Q49757: "lit", Q6625963: "lit", Q214917: "lit", Q36834: "music" };
// область по профессиям: больше всего совпадений; при равенстве — живопись, музыка, литература
function wbDiscOf(occIds) {
  const n = { art: 0, music: 0, lit: 0 };
  for (const o of occIds) if (WB_OCC[o]) n[WB_OCC[o]]++;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best[1] ? best[0] : null;
}
const WB_TEXT = {
  ru: { born: (p, y) => `Место рождения — ${p}${y ? `, ${y}` : ""}.`, died: (p, y) => `Место смерти — ${p}${y ? `, ${y}` : ""}.`,
    teacher: "Учителя", student: "Ученики", influenced: "Повлияли на творчество", award: "Награды", edu: "Учёба", genre: "Жанры", instrument: "Инструменты", bc: "до н. э." },
  uk: { born: (p, y) => `Місце народження — ${p}${y ? `, ${y}` : ""}.`, died: (p, y) => `Місце смерті — ${p}${y ? `, ${y}` : ""}.`,
    teacher: "Учителі", student: "Учні", influenced: "Вплинули на творчість", award: "Нагороди", edu: "Навчання", genre: "Жанри", instrument: "Інструменти", bc: "до н. е." },
  en: { born: (p, y) => `Born in ${p}${y ? ` in ${y}` : ""}.`, died: (p, y) => `Died in ${p}${y ? ` in ${y}` : ""}.`,
    teacher: "Teachers", student: "Students", influenced: "Influenced by", award: "Awards", edu: "Education", genre: "Genres", instrument: "Instruments", bc: "BC" },
};

// временные сбои Wikimedia (429, 5xx) — повторяем дважды с паузой
async function wbJSON(fetchFn, url, ua) {
  for (let i = 0; ; i++) {
    const r = await fetchFn(url, { headers: { accept: "application/json", ...(ua ? { "user-agent": ua } : {}) } });
    if (r.ok) return r.json();
    if (i >= 2 || !(r.status === 429 || r.status >= 500)) throw new Error("HTTP " + r.status + " " + url.slice(0, 60));
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
}
function wbSparql(fetchFn, query, ua) {
  return wbJSON(fetchFn, WB_SPARQL + "?format=json&query=" + encodeURIComponent(query), ua).then((j) => j.results.bindings);
}
const wbQ = (v) => (v || "").split("/").pop();
const wbIsQ = (s) => /^Q\d+$/.test(s || "");
function wbYear(iso, lang) {
  if (!iso) return "";
  const m = String(iso).match(/^([+-]?)0*(\d+)-/);
  if (!m) return "";
  return m[1] === "-" ? `${m[2]} ${WB_TEXT[lang].bc}` : m[2];
}

/* Найти человека по имени: поиск Wikidata + проверка, что это художник, писатель или композитор */
export async function wbResolve({ name, lang = "en", fetchFn = fetch, ua }) {
  const s = await wbJSON(fetchFn, `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&type=item&limit=12&language=${lang}&uselang=${lang}&search=${encodeURIComponent(name)}`, ua);
  const ids = (s.search || []).map((x) => x.id).filter(wbIsQ);
  if (!ids.length) return null;
  const rows = await wbSparql(fetchFn, `SELECT ?p ?occ ?sl WHERE { VALUES ?p { ${ids.map((i) => "wd:" + i).join(" ")} }
    ?p wdt:P31 wd:Q5; wikibase:sitelinks ?sl. OPTIONAL { ?p wdt:P106 ?occ } }`, ua);
  const best = {};
  for (const r of rows) {
    const q = wbQ(r.p.value);
    (best[q] = best[q] || { q, sl: +r.sl.value, occ: [] }).occ.push(wbQ(r.occ?.value));
  }
  for (const b of Object.values(best)) { b.d = wbDiscOf(b.occ); delete b.occ }
  // первый в выдаче поиска с творческой профессией; иначе самый известный человек
  const ranked = ids.map((i) => best[i]).filter(Boolean);
  return ranked.find((x) => x.d) || ranked.sort((a, b) => b.sl - a.sl)[0] || null;
}

// какую подпись брать, если на нужном языке её нет: mul — общая подпись Wikidata (обычно имя в оригинале)
const WB_CHAIN = { ru: ["ru", "mul", "en", "uk"], uk: ["uk", "mul", "en", "ru"], en: ["en", "mul", "ru", "uk"] };
const WB_ALL = ["ru", "uk", "en"];
const wbPick = (r, prefix, lang) => { for (const l of WB_CHAIN[lang]) { const v = r[prefix + l]?.value; if (v && !wbIsQ(v)) return v } return "" };
const wbLabelVars = (v, withDesc) => ["ru", "uk", "en", "mul"].map((l) => `OPTIONAL { ${v} rdfs:label ?l_${l} FILTER(lang(?l_${l}) = "${l}") }`).join("\n")
  + (withDesc ? "\n" + WB_ALL.map((l) => `OPTIONAL { ${v} schema:description ?d_${l} FILTER(lang(?d_${l}) = "${l}") }`).join("\n") : "");
const wbCap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");

/* Собрать страницу мастера q на одном языке. null — о человеке ничего нет; ошибка — источник временно не ответил */
export async function wbBuild({ q, lang = "en", disc, fetchFn = fetch, ua }) {
  const all = await wbBuildAll({ q, langs: [lang], disc, fetchFn, ua });
  if (all === null) return null;
  if (!all.pages[lang]) throw all.errors[lang] || new Error("build failed");
  return all.pages[lang];
}

/* Собрать страницу сразу на нескольких языках: два запроса к Wikidata на все языки + статьи Википедии.
   Возвращает { pages: {ru,uk,en}, errors } (языки, где статья не загрузилась, — в errors) или null */
// абзацы текста статьи: заголовки разделов («== Детство ==») и короткие строки пропускаем
export function wbParas(extract) {
  return wbCleanBio(String(extract || "").split(/\n+/).map((s) => s.trim()).filter((s) => s.length > 40 && !/^=+.*=+$/.test(s)));
}

/* Чистка текста статьи от «энциклопедических» вставок: знаки ударения, сноски [1], транскрипция,
   оригинальное написание имени (італ. Leonardo da Vinci) и скобки с датами и местами рождения и смерти
   в начале статьи — «(Київ, 1994 — Львів, 2090)». Годы жизни и так показаны на странице. */
const WB_LANGABBR = /(^|[\s(;,])(англ|італ|итал|фр|франц|нім|нем|ісп|исп|порт|лат|грец|греч|давньогрец|древнегреч|яп|кит|пол|польс|чес|чеш|нідерл|нидерл|гол|рос|рус|укр|івр|ивр|араб|перс|кор|дат|швед|норв|фін|фин|угор|венг|рум|серб|хорв|болг|тур|гр|ідиш|идиш|санскр|ірл|ирл|шотл|валл|ест|эст|литов|латис|латыш|біл|бел|груз|вірм|арм|азерб|кат|галис|словен|словац|ісл|исл|чорног)\.(\s|$)/i;
const WB_ENLANG = /\b(Italian|French|German|Spanish|Japanese|Chinese|Dutch|Russian|Ukrainian|Polish|Latin|Greek|Portuguese|Czech|Hungarian|Norwegian|Swedish|Danish|Finnish|Hebrew|Yiddish|Arabic|Persian|Korean|Catalan|Romanian|Serbian|Croatian|Turkish|Georgian|Armenian|Belarusian|Lithuanian|Latvian|Estonian|Slovak|Slovene|Irish|Welsh|Icelandic|born|née|né|pronounced|lit\.)\b/;
function wbTrimParens(s, early) {
  let out = "", depth = 0, start = -1;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(") { if (depth === 0) start = i; depth++; continue; }
    if (ch === ")" && depth > 0) {
      depth--;
      if (depth === 0) {
        const inner = s.slice(start + 1, i);
        const drop = !inner.trim() || /[\[\]/ˈ]|МФА|IPA|listen|слушать|слухати/.test(inner) || WB_LANGABBR.test(inner) || WB_ENLANG.test(inner)
          || (early(start) && (/\d{3,4}|;/.test(inner) || /\b(нар|род|р)\.\s/.test(inner)));
        if (!drop) out += s.slice(start, i + 1);
        start = -1;
      }
      continue;
    }
    if (depth === 0) out += ch;
  }
  if (depth > 0) out += s.slice(start);              // незакрытая скобка — оставляем как есть
  return out;
}
export function wbClean(text, first) {
  let s = String(text || "").normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC");
  s = s.replace(/\[\d+\]|\[[a-zа-яіїє ]{1,20}\]/gi, "").replace(/\(\d{8}\)/g, "").replace(/[\u2063\u200b]/g, "");
  // в первом абзаце даты и места в скобках убираем только в начале — до определения «— художник…»
  s = wbTrimParens(s, (pos) => first && pos < 260);
  return s.replace(/\s+([,.;:!?])/g, "$1").replace(/\(\s*\)/g, "").replace(/[ \t]{2,}/g, " ").replace(/^\s*[,;—–-]\s*/, "").trim();
}
export function wbCleanBio(paras) {
  return (paras || []).map((p, k) => wbClean(p, k === 0)).filter((p) => p.length > 20);
}

// article(l, title) — необязательный источник текста статьи (для массовой сборки, где статьи скачаны заранее пачками)
export async function wbBuildAll({ q, langs = WB_ALL, disc, fetchFn = fetch, ua, article: articleFn }) {
  if (!wbIsQ(q) || !langs.every((l) => WB_TEXT[l])) throw new Error("bad args");
  const person = `SELECT ?k ?v ?sl ?d ?title ?site ?l_ru ?l_uk ?l_en ?l_mul ?d_ru ?d_uk ?d_en WHERE {
    {
      { BIND("self" AS ?k) BIND(wd:${q} AS ?v) }
      UNION { VALUES (?k ?prop) { ("birthPlace" wdt:P19) ("deathPlace" wdt:P20) ("country" wdt:P27) ("movement" wdt:P135)
          ("teacher" wdt:P1066) ("student" wdt:P802) ("influenced" wdt:P737) ("award" wdt:P166) ("edu" wdt:P69)
          ("genre" wdt:P136) ("instrument" wdt:P1303) ("occ" wdt:P106) } wd:${q} ?prop ?v. }
      OPTIONAL { ?v wikibase:sitelinks ?sl }
      ${wbLabelVars("?v", true)}
    }
    UNION { BIND("image" AS ?k) wd:${q} wdt:P18 ?v }
    UNION { BIND("born" AS ?k) wd:${q} wdt:P569 ?d }
    UNION { BIND("died" AS ?k) wd:${q} wdt:P570 ?d }
    UNION { BIND("article" AS ?k) ?art schema:about wd:${q}; schema:isPartOf ?site; schema:name ?title.
            FILTER(?site IN (<https://ru.wikipedia.org/>, <https://uk.wikipedia.org/>, <https://en.wikipedia.org/>)) }
  }`;
  const WB_NOT_WORKS = "wd:Q11424 wd:Q24869 wd:Q202866 wd:Q7889 wd:Q5398426 wd:Q506240 wd:Q21191270 wd:Q24862 wd:Q17517379 wd:Q226730 wd:Q1261214 wd:Q29168811 wd:Q93204 wd:Q63952888 wd:Q2431196 wd:Q15416 wd:Q20650540 wd:Q1107 wd:Q1257444 wd:Q95074 wd:Q15632617 wd:Q15773347 wd:Q3658341 wd:Q15711870 wd:Q1114461";
  // сначала 30 самых известных произведений, потом их подписи, картинки и даты (так запрос быстрый даже у Пикассо)
  const works = `SELECT ?w ?sl ?img ?d ?l_ru ?l_uk ?l_en ?l_mul ?d_ru ?d_uk ?d_en WHERE {
    { SELECT DISTINCT ?w ?sl WHERE {
        { ?w wdt:P170 wd:${q} } UNION { ?w wdt:P50 wd:${q} } UNION { ?w wdt:P86 wd:${q} } UNION { wd:${q} wdt:P800 ?w }
        MINUS { ?w wdt:P31 wd:Q3331189 }
        # фильмы, сериалы, игры и аниме, где использована музыка или сюжет мастера, — не его произведения
        MINUS { ?w wdt:P31 ?nw. VALUES ?nw { ${WB_NOT_WORKS} } }
        ?w wikibase:sitelinks ?sl.
      } ORDER BY DESC(?sl) LIMIT 30 }
    OPTIONAL { ?w wdt:P18 ?img }
    OPTIONAL { ?w wdt:P571|wdt:P577|wdt:P1191 ?d }
    ${wbLabelVars("?w", true)}
  }`;
  const [pr, wr] = await Promise.all([wbSparql(fetchFn, person, ua), wbSparql(fetchFn, works, ua)]);
  if (!pr.length) return null;

  // --- человек (данные общие для всех языков)
  const by = {}, titles = {};
  let self = null, born = "", died = "", image = "";
  for (const r of pr) {
    const k = r.k.value;
    if (k === "self") self = r;
    else if (k === "born") born = born || r.d?.value;
    else if (k === "died") died = died || r.d?.value;
    else if (k === "image") image = image || decodeURIComponent(wbQ(r.v.value));
    else if (k === "article") titles[r.site.value.match(/\/\/(\w+)\./)[1]] = r.title.value;
    else {
      const q2 = wbQ(r.v.value);
      if (!(by[k] = by[k] || []).some((x) => x.q === q2)) by[k].push({ q: q2, r, sl: +(r.sl?.value || 0) });
    }
  }
  if (!self || !wbPick(self, "l_", "en")) return null;
  for (const k in by) by[k].sort((a, b) => b.sl - a.sl);
  if (!disc) disc = wbDiscOf((by.occ || []).map((x) => x.q)) || "art";

  // --- произведения: самые известные, показываем по годам
  const seen = new Map();
  for (const r of wr) {
    const id = wbQ(r.w.value), cur = seen.get(id), d = r.d?.value || "";
    if (!cur) seen.set(id, { r, sl: +r.sl.value, d, img: r.img ? decodeURIComponent(wbQ(r.img.value)) : "" });
    else if (d && (!cur.d || wbYearNum(d) < wbYearNum(cur.d))) cur.d = d;
  }
  const best = [...seen.values()].sort((a, b) => b.sl - a.sl);

  // --- статьи Википедии (каждая загружается один раз, даже если нужна нескольким языкам)
  const extracts = {};
  const fromWiki = async (l, title) => {
    const get = async (extra) => {
      const j = await wbJSON(fetchFn, `https://${l}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts${extra}&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`, ua);
      return wbParas(Object.values(j.query?.pages || {})[0]?.extract);
    };
    let paras = await get("&exintro=1");
    // вступление совсем короткое — берём первые 10 предложений всей статьи
    if (paras.join(" ").length < 700) { const more = await get("&exsentences=10").catch(() => []); if (more.join(" ").length > paras.join(" ").length) paras = more }
    return paras;
  };
  const article = (l) => extracts[l] = extracts[l] || (async () => {
    const paras = await (articleFn || fromWiki)(l, titles[l]);
    let total = 0;
    return paras.filter((s) => (total += s.length) < 2600 || total === s.length).slice(0, 5);
  })();

  const pages = {}, errors = {};
  await Promise.all(langs.map(async (lang) => {
    try { pages[lang] = await wbPage(lang) } catch (e) { errors[lang] = e }
  }));
  return { pages, errors, disc };

  async function wbPage(lang) {
    const T = WB_TEXT[lang];
    const label = (x) => wbPick(x.r, "l_", lang);
    const top = (k, n) => (by[k] || []).map(label).filter(Boolean).slice(0, n);
    // биография: статья на своём языке, иначе английская. Если нужная статья не загрузилась из-за сбоя,
    // не подменяем её другой — язык попадёт в errors и соберётся в следующий раз
    let bio = [], wiki = null;
    const main = titles[lang] ? lang : titles.en ? "en" : null;
    for (const l of [...new Set([main, ...WB_CHAIN[lang].filter((x) => x !== "mul")])]) {
      if (!l || !titles[l]) continue;
      try {
        const paras = await article(l);
        if (paras.length) { bio = paras; wiki = { url: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(titles[l].replace(/ /g, "_"))}`, lang: l }; break }
      } catch (e) { if (l === main) throw e }
    }
    const desc = wbPick(self, "d_", lang);
    if (!bio.length && desc) bio = [wbCap(desc) + "."];

    const ws = best.map((w) => ({ t: label(w), n: wbCap(wbPick(w.r, "d_", lang)), y: wbYear(w.d, lang), img: disc === "art" ? w.img : "" }))
      .filter((w) => w.t).slice(0, 12);
    const cover = ws[0];
    const workList = ws.slice().sort((a, b) => (parseInt(a.y) || 9999) - (parseInt(b.y) || 9999));

    const facts = [];
    const place = (k) => top(k, 1)[0];
    if (place("birthPlace")) facts.push(T.born(place("birthPlace"), wbYear(born, lang)));
    if (place("deathPlace")) facts.push(T.died(place("deathPlace"), wbYear(died, lang)));
    for (const [k, n] of [["teacher", 4], ["student", 4], ["influenced", 4], ["award", 3], ["edu", 2], ["genre", 4], ["instrument", 3]]) {
      const list = top(k, n);
      if (list.length) facts.push(`${T[k]}: ${list.join(", ")}.`);
    }
    const by0 = wbYear(born, lang), dy0 = wbYear(died, lang), mov = (by.movement || [])[0];
    return {
      q, lang, disc,
      name: wbPick(self, "l_", lang), enName: wbPick(self, "l_", "en"), desc,
      years: by0 || dy0 ? `${by0}–${dy0}` : "",
      country: top("country", 1)[0] || "",
      movement: mov ? label(mov) : "", movementEn: mov ? wbPick(mov.r, "l_", "en") : "",
      bio, works: workList, facts: facts.slice(0, 6),
      image, coverT: cover?.t || "", coverY: cover?.y || "",
      wiki, source: "wikidata", built: Date.now(),
    };
  }
}
function wbYearNum(iso) {
  const m = String(iso || "").match(/^([+-]?)0*(\d+)-/);
  return m ? (m[1] === "-" ? -m[2] : +m[2]) : 99999;
}
