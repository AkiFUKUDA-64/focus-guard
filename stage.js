// stage.js — 集中ガード v20：ホームのステージ（画面いっぱい・ヒノアラシの火。v18〜）（背景・キャラ・吹き出しの3層）と素材の保管庫（IndexedDB）
// ・画像と音はリポジトリにも GitHub Pages にも置かない。スマホで一度選んだファイルを IndexedDB に保存して使う
// ・コードが知っているのは「ファイル名」だけ（下の SLOTS）
// ・素材がないときは、キャラは影の形、背景は単色のグラデーションを出す（画面は崩さない）
// ・取り込み画面（asset-import.js）は開いたときに読み込む
'use strict';

(function () {
  // 素材の名前の表の版（名前を足したり変えたりしたら上げる）
  const MANIFEST_VERSION = 1;

  // 画面の版（config.js の APP_VERSION・index.html・app.js とそろえる。そろっていなければ app.js が入れ直す）
  const BUILD = 'v20';

  // file: 取り込むときのファイル名（拡張子なし）。alias: 同じ素材として受け付ける別名
  // frames: 何コマまで受け付けるか（末尾の数字 _2 _3 … がコマ番号。鳴き声は 1, 2, … が種類）
  const SLOTS = [
    { key: 'bg_noon', kind: 'bg', label: '昼（朝も兼ねる）', file: 'bg_noon', frames: 1 },
    { key: 'bg_evening', kind: 'bg', label: '夕方', file: 'bg_evening', frames: 1 },
    { key: 'bg_night', kind: 'bg', label: '夜', file: 'bg_night', frames: 1 },
    { key: 'pose1', kind: 'mini', label: '待機', file: 'pose1_待機', frames: 4 },
    { key: 'pose2', kind: 'mini', label: '起きる', file: 'pose2_起きる', frames: 4 },
    { key: 'pose3', kind: 'mini', label: '手を振る', file: 'pose3_手を振る', frames: 4 },
    { key: 'pose4', kind: 'mini', label: '応援', file: 'pose4_応援', frames: 4 },
    { key: 'pose5', kind: 'mini', label: '勉強', file: 'pose5_勉強', frames: 4 },
    { key: 'pose6', kind: 'mini', label: 'うとうと', file: 'pose6_うとうと', frames: 4 },
    { key: 'pose7', kind: 'mini', label: '寝る', file: 'pose7_寝る', frames: 4 },
    { key: 'pose8', kind: 'mini', label: '困る', file: 'pose8_困る', frames: 4 },
    { key: 'hino_idle', kind: 'hino', label: '待機', file: 'hino_待機', alias: ['hino_idle'], frames: 4 },
    { key: 'hino_sleep', kind: 'hino', label: '寝る', file: 'hino_寝る', alias: ['hino_sleep'], frames: 4 },
    { key: 'hino_happy', kind: 'hino', label: '喜ぶ', file: 'hino_喜ぶ', alias: ['hino_happy'], frames: 4 },
    { key: 'hino_tap', kind: 'hino', label: 'タップ反応', file: 'hino_タップ', alias: ['hino_tap'], frames: 4 },
    { key: 'hino_voice', kind: 'voice', label: '鳴き声', file: 'hino_鳴き声', alias: ['hino_voice'], frames: 8 }
  ];
  const SLOT_BY_KEY = new Map(SLOTS.map((s) => [s.key, s]));

  function stemOf(name) {
    return String(name || '').normalize('NFC').replace(/\.[^.]+$/, '').trim().toLowerCase();
  }

  // 名前の候補（長い順。pose1_待機_2 を pose1_待機 で先に当てるため）
  const NAME_PATTERNS = (function () {
    const list = [];
    SLOTS.forEach((s) => {
      const names = [s.file, s.key].concat(s.alias || []);
      names.forEach((n) => list.push({ prefix: stemOf(n), slot: s }));
    });
    return list.sort((a, b) => b.prefix.length - a.prefix.length);
  })();

  // ファイル名 → { slot, idx }（当てはまらなければ null）
  function matchFileName(fileName) {
    const stem = stemOf(fileName);
    for (let i = 0; i < NAME_PATTERNS.length; i++) {
      const p = NAME_PATTERNS[i];
      if (stem.indexOf(p.prefix) !== 0) continue;
      const rest = stem.slice(p.prefix.length);
      if (rest && !/^[\s_\-]|^\d/.test(rest)) continue; // pose1 と pose1x を取り違えない
      const m = rest.match(/(\d+)\s*$/);
      const idx = m ? Number(m[1]) : 1;
      if (idx < 1 || idx > p.slot.frames) return null;
      return { slot: p.slot, idx: idx };
    }
    return null;
  }

  // ---------- IndexedDB ----------

  const DB_NAME = 'fg-assets';
  const DB_VERSION = 1;
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('この端末では素材を保存できません（IndexedDB なし）'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('素材の保管庫を開けませんでした'));
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  }

  function tx(storeName, mode, fn) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(storeName, mode);
      const store = t.objectStore(storeName);
      let result;
      const req = fn(store);
      if (req) req.onsuccess = () => { result = req.result; };
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('素材の保存に失敗しました'));
      t.onabort = () => reject(t.error || new Error('素材の保存が中断されました（空き容量を確かめてください）'));
    }));
  }

  const FGAssets = {
    MANIFEST_VERSION: MANIFEST_VERSION,
    SLOTS: SLOTS,
    slot: (key) => SLOT_BY_KEY.get(key) || null,
    matchFileName: matchFileName,
    keys: () => tx('assets', 'readonly', (s) => s.getAllKeys()).then((k) => k || []),
    get: (id) => tx('assets', 'readonly', (s) => s.get(id)),
    put: (rec) => tx('assets', 'readwrite', (s) => s.put(rec)),
    remove: (id) => tx('assets', 'readwrite', (s) => s.delete(id)),
    clearAll: () => tx('assets', 'readwrite', (s) => s.clear()),
    getMeta: () => tx('meta', 'readonly', (s) => s.get('set')).then((m) => m || { k: 'set', version: 0, savedAt: null, manifest: MANIFEST_VERSION }),
    setMeta: (m) => tx('meta', 'readwrite', (s) => s.put(Object.assign({}, m, { k: 'set' }))),
    // v20：ヒノアラシの火の範囲（絵ごと。0〜1 の割合で cx, cy, rx, ry）
    getFireRegions: () => tx('meta', 'readonly', (s) => s.get('fire')).then((r) => (r && r.regions) || {}),
    setFireRegion: (slotKey, region) => FGAssets.getFireRegions().then((regions) => {
      const next = Object.assign({}, regions);
      if (region) next[slotKey] = region;
      else delete next[slotKey];
      return tx('meta', 'readwrite', (s) => s.put({ k: 'fire', regions: next }));
    }).then(() => reloadFire()),
    // 取り込み・削除のあとに呼ぶ（ステージが読み直す）
    changed: () => reloadAssets()
  };
  window.FGAssets = FGAssets;

  // ---------- 影の形（素材がないとき） ----------

  const SIL_MINI =
    '<svg class="stage-sil" viewBox="0 0 100 140" aria-hidden="true"><g fill="currentColor">' +
      '<circle cx="50" cy="44" r="34"/>' +
      '<path d="M24 140c0-32 11-60 26-60s26 28 26 60Z"/>' +
      '<ellipse cx="24" cy="106" rx="7" ry="16" transform="rotate(20 24 106)"/>' +
      '<ellipse cx="76" cy="106" rx="7" ry="16" transform="rotate(-20 76 106)"/>' +
    '</g></svg>';
  const SIL_HINO =
    '<svg class="stage-sil" viewBox="0 0 160 100" aria-hidden="true"><g fill="currentColor">' +
      '<ellipse cx="76" cy="66" rx="50" ry="22"/>' +
      '<ellipse cx="126" cy="54" rx="24" ry="19"/>' +
      '<ellipse cx="148" cy="60" rx="10" ry="7"/>' +
      '<rect x="40" y="76" width="12" height="22" rx="6"/>' +
      '<rect x="98" y="76" width="12" height="22" rx="6"/>' +
      '<g class="sil-fire"><path d="M40 50 50 30 58 48 68 26 76 46 86 28 92 50Z"/></g>' +
    '</g></svg>';

  // ---------- ステージ ----------

  const stage = {
    el: null,
    built: false,
    visible: false,
    index: null,          // Map: slot key -> [idx, ...]（保存されている素材の一覧。中身は読まない）
    indexLoading: null,
    urls: new Map(),      // id -> objectURL
    loading: new Map(),   // id -> Promise
    scene: { bg: 'bg_noon', mini: 'pose1', hino: 'hino_idle' },
    frameTimer: null,
    frameTick: 0,
    bubbleTimer: null,
    fireRegions: {},      // slot key -> { cx, cy, rx, ry }
    fireMode: 'normal'    // big / normal / calm / fading
  };

  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function motionOk() {
    return !(reducedMotion && reducedMotion.matches);
  }

  function build() {
    const el = document.getElementById('camp-stage');
    if (!el) return false;
    stage.el = el;
    el.innerHTML =
      '<div class="stage-layer stage-bg" data-bg="bg_noon"></div>' +
      '<div class="stage-layer stage-chars">' +
        '<div class="stage-char stage-mini is-sil" data-char="mini">' + SIL_MINI + '<img class="stage-img" alt="" decoding="async" /></div>' +
        '<div class="stage-char stage-hino is-sil" data-char="hino">' + SIL_HINO + '<img class="stage-img" alt="" decoding="async" /><img class="stage-fire" alt="" decoding="async" /></div>' +
      '</div>' +
      '<div class="stage-layer stage-bubble-layer">' +
        '<div class="stage-bubble hidden" role="status" aria-live="polite"><span class="stage-bubble-text"></span></div>' +
      '</div>' +
      '<div class="stage-corner"></div>';
    el.setAttribute('data-fire', stage.fireMode);
    stage.built = true;
    return true;
  }

  function loadIndex() {
    if (stage.index) return Promise.resolve(stage.index);
    if (stage.indexLoading) return stage.indexLoading;
    stage.indexLoading = loadFireRegions().then(() => FGAssets.keys())
      .then((keys) => {
        const map = new Map();
        keys.forEach((id) => {
          const parts = String(id).split(':');
          const k = parts[0];
          const idx = Number(parts[1]) || 1;
          if (!map.has(k)) map.set(k, []);
          map.get(k).push(idx);
        });
        map.forEach((arr) => arr.sort((a, b) => a - b));
        stage.index = map;
        return map;
      })
      .catch(() => {
        stage.index = new Map(); // 保管庫が使えない端末：影の形のまま
        return stage.index;
      })
      .finally(() => { stage.indexLoading = null; });
    return stage.indexLoading;
  }

  function loadFireRegions() {
    return FGAssets.getFireRegions()
      .then((r) => { stage.fireRegions = r || {}; })
      .catch(() => { stage.fireRegions = {}; });
  }

  function reloadFire() {
    return loadFireRegions().then(() => { if (stage.built) applyChar('hino', stage.scene.hino, 'hino_idle'); });
  }

  // 火の範囲：その絵の範囲がなければ「待機」の範囲を使う。どちらもなければ揺らさない
  function applyFireRegion(box, useKey) {
    const r = (useKey && stage.fireRegions[useKey]) || stage.fireRegions.hino_idle || null;
    box.classList.toggle('has-fire', Boolean(r));
    if (!r) return;
    const pct = (v) => (Math.round(v * 10000) / 100) + '%';
    box.style.setProperty('--fx', pct(r.cx));
    box.style.setProperty('--fy', pct(r.cy));
    box.style.setProperty('--frx', pct(r.rx));
    box.style.setProperty('--fry', pct(r.ry));
    box.style.setProperty('--fbase', pct(Math.min(1, r.cy + r.ry * 0.85)));
  }

  function urlFor(id) {
    if (stage.urls.has(id)) return Promise.resolve(stage.urls.get(id));
    if (stage.loading.has(id)) return stage.loading.get(id);
    const p = FGAssets.get(id)
      .then((rec) => {
        if (!rec || !rec.blob) return null;
        const url = URL.createObjectURL(rec.blob);
        stage.urls.set(id, url);
        return url;
      })
      .catch(() => null)
      .finally(() => stage.loading.delete(id));
    stage.loading.set(id, p);
    return p;
  }

  // 表示する素材を決める：その素材がなければ代わり（ミニキャラは pose1、ヒノアラシは待機）、それもなければ影
  function resolveSlot(key, fallbackKey) {
    const idx = stage.index;
    if (!idx) return null;
    if (idx.has(key)) return key;
    if (fallbackKey && idx.has(fallbackKey)) return fallbackKey;
    return null;
  }

  function framesOf(key) {
    return (stage.index && stage.index.get(key)) || [];
  }

  function applyScene() {
    if (!stage.built) return;
    const el = stage.el;
    const sc = stage.scene;

    // 背景：まずグラデーション（data-bg）を出し、素材があれば上に重ねる
    const bgEl = el.querySelector('.stage-bg');
    bgEl.setAttribute('data-bg', sc.bg);
    const bgKey = resolveSlot(sc.bg, null);
    if (bgKey) {
      const id = bgKey + ':1';
      urlFor(id).then((url) => {
        if (url && stage.scene.bg === sc.bg) bgEl.style.backgroundImage = 'url("' + url + '")';
      });
    } else {
      bgEl.style.backgroundImage = '';
    }

    applyChar('mini', sc.mini, 'pose1');
    applyChar('hino', sc.hino, 'hino_idle');
    updateFrameTimer();
  }

  function applyChar(which, key, fallbackKey) {
    const box = stage.el.querySelector('.stage-char[data-char="' + which + '"]');
    if (!box) return;
    box.setAttribute('data-pose', key);
    const useKey = resolveSlot(key, fallbackKey);
    const imgs = box.querySelectorAll('img');
    if (which === 'hino') applyFireRegion(box, useKey);
    if (!useKey) {
      box.classList.add('is-sil');
      imgs.forEach((im) => im.removeAttribute('src'));
      box.removeAttribute('data-frames');
      return;
    }
    const frames = framesOf(useKey);
    box.setAttribute('data-frames', String(frames.length));
    box.setAttribute('data-use', useKey);
    const first = useKey + ':' + frames[0];
    urlFor(first).then((url) => {
      if (box.getAttribute('data-use') !== useKey) return;
      if (url) {
        imgs.forEach((im) => { im.src = url; });
        box.classList.remove('is-sil');
      } else {
        box.classList.add('is-sil');
      }
    });
    // 残りのコマも先に読んでおく
    frames.slice(1).forEach((f) => urlFor(useKey + ':' + f));
  }

  // 2〜4コマの繰り返し（1コマなら CSS でゆっくり揺らすだけ）
  function updateFrameTimer() {
    const needTimer = stage.visible && motionOk() && document.visibilityState === 'visible' &&
      stage.built && Array.from(stage.el.querySelectorAll('.stage-char')).some((b) => Number(b.getAttribute('data-frames')) > 1);
    if (needTimer && !stage.frameTimer) {
      stage.frameTimer = setInterval(stepFrames, 480);
    } else if (!needTimer && stage.frameTimer) {
      clearInterval(stage.frameTimer);
      stage.frameTimer = null;
    }
    if (stage.el) stage.el.classList.toggle('is-paused', !stage.visible || !motionOk());
  }

  function stepFrames() {
    stage.frameTick++;
    stage.el.querySelectorAll('.stage-char').forEach((box) => {
      const useKey = box.getAttribute('data-use');
      const frames = useKey ? framesOf(useKey) : [];
      if (frames.length < 2 || box.classList.contains('is-sil')) return;
      const id = useKey + ':' + frames[stage.frameTick % frames.length];
      const url = stage.urls.get(id);
      if (url) box.querySelectorAll('img').forEach((im) => { im.src = url; });
    });
  }

  function reloadAssets() {
    stage.urls.forEach((url) => { try { URL.revokeObjectURL(url); } catch (e) {} });
    stage.urls.clear();
    stage.index = null;
    if (stage.el) {
      const bgEl = stage.el.querySelector('.stage-bg');
      if (bgEl) bgEl.style.backgroundImage = '';
    }
    return loadIndex().then(() => applyScene());
  }

  // ---------- 外から使う口 ----------

  function setVisible(on) {
    on = Boolean(on);
    if (on && !stage.built) {
      if (!build()) return;
      // 最初の表示は影とグラデーションで先に出し、素材は描いたあとで読む
      applyScene();
      const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
      later(() => loadIndex().then(() => applyScene()));
    }
    if (stage.visible === on) return;
    stage.visible = on;
    updateFrameTimer();
  }

  function setScene(next) {
    const sc = stage.scene;
    const changed = Object.keys(next || {}).some((k) => next[k] && next[k] !== sc[k]);
    if (!changed) return;
    Object.assign(sc, next);
    applyScene();
  }

  // v20：火の大きさ（big＝応援・喜ぶ／normal／calm＝集中中／fading＝おやすみ）
  function setFire(mode) {
    if (['big', 'normal', 'calm', 'fading'].indexOf(mode) < 0) mode = 'normal';
    stage.fireMode = mode;
    if (stage.el) stage.el.setAttribute('data-fire', mode);
  }

  function say(text, ms) {
    if (!stage.built) return;
    const bubble = stage.el.querySelector('.stage-bubble');
    const span = bubble.querySelector('.stage-bubble-text');
    clearTimeout(stage.bubbleTimer);
    if (!text) {
      bubble.classList.add('hidden');
      return;
    }
    span.textContent = text;
    bubble.classList.remove('hidden');
    stage.bubbleTimer = setTimeout(() => bubble.classList.add('hidden'), ms || 4500);
  }

  // ---------- 素材の取り込み画面（開いたときに asset-import.js を読む） ----------

  let importLoader = null;
  function loadImportModule() {
    if (window.FGAssetImport) return Promise.resolve(window.FGAssetImport);
    if (importLoader) return importLoader;
    importLoader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './asset-import.js?v=' + BUILD;
      s.onload = () => (window.FGAssetImport ? resolve(window.FGAssetImport) : reject(new Error('取り込み画面を読み込めませんでした')));
      s.onerror = () => reject(new Error('取り込み画面を読み込めませんでした（通信を確かめてください）'));
      document.head.appendChild(s);
    }).catch((err) => {
      importLoader = null;
      throw err;
    });
    return importLoader;
  }

  function openImport() {
    const modal = document.getElementById('assets-modal');
    const body = document.getElementById('assets-body');
    if (!modal || !body) return;
    modal.classList.remove('hidden');
    loadImportModule()
      .then((mod) => mod.render(body))
      .catch((err) => {
        body.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'form-error';
        p.textContent = err.message || String(err);
        body.appendChild(p);
      });
  }

  function closeImport() {
    const modal = document.getElementById('assets-modal');
    if (modal) modal.classList.add('hidden');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('btn-close-assets');
    if (closeBtn) closeBtn.addEventListener('click', closeImport);
    const modal = document.getElementById('assets-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeImport(); });
  });
  document.addEventListener('visibilitychange', updateFrameTimer);
  if (reducedMotion && reducedMotion.addEventListener) reducedMotion.addEventListener('change', updateFrameTimer);

  window.FGStage = {
    version: BUILD,
    setVisible: setVisible,
    setScene: setScene,
    getScene: () => Object.assign({}, stage.scene),
    say: say,
    setFire: setFire,
    getFire: () => stage.fireMode,
    openImport: openImport,
    closeImport: closeImport,
    reload: reloadAssets
  };
})();
