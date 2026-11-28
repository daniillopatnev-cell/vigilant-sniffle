#!/usr/bin/env node
// Собирает папку dist/site, которую Cloudflare раздаёт как сайт: index.html + картинки, записи и мировая база.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";
import { buildSeo } from "./seo.mjs";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist", "site");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// адрес сайта и код подтверждения Google берутся из wrangler.toml ([vars] SITE_URL, GOOGLE_SITE_VERIFICATION)
const toml = existsSync(join(root, "wrangler.toml")) ? readFileSync(join(root, "wrangler.toml"), "utf8") : "";
const v = (k) => process.env[k] || toml.match(new RegExp(`^${k}\\s*=\\s*"([^"]*)"`, "m"))?.[1] || "";
const site = v("SITE_URL").replace(/\/$/, ""), verify = v("GOOGLE_SITE_VERIFICATION");
let html = build();
const head = [
  `<link rel="canonical" href="${site}/">`,
  `<meta property="og:type" content="website"><meta property="og:site_name" content="Folio"><meta property="og:title" content="Folio — личный атлас мастеров">`,
  `<meta property="og:description" content="Изучай художников, писателей и композиторов по одному: биографии, картины, музыка, тексты. Русский, українська, English.">`,
  `<meta property="og:url" content="${site}/"><meta property="og:image" content="${site}/img/brand/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
  `<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#1B1814"><link rel="apple-touch-icon" href="/img/brand/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="Folio">`,
  ...["ru", "uk", "en"].map((l) => `<link rel="alternate" hreflang="${l}" href="${site}/?lang=${l}">`),
  verify ? `<meta name="google-site-verification" content="${verify.replace(/[^\w-]/g, "")}">` : "",
].filter(Boolean).join("\n");
html = html.replace("</head>", head + "\n</head>");
writeFileSync(join(out, "index.html"), html);
for (const dir of ["img", "audio", "data", "media"]) {
  if (existsSync(join(root, dir))) cpSync(join(root, dir), join(out, dir), { recursive: true });
}
// приложение: манифест и сервис-воркер (версия кэша — по содержимому сборки)
writeFileSync(join(out, "manifest.webmanifest"), JSON.stringify({
  name: "Folio — культурний атлас", short_name: "Folio", lang: "uk",
  description: "Художники, письменники й композитори — по одному майстру за раз.",
  start_url: "/", scope: "/", display: "standalone", background_color: "#F1EBDF", theme_color: "#1B1814",
  icons: [
    { src: "/img/brand/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/img/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/img/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2));
const buildId = createHash("sha1").update(html).digest("hex").slice(0, 10);
writeFileSync(join(out, "sw.js"), readFileSync(join(root, "src", "sw.js"), "utf8").replace("__BUILD__", buildId));
// заголовки безопасности для всех файлов сайта (Cloudflare читает _headers)
writeFileSync(join(out, "_headers"), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.wikimedia.org https://*.wikipedia.org https://www.artic.edu https://*.artic.edu; media-src 'self' blob: https://*.wikimedia.org; connect-src 'self' https://*.wikipedia.org https://*.wikidata.org https://*.wikimedia.org https://*.wikisource.org; worker-src 'self' blob:; manifest-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests
`);
// страница «не найдено» для несуществующих адресов (wrangler.toml: not_found_handling = "404-page")
writeFileSync(join(out, "404.html"), `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Сторінку не знайдено — Folio</title><meta name="robots" content="noindex"><link rel="icon" href="/img/brand/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Geist:wght@400;500&display=swap" rel="stylesheet">
<style>:root{--paper:#F3EEE4;--ink:#1B1A17;--muted:#6E675C;--accent:#BF3F27;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--paper:#16140F;--ink:#EEE7D9;--muted:#A79E8E;--accent:#E2694E;color-scheme:dark}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--paper);color:var(--ink);font:16px/1.6 "Geist",system-ui,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:560px}h1{font:500 clamp(44px,9vw,84px)/.95 "Cormorant Garamond",Georgia,serif;margin:10px 0 16px;letter-spacing:-.02em}h1 em{color:var(--accent)}
p{color:var(--muted);margin:0 0 8px}nav{display:flex;gap:18px;flex-wrap:wrap;margin-top:22px}a{color:var(--ink);text-underline-offset:3px}a:hover{color:var(--accent)}
.n{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}</style></head>
<body><main><div class="n">404</div><h1>Такої сторінки <em>немає.</em></h1>
<p>Можливо, посилання застаріло або в адресі помилка.</p><p lang="ru">Такой страницы нет. · <span lang="en">This page doesn’t exist.</span></p>
<nav><a href="/">Folio — на головну</a><a href="/uk/">Каталог майстрів</a><a href="/ru/">Каталог мастеров</a><a href="/en/">Catalogue of masters</a></nav></main></body></html>
`);
const r = buildSeo(root, out, site);
console.log(`Готово: dist/site (сайт для Cloudflare) + ${r.pages} страниц для поисковиков${site ? "" : " (SITE_URL не задан — карта сайта не создана)"}`);
