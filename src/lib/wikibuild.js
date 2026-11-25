/* =====================================================================
   СБОРКА СТРАНИЦЫ МАСТЕРА ИЗ НАСТОЯЩИХ ИСТОЧНИКОВ: Wikidata + Википедия
   Один и тот же код работает на сервере (Cloudflare, server/worker.js — результат сохраняется
   в базе и дальше отдаётся всем мгновенно) и в браузере (GitHub Pages, локальный просмотр).
   В браузерную сборку файл попадает без слов export (их убирает tools/build.mjs).
   ===================================================================== */
const WB_SPARQL = "https://query.wikidata.org/sparql";
const WB_LANGS = { ru: "ru,uk,en", uk: "uk,ru,en", en: "en,ru,uk" };
// профессии -> область сайта (для поиска по имени, когда область неизвестна)
const WB_OCC = { Q1028181: "art", Q11569986: "art", Q1281618: "art", Q483501: "art", Q36180: "lit", Q49757: "lit", Q6625963: "lit", Q214917: "lit", Q36834: "music" };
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
    const q = wbQ(r.p.value), d = WB_OCC[wbQ(r.occ?.value)];
    best[q] = best[q] || { q, sl: +r.sl.value, d: null };
    if (d && !best[q].d) best[q].d = d;
  }
  // первый в выдаче поиска с творческой профессией; иначе самый известный человек
  const ranked = ids.map((i) => best[i]).filter(Boolean);
  return ranked.find((x) => x.d) || ranked.sort((a, b) => b.sl - a.sl)[0] || null;
}

