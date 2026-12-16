const CACHE_NAME = 'ghpf-v1';
const ASSETS = [
  './',
  'GitHub Profile Finder.html',
  'GitHub Profile Finder.css',
  'GitHub Profile Finder.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  if (url.hostname === 'api.github.com') {
    event.respondWith(
      fetch(request).then((res) => {
        if (res.ok && res.status === 200) {
          const resClone = res.clone();
          caches.open(CACHE_NAME + '-api').then((cache) => cache.put(request, resClone));
        }
        return res;
      }).catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(fetch(request));
});