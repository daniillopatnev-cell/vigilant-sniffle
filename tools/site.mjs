#!/usr/bin/env node
// Собирает папку dist/site, которую Cloudflare раздаёт как сайт: index.html + картинки, записи и мировая база.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";
import { buildSeo } from "./seo.mjs";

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
  `<meta property="og:url" content="${site}/"><meta property="og:image" content="${site}/img/art/monet-impression.webp"><meta name="twitter:card" content="summary_large_image">`,
  ...["ru", "uk", "en"].map((l) => `<link rel="alternate" hreflang="${l}" href="${site}/?lang=${l}">`),
  verify ? `<meta name="google-site-verification" content="${verify.replace(/[^\w-]/g, "")}">` : "",
].filter(Boolean).join("\n");
html = html.replace("</head>", head + "\n</head>");
writeFileSync(join(out, "index.html"), html);
for (const dir of ["img", "audio", "data", "media"]) {
  if (existsSync(join(root, dir))) cpSync(join(root, dir), join(out, dir), { recursive: true });
}
const r = buildSeo(root, out, site);
console.log(`Готово: dist/site (сайт для Cloudflare) + ${r.pages} страниц для поисковиков${site ? "" : " (SITE_URL не задан — карта сайта не создана)"}`);
