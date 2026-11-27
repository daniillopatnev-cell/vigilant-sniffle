#!/usr/bin/env node
// Локальный сервер для разработки: http://localhost:5173
// Страница собирается из src/ заново при каждом обновлении в браузере — правишь файл, жмёшь F5.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT) || 5173;
const types = { ".html": "text/html; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".mp3": "audio/mpeg", ".wasm": "application/wasm" };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  try {
    if (path === "/" || path === "/index.html") {
      res.writeHead(200, { "content-type": types[".html"], "cache-control": "no-store" });
      return res.end(build());
    }
    const file = normalize(join(root, path));
    if (!["/img/", "/audio/", "/data/", "/media/"].some((d) => file.startsWith(root + d))) throw Object.assign(new Error("not found"), { code: "ENOENT" });
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "max-age=3600" });
    res.end(body);
  } catch (e) {
    res.writeHead(e.code === "ENOENT" ? 404 : 500, { "content-type": "text/plain; charset=utf-8" });
    res.end(e.code === "ENOENT" ? "Не найдено" : "Ошибка сборки: " + e.message);
  }
}).listen(port, () => console.log(`Folio: http://localhost:${port}  (Ctrl+C — остановить)`));
