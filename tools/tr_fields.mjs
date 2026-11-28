// Какие тексты страниц мастеров переводятся (общий список для tools/translate.py и tools/apply_tr.mjs).
// Переводятся только строки целиком латиницей (английские подписи из Wikidata там, где нет русской/украинской).
export const LAT = /[A-Za-z]/, CYR = /[А-Яа-яЁёІіЇїЄєҐґ]/;
export const needs = (s) => typeof s === "string" && LAT.test(s) && !CYR.test(s);
// обходит все переводимые строки страницы: fn(текст, вид) → новый текст или undefined
export function eachText(p, fn) {
  const set = (o, k, kind) => { if (needs(o[k])) { const v = fn(o[k], kind); if (v) o[k] = v } };
  for (const w of p.works || []) { set(w, "t", "title"); set(w, "n", "line") }
  (p.bio || []).forEach((_, i, a) => set(a, i, "text"));
  (p.facts || []).forEach((_, i, a) => set(a, i, "text"));
  set(p, "coverT", "title"); set(p, "movement", "line"); set(p, "country", "line"); set(p, "name", "name");
}
