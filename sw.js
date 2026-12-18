// sw.js — ネットワーク優先 Service Worker（強制更新 UI 対応・v34）
// 画面のファイルは ?v=34 のように版ごとに別の URL にする（公開直後に古いファイルが混ざらないように）。index.html と合わせて変える。
// GAS API への POST や Google 認証リクエストは一切キャッシュしません。
// 絵と音の素材はここに入れません（端末の IndexedDB にだけある）。
const CACHE_NAME = 'focus-guard-shell-v34';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=34',
  './camp.css?v=34',
  './app.js?v=34',
  './lines.js?v=34',
  './stage.js?v=34',
  './asset-import.js?v=34',
  './asset-process.js?v=34',
  './lab.js?v=34',
  './lab.css?v=34',
  './photo.js?v=34',
  './room3d.js?v=34',
  './room.css?v=34',
  './motion3d.js?v=34',
  // v34：3D のライブラリ（vendor/。電波がなくても3Dが出るように最初に入れておく）
  './vendor/three/build/three.module.js',
  './vendor/three/build/three.core.js',
  './vendor/three/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
  './vendor/three/examples/jsm/utils/SkeletonUtils.js',
  './vendor/three-vrm/three-vrm.module.min.js',
  './config.js?v=34',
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
