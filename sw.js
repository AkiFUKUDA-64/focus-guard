// sw.js — ネットワーク優先 Service Worker（強制更新 UI 対応・v33）
// 画面のファイルは ?v=33 のように版ごとに別の URL にする（公開直後に古いファイルが混ざらないように）。index.html と合わせて変える。
// GAS API への POST や Google 認証リクエストは一切キャッシュしません。
// 絵と音の素材はここに入れません（端末の IndexedDB にだけある）。
const CACHE_NAME = 'focus-guard-shell-v33';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=33',
  './camp.css?v=33',
  './app.js?v=33',
  './lines.js?v=33',
  './stage.js?v=33',
  './asset-import.js?v=33',
  './asset-process.js?v=33',
  './lab.js?v=33',
  './lab.css?v=33',
  './photo.js?v=33',
  './room3d.js?v=33',
  './room.css?v=33',
  './motion3d.js?v=33',
  './config.js?v=33',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return;   // 「更新」の確認用。毎回ネットから・キャッシュしない

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }))
  );
});
