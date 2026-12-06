// Mise OR service worker: keeps the app working without signal.
// When the app changes, bump VERSION so phones download the new files.

const VERSION = 'or-ready-v33';
// Hospital surgeon lists live in their own cache, so an app update never deletes the ones
// a nurse already opened (they keep working in the OR with no signal).
const LISTS = 'or-ready-surgeon-lists';
const FILES = [
  './',
  'index.html',
  'privacy.html',
  'styles.css',
  'app.js',
  'db.js',
  'catalog.js',
  'smart.js',
  'print.js',
  'history.js',
  'voice.js',
  'reader.js',
  'share.js',
  'art.js',
  'hospitals.js',
  'instruments.svg',
  'data/surgeons/index.json',
  'vendor/jspdf.umd.min.js',
  'vendor/qrcode-generator.js',
  'manifest.webmanifest',
  'fonts/archivo-latin-standard-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];
const isList = url => url.pathname.includes('/data/surgeons/') && !url.pathname.endsWith('/index.json');

self.addEventListener('install', event => {
  // 'reload' skips the browser's own cache, so a new version never saves old files.
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const lists = await caches.open(LISTS);
    for (const k of keys) {
      if (k === VERSION || k === LISTS) continue;
      // Older versions kept opened surgeon lists in the version cache: move them over first.
      try {
        const old = await caches.open(k);
        for (const req of await old.keys()) {
          if (!isList(new URL(req.url))) continue;
          if (await lists.match(req, { ignoreSearch: true })) continue;
          const res = await old.match(req);
          if (res) await lists.put(req, res);
        }
      } catch (e) { /* nothing to keep */ }
      await caches.delete(k);
    }
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // The privacy policy opens as its own page; every other address opens the app.
    const page = url.pathname.endsWith('/privacy.html') ? 'privacy.html' : 'index.html';
    event.respondWith(caches.match(page).then(hit => hit || fetch(req)).catch(() => caches.match(page)));
    return;
  }
  // A hospital's surgeon list is saved the first time it's opened. After that it opens
  // instantly from the phone, and refreshes in the background when there's signal.
  if (isList(url)) {
    event.respondWith(caches.open(LISTS).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const update = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
      if (hit) { event.waitUntil(update.catch(() => {})); return hit; }
      return update;
    }));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
