// OR Ready service worker: keeps the app working without signal.
// When the app changes, bump VERSION so phones download the new files.

const VERSION = 'or-ready-v10';
const FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'db.js',
  'catalog.js',
  'smart.js',
  'print.js',
  'hospitals.js',
  'data/surgeons/index.json',
  'vendor/jspdf.umd.min.js',
  'manifest.webmanifest',
  'fonts/archivo-latin-standard-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];

self.addEventListener('install', event => {
  // 'reload' skips the browser's own cache, so a new version never saves old files.
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))));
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
    event.respondWith(caches.match('index.html').then(hit => hit || fetch(req)).catch(() => caches.match('index.html')));
    return;
  }
  // Each hospital's surgeon list is saved the first time it's opened, so it works offline after that.
  if (url.pathname.includes('/data/surgeons/')) {
    event.respondWith(caches.open(VERSION).then(cache => cache.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }))));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
