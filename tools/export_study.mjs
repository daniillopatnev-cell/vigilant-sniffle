#!/usr/bin/env node
// Выгружает готовые конспекты мастеров из базы Cloudflare D1 в data/study.json — их берут страницы для поисковиков.
// Только чтение. Запускается в GitHub Actions перед сборкой сайта (нужен CLOUDFLARE_API_TOKEN); без доступа к базе — пропускает.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = { ru: {}, uk: {}, en: {} };
let n = 0;
try {
  for (let off = 0; ; off += 1000) {
    const raw = execFileSync("npx", ["wrangler", "d1", "execute", "folio", "--remote", "--json", "--command",
      `SELECT q,lang,data FROM study ORDER BY q,lang LIMIT 1000 OFFSET ${off}`], { cwd: root, encoding: "utf8", maxBuffer: 256 << 20, stdio: ["ignore", "pipe", "inherit"] });
    const rows = JSON.parse(raw)[0]?.results || [];
    for (const r of rows) { try { out[r.lang][r.q] = JSON.parse(r.data); n++ } catch {} }
    if (rows.length < 1000) break;
  }
} catch (e) {
  console.log("Конспекты не выгружены (нет доступа к базе) — страницы соберутся со справками:", String(e.message).split("\n")[0]);
}
writeFileSync(join(root, "data", "study.json"), JSON.stringify(out));
console.log(`Конспектов: ${n}`);
