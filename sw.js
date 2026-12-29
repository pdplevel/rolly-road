// Keeps the whole game on the iPad so it plays without internet. Each build has its own store, so files never mix between versions.
const VERSION = 'rolly-bdc95082da', FILES = ["./","audio.js","content.js","icon-180.png","icon-512.png","index.html","learn.js","level.js","lib/three.core.min.js","lib/three.module.min.js","main.js","manifest.webmanifest","skins.js","store.js","track.js","trucks.js","voices/buddy.json","voices/buddy.mp3","save-transfer.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rolly-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const font = /fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname);
  if (!font && new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: !font }).then(hit => hit || fetch(e.request).then(r => { if (font && r.ok) { const copy = r.clone(); caches.open('fonts').then(c => c.put(e.request, copy)); } return r; })));
});
