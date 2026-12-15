// 只管理本專案的快取（同一個 github.io 網域可能有其他專案）
const CACHE_PREFIX = 'jp-tutor-';
const CACHE_NAME = CACHE_PREFIX + 'v11';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/variables.css',
    './css/base.css',
    './css/layout.css',
    './css/components.css',
    './css/dashboard.css',
    './css/flashcard.css',
    './css/dialogue.css',
    './css/progress.css',
    './css/jlpt.css',
    './css/ai-chat.css',
    './css/responsive.css',
    './css/theme.css',
    './js/app.js',
    './js/store.js',
    './js/srs.js',
    './js/utils.js',
    './js/dashboard.js',
    './js/flashcard.js',
    './js/dialogue.js',
    './js/progress.js',
    './js/review.js',
    './js/speech.js',
    './js/ai-chat.js',
    './js/data-loader.js',
    './js/jlpt.js',
    './js/game.js',
    './js/icons.js',
    './js/badges.js',
    './data/curriculum.js',
    './data/jlpt-mock.js',
    './data/vocabulary/week01.js',
    './data/vocabulary/week02.js',
    './data/vocabulary/week03.js',
    './data/vocabulary/week04.js',
    './data/vocabulary/week05.js',
    './data/vocabulary/week06.js',
    './data/vocabulary/week07.js',
    './data/vocabulary/week08.js',
    './data/vocabulary/week09.js',
    './data/vocabulary/week10.js',
    './data/vocabulary/week11.js',
    './data/vocabulary/week12.js',
    './data/grammar/keigo-basics.js',
    './data/tracks/n3.js',
    './data/tracks/n2.js',
    './data/tracks/n1.js',
    './data/dialogues/scenarios.js',
    './data/dialogues/advanced-scenarios.js',
    './data/dialogues/travel-scenarios.js',
    './data/dialogues/jlpt-scenarios.js',
    './assets/icon-192.png',
    './assets/icon-512.png',
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// network-first：有網路拿最新版並更新快取；離線時用快取（頁面導覽一律回 index.html）
self.addEventListener('fetch', event => {
    const req = event.request;
    const url = new URL(req.url);
    const scope = new URL(self.registration.scope);
    if (req.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

    event.respondWith(
        fetch(req).then(res => {
            if (res.ok) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
            }
            return res;
        }).catch(async () => {
            const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
            if (hit) return hit;
            if (req.mode === 'navigate') return caches.match('./index.html');
            return Response.error();
        })
    );
});
