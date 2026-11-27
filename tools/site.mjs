#!/usr/bin/env node
// Собирает папку dist/site, которую Cloudflare раздаёт как сайт: index.html + картинки, записи и мировая база.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist", "site");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), build());
for (const dir of ["img", "audio", "data", "media"]) {
  if (existsSync(join(root, dir))) cpSync(join(root, dir), join(out, dir), { recursive: true });
}
console.log("Готово: dist/site (сайт для Cloudflare)");
