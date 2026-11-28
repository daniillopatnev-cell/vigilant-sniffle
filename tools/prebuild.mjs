#!/usr/bin/env node
/* Заранее собирает страницы всех мастеров мировой базы (data/world.json) и каталога на трёх языках
   из Wikidata и Википедии — тем же кодом, что и сайт (src/lib/wikibuild.js).

   node tools/prebuild.mjs            собрать недостающие (можно прерывать и запускать снова — продолжит)
   node tools/prebuild.mjs --pack     только разложить собранное по файлам data/pages/<язык>/<0..63>.json
   node tools/prebuild.mjs --refresh  пересобрать всё заново (например, раз в несколько месяцев)

   Собранное копится в tools/.cache/pages.jsonl, готовые файлы для сайта — в data/pages/.
   Сайт сначала ищет страницу там (мгновенно и без сети), и только если её нет — собирает сам. */
import { applyAll } from "./apply_tr.mjs";
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { wbBuildAll, wbResolve, wbParas } from "../src/lib/wikibuild.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(root, "tools", ".cache", "pages.jsonl");
const TITLES = join(root, "tools", ".cache", "titles.json");
const BIOS = (l) => join(root, "tools", ".cache", `bios-${l}.json`);
const readJSON = (f, d) => { try { return JSON.parse(readFileSync(f, "utf8")) } catch { return d } };
const LANGS = ["ru", "uk", "en"];
const SHARDS = 64;
const UA = "FolioStudySite/1.0 (educational, non-commercial; batch prebuild, polite: 1 request at a time per worker)";
const argv = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// вежливый fetch для массовой сборки: на «слишком много запросов» ждём столько, сколько просит Wikimedia
let calm = 0;
async function politeFetch(url, opt) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, opt);
    if ((r.status !== 429 && r.status < 500) || i >= 5) { if (r.ok) calm = Math.max(0, calm - 1); return r }
    calm++;
    const wait = Math.min(300, Number(r.headers.get("retry-after")) || 15 * (i + 1) * Math.min(calm, 4));
    await sleep(wait * 1000);
  }
}
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const shardOf = (q) => Number(String(q).slice(1)) % SHARDS;

// --- что уже собрано
function loadCache() {
  const done = new Map();
  if (!existsSync(CACHE)) return done;
  for (const line of readFileSync(CACHE, "utf8").split("\n")) {
    if (!line) continue;
    try {
      const r = JSON.parse(line);
      const cur = done.get(r.q) || { q: r.q, d: r.d, pages: {} };
      Object.assign(cur.pages, r.pages);
      if (r.none) cur.none = true;
      done.set(r.q, cur);
    } catch {}
  }
  return done;
}

// --- кого собирать: мировая база + каталог (имена каталога ищем в мировой базе, иначе в Wikidata)
function catalog() {
  const code = readFileSync(join(root, "src", "data", "catalog.js"), "utf8");
  const ctx = { out: null };
  vm.runInNewContext(code + "\nout = CATALOG;", ctx);
  return ctx.out.map((c) => ({ d: c.d, en: c.en, ru: c.ru, uk: c.uk }));
}

// кто сейчас в базе: мировая база + каталог (по уже найденным номерам) — в пакеты попадают только они
function current() {
  const world = JSON.parse(readFileSync(join(root, "data", "world.json"), "utf8"));
  const qmapPath = join(root, "data", "catalog-q.json");
  const qmap = existsSync(qmapPath) ? JSON.parse(readFileSync(qmapPath, "utf8")) : {};
  return new Set([...world.map((r) => r[0]), ...Object.values(qmap)]);
}

