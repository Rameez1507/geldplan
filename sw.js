// Zuerst Netz (für Updates), ohne Netz aus dem Zwischenspeicher
const C = 'geldplan-1', F = ["./", "app.js", "cats.js", "engine.js", "icon-180.png", "icon-192.png", "icon-512.png", "local.js", "manifest.webmanifest", "overpass-400.woff2", "overpass-600.woff2", "overpass-700.woff2", "overpass-800.woff2"];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