/* Собрать страницу мастера q на языке lang. Возвращает данные или null, если о человеке ничего нет */
export async function wbBuild({ q, lang = "en", disc, fetchFn = fetch, ua }) {
  if (!wbIsQ(q) || !WB_TEXT[lang]) throw new Error("bad args");
  const L = WB_LANGS[lang], T = WB_TEXT[lang];
  const person = `SELECT ?k ?v ?vLabel ?vDescription ?vEn ?sl ?d ?title ?site WHERE {
    {
      { BIND("self" AS ?k) BIND(wd:${q} AS ?v) }
      UNION { VALUES (?k ?prop) { ("birthPlace" wdt:P19) ("deathPlace" wdt:P20) ("country" wdt:P27) ("movement" wdt:P135)
          ("teacher" wdt:P1066) ("student" wdt:P802) ("influenced" wdt:P737) ("award" wdt:P166) ("edu" wdt:P69)
          ("genre" wdt:P136) ("instrument" wdt:P1303) ("occ" wdt:P106) } wd:${q} ?prop ?v. }
      OPTIONAL { ?v wikibase:sitelinks ?sl }
      OPTIONAL { ?v rdfs:label ?vEn FILTER(lang(?vEn) = "en") }
    }
    UNION { BIND("image" AS ?k) wd:${q} wdt:P18 ?v }
    UNION { BIND("born" AS ?k) wd:${q} wdt:P569 ?d }
    UNION { BIND("died" AS ?k) wd:${q} wdt:P570 ?d }
    UNION { BIND("article" AS ?k) ?art schema:about wd:${q}; schema:isPartOf ?site; schema:name ?title.
            FILTER(?site IN (<https://ru.wikipedia.org/>, <https://uk.wikipedia.org/>, <https://en.wikipedia.org/>)) }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${L}". }
  }`;
  const works = `SELECT ?w ?wLabel ?wDescription ?sl ?img ?d WHERE {
    { ?w wdt:P170 wd:${q} } UNION { ?w wdt:P50 wd:${q} } UNION { ?w wdt:P86 wd:${q} } UNION { wd:${q} wdt:P800 ?w }
    MINUS { ?w wdt:P31 wd:Q3331189 }
    ?w wikibase:sitelinks ?sl.
    OPTIONAL { ?w wdt:P18 ?img }
    OPTIONAL { ?w wdt:P571|wdt:P577|wdt:P1191 ?d }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${L}". }
  } ORDER BY DESC(?sl) LIMIT 80`;
  const [pr, wr] = await Promise.all([wbSparql(fetchFn, person, ua), wbSparql(fetchFn, works, ua).catch(() => [])]);
  if (!pr.length) return null;

  // --- человек
  const by = {}, add = (k, x) => (by[k] = by[k] || []).push(x);
  let self = null, born = "", died = "", image = "";
  const titles = {};
  for (const r of pr) {
    const k = r.k.value;
    if (k === "self") self = { name: r.vLabel?.value, desc: r.vDescription?.value || "", en: r.vEn?.value || "" };
    else if (k === "born") born = born || r.d?.value;
    else if (k === "died") died = died || r.d?.value;
    else if (k === "image") image = image || decodeURIComponent(wbQ(r.v.value));
    else if (k === "article") titles[r.site.value.match(/\/\/(\w+)\./)[1]] = r.title.value;
    else if (r.vLabel && !wbIsQ(r.vLabel.value)) {
      const q2 = wbQ(r.v.value);
      if (!(by[k] || []).some((x) => x.q === q2)) add(k, { q: q2, label: r.vLabel.value, en: r.vEn?.value || "", sl: +(r.sl?.value || 0) });
    }
  }
  if (!self?.name || wbIsQ(self.name)) return null;
  for (const k in by) by[k].sort((a, b) => b.sl - a.sl);
  const top = (k, n) => (by[k] || []).slice(0, n).map((x) => x.label);
  if (!disc) disc = (by.occ || []).map((x) => WB_OCC[x.q]).find(Boolean) || "art";

  // --- биография из Википедии: на своём языке, иначе по-английски
  let bio = [], wiki = null;
  // статья на своём языке (или английская, если своей нет) не загрузилась из-за сбоя — не подменяем её другой:
  // страница не сохранится в базе, и через минуту можно попробовать снова
  const main = titles[lang] ? lang : titles.en ? "en" : null;
  for (const l of [...new Set([lang, "en", ...Object.keys(titles)])]) {
    const title = titles[l];
    if (!title) continue;
    try {
      const get = async (intro) => {
        const j = await wbJSON(fetchFn, `https://${l}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts${intro ? "&exintro=1" : ""}&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`, ua);
        const ex = Object.values(j.query?.pages || {})[0]?.extract || "";
        // абзацы текста; заголовки разделов («== Детство ==») и короткие строки пропускаем
        return ex.split(/\n+/).map((s) => s.trim()).filter((s) => s.length > 40 && !/^=+.*=+$/.test(s));
      };
      let paras = await get(true);
      // вступление совсем короткое — берём начало всей статьи
      if (paras.join(" ").length < 700) { const full = await get(false).catch(() => []); if (full.join(" ").length > paras.join(" ").length) paras = full }
      if (paras.length) {
        let total = 0;
        bio = paras.filter((s) => (total += s.length) < 2600 || total === s.length).slice(0, 5);
        wiki = { url: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`, lang: l };
        break;
      }
    } catch (e) {
      if (l === main) throw e;
    }
  }
  if (!bio.length && self.desc) bio = [self.desc[0].toUpperCase() + self.desc.slice(1) + "."];

  // --- произведения: самые известные (по числу статей в Википедиях), показываем по годам
  const seen = new Map();
  for (const r of wr) {
    const id = wbQ(r.w.value), label = r.wLabel?.value;
    if (!label || wbIsQ(label)) continue;
    const y = wbYear(r.d?.value, lang);
    const cur = seen.get(id);
    if (!cur) seen.set(id, { id, t: label, n: r.wDescription?.value || "", sl: +r.sl.value, y, img: r.img ? decodeURIComponent(wbQ(r.img.value)) : "" });
    else if (y && (!cur.y || +y < +cur.y)) cur.y = y;
  }
  const best = [...seen.values()].sort((a, b) => b.sl - a.sl).slice(0, 12);
  const cover = best[0];
  const workList = best.slice().sort((a, b) => (+a.y || 9999) - (+b.y || 9999))
    .map((w) => ({ y: w.y, t: w.t, n: w.n ? w.n[0].toUpperCase() + w.n.slice(1) : "", img: disc === "art" ? w.img : "" }));

  // --- факты из Wikidata
  const facts = [];
  const place = (k) => (by[k] || [])[0]?.label;
  if (place("birthPlace")) facts.push(T.born(place("birthPlace"), wbYear(born, lang)));
  if (place("deathPlace")) facts.push(T.died(place("deathPlace"), wbYear(died, lang)));
  for (const [k, n] of [["teacher", 4], ["student", 4], ["influenced", 4], ["award", 3], ["edu", 2], ["genre", 4], ["instrument", 3]]) {
    const list = top(k, n);
    if (list.length) facts.push(`${T[k]}: ${list.join(", ")}.`);
  }

  const by0 = wbYear(born, lang), dy0 = wbYear(died, lang);
  const mov = (by.movement || [])[0];
  return {
    q, lang, disc,
    name: self.name, enName: self.en || self.name, desc: self.desc,
    years: by0 || dy0 ? `${by0}–${dy0}` : "",
    country: (by.country || [])[0]?.label || "",
    movement: mov?.label || "", movementEn: mov?.en || "",
    bio, works: workList, facts: facts.slice(0, 6),
    image, coverT: cover?.t || "", coverY: cover?.y || "",
    wiki, source: "wikidata", built: Date.now(),
  };
}
