/* يجعل التطبيق يفتح بدون إنترنت. الشبكة أولاً حتى تصل التحديثات */
const NAME = 'planner-7';
const FILES = ['./', 'index.html', 'styles.css', 'core.js', 'parse.js', 'store.js', 'money.js', 'app.js', 'sections.js', 'habits.js', 'mind.js', 'sync.js', 'chat.js', 'wallet.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('planner-') && x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  const fresh = () => fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(e.request, c))); } return r; });
  const kept = (q, o) => caches.open(NAME).then((c) => c.match(q, o)); // نسخة هذا التطبيق فقط، فالعنوان مشترك مع تطبيقات أخرى
  e.respondWith(font ? kept(e.request).then((r) => r || fresh()) : fresh().catch(() => kept(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? kept('index.html') : Response.error()))));
});
