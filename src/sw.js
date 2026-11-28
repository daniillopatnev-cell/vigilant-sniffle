/* Folio как приложение: открывается без интернета.
   Страница — сначала из сети (свежая версия), без сети — из кэша.
   Данные, картинки, записи — из кэша сразу, в фоне обновляются. Новая версия сайта — новый кэш. */
const V = "folio-__BUILD__";
const SHELL = ["/", "/manifest.webmanifest", "/img/brand/icon-192.png", "/img/brand/icon-512.png", "/data/world.json"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("folio-") && k !== V).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(req, copy)) } return r })
      .catch(() => caches.match(req).then((r) => r || caches.match("/"))));
    return;
  }
  if (/^\/(data|media|img|audio|assets)\//.test(url.pathname)) {
    e.respondWith(caches.open(V).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r }).catch(() => hit);
      return hit || net;
    }));
  }
});
