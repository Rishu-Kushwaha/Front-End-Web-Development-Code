const CACHE_NAME = 'drumkit-pro-v1';

// Aapki saari files jo offline cache honi chahiye
const ASSETS = [
    './',
    './index.html',
    './Drum Kit.css',
    './Drum Kit.js',
    './manifest.json'
];

// 1. INSTALL — jab pehli baar load ho, saari files cache me save kar lo
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

// 2. ACTIVATE — purane cache (agar koi version change ho) delete kar do
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// 3. FETCH — pehle cache se serve karo, agar na mile to internet se lao
self.addEventListener('fetch', (event) => {
    // Sirf GET requests handle karo
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(event.request).then((networkResponse) => {
                // Agar same-origin request hai to cache me bhi save kar lo
                if (
                    networkResponse &&
                    networkResponse.status === 200 &&
                    new URL(event.request.url).origin === self.location.origin
                ) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            }).catch(() => {
                // Agar offline ho aur file cache me na mile, to index.html dikhao
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});