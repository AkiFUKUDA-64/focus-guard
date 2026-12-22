// sw.js — ネットワーク優先 Service Worker（強制更新 UI 対応・v47）
// 画面のファイルは ?v=47.1 のように版ごとに別の URL にする（公開直後に古いファイルが混ざらないように）。index.html と合わせて変える。
// GAS API への POST や Google 認証リクエストは一切キャッシュしません。
// 絵と音の素材はここに入れません（端末の IndexedDB にだけある）。
const CACHE_NAME = 'focus-guard-shell-v47.1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=47.1',
  './camp.css?v=47.1',
  './app.js?v=47.1',
  './lines.js?v=47.1',
  './stage.js?v=47.1',
  './asset-import.js?v=47.1',
  './asset-process.js?v=47.1',
  './lab.js?v=47.1',
  './lab.css?v=47.1',
  './photo.js?v=47.1',
  './room3d.js?v=47.1',
  './room.css?v=47.1',
  './motion3d.js?v=47.1',
  './roomsound.js?v=47.1',
  './wardrobe.js?v=47.1',
  // v46：声と気持ち（声のモデル・vendor/chibi-runtime の wasm は、使ったときに入る。モデルは chibi-runtime の Cache Storage）
  './yomi.js?v=47.1',
  './kind.js?v=47.1',
  './emotion.js?v=47.1',
  './mood.js?v=47.1',
  './memory.js?v=47.1',
  './finish.js?v=47.1',
  './voice.js?v=47.1',
  './voice-worker.js?v=47.1',
  // v34：3D のライブラリ（vendor/。電波がなくても3Dが出るように最初に入れておく）
  './vendor/three/build/three.module.js',
  './vendor/three/build/three.core.js',
  './vendor/three/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
  './vendor/three/examples/jsm/utils/SkeletonUtils.js',
  './vendor/three-vrm/three-vrm.module.min.js',
  './config.js?v=47.1',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // v35：cache 'reload' = ブラウザのキャッシュ（GitHub Pages は10分）を通さず、いまの版を入れる
      .then((cache) => cache.addAll(SHELL_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // v46：消すのはこのアプリの古い版の画面だけ（声のモデル chibi-runtime・取っておいた声 fg-voice-v1 は残す）
        keys.filter((k) => k !== CACHE_NAME && /^focus-guard-shell-/.test(k)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function fetchFreshPage(req) {
  const u = new URL(req.url);
  u.searchParams.set('_fresh', String(Date.now()));
  return fetch(u.toString(), { cache: 'no-store', credentials: 'same-origin' }).then((res) => {
    // 転送（/focus-guard → /focus-guard/ など）された答えは画面に使えないので、そのときはふつうに取る
    if (res.redirected) return fetch(req);
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
    }
    return res;
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return;   // 「更新」の確認用。毎回ネットから・キャッシュしない

  // v35：画面そのもの（index.html）は、途中の中継やブラウザのキャッシュに古いものが残っていても確実に新しいものを取る
  // （no-store＋時刻クエリ）。電波がないときは今まで通りキャッシュに入っている画面を出す（3Dもオフラインで出る）。
  if (req.mode === 'navigate') {
    event.respondWith(
      fetchFreshPage(req)
        .catch(() => caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match('./index.html'))
          .then((hit) => hit || caches.match('./')))
    );
    return;
  }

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
