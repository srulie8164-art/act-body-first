// Offline cache for ACT body first.
// Page and data: try the network first (so updates show), fall back to the saved copy when offline.
// Fonts and icons: saved copy first.
const VERSION = 'act-body-first-v1';
const CORE = ['./', 'index.html', 'data.json', 'manifest.webmanifest',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'fonts/fraunces-600.woff2', 'fonts/sans-400.woff2', 'fonts/sans-600.woff2', 'fonts/sans-700.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function withTimeout(p, ms) {
  return new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, x => { clearTimeout(t); no(x); }); });
}

async function networkFirst(req, cacheKey) {
  const cache = await caches.open(VERSION);
  try {
    const res = await withTimeout(fetch(req, {cache: 'no-cache'}), 4000);
    if (res && res.ok) { cache.put(cacheKey, res.clone()); return res; }
    throw new Error('bad');
  } catch (x) {
    const hit = await cache.match(cacheKey, {ignoreSearch: true});
    if (hit) return hit;
    throw x;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req, {ignoreSearch: true});
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, 'index.html')); return; }
  if (url.pathname.endsWith('/data.json') || url.pathname.endsWith('/index.html')) {
    e.respondWith(networkFirst(req, url.pathname.endsWith('/data.json') ? 'data.json' : 'index.html'));
    return;
  }
  e.respondWith(cacheFirst(req));
});
