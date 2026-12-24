const PREFIX = 'shootout:' + self.registration.scope + ':';
const C = PREFIX + 'b17805e65d48';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  const files = FILES.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }));
  e.waitUntil(caches.open(C).then(c => c.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const target = new URL(e.request.url);
  target.search = target.hash = '';
  if (!FILES.some(path => new URL(path, self.registration.scope).href === target.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    if (e.request.mode === 'navigate') {
      try {
        const response = await fetch(e.request);
        if (response.ok && !response.redirected && response.headers.get('content-type')?.includes('text/html')) {
          await cache.put('./index.html', response.clone()).catch(() => {});
          return response;
        }
        return (await cache.match('./index.html')) || response;
      } catch {
        return (await cache.match('./index.html')) || Response.error();
      }
    }
    return (await cache.match(target.href)) || fetch(e.request);
  })());
});
