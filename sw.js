// Service Worker: speichert die App-Dateien auf dem Handy, damit sie ohne Internet läuft.
// Er schickt keine Daten irgendwohin.
const CACHE = 'baustellen-v24';
const FILES = [
  './', 'index.html', 'style.css', 'catalog.js', 'app.js', 'extra.js', 'rechnungen.js', 'plaene.js', 'ausgang.js', 'manifest.webmanifest',
  'icons/icon-192-v4.png', 'icons/icon-512-v4.png', 'icons/icon-maskable-512-v4.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Erst aus dem Speicher auf dem Handy, im Hintergrund nach einer neueren App-Version schauen.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      const net = fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
