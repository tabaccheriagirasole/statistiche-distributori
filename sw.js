/* Service worker - Statistiche Distributori */
const CACHE = 'sd-v1.0.0';
const SHELL = ['index.html', 'manifest.webmanifest', 'firebase-config.js', 'storico.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin, gstatic = url.hostname === 'www.gstatic.com';
  if (!same && !gstatic) return;               // Firestore, Auth, ecc.: nessuna intercettazione
  if (/firebase-config\.js$/.test(url.pathname)) {   // la configurazione si legge sempre dalla rete se possibile
    e.respondWith(fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  const isNav = req.mode === 'navigate';
  const key = isNav ? 'index.html' : req;
  e.respondWith(caches.match(key, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); }
      return r;
    }).catch(() => hit);
    return hit || net;                          // cache subito, aggiornamento in background
  }));
});
