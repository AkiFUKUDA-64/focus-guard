// stage.js — 集中ガード v21：ホームのステージ（背景・部屋の光・キャラ・吹き出しの層）と素材の保管庫（IndexedDB）
// ・v21：まばたき・呼吸・ヒノアラシの散歩・炎は色で見つけて炎だけ揺らす・窓の光・カーテン・ほこり・時間帯の光の色・集中中は控えめ
// ・画像と音はリポジトリにも GitHub Pages にも置かない。スマホで一度選んだファイルを IndexedDB に保存して使う
// ・コードが知っているのは「ファイル名」だけ（下の SLOTS）
// ・素材がないときは、キャラは影の形、背景は単色のグラデーションを出す（画面は崩さない）
// ・取り込み画面（asset-import.js）は開いたときに読み込む
'use strict';

(function () {
  // 素材の名前の表の版（名前を足したり変えたりしたら上げる）
  const MANIFEST_VERSION = 1;

  // 画面の版（config.js の APP_VERSION・index.html・app.js とそろえる。そろっていなければ app.js が入れ直す）
  const BUILD = 'v21';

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

  // ---------- 範囲（meta に保存。絵の中の割合 0〜1） ----------
  // fire: { hino_idle: {cx,cy,rx,ry} } … 炎を探す範囲を絞るとき（任意。v20 で囲んだものもそのまま使う）
  // eyes: { pose1: [{cx,cy,rx,ry,color}], hino_idle: [...] } … まばたき（目の位置とまぶたの色）
  // room: { bg: { window: {cx,cy,rx,ry}, curtains: [{cx,cy,rx,ry}] } } … 背景3枚で共通の窓とカーテン
  function getRegions(kind) {
    return tx('meta', 'readonly', (s) => s.get(kind)).then((r) => (r && r.regions) || {});
  }

  function setRegion(kind, key, value) {
    return getRegions(kind).then((regions) => {
      const next = Object.assign({}, regions);
      if (value == null || (Array.isArray(value) && value.length === 0)) delete next[key];
      else next[key] = value;
      return tx('meta', 'readwrite', (s) => s.put({ k: kind, regions: next }));
    }).then(() => reloadRegions());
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
    getRegions: getRegions,
    setRegion: setRegion,
    getFireRegions: () => getRegions('fire'),
    setFireRegion: (slotKey, region) => setRegion('fire', slotKey, region),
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
    '</g><g class="sil-eyes"><ellipse class="sil-eye" cx="38" cy="48" rx="4" ry="5.5"/><ellipse class="sil-eye" cx="62" cy="48" rx="4" ry="5.5"/></g></svg>';
  const SIL_HINO =
    '<svg class="stage-sil" viewBox="0 0 160 100" aria-hidden="true"><g fill="currentColor">' +
      '<ellipse cx="76" cy="66" rx="50" ry="22"/>' +
      '<ellipse cx="126" cy="54" rx="24" ry="19"/>' +
      '<ellipse cx="148" cy="60" rx="10" ry="7"/>' +
      '<rect x="40" y="76" width="12" height="22" rx="6"/>' +
      '<rect x="98" y="76" width="12" height="22" rx="6"/>' +
      '<g class="sil-fire"><path d="M40 50 50 30 58 48 68 26 76 46 86 28 92 50Z"/></g>' +
    '</g><g class="sil-eyes"><ellipse class="sil-eye" cx="132" cy="50" rx="2.6" ry="3.4"/></g></svg>';

  // ---------- ステージ ----------

  const stage = {
    el: null,
    built: false,
    visible: false,
    index: null,          // Map: slot key -> [idx, ...]（保存されている素材の一覧。中身は読まない）
    indexLoading: null,
    urls: new Map(),      // id -> objectURL
    dims: new Map(),      // id -> { w, h }
    loading: new Map(),   // id -> Promise
    scene: { bg: 'bg_noon', mini: 'pose1', hino: 'hino_idle' },
    frameTimer: null,
    frameTick: 0,
    bubbleTimer: null,
    regions: { fire: {}, eyes: {}, room: {} },
    fireMode: 'normal',   // big / normal / calm / fading
    calm: false,          // 集中中：動きを小さく・ゆっくり
    flameCache: new Map(),// 'slotKey|url|範囲' -> 炎の切り出し結果
    bgDims: null,         // 背景の絵の大きさ（画面いっぱいに切り出す位置を計算する）
    resizeObs: null,
    todTimer: null,
    wanderTimer: null,
    wanderStep: 0
  };

  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function motionOk() {
    return !(reducedMotion && reducedMotion.matches);
  }

  function dustHtml() {
    // ほこりのキラキラ：数は少なく、動かすのは transform と opacity だけ（電池のため）
    let h = '';
    const spots = [[22, 18], [48, 30], [70, 22], [35, 48], [60, 56], [28, 70], [55, 78], [76, 64]];
    spots.forEach((p, i) => {
      h += '<span class="fx-dust" style="left:' + p[0] + '%;top:' + p[1] + '%;--d:' + (9 + (i * 7) % 8) + 's;--dl:-' + (i * 2.3).toFixed(1) + 's;--sz:' + (2 + (i % 3)) + 'px"></span>';
    });
    return h;
  }

  function build() {
    const el = document.getElementById('camp-stage');
    if (!el) return false;
    stage.el = el;
    el.innerHTML =
      '<div class="stage-layer stage-bg" data-bg="bg_noon">' +
        '<div class="bg-frame">' +
          '<div class="bg-img"></div>' +
          '<div class="bg-curtains"></div>' +
          '<div class="fx-light">' + dustHtml() + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="stage-layer stage-chars">' +
        '<div class="stage-char stage-mini is-sil" data-char="mini">' + SIL_MINI + '<img class="stage-img" alt="" decoding="async" /><div class="stage-lids"></div></div>' +
        '<div class="stage-char stage-hino is-sil" data-char="hino">' + SIL_HINO + '<img class="stage-img" alt="" decoding="async" /><div class="stage-flames"></div><div class="stage-lids"></div></div>' +
      '</div>' +
      '<div class="stage-layer stage-tint"></div>' +
      '<div class="stage-layer stage-bubble-layer">' +
        '<div class="stage-bubble hidden" role="status" aria-live="polite"><span class="stage-bubble-text"></span></div>' +
      '</div>' +
      '<div class="stage-corner"></div>';
    el.setAttribute('data-fire', stage.fireMode);
    el.toggleAttribute('data-calm', stage.calm);
    stage.built = true;
    if (typeof ResizeObserver === 'function') {
      stage.resizeObs = new ResizeObserver(() => layoutFrame());
      stage.resizeObs.observe(el);
    } else {
      window.addEventListener('resize', layoutFrame);
    }
    applyTimeOfDay();
    return true;
  }

  function loadRegions() {
    return Promise.all(['fire', 'eyes', 'room'].map((k) => getRegions(k).catch(() => ({}))))
      .then(([fire, eyes, room]) => { stage.regions = { fire: fire, eyes: eyes, room: room }; });
  }

  function reloadRegions() {
    return loadRegions().then(() => { if (stage.built) applyScene(); });
  }

  function loadIndex() {
    if (stage.index) return Promise.resolve(stage.index);
    if (stage.indexLoading) return stage.indexLoading;
    stage.indexLoading = loadRegions().then(() => FGAssets.keys())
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

  function urlFor(id) {
    if (stage.urls.has(id)) return Promise.resolve(stage.urls.get(id));
    if (stage.loading.has(id)) return stage.loading.get(id);
    const p = FGAssets.get(id)
      .then((rec) => {
        if (!rec || !rec.blob) return null;
        const url = URL.createObjectURL(rec.blob);
        stage.urls.set(id, url);
        if (rec.w && rec.h) stage.dims.set(id, { w: rec.w, h: rec.h });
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
    const bgImg = el.querySelector('.bg-img');
    bgEl.setAttribute('data-bg', sc.bg);
    const bgKey = resolveSlot(sc.bg, null) || resolveSlot('bg_noon', null);
    if (bgKey) {
      const id = bgKey + ':1';
      urlFor(id).then((url) => {
        if (!url || stage.scene.bg !== sc.bg) return;
        stage.bgDims = stage.dims.get(id) || null;
        bgImg.style.backgroundImage = 'url("' + url + '")';
        el.querySelectorAll('.bg-curtain').forEach((c) => { c.style.backgroundImage = 'url("' + url + '")'; });
        bgEl.classList.add('has-img');
        layoutFrame();
      });
    } else {
      bgImg.style.backgroundImage = '';
      bgEl.classList.remove('has-img');
      stage.bgDims = null;
      layoutFrame();
    }
    applyRoom();

    applyChar('mini', sc.mini, 'pose1');
    applyChar('hino', sc.hino, 'hino_idle');
    updateFrameTimer();
  }

  // ---------- 背景：画面いっぱいに切り出す位置（cover・中央）と、窓・カーテン ----------

  function layoutFrame() {
    if (!stage.built) return;
    const frame = stage.el.querySelector('.bg-frame');
    const W = stage.el.clientWidth;
    const H = stage.el.clientHeight;
    const d = stage.bgDims;
    if (!d || !W || !H) {
      frame.style.cssText = 'left:0;top:0;width:100%;height:100%;';
      return;
    }
    const s = Math.max(W / d.w, H / d.h);
    const fw = d.w * s;
    const fh = d.h * s;
    frame.style.cssText = 'left:' + ((W - fw) / 2).toFixed(1) + 'px;top:' + ((H - fh) / 2).toFixed(1) + 'px;width:' + fw.toFixed(1) + 'px;height:' + fh.toFixed(1) + 'px;';
  }

  const DEFAULT_WINDOW = { cx: 0.2, cy: 0.26, rx: 0.12, ry: 0.16 };

  function pct(v) {
    return (Math.round(v * 10000) / 100) + '%';
  }

  function applyRoom() {
    const room = stage.regions.room.bg || {};
    const win = room.window || DEFAULT_WINDOW;
    const light = stage.el.querySelector('.fx-light');
    // 窓から斜め下へ差す光。窓が左なら右下へ、右なら左下へ
    light.style.left = pct(win.cx - win.rx * 0.9);
    light.style.top = pct(win.cy - win.ry * 0.4);
    light.style.width = pct(win.rx * 1.8);
    light.style.setProperty('--tilt', (win.cx <= 0.5 ? -1 : 1) * 24 + 'deg');

    const wrap = stage.el.querySelector('.bg-curtains');
    const curtains = (room.curtains || []).slice(0, 2);
    const bgUrl = stage.el.querySelector('.bg-img').style.backgroundImage;
    wrap.innerHTML = '';
    curtains.forEach((c, i) => {
      const div = document.createElement('div');
      div.className = 'bg-curtain';
      if (bgUrl) div.style.backgroundImage = bgUrl;
      const m = 'radial-gradient(ellipse ' + pct(c.rx) + ' ' + pct(c.ry) + ' at ' + pct(c.cx) + ' ' + pct(c.cy) + ', #000 78%, transparent 100%)';
      div.style.webkitMaskImage = m;
      div.style.maskImage = m;
      div.style.transformOrigin = pct(c.cx) + ' ' + pct(Math.max(0, c.cy - c.ry));
      div.style.animationDelay = (-i * 2.7) + 's';
      wrap.appendChild(div);
    });
  }

  // ---------- 時間帯の光の色（草津市の日の出・日の入りから。背景の切り替えとは別に薄く重ねる） ----------

  const LAT = 35.02;
  const LON = 135.96;

  // その日の日の出・日の入り（端末の時刻での「0時からの分」）
  function sunTimes(date) {
    const rad = Math.PI / 180;
    const y = date.getFullYear();
    const dayOfYear = Math.round((Date.UTC(y, date.getMonth(), date.getDate()) - Date.UTC(y, 0, 0)) / 864e5);
    const g = (2 * Math.PI / 365) * (dayOfYear - 1);
    const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const cosH = Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(decl)) - Math.tan(LAT * rad) * Math.tan(decl);
    const ha = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad;
    const offset = -date.getTimezoneOffset();
    return { rise: 720 - 4 * (LON + ha) - eqtime + offset, set: 720 - 4 * (LON - ha) - eqtime + offset };
  }

  // morning（日の出から2時間）/ day / evening（日の入り1時間前〜日の入り後30分）/ night
  function timeOfDay(now) {
    const d = now || new Date();
    const t = sunTimes(d);
    const m = d.getHours() * 60 + d.getMinutes();
    if (m >= t.rise && m < t.rise + 120) return 'morning';
    if (m >= t.rise + 120 && m < t.set - 60) return 'day';
    if (m >= t.set - 60 && m < t.set + 30) return 'evening';
    return 'night';
  }

  function applyTimeOfDay() {
    if (stage.el) stage.el.setAttribute('data-tod', timeOfDay());
  }

  // ---------- キャラ ----------

  function applyChar(which, key, fallbackKey) {
    const box = stage.el.querySelector('.stage-char[data-char="' + which + '"]');
    if (!box) return;
    box.setAttribute('data-pose', key);
    const useKey = resolveSlot(key, fallbackKey);
    const img = box.querySelector('.stage-img');
    applyLids(box, useKey);
    if (!useKey) {
      box.classList.add('is-sil');
      img.removeAttribute('src');
      box.removeAttribute('data-frames');
      box.removeAttribute('data-use');
      if (which === 'hino') clearFlames(box);
      return;
    }
    const frames = framesOf(useKey);
    box.setAttribute('data-frames', String(frames.length));
    box.setAttribute('data-use', useKey);
    const first = useKey + ':' + frames[0];
    urlFor(first).then((url) => {
      if (box.getAttribute('data-use') !== useKey) return;
      if (url) {
        img.src = url;
        box.classList.remove('is-sil');
        if (which === 'hino') setupFlames(box, img, useKey, url, frames.length);
      } else {
        box.classList.add('is-sil');
      }
    });
    // 残りのコマも先に読んでおく
    frames.slice(1).forEach((f) => urlFor(useKey + ':' + f));
  }

  // まばたき：取り込み画面で印をつけた目の上に、まぶたの色を短く重ねる（印がなければしない）
  function applyLids(box, useKey) {
    const lids = box.querySelector('.stage-lids');
    const eyes = (useKey && stage.regions.eyes[useKey]) || [];
    lids.innerHTML = '';
    eyes.slice(0, 2).forEach((e) => lids.appendChild(makeLid(e)));
  }

  function makeLid(e) {
    const lid = document.createElement('span');
    lid.className = 'stage-lid';
    lid.style.left = pct(e.cx - e.rx * 1.12);
    lid.style.top = pct(e.cy - e.ry * 1.12);
    lid.style.width = pct(e.rx * 2.24);
    lid.style.height = pct(e.ry * 2.24);
    lid.style.backgroundColor = e.color || '#f3d6c4';
    return lid;
  }

  // ---------- ヒノアラシの炎：色で炎（赤・オレンジ・黄）の部分だけを見つけて切り出し、3本に分けて別々に揺らす ----------

  function hueOf(r, g, b, max, min) {
    if (max === min) return 0;
    let h;
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    h *= 60;
    return h < 0 ? h + 360 : h;
  }

  // img: 読み込み済みの絵。limit: 探す範囲（楕円。なければ絵全体から一番大きな炎のかたまり）
  function analyzeFlame(img, limit) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return null;
    const sc = Math.min(1, 240 / Math.max(iw, ih));
    const w = Math.max(8, Math.round(iw * sc));
    const h = Math.max(8, Math.round(ih * sc));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    let data;
    try {
      data = cx.getImageData(0, 0, w, h).data;
    } catch (e) {
      return null;
    }
    const N = w * h;
    const strong = new Uint8Array(N);
    const weak = new Uint8Array(N);
    const inLimit = (x, y) => {
      if (!limit) return true;
      const dx = ((x + 0.5) / w - limit.cx) / (limit.rx * 1.1);
      const dy = ((y + 0.5) / h - limit.cy) / (limit.ry * 1.1);
      return dx * dx + dy * dy <= 1;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const o = i * 4;
        if (data[o + 3] < 128 || !inLimit(x, y)) continue;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const v = max / 255;
        const s = max ? (max - min) / max : 0;
        const hue = hueOf(r, g, b, max, min);
        // 赤〜オレンジ〜黄（濃い色）
        if ((hue <= 58 || hue >= 340) && s >= 0.45 && v >= 0.55 && r >= 140 && r >= b) strong[i] = 1;
        // 炎の芯の淡い黄色（濃い炎につながっているときだけ使う）
        else if (hue >= 15 && hue <= 70 && s >= 0.12 && v >= 0.82) weak[i] = 1;
      }
    }
    // 濃い炎のかたまりを探す
    const comp = new Int32Array(N).fill(-1);
    const comps = [];
    const queue = new Int32Array(N);
    for (let i = 0; i < N; i++) {
      if (!strong[i] || comp[i] >= 0) continue;
      const id = comps.length;
      let qh = 0, qt = 0;
      queue[qt++] = i;
      comp[i] = id;
      let size = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
      while (qh < qt) {
        const p = queue[qh++];
        size++;
        const px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
        const nb = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1];
        for (let k = 0; k < 4; k++) {
          const q = nb[k];
          if (q >= 0 && strong[q] && comp[q] < 0) { comp[q] = id; queue[qt++] = q; }
        }
      }
      comps.push({ size: size, x0: x0, x1: x1, y0: y0, y1: y1 });
    }
    if (!comps.length) return null;
    const biggest = comps.reduce((a, b) => (b.size > a.size ? b : a));
    if (biggest.size < Math.max(10, N * 0.0015)) return null;
    // 一番大きなかたまりと、そのすぐ近くのかたまり（分かれた炎の先）を炎とみなす
    const padX = (biggest.x1 - biggest.x0 + 1) * 0.25;
    const padY = (biggest.y1 - biggest.y0 + 1) * 0.25;
    const keep = comps.map((c) => c === biggest || (c.size >= 6 && c.x1 >= biggest.x0 - padX && c.x0 <= biggest.x1 + padX && c.y1 >= biggest.y0 - padY && c.y0 <= biggest.y1 + padY));
    const mask = new Uint8Array(N);
    let qh = 0, qt = 0;
    for (let i = 0; i < N; i++) {
      if (comp[i] >= 0 && keep[comp[i]]) { mask[i] = 1; queue[qt++] = i; }
    }
    // 淡い黄色の芯を、濃い炎から広げて足す（離れたお腹のクリーム色などは足さない）
    const gx0 = Math.max(0, biggest.x0 - padX), gx1 = Math.min(w - 1, biggest.x1 + padX);
    const gy0 = Math.max(0, biggest.y0 - padY), gy1 = Math.min(h - 1, biggest.y1 + padY);
    while (qh < qt) {
      const p = queue[qh++];
      const px = p % w, py = (p / w) | 0;
      const nb = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1];
      for (let k = 0; k < 4; k++) {
        const q = nb[k];
        if (q < 0 || mask[q] || !weak[q]) continue;
        const qx = q % w, qy = (q / w) | 0;
        if (qx < gx0 || qx > gx1 || qy < gy0 || qy > gy1) continue;
        mask[q] = 1;
        queue[qt++] = q;
      }
    }
    // ふちを少し広げてぼかす（切り口が見えないように）
    let a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = mask[i];
    for (let pass = 0; pass < 2; pass++) {
      const b2 = new Float32Array(N);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let sum = 0, n = 0, mx = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const yy = y + dy;
            if (yy < 0 || yy >= h) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx;
              if (xx < 0 || xx >= w) continue;
              const val = a[yy * w + xx];
              sum += val;
              n++;
              if (val > mx) mx = val;
            }
          }
          // 1回目は広げる（最大値寄り）、2回目はならす
          b2[y * w + x] = pass === 0 ? Math.max(sum / n, mx * 0.85) : sum / n;
        }
      }
      a = b2;
    }
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let i = 0; i < N; i++) {
      if (a[i] < 0.2) continue;
      const px = i % w, py = (i / w) | 0;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
    if (x1 < x0) return null;

    // 3本に分ける（重なりをなめらかに。合わせると元の炎になる）
    const K = (x1 - x0) >= 18 ? 3 : 1;
    const centers = [];
    for (let k = 0; k < K; k++) centers.push(x0 + ((k + 0.5) * (x1 - x0 + 1)) / K);
    const weightAt = (k, x) => {
      if (K === 1) return 1;
      if (x <= centers[0]) return k === 0 ? 1 : 0;
      if (x >= centers[K - 1]) return k === K - 1 ? 1 : 0;
      for (let j = 0; j < K - 1; j++) {
        if (x >= centers[j] && x <= centers[j + 1]) {
          const t = (x - centers[j]) / (centers[j + 1] - centers[j]);
          if (k === j) return 1 - t;
          if (k === j + 1) return t;
          return 0;
        }
      }
      return 0;
    };
    const toUrl = (fn) => {
      const out = cx.createImageData(w, h);
      for (let i = 0; i < N; i++) out.data[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, fn(i))) * 255);
      const c2 = document.createElement('canvas');
      c2.width = w;
      c2.height = h;
      c2.getContext('2d').putImageData(out, 0, 0);
      return c2.toDataURL('image/png');
    };
    const bands = [];
    for (let k = 0; k < K; k++) {
      // 根元：その帯の炎のいちばん下
      let base = y0;
      const bx0 = Math.max(0, Math.floor(centers[k] - (x1 - x0 + 1) / (2 * K)));
      const bx1 = Math.min(w - 1, Math.ceil(centers[k] + (x1 - x0 + 1) / (2 * K)));
      for (let y = y0; y <= y1; y++) {
        for (let x = bx0; x <= bx1; x++) if (a[y * w + x] >= 0.5) { base = y; break; }
      }
      bands.push({ mask: toUrl((i) => a[i] * weightAt(k, i % w)), ox: centers[k] / w, oy: (base + 1) / h });
    }
    // 元の絵からくり抜くところ：炎のふちのにじみ（アンチエイリアス）が残らないよう 2px 広げる
    let hole = mask;
    for (let pass = 0; pass < 2; pass++) {
      const nx = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        if (hole[i]) { nx[i] = 1; continue; }
        const px = i % w, py = (i / w) | 0;
        if ((px > 0 && hole[i - 1]) || (px < w - 1 && hole[i + 1]) || (py > 0 && hole[i - w]) || (py < h - 1 && hole[i + w])) nx[i] = 1;
      }
      hole = nx;
    }
    return {
      base: toUrl((i) => 1 - Math.max(hole[i], a[i])),
      show: toUrl((i) => a[i] * 0.8),
      bands: bands,
      box: { x0: x0 / w, x1: (x1 + 1) / w, y0: y0 / h, y1: (y1 + 1) / h }
    };
  }

  function clearFlames(box) {
    box.classList.remove('has-flame');
    const img = box.querySelector('.stage-img');
    img.style.webkitMaskImage = '';
    img.style.maskImage = '';
    box.querySelector('.stage-flames').innerHTML = '';
  }

  // 切り出した炎を箱に入れる（取り込み画面のお試しでも使う）
  function applyFlame(box, result, url) {
    clearFlames(box);
    if (!result) return;
    const img = box.querySelector('.stage-img');
    img.style.webkitMaskImage = 'url("' + result.base + '")';
    img.style.maskImage = 'url("' + result.base + '")';
    const wrap = box.querySelector('.stage-flames');
    const speeds = [1, 0.82, 1.16];
    result.bands.forEach((b, k) => {
      const f = document.createElement('img');
      f.className = 'stage-flame';
      f.alt = '';
      f.src = url;
      f.style.webkitMaskImage = 'url("' + b.mask + '")';
      f.style.maskImage = 'url("' + b.mask + '")';
      f.style.transformOrigin = pct(b.ox) + ' ' + pct(b.oy);
      f.style.setProperty('--fl-k', String(speeds[k % 3]));
      f.style.setProperty('--fl-d', (-k * 0.37).toFixed(2) + 's');
      wrap.appendChild(f);
    });
    box.classList.add('has-flame');
  }

  function waitImage(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    if (img.decode) return img.decode().catch(() => new Promise((r) => { img.onload = r; img.onerror = r; }));
    return new Promise((r) => { img.onload = r; img.onerror = r; });
  }

  function setupFlames(box, img, useKey, url, frameCount) {
    // コマを切り替える絵は、コマの動きにまかせる
    if (frameCount > 1) {
      clearFlames(box);
      return;
    }
    const limit = stage.regions.fire[useKey] || null;
    const cacheKey = useKey + '|' + url + '|' + (limit ? JSON.stringify(limit) : '');
    const done = (res) => {
      if (box.getAttribute('data-use') !== useKey) return;
      applyFlame(box, res, url);
    };
    if (stage.flameCache.has(cacheKey)) {
      done(stage.flameCache.get(cacheKey));
      return;
    }
    waitImage(img).then(() => {
      const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 30));
      later(() => {
        let res = null;
        try { res = analyzeFlame(img, limit); } catch (e) { res = null; }
        stage.flameCache.set(cacheKey, res);
        done(res);
      });
    });
  }

  // ---------- ヒノアラシがときどき少し歩いて戻る ----------

  function canWander() {
    return stage.visible && stage.built && motionOk() && !stage.calm && document.visibilityState === 'visible' &&
      stage.fireMode !== 'fading' && stage.scene.hino !== 'hino_sleep';
  }

  function scheduleWander() {
    clearTimeout(stage.wanderTimer);
    stage.wanderTimer = null;
    if (!canWander()) {
      resetWander();
      return;
    }
    stage.wanderTimer = setTimeout(wanderOnce, 22000 + Math.random() * 26000);
  }

  function resetWander() {
    if (!stage.built) return;
    const hino = stage.el.querySelector('.stage-hino');
    hino.classList.remove('is-walking');
    hino.style.setProperty('--walk', '0px');
  }

  function wanderOnce() {
    if (!canWander()) {
      scheduleWander();
      return;
    }
    const hino = stage.el.querySelector('.stage-hino');
    const W = stage.el.clientWidth;
    const dist = Math.round(W * (0.05 + Math.random() * 0.06)) * (Math.random() < 0.5 ? -1 : 1);
    hino.classList.add('is-walking');
    hino.style.setProperty('--walk', dist + 'px');
    stage.wanderTimer = setTimeout(() => {
      hino.classList.remove('is-walking');
      stage.wanderTimer = setTimeout(() => {
        if (!canWander()) {
          resetWander();
          scheduleWander();
          return;
        }
        hino.classList.add('is-walking');
        hino.style.setProperty('--walk', '0px');
        stage.wanderTimer = setTimeout(() => {
          hino.classList.remove('is-walking');
          scheduleWander();
        }, 2600);
      }, 2500 + Math.random() * 3500);
    }, 2600);
  }

  // ---------- 動かす・止める（見えていないとき・視差効果を減らす・画面を閉じているときは止める） ----------

  // 2〜4コマの繰り返し（1コマなら CSS でゆっくり揺らすだけ）
  function updateFrameTimer() {
    const live = stage.visible && motionOk() && document.visibilityState === 'visible';
    const needTimer = live && stage.built &&
      Array.from(stage.el.querySelectorAll('.stage-char')).some((b) => Number(b.getAttribute('data-frames')) > 1);
    if (needTimer && !stage.frameTimer) {
      stage.frameTimer = setInterval(stepFrames, stage.calm ? 720 : 480);
    } else if (!needTimer && stage.frameTimer) {
      clearInterval(stage.frameTimer);
      stage.frameTimer = null;
    }
    if (stage.el) stage.el.classList.toggle('is-paused', !live);
    // 時間帯の色は1分ごとに見直す（見えているときだけ）
    if (live && stage.built && !stage.todTimer) {
      applyTimeOfDay();
      stage.todTimer = setInterval(applyTimeOfDay, 60000);
    } else if (!live && stage.todTimer) {
      clearInterval(stage.todTimer);
      stage.todTimer = null;
    }
    if (live) {
      if (!stage.wanderTimer) scheduleWander();
    } else {
      clearTimeout(stage.wanderTimer);
      stage.wanderTimer = null;
      resetWander();
    }
  }

  function stepFrames() {
    stage.frameTick++;
    stage.el.querySelectorAll('.stage-char').forEach((box) => {
      const useKey = box.getAttribute('data-use');
      const frames = useKey ? framesOf(useKey) : [];
      if (frames.length < 2 || box.classList.contains('is-sil')) return;
      const id = useKey + ':' + frames[stage.frameTick % frames.length];
      const url = stage.urls.get(id);
      if (url) box.querySelector('.stage-img').src = url;
    });
  }

  function reloadAssets() {
    stage.urls.forEach((url) => { try { URL.revokeObjectURL(url); } catch (e) {} });
    stage.urls.clear();
    stage.dims.clear();
    stage.flameCache.clear();
    stage.index = null;
    if (stage.el) {
      const bgImg = stage.el.querySelector('.bg-img');
      if (bgImg) bgImg.style.backgroundImage = '';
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
    if (on) layoutFrame();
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
    if (stage.fireMode === mode) return;
    stage.fireMode = mode;
    if (stage.el) stage.el.setAttribute('data-fire', mode);
    if (mode === 'fading') scheduleWander();
  }

  // v21：集中中は動きを小さく・ゆっくり（ほこりは出さない・歩き回らない）
  function setCalm(on) {
    on = Boolean(on);
    if (stage.calm === on) return;
    stage.calm = on;
    if (stage.el) stage.el.toggleAttribute('data-calm', on);
    if (stage.frameTimer) {
      clearInterval(stage.frameTimer);
      stage.frameTimer = null;
    }
    updateFrameTimer();
    scheduleWander();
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
    // 出し直したときも出てくる動きをつける
    bubble.style.animation = 'none';
    void bubble.offsetWidth;
    bubble.style.animation = '';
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
    setCalm: setCalm,
    timeOfDay: timeOfDay,
    sunTimes: sunTimes,
    // 取り込み画面のお試し用
    analyzeFlame: analyzeFlame,
    applyFlame: applyFlame,
    makeLid: makeLid,
    openImport: openImport,
    closeImport: closeImport,
    reload: reloadAssets
  };
})();
