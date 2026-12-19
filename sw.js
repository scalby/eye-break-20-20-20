// Eye Break service worker — 位于站点根目录，scope 覆盖全站
const CACHE = 'eye-break-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('index.html')))
  );
});

// 后台推送（OneSignal 等发送端接入后由此显示）
self.addEventListener('push', e => {
  let title = '护眼时间', body = '看 20 英尺外 20 秒';
  try {
    const data = e.data && e.data.json();
    if (data) { title = data.title || title; body = data.body || body; }
  } catch {}
  e.waitUntil(self.registration.showNotification(title, {
    body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    vibrate: [200, 100, 200],
    tag: 'eye-break',
    renotify: true
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const clients = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const client of clients) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage({type: 'start-rest'});
        return;
      }
    }
    await self.clients.openWindow('./?rest=1');
  })());
});
