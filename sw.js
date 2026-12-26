/* يجعل التطبيق يفتح بدون إنترنت. الشبكة أولاً حتى تصل التحديثات */
const NAME = 'planner-1';
const FILES = ['./', 'index.html', 'styles.css', 'js/core.js', 'js/parse.js', 'js/store.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  const fresh = () => fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(e.request, c))); } return r; });
  e.respondWith(font ? caches.match(e.request).then((r) => r || fresh()) : fresh().catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
