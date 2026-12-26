// sw.js — Service Worker（強制更新 UI 対応・v48。v56：遅いネットでも待たせない）
// 画面のファイルは ?v=58 のように版ごとに別の URL にする（公開直後に古いファイルが混ざらないように）。index.html と合わせて変える。
// GAS API への POST や Google 認証リクエストは一切キャッシュしません。
// 絵と音の素材はここに入れません（端末の IndexedDB にだけある）。
// v56：学校の Wi-Fi などで「更新できない・とても遅い」件。
//   ・版つきのファイル（?v=NN）と vendor/ は中身が変わらないので、入っていればネットを待たずにキャッシュから出す（前は毎回ネットを待っていた）
//   ・画面そのもの（index.html）はネット優先のまま。ただし NAV_TIMEOUT_MS 待っても来なければ入っている画面を出す
//     （版の切り替えのとき＝URL に _v があるときは待つ。新しい画面を確実に取るため）
//   ・vendor/（three.js など 約2.3MB）は別の箱（VENDOR_CACHE）に入れ、版が変わっても取り直さない。vendor/ を入れ替えたら VENDOR_REV を上げる
const CACHE_NAME = 'focus-guard-shell-v58';
const VENDOR_REV = '1';
const VENDOR_CACHE = 'focus-guard-vendor-' + VENDOR_REV;
const NAV_TIMEOUT_MS = 4000;
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=58',
  './camp.css?v=58',
  './app.js?v=58',
  './lines.js?v=58',
  './stage.js?v=58',
  './asset-import.js?v=58',
  './asset-process.js?v=58',
  './lab.js?v=58',
  './lab.css?v=58',
  './photo.js?v=58',
  './room3d.js?v=58',
  './room.css?v=58',
  './motion3d.js?v=58',
  './mood3d.js?v=58',
  './roomsound.js?v=58',
  './wardrobe.js?v=58',
  // v46：声と気持ち（声のモデル・vendor/chibi-runtime の wasm は、使ったときに入る。モデルは chibi-runtime の Cache Storage）
  './yomi.js?v=58',
  './kind.js?v=58',
  './emotion.js?v=58',
  './mood.js?v=58',
  './memory.js?v=58',
  './finish.js?v=58',
  './voice.js?v=58',
  './voice-worker.js?v=58',
  './config.js?v=58',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];
// v34：3D のライブラリ（vendor/。電波がなくても3Dが出るように最初に入れておく）
const VENDOR_ASSETS = [
  './vendor/three/build/three.module.js',
  './vendor/three/build/three.core.js',
  './vendor/three/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
  './vendor/three/examples/jsm/utils/SkeletonUtils.js',
  './vendor/three-vrm/three-vrm.module.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME)
        // v35：cache 'reload' = ブラウザのキャッシュ（GitHub Pages は10分）を通さず、いまの版を入れる
        .then((cache) => cache.addAll(SHELL_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
        .catch(() => {}),
      // v56：vendor/ は入っていない物だけ取る（版が変わっても約2.3MB を取り直さない）
      caches.open(VENDOR_CACHE)
        .then((cache) => Promise.all(VENDOR_ASSETS.map((u) => cache.match(u).then((hit) => (hit ? null : cache.add(new Request(u, { cache: 'reload' })))).catch(() => {}))))
        .catch(() => {})
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // v46：消すのはこのアプリの古い版の画面だけ（声のモデル chibi-runtime・取っておいた声 fg-voice-v1 は残す）。v56：古い vendor の箱も
        keys.filter((k) => (k !== CACHE_NAME && /^focus-guard-shell-/.test(k)) || (k !== VENDOR_CACHE && /^focus-guard-vendor-/.test(k))).map((k) => caches.delete(k))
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

function cachedPage(req) {
  return caches.match(req, { ignoreSearch: true })
    .then((hit) => hit || caches.match('./index.html'))
    .then((hit) => hit || caches.match('./'));
}

// v56：中身が版で決まるファイル（?v=NN・vendor/・アイコンなど SHELL_ASSETS に並べた物）
function isPinned(url) {
  if (url.searchParams.has('v')) return true;
  if (/\/vendor\//.test(url.pathname)) return true;
  return /\/(manifest\.json|icon\.svg|icon-192\.png|icon-512\.png)$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return;   // 「更新」の確認用。毎回ネットから・キャッシュしない

  // v35：画面そのもの（index.html）は、途中の中継やブラウザのキャッシュに古いものが残っていても確実に新しいものを取る
  // （no-store＋時刻クエリ）。電波がないときは今まで通りキャッシュに入っている画面を出す（3Dもオフラインで出る）。
  // v56：ネットが遅いときは NAV_TIMEOUT_MS で入っている画面を出す（新しい画面はそのまま取り続けて、次に開くときに使う）。
  //   版の切り替え（URL に _v）のときだけは待つ
  if (req.mode === 'navigate') {
    const fresh = fetchFreshPage(req);
    const switching = url.searchParams.has('_v');
    event.respondWith(new Promise((resolve) => {
      let done = false;
      const give = (res) => { if (!done && res) { done = true; resolve(res); } };
      const fallback = () => cachedPage(req).then((hit) => {
        if (hit) give(hit);
        else fresh.then(give, () => give(Response.error()));
      });
      fresh.then(give, fallback);
      if (!switching) setTimeout(fallback, NAV_TIMEOUT_MS);
    }));
    event.waitUntil(fresh.catch(() => {}));
    return;
  }

  // v56：版つきのファイルは、入っていればキャッシュから（ネットを待たない）。なければネットから取って入れる
  if (isPinned(url)) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(/\/vendor\//.test(url.pathname) ? VENDOR_CACHE : CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }))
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