function pack(done) {
  const keep = current();
  done = new Map([...done].filter(([q]) => keep.has(q)));
  const out = join(root, "data", "pages");
  rmSync(out, { recursive: true, force: true });
  let n = 0;
  for (const lang of LANGS) {
    const shards = Array.from({ length: SHARDS }, () => ({}));
    for (const m of done.values()) {
      const p = m.pages[lang];
      if (!p) continue;
      // в файл — только то, что показывает страница
      const { q, disc, name, years, country, movement, movementEn, bio, works, facts, image, coverT, coverY, wiki } = p;
      // короткое вступление: сайт покажет страницу сразу, а полный текст догрузит сам (more)
      const more = wiki && bio.join(" ").length < 700 ? 1 : undefined;
      shards[shardOf(q)][q] = { q, disc, name, years, country, movement, movementEn, bio, works, facts, image, coverT, coverY, wiki, src: "wiki", more };
      n++;
    }
    mkdirSync(join(out, lang), { recursive: true });
    shards.forEach((s, i) => writeFileSync(join(out, lang, i + ".json"), JSON.stringify(s)));
  }
  console.log(`Разложено: ${n} страниц -> data/pages/<язык>/<0..${SHARDS - 1}>.json; переведено подписей: ${applyAll()}`);
}

/* Этап 1: названия статей Википедии (ru/uk/en) для всех мастеров — большими запросами к Wikidata */
async function fetchTitles(qs) {
  const titles = readJSON(TITLES, {});
  const need = qs.filter((q) => !titles[q]);
  for (let k = 0; k < need.length; k += 250) {
    const part = need.slice(k, k + 250);
    const query = `SELECT ?p ?site ?title WHERE { VALUES ?p { ${part.map((q) => "wd:" + q).join(" ")} }
      ?art schema:about ?p; schema:isPartOf ?site; schema:name ?title.
      FILTER(?site IN (<https://ru.wikipedia.org/>, <https://uk.wikipedia.org/>, <https://en.wikipedia.org/>)) }`;
    const r = await politeFetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query), { headers: { "user-agent": UA, accept: "application/json" } });
    if (!r.ok) { console.log("  названия: ошибка", r.status); continue }
    for (const q of part) titles[q] = titles[q] || {};
    for (const b of (await r.json()).results.bindings) titles[b.p.value.split("/").pop()][b.site.value.match(/\/\/(\w+)\./)[1]] = b.title.value;
    writeFileSync(TITLES, JSON.stringify(titles));
    console.log(`  названия статей: ${Math.min(k + 250, need.length)}/${need.length}`);
  }
}

/* Этап 2: вступления статей — пачками по 20 за запрос, с паузами, которые просит Википедия */
async function fetchBios() {
  const titles = readJSON(TITLES, {});
  for (const l of LANGS) {
    const bios = readJSON(BIOS(l), {});
    const need = [...new Set(Object.values(titles).map((t) => t[l]).filter((t) => t && !(t in bios)))];
    if (!need.length) continue;
    console.log(`  статьи ${l}: нужно ${need.length}`);
    for (let k = 0; k < need.length; k += 20) {
      const part = need.slice(k, k + 20);
      const url = `https://${l}.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&exintro=1&explaintext=1&exlimit=20&redirects=1&titles=${encodeURIComponent(part.join("|"))}`;
      const r = await politeFetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!r.ok) { console.log(`  статьи ${l}: ошибка ${r.status}`); continue }
      const j = await r.json();
      // запрошенное название -> итоговое (после нормализации и перенаправлений)
      const to = new Map();
      for (const x of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) to.set(x.from, x.to);
      const final = (t) => { let x = t; for (let i = 0; i < 3 && to.has(x); i++) x = to.get(x); return x };
      const byTitle = new Map(Object.values(j.query?.pages || {}).map((p) => [p.title, p.extract]));
      for (const t of part) { const ex = byTitle.get(final(t)); if (ex !== undefined) bios[t] = wbParas(ex) }
      writeFileSync(BIOS(l), JSON.stringify(bios));
      if ((k / 20) % 10 === 0) console.log(`  статьи ${l}: ${Math.min(k + 20, need.length)}/${need.length}`);
      await sleep(Number(process.env.WIKI_GAP || 3000));
    }
  }
}
// для этапа 3: текст статьи из скачанного; если его нет — обычный запрос
let BIO_CACHE = null;
async function cachedArticle(l, title) {
  BIO_CACHE = BIO_CACHE || Object.fromEntries(LANGS.map((x) => [x, readJSON(BIOS(x), {})]));
  if (title in BIO_CACHE[l]) return BIO_CACHE[l][title];
  throw new Error("статья не скачана: " + l + " " + title);
}

