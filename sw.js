// Zuerst Netz (für Updates), ohne Netz aus dem Zwischenspeicher
const C = 'geldplan-2', F = ['./', 'app.js', 'cats.js', 'engine.js', 'local.js', 'fredoka.woff2', 'nunito.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('geldplan-') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
