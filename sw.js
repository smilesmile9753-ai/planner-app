/* يجعل التطبيق يفتح بدون إنترنت. الشبكة أولاً حتى تصل التحديثات */
const NAME = 'planner-31';
const FILES = ['./', 'index.html', 'styles.css', 'core.js', 'parse.js', 'store.js', 'money.js', 'app.js', 'sections.js', 'goal.js', 'course.js', 'habits.js', 'mind.js', 'sky.js', 'adhkar.js', 'dhikr.js', 'mood.js', 'walk.js', 'water.js', 'amiri-400.woff2', 'sync.js', 'alerts.js', 'chat.js', 'wallet.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png'];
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

// الإشعار يصل مشفّراً، ويفكّه الجهاز نفسه. الآيفون يشترط أن يظهر إشعار مع كل وصول
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { /* نعرض نصاً عاماً */ }
  e.waitUntil(self.registration.showNotification(d.t || 'مخططي', { body: d.b || 'عندك موعد مهم', tag: d.k || 'planner', lang: 'ar', dir: 'rtl', icon: 'icon-180.png', badge: 'icon-180.png' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const to = (/^(water|dhikr)\|/.exec(e.notification.tag) || [])[1]; // الماء يفتح عند سطره، والأذكار تفتح للقراءة
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => { const w = L.find((c) => c.url.startsWith(self.registration.scope)); if (!w) return self.clients.openWindow(to ? './#' + to : './'); if (to) w.postMessage(to); return w.focus(); }));
});
