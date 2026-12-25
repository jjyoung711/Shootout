const PREFIX = 'shootout:' + self.registration.scope + ':';
const C = PREFIX + '23ccf9d763da';
// Both entry URLs serve one self-contained document. A new worker fills a
// separate cache before activation, so a slow update never blocks a launch.
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;
const FILES = [INDEX, ...['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'].map(path => new URL(path, ROOT).href)];
self.addEventListener('install', (e) => {
  const files = FILES.map(url => new Request(url, { cache: 'reload' }));
  e.waitUntil(caches.open(C).then(c => c.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const target = new URL(e.request.url);
  const refresh = e.request.mode === 'navigate' && target.searchParams.get('refresh') === '1';
  target.search = target.hash = '';
  const key = target.href === ROOT ? INDEX : target.href;
  if (!FILES.includes(key)) return;
  e.respondWith((async () => {
    const stored = await caches.match(key, { cacheName: C }).catch(() => undefined);
    if (stored && !refresh) return stored;
    if (refresh) {
      try {
        const response = await fetch(e.request, { cache: 'reload' });
        return response.ok ? response : stored || response;
      } catch { return stored || Response.error(); }
    }
    return fetch(e.request);
  })());
});
