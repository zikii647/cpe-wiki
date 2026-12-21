const CACHE_NAME = 'cpe56-pwa-__PWA_CACHE_VERSION__';
const PRECACHE_URLS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './ahbi.jpg',
  './ahbi_run.png',
  './ahbi_sit.png',
  './ahbi_sleep.png',
  './ahbi_celebrate.png',
  './ahbi_confused.png',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
];

const STATIC_EXT_RE = /\.(png|jpe?g|svg|webmanifest)$/i;

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache =>
        Promise.allSettled(
          PRECACHE_URLS.map(url =>
            cache.add(new Request(url, { cache: 'reload' }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('message', event => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k => k.startsWith('cpe56-pwa-') && k !== CACHE_NAME)
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPrivacyNav = url.pathname.endsWith('/privacy.html');
  const isNav =
    !isPrivacyNav && (
      req.mode === 'navigate' ||
      url.pathname.endsWith('/') ||
      url.pathname.endsWith('/index.html')
    );

  if (isPrivacyNav) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put('./privacy.html', copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match('./privacy.html')
            .then(r => r || caches.match(req, { ignoreSearch: true }))
        )
    );
    return;
  }

  if (isNav) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: true })
            .then(r => r || caches.match('./index.html'))
            .then(r => r || caches.match('./'))
        )
    );
    return;
  }

  if (STATIC_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(req).then(cached => {
          const net = fetch(req)
            .then(res => {
              if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || net;
        })
      )
    );
  }
});
