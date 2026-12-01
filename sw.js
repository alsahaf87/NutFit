/* NutFit service worker — push notifications only (no offline caching). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'NutFit 💚';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || 'يلا نمشي! افتح عدّاد الخطوات.',
    icon: '/assets/brand/icon-192.png',
    badge: '/assets/brand/badge-96.png',
    tag: d.tag || 'nf',
    renotify: true,
    lang: 'ar', dir: 'rtl',
    data: { url: d.url || '/steps?go=1' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) { await c.focus(); if ('navigate' in c) return c.navigate(url); return; }
    }
    return self.clients.openWindow(url);
  })());
});
