// Files with ?v= in index.html. Changing the number there and here makes browsers drop their
// old copies, so a page never runs with files from two different versions.
const VERSION = 3;
const PAGE_FILES = [
    'styles.css',
    'helpers.js',
    'art.js',
    'rules.js',
    'save.js',
    'stage.js',
    'sounds.js',
    'bosses.js',
    'battle.js',
    'script.js'
];

const CACHE_NAME = `space-invaders-v${VERSION}`;
const ASSETS_TO_CACHE = [
    './',
    'index.html',
    'arcade-font.woff',
    'manifest.json',
    'ship.png',
    ...PAGE_FILES.map((file) => `${file}?v=${VERSION}`)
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
        fetchLatest(event.request).then((response) => {
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
        }).catch(() => findSaved(event.request))
    );
});

function fetchLatest(request) {
    // Always check with the server instead of trusting the browser's own cache.
    // A page request can only be repeated by its address.
    const target = request.mode === 'navigate' ? request.url : request;
    return fetch(target, { cache: 'no-cache' });
}

async function findSaved(request) {
    // The page may have been opened with extra text in its address
    const cached = await caches.match(request) || await caches.match(request, { ignoreSearch: true });
    return cached || Response.error();
}
