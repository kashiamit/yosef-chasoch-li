// רשת קודם (כדי לקבל תמיד את הגרסה החדשה), ומטמון כגיבוי כשאין אינטרנט
const CACHE = "yosef-v2";
const CORE = ["./", "index.html", "style.css?v=2", "data.js?v=2", "app.js?v=2", "icon-180.png", "icon-192.png", "manifest.webmanifest", "vendor/leaflet.js", "vendor/leaflet.css", "vendor/zxing.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
