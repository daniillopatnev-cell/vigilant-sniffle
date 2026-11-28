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
const r = buildSeo(root, out, site);
console.log(`Готово: dist/site (сайт для Cloudflare) + ${r.pages} страниц для поисковиков${site ? "" : " (SITE_URL не задан — карта сайта не создана)"}`);
