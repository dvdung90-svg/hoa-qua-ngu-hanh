// Luôn ưu tiên bản mới trên mạng; mất mạng thì dùng bản đã lưu.
const C = 'hqnh-v1', F = ['./', 'css/style.css', 'icon.svg', 'manifest.webmanifest', ...['data', 'battle', 'logic', 'art', 'sound', 'fight', 'ui'].map(n => 'js/' + n + '.js')];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hqnh-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
