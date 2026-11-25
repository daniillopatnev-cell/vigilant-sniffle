#!/usr/bin/env node
/* Первый запуск Folio на Cloudflare — одной командой: npm run setup
   1. вход в Cloudflare (откроется браузер);
   2. создание базы данных folio и её таблиц;
   3. ключ Claude API (вставляешь сам — он хранится в Cloudflare как секрет, в код не попадает);
   4. публикация сайта.
   Запускать повторно безопасно: то, что уже сделано, пропускается. */
import { execSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const toml = join(root, "wrangler.toml");
const run = (args, opts = {}) => spawnSync("npx", ["wrangler", ...args], { cwd: root, stdio: "inherit", shell: process.platform === "win32", ...opts });
const out = (args) => execSync(["npx", "wrangler", ...args].join(" "), { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const step = (n, s) => console.log(`\n\x1b[1m${n}. ${s}\x1b[0m`);

step(1, "Вход в Cloudflare");
let who = "";
try { who = out(["whoami"]) } catch {}
if (!/associated with the email|You are logged in/i.test(who)) {
  if (run(["login"]).status !== 0) process.exit(1);
} else console.log("   уже выполнен");

step(2, "База данных");
let cfg = readFileSync(toml, "utf8");
let id = cfg.match(/database_id\s*=\s*"([^"]+)"/)?.[1];
if (!id || /^0{8}-/.test(id)) {
  let list = [];
  try { list = JSON.parse(out(["d1", "list", "--json"])) } catch {}
  id = list.find((d) => d.name === "folio")?.uuid;
  if (!id) {
    const created = out(["d1", "create", "folio"]);
    id = created.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0];
  }
  if (!id) { console.error("Не удалось узнать номер базы. Выполни вручную: npx wrangler d1 create folio"); process.exit(1) }
  cfg = cfg.replace(/database_id\s*=\s*"[^"]*"/, `database_id = "${id}"`);
  writeFileSync(toml, cfg);
  console.log("   база folio:", id);
} else console.log("   есть:", id);
if (run(["d1", "migrations", "apply", "folio", "--remote"], { input: "y\n", stdio: ["pipe", "inherit", "inherit"] }).status !== 0) process.exit(1);

step(3, "Ключ Claude API");
let secrets = [];
try { secrets = JSON.parse(out(["secret", "list", "--format", "json"])) } catch {}
if (!secrets.some((s) => s.name === "ANTHROPIC_API_KEY")) {
  console.log("   Создай ключ на https://console.anthropic.com/settings/keys и вставь его сюда (символы не будут видны):");
  if (run(["secret", "put", "ANTHROPIC_API_KEY"]).status !== 0) process.exit(1);
} else console.log("   уже сохранён (заменить: npx wrangler secret put ANTHROPIC_API_KEY)");

step(4, "Публикация сайта");
execSync("node tools/site.mjs", { cwd: root, stdio: "inherit" });
if (run(["deploy"]).status !== 0) process.exit(1);
console.log("\n\x1b[32mГотово!\x1b[0m Адрес сайта — строка https://folio.….workers.dev выше. Обновлять сайт потом: npm run deploy");
