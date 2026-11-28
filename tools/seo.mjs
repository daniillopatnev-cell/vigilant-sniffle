#!/usr/bin/env node
/* Страницы для поисковиков (Google и др.): у каждого мастера — своя страница с текстом на каждом языке.
   Само приложение Folio строит содержимое скриптом, а поисковику нужен готовый HTML, поэтому:
     /<язык>/                 каталог: самые известные мастера по областям
     /<язык>/<область>/       все мастера области по алфавиту (art, lit, music)
     /<язык>/m/<имя>/         страница мастера: биография, работы, факты, похожие мастера, кнопка «Изучать в Folio»
     /sitemap.xml, /robots.txt
   Данные: data/pages (собранные из Wikidata и Википедии), стартовая подборка из src/data.
   Вызывается из tools/site.mjs; адрес сайта — SITE_URL в wrangler.toml (или переменная окружения SITE_URL). */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { studyFallback } from "../src/lib/study.js";

const LANGS = ["ru", "uk", "en"];
const DISCS = ["art", "lit", "music"];
const L = {
  ru: { tagline: "культурный атлас", locale: "ru_RU", disc: { art: "Живопись", lit: "Литература", music: "Музыка" }, who: { art: "художники", lit: "писатели", music: "композиторы" },
    title: (n) => `${n} — биография, произведения, факты`, bio: "Биография", works: { art: "Главные работы", lit: "Главные произведения", music: "Главные сочинения" },
    facts: "Факты", related: (g) => `Ещё в направлении «${g}»`, relatedDisc: (d) => `Ещё: ${d.toLowerCase()}`, cta: "Изучать в Folio →",
    ctaSub: "Добавь мастера в свою коллекцию: заметки, прогресс, галерея, вопросы ИИ.", catalog: "Каталог мастеров",
    src: "Источники: биография — Википедия (CC BY-SA 4.0), произведения и факты — Wikidata (CC0), изображения — Wikimedia Commons.",
    stLife: "Жизнь в нескольких датах", stLook: { art: "Как узнать его картины", lit: "Перед тем как читать", music: "Как слушать" }, stRem: "Запомни",
    stSrc: "Конспект Folio по материалам Википедии и Wikidata", stFull: "Полная биография в Википедии", stCta: "Подробный конспект — в Folio",
    article: "Статья в Википедии", portrait: "Портрет", app: "Открыть Folio", all: (d) => `Все ${d} по алфавиту`, more: "все →",
    hubTitle: "Каталог мастеров: художники, писатели и композиторы", hubH1: "Каталог мастеров",
    hubIntro: (n) => `Folio — личный атлас мастеров: изучай по одному художнику, писателю или композитору за раз. Здесь собраны страницы ${n.toLocaleString("ru")} мастеров — с биографией, главными работами и фактами из Википедии и Wikidata.`,
    discTitle: (d, n) => `${d}: ${n} мастеров — биографии и работы`, foot: "Folio — личный атлас мастеров. Учись по одному мастеру за раз.", langName: "Русский" },
  uk: { tagline: "культурний атлас", locale: "uk_UA", disc: { art: "Живопис", lit: "Література", music: "Музика" }, who: { art: "художники", lit: "письменники", music: "композитори" },
    title: (n) => `${n} — біографія, твори, факти`, bio: "Біографія", works: { art: "Головні роботи", lit: "Головні твори", music: "Головні твори" },
    facts: "Факти", related: (g) => `Ще в напрямі «${g}»`, relatedDisc: (d) => `Ще: ${d.toLowerCase()}`, cta: "Вивчати у Folio →",
    ctaSub: "Додай майстра до своєї колекції: нотатки, прогрес, галерея, запитання ШІ.", catalog: "Каталог майстрів",
    src: "Джерела: біографія — Вікіпедія (CC BY-SA 4.0), твори та факти — Wikidata (CC0), зображення — Wikimedia Commons.",
    stLife: "Життя в кількох датах", stLook: { art: "Як упізнати його картини", lit: "Перед тим як читати", music: "Як слухати" }, stRem: "Запам’ятай",
    stSrc: "Конспект Folio за матеріалами Вікіпедії та Wikidata", stFull: "Повна біографія у Вікіпедії", stCta: "Докладний конспект — у Folio",
    article: "Стаття у Вікіпедії", portrait: "Портрет", app: "Відкрити Folio", all: (d) => `Усі ${d} за абеткою`, more: "усі →",
    hubTitle: "Каталог майстрів: художники, письменники й композитори", hubH1: "Каталог майстрів",
    hubIntro: (n) => `Folio — особистий атлас майстрів: вивчай по одному художнику, письменнику чи композитору за раз. Тут зібрано сторінки ${n.toLocaleString("uk")} майстрів — з біографією, головними роботами й фактами з Вікіпедії та Wikidata.`,
    discTitle: (d, n) => `${d}: ${n} майстрів — біографії та роботи`, foot: "Folio — особистий атлас майстрів. Вчися по одному майстру за раз.", langName: "Українська" },
  en: { tagline: "cultural atlas", locale: "en_US", disc: { art: "Painting", lit: "Literature", music: "Music" }, who: { art: "painters", lit: "writers", music: "composers" },
    title: (n) => `${n} — biography, works and facts`, bio: "Biography", works: { art: "Major works", lit: "Major works", music: "Major compositions" },
    facts: "Facts", related: (g) => `More ${g}`, relatedDisc: (d) => `More: ${d.toLowerCase()}`, cta: "Study in Folio →",
    ctaSub: "Add this master to your collection: notes, progress, gallery, questions to the AI.", catalog: "Catalogue of masters",
    src: "Sources: biography — Wikipedia (CC BY-SA 4.0), works and facts — Wikidata (CC0), images — Wikimedia Commons.",
    stLife: "A life in a few dates", stLook: { art: "How to recognise their paintings", lit: "Before you read", music: "How to listen" }, stRem: "Remember",
    stSrc: "Folio study note based on Wikipedia and Wikidata", stFull: "Full biography on Wikipedia", stCta: "The full study note is in Folio",
    article: "Wikipedia article", portrait: "Portrait", app: "Open Folio", all: (d) => `All ${d} A–Z`, more: "all →",
    hubTitle: "Catalogue of masters: painters, writers and composers", hubH1: "Catalogue of masters",
    hubIntro: (n) => `Folio is a personal atlas of the masters: study one painter, writer or composer at a time. Here are pages for ${n.toLocaleString("en")} masters, with biographies, major works and facts from Wikipedia and Wikidata.`,
    discTitle: (d, n) => `${d}: ${n} masters — biographies and works`, foot: "Folio is a personal atlas of the masters. Learn one master at a time.", langName: "English" },
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (s) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "master";
// миниатюра Commons напрямую с CDN (стандартная ширина 330 или 500)
function thumb(file, w = 330) {
  if (!file) return "";
  const name = file.replace(/ /g, "_"), h = createHash("md5").update(name).digest("hex");
  const ext = name.split(".").pop().toLowerCase(), enc = encodeURIComponent(name);
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enc}/${w}px-${enc}`;
  if (ext === "svg") return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enc}/${w}px-${enc}.png`;
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${enc}?width=${w}`;
}
const describe = (bio) => { const s = (bio || []).join(" ").normalize("NFD").replace(/\u0301/g, "").normalize("NFC").replace(/\s+/g, " ").trim(); return s.length <= 158 ? s : s.slice(0, 155).replace(/\s+\S*$/, "") + "…"; };
// «Кандінський Василь Васильович» -> «Василь Кандінський»
const humanOrder = (n) => { const w = String(n || "").split(/\s+/); return w.length === 3 && /(вич|вна|ович|івна|ївна|іч|ич|ична)$/.test(w[2]) ? w[1] + " " + w[0] : n; };
const nameKey = (n) => String(n || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const yearsOf = (y) => { const m = String(y || "").match(/^(-?\d{1,4})?\s*[–-]\s*(-?\d{1,4})?$/); return m ? [m[1], m[2]] : [] };

function loadBuiltins(root) {
  const ctx = { window: {}, document: { getElementById: () => null }, navigator: { language: "ru" }, localStorage: { getItem: () => null }, matchMedia: () => ({ matches: false }) };
  vm.createContext(ctx);
  for (const f of ["js/i18n.js", "data/masters.js", "data/terms.js", "data/catalog.js", "data/portraits.js", "data/gallery.js"]) {
    vm.runInContext(readFileSync(join(root, "src", f), "utf8"), ctx, { filename: f });
  }
  return vm.runInContext("({M, TERMS, GENRES, CATALOG, PORTRAITS, GALLERY})", ctx);
}

export function buildSeo(root, out, siteUrl = "") {
  const MARK = readFileSync(join(root, "src", "brand", "mark.svg"), "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\n\s*/g, "");
  const site = siteUrl.replace(/\/$/, "");
  const abs = (p) => site + p;
  const { M, TERMS, GENRES, CATALOG, PORTRAITS, GALLERY } = loadBuiltins(root);
  const genreName = (g, l) => (g && (TERMS[g]?.[l]?.name || GENRES[g]?.[l])) || "";

  const STUDY = existsSync(join(root, "data", "study.json")) ? JSON.parse(readFileSync(join(root, "data", "study.json"), "utf8")) : {};
  // --- все мастера: q -> {disc, genre, rank, pages: {ru, uk, en}}
  const world = JSON.parse(readFileSync(join(root, "data", "world.json"), "utf8"));
  const info = new Map();
  world.forEach((r, i) => info.set(r[0], { disc: r[1], en: r[2], genre: r[6] || "", rank: i }));
  const cq = existsSync(join(root, "data", "catalog-q.json")) ? JSON.parse(readFileSync(join(root, "data", "catalog-q.json"), "utf8")) : {};
  for (const c of CATALOG) { const q = cq[c.en]; if (q && !info.has(q)) info.set(q, { disc: c.d, en: c.en, genre: c.g, rank: 5000 }); else if (q && !info.get(q).genre) info.get(q).genre = c.g; }
  const masters = new Map();
  for (const l of LANGS) {
    const dir = join(root, "data", "pages", l);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) for (const [q, p] of Object.entries(JSON.parse(readFileSync(join(dir, f), "utf8")))) {
      const m = masters.get(q) || { id: q, q, pages: {}, ...(info.get(q) || { disc: p.disc, en: p.name, genre: "", rank: 9000 }) };
      m.disc = m.disc || p.disc; m.pages[l] = { ...p, name: humanOrder(p.name) }; masters.set(q, m);
    }
  }
  // стартовая подборка — свои тексты и картинки; та же персона из базы не повторяется
  const byName = new Map();
  for (const m of masters.values()) for (const l of LANGS) if (m.pages[l]) byName.set(nameKey(m.pages[l].name), m.q);
  for (const [, row] of info) byName.set(nameKey(row.en), byName.get(nameKey(row.en)) || null);
  for (const [id, b] of Object.entries(M)) {
    const twin = LANGS.map((l) => byName.get(nameKey(b[l].name))).find(Boolean);
    if (twin) masters.delete(twin);
    const pages = {};
    for (const l of LANGS) {
      const x = b[l];
      pages[l] = { name: x.name, years: b.years, country: x.country, movement: genreName(b.term, l), bio: x.bio, facts: x.facts,
        works: x.works.map((w) => (Array.isArray(w) ? { y: w[0], t: w[1], n: w[2] } : w)), local: true };
    }
    masters.set(id, { id, q: null, builtin: true, disc: b.disc, en: b.en.name, genre: b.term, rank: -1, pages,
      portrait: PORTRAITS[id]?.src?.replace(/^\./, ""), gallery: (GALLERY[id] || []).map((g) => g.img.replace(/^\./, "")) });
  }
  // адреса страниц: /<язык>/m/<имя-латиницей>/ (при совпадении имён добавляется номер)
  const used = new Set();
  for (const m of [...masters.values()].sort((a, b) => a.rank - b.rank)) {
    let s = slugify(m.en);
    if (used.has(s)) s += "-" + (m.q || m.id).toLowerCase();
    used.add(s); m.slug = s;
  }
  const url = (m, l) => `/${l}/m/${m.slug}/`;
  const all = [...masters.values()].filter((m) => LANGS.some((l) => m.pages[l]?.bio?.length));
  const byGenre = new Map();
  for (const m of all) if (m.genre) (byGenre.get(m.disc + ":" + m.genre) || byGenre.set(m.disc + ":" + m.genre, []).get(m.disc + ":" + m.genre)).push(m);
  const byDisc = Object.fromEntries(DISCS.map((d) => [d, all.filter((m) => m.disc === d).sort((a, b) => a.rank - b.rank)]));

  const page = ({ l, title, desc, path, alternates, body, og = {}, ld }) => `<!doctype html>
<html lang="${l}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Folio</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path)}">
${(alternates || []).map(([al, p]) => `<link rel="alternate" hreflang="${al}" href="${abs(p)}">`).join("\n")}
<meta property="og:type" content="${og.type || "website"}"><meta property="og:site_name" content="Folio"><meta property="og:locale" content="${L[l].locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${esc(og.image || abs("/img/brand/og.png"))}"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Geist:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/seo.css">
<link rel="icon" type="image/svg+xml" href="/img/brand/favicon.svg"><link rel="apple-touch-icon" href="/img/brand/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#1B1814">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="fmark" viewBox="0 0 104 88">${MARK}</symbol></svg>
<header class="top"><div class="wrap"><a class="logo" href="/?lang=${l}" aria-label="Folio"><svg class="lmark" viewBox="0 0 104 88" aria-hidden="true"><use href="#fmark"/></svg><span class="lword"><span class="lname">Fol<span class="li">i</span>o</span><small>${L[l].tagline}</small></span></a>
<nav><a href="/${l}/">${L[l].catalog}</a>${(alternates || []).filter(([al]) => al !== "x-default" && al !== l).map(([al, p]) => `<a href="${p}" hreflang="${al}" lang="${al}">${L[al].langName}</a>`).join("")}</nav></div></header>
<main class="wrap">${body}</main>
<footer class="wrap foot"><p>${L[l].foot} <a href="/?lang=${l}">${L[l].app}</a></p><p>${L[l].src}</p></footer>
</body></html>
`;
  const write = (p, html) => { const f = join(out, p, "index.html"); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
  const urls = [];

  // --- страницы мастеров
  for (const m of all) for (const l of LANGS) {
    const p = m.pages[l]; if (!p?.bio?.length) continue;
    const T = L[l], path = url(m, l);
    const alternates = [...LANGS.filter((x) => m.pages[x]?.bio?.length).map((x) => [x, url(m, x)]), ["x-default", url(m, m.pages.en ? "en" : l)]];
    const portrait = m.builtin ? m.portrait : thumb(p.image, 330);
    const [born, died] = yearsOf(p.years);
    const works = (p.works || []).map((w, k) => {
      const img = m.builtin ? (m.gallery[k] || "") : (m.disc === "art" && w.img ? thumb(w.img, 330) : "");
      return `<li>${img ? `<img src="${esc(img)}" alt="${esc(w.t)}" loading="lazy" width="165">` : ""}<div><span class="y">${esc(w.y)}</span> <b>${esc(w.t)}</b>${w.to ? ` <i class="o">${esc(w.to)}</i>` : ""}${w.n ? `<br><span class="n">${esc(w.n)}</span>` : ""}</div></li>`;
    }).join("");
    const gname = m.genre ? genreName(m.genre, l) || p.movement : p.movement;
    const rel = ((m.genre && byGenre.get(m.disc + ":" + m.genre)) || byDisc[m.disc]).filter((x) => x !== m && x.pages[l]?.bio?.length).slice(0, 14);
    const app = `/?m=${encodeURIComponent(m.q || m.id)}&lang=${l}`;
    // биография: у встроенных мастеров — свой текст; у остальных — конспект Folio или справка из фактов (текст Википедии не копируем)
    const st = !m.builtin && STUDY[l]?.[m.q];
    const lead = m.builtin ? null : st ? st.lead : studyFallback({ name: p.name, years: p.years, country: p.country, movement: gname, disc: m.disc, lang: l });
    const srcLine = p.wiki?.url ? `<p class="src">${m.builtin ? "" : T.stSrc + " · "}<a href="${esc(p.wiki.url)}" rel="noopener">${m.builtin ? T.article : T.stFull} ↗</a></p>` : "";
    const bioHtml = m.builtin ? p.bio.map((x) => `<p>${esc(x)}</p>`).join("") + srcLine
      : `<p class="lead">${esc(lead)}</p>` + (st ? `${st.life?.length ? `<h3>${T.stLife}</h3><ol class="life">${st.life.map((x) => `<li><b>${esc(x.y)}</b> ${esc(x.t)}</li>`).join("")}</ol>` : ""}${st.look ? `<h3>${T.stLook[m.disc]}</h3><p>${esc(st.look)}</p>` : ""}${st.remember?.length ? `<h3>${T.stRem}</h3><ul class="facts">${st.remember.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`
        : `<p><a href="${app}">${T.stCta} →</a></p>`) + srcLine;
    const descText = m.builtin ? p.bio : st ? [lead] : [lead, ...(p.facts || []).slice(0, 2)];
    const body = `<nav class="crumbs"><a href="/${l}/">${T.catalog}</a> › <a href="/${l}/${m.disc}/">${T.disc[m.disc]}</a></nav>
<article class="master">
<div class="mhead">${portrait ? `<img class="portrait" src="${esc(portrait)}" alt="${T.portrait}: ${esc(p.name)}" width="200">` : ""}
<div><p class="eyebrow">${[T.disc[m.disc], p.country, p.years].filter(Boolean).map(esc).join(" · ")}</p>
<h1>${esc(p.name)}</h1>${gname ? `<p class="movement">${esc(gname)}</p>` : ""}
<p class="cta"><a class="btn" href="${app}">${T.cta}</a><span>${T.ctaSub}</span></p></div></div>
<section><h2>${T.bio}</h2>${bioHtml}</section>
${works ? `<section><h2>${T.works[m.disc]}</h2><ul class="works">${works}</ul></section>` : ""}
${p.facts?.length ? `<section><h2>${T.facts}</h2><ul class="facts">${p.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>` : ""}
${rel.length ? `<section><h2>${gname ? T.related(gname) : T.relatedDisc(T.disc[m.disc])}</h2><ul class="rel">${rel.map((x) => `<li><a href="${url(x, l)}">${esc(x.pages[l].name)}</a> <span>${esc(x.pages[l].years || "")}</span></li>`).join("")}</ul></section>` : ""}
</article>`;
    const ld = { "@context": "https://schema.org", "@type": "Person", name: p.name, description: describe(descText), url: abs(path),
      ...(portrait ? { image: portrait.startsWith("http") ? portrait : abs(portrait) } : {}),
      ...(born ? { birthDate: born } : {}), ...(died ? { deathDate: died } : {}),
      ...(p.country ? { nationality: p.country } : {}),
      sameAs: [p.wiki?.url, m.q ? `https://www.wikidata.org/wiki/${m.q}` : null].filter(Boolean) };
    write(path, page({ l, title: T.title(p.name), desc: describe(descText), path, alternates, body, og: { type: "profile", image: portrait && (portrait.startsWith("http") ? portrait : abs(portrait)) }, ld }));
    urls.push(path);
  }

  // --- каталоги
  const coll = (l) => new Intl.Collator(l);
  for (const l of LANGS) {
    const T = L[l], alt = (p) => [...LANGS.map((x) => [x, p.replace(`/${l}/`, `/${x}/`)]), ["x-default", p.replace(`/${l}/`, "/en/")]];
    const hubBody = `<h1>${T.hubH1}</h1><p class="lead">${T.hubIntro(all.length)}</p><p class="cta"><a class="btn" href="/?lang=${l}">${T.app} →</a></p>
${DISCS.map((d) => `<section><h2><a href="/${l}/${d}/">${T.disc[d]}</a></h2><ul class="rel">${byDisc[d].filter((m) => m.pages[l]?.bio?.length).slice(0, 48)
  .map((m) => `<li><a href="${url(m, l)}">${esc(m.pages[l].name)}</a> <span>${esc(m.pages[l].years || "")}</span></li>`).join("")}</ul>
<p><a href="/${l}/${d}/">${T.all(T.who[d])} ${T.more}</a></p></section>`).join("")}`;
    write(`/${l}/`, page({ l, title: T.hubTitle, desc: T.hubIntro(all.length), path: `/${l}/`, alternates: alt(`/${l}/`), body: hubBody }));
    urls.push(`/${l}/`);
    for (const d of DISCS) {
      const list = byDisc[d].filter((m) => m.pages[l]?.bio?.length).sort((a, b) => coll(l).compare(a.pages[l].name, b.pages[l].name));
      const groups = new Map();
      for (const m of list) { const k = m.pages[l].name[0].toUpperCase(); (groups.get(k) || groups.set(k, []).get(k)).push(m); }
      const body = `<nav class="crumbs"><a href="/${l}/">${T.catalog}</a></nav><h1>${T.disc[d]}</h1><p class="lead">${T.all(T.who[d])} — ${list.length}</p>
<p class="letters">${[...groups.keys()].map((k) => `<a href="#${encodeURIComponent(k)}">${esc(k)}</a>`).join(" ")}</p>
${[...groups].map(([k, ms]) => `<section id="${esc(k)}"><h2>${esc(k)}</h2><ul class="rel">${ms.map((m) => `<li><a href="${url(m, l)}">${esc(m.pages[l].name)}</a> <span>${esc(m.pages[l].years || "")}</span></li>`).join("")}</ul></section>`).join("")}`;
      write(`/${l}/${d}/`, page({ l, title: T.discTitle(T.disc[d], list.length), desc: `${T.all(T.who[d])}: ${list.slice(0, 12).map((m) => m.pages[l].name).join(", ")}…`, path: `/${l}/${d}/`, alternates: alt(`/${l}/${d}/`), body }));
      urls.push(`/${l}/${d}/`);
    }
  }

  // --- оформление, карта сайта, robots.txt
  mkdirSync(join(out, "assets"), { recursive: true });
  writeFileSync(join(out, "assets", "seo.css"), readFileSync(join(root, "src", "seo", "seo.css"), "utf8"));
  const today = new Date().toISOString().slice(0, 10);
  if (site) {
    writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${abs("/")}</loc><lastmod>${today}</lastmod></url>\n${urls.map((u) => `<url><loc>${esc(abs(u))}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  }
  writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n${site ? `Sitemap: ${abs("/sitemap.xml")}\n` : ""}`);
  return { pages: urls.length, masters: all.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = join(dirname(new URL(import.meta.url).pathname), "..");
  rmSync(join(root, "dist", "seo-preview"), { recursive: true, force: true });
  const r = buildSeo(root, join(root, "dist", "seo-preview"), process.env.SITE_URL || "");
  console.log(`Страницы для поисковиков: ${r.pages} (мастеров: ${r.masters}) -> dist/seo-preview`);
}
