importScripts('db.js');
const V = 'gtpro-1', FILES = ['./', 'app.js', 'db.js', 'app.css', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
/* only the app's own files are cached; customer data is never kept on the phone */
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('push', (e) => e.waitUntil((async () => {
  let body = 'יש משהו שמחכה לך באפליקציה';
  try { const t = summaryText(await api({ action: 'summary' })); if (t.length) body = t.join('\n'); else body = 'ההתראות עובדות'; } catch { /* no connection: the general text stays */ }
  await self.registration.showNotification('גל טורן PRO', { body, icon: 'icon-192.png', badge: 'badge.png', tag: 'gtpro', renotify: true, dir: 'rtl', lang: 'he', vibrate: [120, 60, 120] });
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('refresh');
})()));
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((c) => (c[0] ? c[0].focus() : self.clients.openWindow('./')))); });
