// sw.js — 集中ガード Service Worker（v17：キャッシュを先に出して裏で更新）
// ・画面のファイルはキャッシュがあればすぐ返し、裏でネットから取り直してキャッシュを入れ替える（次に開いたときに新しい版）
// ・?v= 付きのファイル（app.js / style.css / config.js）は版ごとに別URLなので、キャッシュをそのまま使う
// ・version.json は「更新」の判定用なので毎回ネットから（キャッシュしない）
// ・GAS API への POST や Google 認証リクエストは一切触らない
const CACHE_NAME = 'focus-guard-shell-v17';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=17',
  './app.js?v=17',
  './config.js?v=17',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // cache: 'reload' = ブラウザのHTTPキャッシュ（Pages は10分）を通さず、いまの版を入れる
      .then((cache) => cache.addAll(SHELL_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf('focus-guard-shell-') === 0 && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function cacheKeyFor(req) {
  // 画面そのもの（./ や ./?_v=… など）は index.html として1つにまとめる
  return req.mode === 'navigate' ? './index.html' : req;
}

function fromNetwork(req) {
  return fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then((res) => {
    if (res && res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(cacheKeyFor(req), copy)).catch(() => {});
    }
    return res;
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return;   // 毎回ネット（ブラウザに任せる）

  event.respondWith(
    caches.match(cacheKeyFor(req), { ignoreSearch: req.mode === 'navigate' }).then((hit) => {
      if (hit) {
        // 版付きのファイルは取り直さない。それ以外（画面・manifest など）は裏で取り直す
        if (!url.searchParams.has('v')) event.waitUntil(fromNetwork(req).catch(() => {}));
        return hit;
      }
      return fromNetwork(req).catch(() => caches.match(cacheKeyFor(req), { ignoreSearch: true }));
    })
  );
});
