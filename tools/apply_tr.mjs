#!/usr/bin/env node
// Подставляет переводы из data/tr/<язык>.json в готовые страницы data/pages/<язык>/*.json.
// Словари делает tools/translate.py (GitHub Actions → «Перевод подписей»). Запуск: node tools/apply_tr.mjs
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { eachText, needs } from "./tr_fields.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// перевод годится, если в нём не осталось английских слов и мусора; имена не переводим машиной — берём из базы мастеров
const good = (v) => typeof v === "string" && v.trim() && !/[A-Za-z]{3,}/.test(v) && !/\bkgm\b/.test(v);
// токенизатор модели оставляет пробелы у дефисов и кавычек: «Мадам- де- Сад», « Море»
const tidy = (v) => v.replace(/(\S)- (?=\S)/g, "$1-").replace(/« /g, "«").replace(/ »/g, "»").replace(/\s{2,}/g, " ").trim();
let NAMES = null;
function worldName(q, lang) {
  if (!NAMES) {
    NAMES = {};
    const f = join(root, "data", "world.json");
    if (existsSync(f)) for (const r of JSON.parse(readFileSync(f, "utf8"))) NAMES[r[0]] = { ru: r[3], uk: r[4] };
  }
  const v = NAMES[q]?.[lang];
  return v && /[А-Яа-яІіЇїЄєҐґ]/.test(v) ? v : null;
}
export function applyTr(page, dict, lang) {
  let n = 0;
  eachText(page, (s, kind) => {
    const v = kind === "name" ? worldName(page.q, lang) : dict[s];
    if (good(v)) { n++; return tidy(v) }
  });
  // описание работы, которое так и не удалось перевести, не показываем: лучше без подписи, чем вперемешку языков
  for (const w of page.works || []) if (needs(w.n)) { delete w.n; n++ }
  return n;
}
export function applyAll() {
  let total = 0;
  for (const lang of ["uk", "ru"]) {
    const f = join(root, "data", "tr", lang + ".json"), dir = join(root, "data", "pages", lang);
    if (!existsSync(f) || !existsSync(dir)) continue;
    const dict = JSON.parse(readFileSync(f, "utf8"));
    for (const name of readdirSync(dir)) {
      const pages = JSON.parse(readFileSync(join(dir, name), "utf8"));
      let n = 0;
      for (const p of Object.values(pages)) n += applyTr(p, dict, lang);
      if (n) writeFileSync(join(dir, name), JSON.stringify(pages));
      total += n;
    }
  }
  return total;
}
// --dump: выписать, что ещё не переведено (data/tr/todo-<язык>.json: {текст: вид}) — это читает tools/translate.py
export function dumpTodo() {
  mkdirSync(join(root, "data", "tr"), { recursive: true });
  for (const lang of ["uk", "ru"]) {
    const f = join(root, "data", "tr", lang + ".json"), dir = join(root, "data", "pages", lang);
    const dict = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
    const todo = {};
    for (const name of readdirSync(dir)) {
      for (const p of Object.values(JSON.parse(readFileSync(join(dir, name), "utf8")))) eachText(p, (s, kind) => { if (!dict[s]) todo[s] = kind });
    }
    writeFileSync(join(root, "data", "tr", `todo-${lang}.json`), JSON.stringify(todo));
    console.log(`${lang}: не переведено ${Object.keys(todo).length}`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--dump")) dumpTodo();
  else console.log(`Переведено подписей: ${applyAll()}`);
}
