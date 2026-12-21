const CACHE_NAME = 'space-invaders-v2';

const ASSETS_TO_CACHE = [
    './',
    'index.html',
    'styles.css',
    'art.js',
    'sounds.js',
    'script.js',
    'manifest.json',
    'ship.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(
            ASSETS_TO_CACHE.map((asset) => new Request(asset, { cache: 'reload' }))
        ))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        ))
    );
    self.clients.claim();
});

// Network first, so players get new versions as soon as they are published.
// The saved copy is used when there is no connection.
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        fetch(event.request).then((response) => {
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
        }).catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || Response.error()))
    );
});
