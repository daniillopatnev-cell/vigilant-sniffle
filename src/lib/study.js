/* =====================================================================
   КОНСПЕКТ МАСТЕРА: биография своими словами, в учебном виде, вместо копии статьи из Википедии.
   Википедия и Wikidata — только источник фактов. Один и тот же код работает на сервере (server/worker.js),
   в браузере (на claude.ai конспект пишет ИИ claude.ai) и при сборке страниц для поисковиков (tools/seo.mjs).
   Конспект: { lead, life:[{y,t}], look, remember:[…] }
   ===================================================================== */
const ST_LANG = { uk: "Ukrainian", ru: "Russian", en: "English" };
const ST_LOOK = {
  art: "how to recognise their paintings: what to look at, what is typical of their style",
  lit: "what is worth knowing before reading them: themes, manner, where to start",
  music: "how to listen to their music: what is typical of it, what to listen for, where to start",
};

export function studyPrompt({ name, years, country, movement, disc, lang, source, facts, works }) {
  const w = (works || []).slice(0, 10).map((x) => `${x.t}${x.y ? ` (${x.y})` : ""}`).join("; ");
  return `You are writing a study note for Folio, an educational site where people learn about painters, writers and composers one at a time.

Master: ${name}${years ? ` (${years})` : ""}${country ? `, ${country}` : ""}${movement ? `, ${movement}` : ""}.
Source text — use it ONLY as a source of facts, never copy its sentences:
"""
${String(source || "").slice(0, 4500)}
"""
${facts?.length ? `Known facts: ${facts.join(" ")}\n` : ""}${w ? `Major works: ${w}\n` : ""}
Write in ${ST_LANG[lang] || "English"}. Rules:
- Use only facts present above. If something is not there, leave it out; do not invent dates, places or works.
- Write everything in your own words, simply and vividly, for a curious reader meeting this master for the first time. No sentence may repeat the wording of the source.
- No pronunciation marks, no foreign spellings in brackets, no references to Wikipedia.

Return only a JSON object, no code fences:
{"lead":"2–3 sentences: who this is and why they matter",
 "life":[{"y":"year","t":"one short sentence"}],
 "look":"2–3 sentences: ${ST_LOOK[disc] || ST_LOOK.art}",
 "remember":["three short facts worth remembering"]}
"life" has 4–7 key moments in chronological order; "y" is a year or a short period like "1503–1506".`;
}

// разбор ответа ИИ: JSON в кодовых скобках или с текстом вокруг тоже принимается
export function studyParse(text) {
  const s = String(text || "").replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  try { return JSON.parse(s) } catch {}
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)) } catch {} }
  return null;
}

const words = (s) => String(s || "").toLowerCase().normalize("NFC").match(/[\p{L}\p{N}]+/gu) || [];
function shingles(s, n = 6) { const w = words(s), out = new Set(); for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" ")); return out; }
const clean = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// проверка конспекта: форма, язык и что он не переписан из источника дословно. Возвращает чистый объект или null
export function studyCheck(o, source, lang) {
  if (!o || typeof o !== "object") return null;
  const lead = clean(o.lead, 800), look = clean(o.look, 800);
  const life = (Array.isArray(o.life) ? o.life : []).map((x) => ({ y: clean(x?.y, 16), t: clean(x?.t, 260) })).filter((x) => x.t).slice(0, 9);
  const remember = (Array.isArray(o.remember) ? o.remember : []).map((x) => clean(x, 240)).filter(Boolean).slice(0, 5);
  if (lead.length < 40 || life.length < 2) return null;
  const all = [lead, look, ...life.map((x) => x.t), ...remember].join(" ");
  // язык: украинский без ы/э/ъ/ё, русский без і/ї/є/ґ, кириллица в основном тексте
  const cyr = (all.match(/[А-Яа-яЁёІіЇїЄєҐґ]/g) || []).length, lat = (all.match(/[A-Za-z]/g) || []).length;
  if (lang === "uk" && (/[ыэъё]/i.test(all) || cyr < lat * 2)) return null;
  if (lang === "ru" && (/[іїєґ]/i.test(all) || cyr < lat * 2)) return null;
  if (lang === "en" && cyr > lat / 5) return null;
  // дословный пересказ: больше 15% шестисловий совпадает с источником — не годится
  const src = shingles(source), mine = shingles(all);
  let same = 0; for (const s of mine) if (src.has(s)) same++;
  if (mine.size && same / mine.size > 0.15) return null;
  return { lead, life, look, remember };
}

// короткая справка из фактов (без чужого текста) — пока конспекта нет
const ST_WORD = {
  uk: { art: "художник", lit: "письменник", music: "композитор", of: "Напрям" },
  ru: { art: "художник", lit: "писатель", music: "композитор", of: "Направление" },
  en: { art: "painter", lit: "writer", music: "composer", of: "Movement" },
};
export function studyFallback({ name, years, country, movement, disc, lang }) {
  const W = ST_WORD[lang] || ST_WORD.en;
  return `${name}${years ? ` (${years})` : ""} — ${W[disc] || ""}${country ? `, ${country}` : ""}.${movement ? ` ${W.of}: ${movement}.` : ""}`;
}
