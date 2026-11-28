#!/usr/bin/env node
// Понемногу заполняет общую базу конспектов: идёт по мастерам (самые известные первыми) и просит у сайта конспект,
// пока сайт не ответит, что дневной лимит исчерпан. Готовые конспекты отдаются сразу и лимит не тратят.
// Запуск: node tools/fill_study.mjs [адрес сайта]   (в GitHub Actions — раз в день, workflow «Конспекты»)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const toml = readFileSync(join(root, "wrangler.toml"), "utf8");
const site = (process.argv[2] || toml.match(/^SITE_URL\s*=\s*"([^"]+)"/m)?.[1] || "").replace(/\/$/, "");
const world = JSON.parse(readFileSync(join(root, "data", "world.json"), "utf8"));
const LANGS = (process.env.STUDY_LANGS || "uk,ru,en").split(",");
let made = 0, have = 0;
outer: for (const lang of LANGS) {
  for (const r of world) {
    const q = r[0];
    let res;
    for (let k = 0; k < 3; k++) {
      try { res = await fetch(`${site}/api/study?q=${q}&lang=${lang}`, { headers: { "user-agent": "FolioStudyFill/1.0" } }); break } catch { await new Promise((ok) => setTimeout(ok, 3000)) }
    }
    if (!res) continue;
    if (res.status === 429) { console.log(`лимит на сегодня: ${lang} ${q}`); break outer; }
    if (res.ok) { const fresh = res.headers.get("cache-control")?.includes("no-store"); fresh ? made++ : have++; if (fresh) console.log(`+ ${lang} ${q} ${r[lang === "en" ? 2 : lang === "ru" ? 3 : 4]}`); }
  }
}
console.log(`новых конспектов: ${made}, уже было: ${have}`);
