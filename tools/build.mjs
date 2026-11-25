#!/usr/bin/env node
// Сборка Folio: соединяет стили, данные и логику из src/ в одну страницу.
//
//   node tools/build.mjs           собрать index.html и dist/folio.artifact.html
//   node tools/build.mjs --check   собрать в память и проверить, что index.html не устарел
//
// index.html — самостоятельная страница (её можно открыть с диска или выложить на GitHub Pages).
// dist/folio.artifact.html — та же страница без <html>/<head>/<body> для публикации на claude.ai.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (p) => readFileSync(join(root, "src", p), "utf8");

export function build() {
  const manifest = JSON.parse(src("manifest.json"));
  const styles = manifest.styles.map(src).join("");
  // общие с сервером модули (src/lib) написаны как ES-модули — в странице слово export не нужно
  const scripts = manifest.scripts.map((p) => (p.startsWith("lib/") ? src(p).replace(/^export /gm, "") : src(p))).join("");
  const page = src("index.html")
    .replace("<style>\n<!-- @styles -->\n</style>\n", () => `<style>\n${styles}</style>\n`)
    .replace("<!-- @scripts -->\n", () => `<script>\n${scripts}</script>\n`);
  if (page.includes("<!-- @styles -->") || page.includes("<!-- @scripts -->")) throw new Error("В шаблоне не найдены метки @styles/@scripts");
  return page;
}

// Версия для claude.ai: платформа сама оборачивает страницу в <html>/<head>/<body>.
export function toArtifact(page) {
  const drop = [/<!doctype html>\n/, /<html lang="ru">\n/, /<head>\n/, /<meta charset="utf-8">\n/, /<meta name="viewport"[^\n]*\n/,
    /<\/head>\n/, /<body>\n/, /<\/body>\n/, /<\/html>\n?/];
  let out = page;
  for (const re of drop) {
    if (!re.test(out)) throw new Error("Не найдено в странице: " + re);
    out = out.replace(re, "");
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const page = build();
  if (process.argv.includes("--check")) {
    const current = readFileSync(join(root, "index.html"), "utf8");
    if (current !== page) { console.error("index.html устарел: запусти node tools/build.mjs"); process.exit(1); }
    console.log("index.html совпадает с исходниками");
  } else {
    writeFileSync(join(root, "index.html"), page);
    mkdirSync(join(root, "dist"), { recursive: true });
    writeFileSync(join(root, "dist", "folio.artifact.html"), toArtifact(page));
    console.log(`Готово: index.html (${(page.length / 1024).toFixed(0)} КБ) и dist/folio.artifact.html`);
  }
}