async function main() {
  mkdirSync(dirname(CACHE), { recursive: true });
  if (argv.includes("--refresh")) rmSync(CACHE, { force: true });
  let done = loadCache();
  if (argv.includes("--pack")) return pack(done);

  const world = JSON.parse(readFileSync(join(root, "data", "world.json"), "utf8"));
  const todo = new Map(world.map((r) => [r[0], r[1]]));
  // каталог: номер в Wikidata по английскому имени
  const byName = new Map(world.map((r) => [norm(r[2]), r[0]]));
  const qmapPath = join(root, "data", "catalog-q.json");
  const qmap = existsSync(qmapPath) ? JSON.parse(readFileSync(qmapPath, "utf8")) : {};
  for (const c of catalog()) {
    let q = byName.get(norm(c.en)) || qmap[c.en];
    if (!q) {
      try { q = (await wbResolve({ name: c.en, lang: "en", ua: UA }))?.q } catch {}
      await sleep(400);
    }
    if (q) { qmap[c.en] = q; if (!todo.has(q)) todo.set(q, c.d) }
  }
  writeFileSync(qmapPath, JSON.stringify(qmap, null, 0) + "\n");

  await fetchTitles([...todo.keys()]);
  await fetchBios();
  // несколько проходов: что не собралось из-за сбоев, пробуем ещё раз
  for (let pass = 1; pass <= Number(process.env.PASSES || 4); pass++) {
    const left = await run(todo, done, pass);
    if (!left) break;
  }
  pack(loadCache());
}

async function run(todo, done, pass) {
  const queue = [...todo].filter(([q]) => { const m = done.get(q); return !(m?.none || LANGS.every((l) => m?.pages[l])) });
  console.log(`Проход ${pass}. Всего мастеров: ${todo.size}, уже готово: ${todo.size - queue.length}, собрать: ${queue.length}`);
  if (!queue.length) return 0;
  let ok = 0, fail = 0, pause = 0, i = 0;
  const t0 = Date.now();
  const worker = async () => {
    while (i < queue.length) {
      const [q, d] = queue[i++];
      const need = LANGS.filter((l) => !done.get(q)?.pages[l]);
      try {
        const r = await wbBuildAll({ q, langs: need, disc: d, ua: UA, fetchFn: politeFetch, article: cachedArticle });
        if (r === null) appendFileSync(CACHE, JSON.stringify({ q, d, none: true, pages: {} }) + "\n");
        else {
          appendFileSync(CACHE, JSON.stringify({ q, d, pages: r.pages }) + "\n");
          const cur = done.get(q) || { q, d, pages: {} }; Object.assign(cur.pages, r.pages); done.set(q, cur);
          if (Object.keys(r.errors).length) fail++; else ok++;
        }
        pause = Math.max(0, pause - 1);
      } catch (e) {
        fail++;
        // Wikimedia просит притормозить — ждём всё дольше
        if (/429|5\d\d/.test(e.message)) { pause++; await sleep(Math.min(120, 10 * pause) * 1000) }
      }
      if ((ok + fail) % 25 === 0) {
        const rate = (ok + fail) / ((Date.now() - t0) / 60000);
        console.log(`  ${ok + fail}/${queue.length}  готово ${ok}, со сбоями ${fail}, ${rate.toFixed(1)} в минуту, осталось ~${Math.round((queue.length - ok - fail) / rate)} мин`);
      }
      await sleep(Number(process.env.GAP || 400));
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.WORKERS || 1) }, worker));
  console.log(`Проход ${pass}: собрано ${ok}, со сбоями ${fail}`);
  return fail;
}
main();
