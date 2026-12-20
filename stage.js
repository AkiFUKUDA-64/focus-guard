// stage.js — 集中ガード v27：ホームのステージ（背景・部屋の光・キャラ・吹き出しの層）と素材の保管庫（IndexedDB）
// ・v37：窓の外の絵（win_morning・win_day・win_evening・win_night）の取り込み枠。取り込んだら fg-assets-changed を知らせる
// ・v36：曲（bgm）の取り込み枠。鳴らさない理由が変わったら fg-quiet を知らせる（曲とチャイムは roomsound.js）
// ・v30：音を出さない間（setQuiet）。写真の画面を開いている間はヒノアラシも鳴かない
// ・v27：研究所の部屋の絵（lab_room）の取り込み枠と、絵の1コマ目を渡す口（figure）
// ・v26：右上の時計（取り込んだ時計盤＋アプリで描く針。日本時間で1分ごと。時計盤がなければシンプルな丸い文字盤）
// ・v24：ポーズの切り替え（状態・できごと・気まぐれ）・ときどきの仕草（跳ねる・首をかしげる・きょろきょろ・伸び）・ミニキャラも歩く・タップで反応・鳴き声（音量）
// ・v23：背景の絵を時間帯（草津の日の出・日の入り）で切り替え（ふわっと重ねる）。炎の根元は動かさず先だけ小さく揺らす。ミニキャラの目は白目・まぶたまで目全体
// ・v22：炎の見つけ方を直す（濃い暖色で、絵の外に面した一番大きなかたまりだけ。クリーム色・口・体の模様は入れない。輪郭線も一緒に切り出す）
// ・v22：ミニキャラの目を色で自動で見つけてまばたき（印を保存していないとき）。ヒノアラシはいつも目を閉じているのでまばたきしない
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
  const BUILD = 'v44';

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
    { key: 'hino_voice', kind: 'voice', label: '鳴き声', file: 'hino_鳴き声', alias: ['hino_voice'], frames: 8 },
    // v26：右上の時計の文字盤（針のない版。正方形。黒い背景は取り込むときに透明にする）
    { key: 'clock_face', kind: 'clock', label: '時計盤（針なし）', file: 'clock_face', alias: ['時計盤'], frames: 1 },
    // v27：研究所の部屋の絵（1枚。機械のタップ場所は研究所の画面で指でなぞって登録する。中身は lab.js）
    { key: 'lab_room', kind: 'lab', label: '研究所', file: 'lab_room', alias: ['研究所'], frames: 1 },
    // v36：机の場面で流す曲（何曲でも。ファイル名は bgm_曲1.mp3, bgm_曲2.mp3 …。流すのは roomsound.js）
    { key: 'bgm', kind: 'bgm', label: '曲', file: 'bgm_曲', alias: ['bgm'], frames: 12 },
    // v44：窓の外の環境音（草津の天気と時間帯で1つ選んで小さく流す。流すのは roomsound.js。決まりは曲と同じ）
    { key: 'amb_clear_day', kind: 'amb', label: '晴れ・昼', file: '環境音_晴昼', alias: ['amb_clear_day'], frames: 1 },
    { key: 'amb_clear_night', kind: 'amb', label: '晴れ・夜', file: '環境音_晴夜', alias: ['amb_clear_night'], frames: 1 },
    { key: 'amb_cloudy', kind: 'amb', label: 'くもり', file: '環境音_くもり', alias: ['amb_cloudy'], frames: 1 },
    { key: 'amb_light_rain', kind: 'amb', label: '小雨', file: '環境音_小雨', alias: ['amb_light_rain'], frames: 1 },
    { key: 'amb_heavy_rain', kind: 'amb', label: '大雨', file: '環境音_大雨', alias: ['amb_heavy_rain'], frames: 1 },
    { key: 'amb_thunder', kind: 'amb', label: '雷雨', file: '環境音_雷雨', alias: ['amb_thunder'], frames: 1 },
    { key: 'amb_snow', kind: 'amb', label: '雪', file: '環境音_雪', alias: ['amb_snow'], frames: 1 },
    { key: 'amb_wind', kind: 'amb', label: '強風', file: '環境音_強風', alias: ['amb_wind'], frames: 1 },
    // v37：机の場面の窓の外の絵（木だけ。朝・昼・夕方・夜。草津の日の出・日の入りで切り替える。使うのは room3d.js）
    { key: 'win_morning', kind: 'window', label: '朝', file: '窓_朝', alias: ['window_morning'], frames: 1 },
    { key: 'win_day', kind: 'window', label: '昼', file: '窓_昼', alias: ['window_day'], frames: 1 },
    { key: 'win_evening', kind: 'window', label: '夕方', file: '窓_夕方', alias: ['window_evening'], frames: 1 },
    { key: 'win_night', kind: 'window', label: '夜', file: '窓_夜', alias: ['window_night'], frames: 1 }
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
    // v37：机の場面（窓の絵）にも知らせる
    changed: () => { const p = reloadAssets(); window.dispatchEvent(new Event('fg-assets-changed')); return p; }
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
    eyeCache: new Map(),  // url -> 自動で見つけた目（ミニキャラ）
    bgDims: null,         // 背景の絵の大きさ（画面いっぱいに切り出す位置を計算する）
    resizeObs: null,
    todTimer: null,
    wanderTimer: null,
    wanderStep: 0,
    // v24：ポーズ。base＝状態に合わせたいつものポーズ（app.js が決める）、temp＝しばらくだけのポーズ（できごと・気まぐれ・タップ）
    base: { mini: 'pose1', hino: 'hino_idle' },
    temp: { mini: null, hino: null },
    tempTimers: { mini: null, hino: null },
    gestureTimer: null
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
          '<div class="bg-fade"></div>' +
          '<div class="fx-light">' + dustHtml() + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="stage-layer stage-chars">' +
        '<div class="stage-char stage-mini is-sil" data-char="mini"><div class="stage-act">' + SIL_MINI + '<img class="stage-img" alt="" decoding="async" /><div class="stage-lids"></div></div></div>' +
        '<div class="stage-char stage-hino is-sil" data-char="hino"><div class="stage-act">' + SIL_HINO + '<img class="stage-img" alt="" decoding="async" /><div class="stage-flames"></div><div class="stage-lids"></div></div></div>' +
      '</div>' +
      '<div class="stage-layer stage-tint"></div>' +
      '<div class="stage-layer stage-bubble-layer">' +
        '<div class="stage-bubble hidden" role="status" aria-live="polite"><span class="stage-bubble-text"></span></div>' +
      '</div>' +
      '<div class="stage-corner"></div>';
    el.setAttribute('data-fire', stage.fireMode);
    el.toggleAttribute('data-calm', stage.calm);
    // v24：キャラに触ると反応する
    el.querySelectorAll('.stage-char').forEach((box) => {
      box.addEventListener('click', () => onTap(box.getAttribute('data-char')));
    });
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

    applyBg();
    applyRoom();

    applyChar('mini', sc.mini, 'pose1');
    applyChar('hino', sc.hino, 'hino_idle');
    updateFrameTimer();
  }

  // 背景：まずグラデーション（data-bg）を出し、素材があれば上に重ねる。
  // v23：絵が変わるとき（時間帯の切り替え）は、前の絵を上に残してふわっと消す
  function applyBg() {
    const el = stage.el;
    const sc = stage.scene;
    const bgEl = el.querySelector('.stage-bg');
    const bgImg = el.querySelector('.bg-img');
    const fadeEl = el.querySelector('.bg-fade');
    bgEl.setAttribute('data-bg', sc.bg);
    const want = sc.bg;
    const bgKey = resolveSlot(sc.bg, null) || resolveSlot('bg_noon', null);
    // 時間帯に合った夕方・夜の絵が出ているか（出ていれば、上に重ねる時間帯の色を薄くする）
    el.toggleAttribute('data-bg-matched', !!bgKey && bgKey === sc.bg && sc.bg !== 'bg_noon');
    if (bgKey) {
      const id = bgKey + ':1';
      urlFor(id).then((url) => {
        if (!url || stage.scene.bg !== want) return;
        const css = 'url("' + url + '")';
        const before = bgImg.style.backgroundImage;
        if (before === css) return;
        if (before && fadeEl && motionOk()) {
          fadeEl.classList.remove('is-going');
          fadeEl.style.backgroundImage = before;
          void fadeEl.offsetWidth;
          fadeEl.classList.add('is-on');
          requestAnimationFrame(() => requestAnimationFrame(() => fadeEl.classList.add('is-going')));
          clearTimeout(stage.fadeTimer);
          stage.fadeTimer = setTimeout(() => {
            fadeEl.classList.remove('is-on', 'is-going');
            fadeEl.style.backgroundImage = '';
          }, 3200);
        }
        stage.bgDims = stage.dims.get(id) || null;
        bgImg.style.backgroundImage = css;
        el.querySelectorAll('.bg-curtain').forEach((c) => { c.style.backgroundImage = css; });
        bgEl.classList.add('has-img');
        layoutFrame();
      });
    } else {
      bgImg.style.backgroundImage = '';
      bgEl.classList.remove('has-img');
      stage.bgDims = null;
      layoutFrame();
    }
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

  // v23：時間帯で背景の絵も切り替える（朝と昼＝昼の絵・夕方＝夕方の絵・夜＝夜の絵。絵がなければ昼の絵）
  const TOD_BG = { morning: 'bg_noon', day: 'bg_noon', evening: 'bg_evening', night: 'bg_night' };

  function applyTimeOfDay() {
    if (!stage.el) return;
    const tod = timeOfDay();
    stage.el.setAttribute('data-tod', tod);
    const bg = TOD_BG[tod];
    if (stage.scene.bg !== bg) {
      stage.scene.bg = bg;
      if (stage.built) applyBg();
    }
  }

  // ---------- キャラ ----------

  function applyChar(which, key, fallbackKey) {
    const box = stage.el.querySelector('.stage-char[data-char="' + which + '"]');
    if (!box) return;
    box.setAttribute('data-pose', key);
    const useKey = resolveSlot(key, fallbackKey);
    const img = box.querySelector('.stage-img');
    applyLids(box, which === 'mini' ? useKey : null);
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
        if (which === 'mini') setupEyes(box, img, useKey, url, frames.length);
      } else {
        box.classList.add('is-sil');
      }
    });
    // 残りのコマも先に読んでおく
    frames.slice(1).forEach((f) => urlFor(useKey + ':' + f));
  }

  // まばたき（ミニキャラだけ）：取り込み画面で印をつけた目の上に、まぶたの色を短く重ねる（印がなければ自動で見つけた目に。setupEyes）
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

  // v22：ミニキャラの目を色で自動で見つける（印を保存していないとき）。v23：瞳だけでなく白目・上の黒いふちとまつげまで目全体
  // ・青い目（青〜水色の濃い色）のかたまりのうち、まわりが肌色に囲まれているものだけを目の候補にする
  //   （服の青はまわりが肌色ではないので入らない。眉・口は青くないので入らない）
  // ・候補から「大きさが近く、高さがそろい、左右に離れた2つ」を選ぶ（絵の上半分にあるもの）
  // ・青のまわりの黒いふち・まつげまで広げて楕円にし、まぶたの色は目のすぐ下の肌の色から取る
  // 見つからないときは null（取り込み画面で囲む）
  function detectEyes(img) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return null;
    const sc = Math.min(1, 320 / Math.max(iw, ih));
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
    const blue = new Uint8Array(N);
    const skin = new Uint8Array(N);
    const dark = new Uint8Array(N);
    let top = h, bottom = -1;
    for (let i = 0; i < N; i++) {
      const p = i * 4;
      if (data[p + 3] < 160) continue;
      const y = (i / w) | 0;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const s = max ? (max - min) / max : 0;
      const v = max / 255;
      const hue = hueOf(r, g, b, max, min);
      if (hue >= 175 && hue <= 265 && s >= 0.3 && v >= 0.25) blue[i] = 1;
      else if ((hue <= 50 || hue >= 340) && s >= 0.04 && s <= 0.5 && v >= 0.68) skin[i] = 1;
      if (v < 0.4) dark[i] = 1;
    }
    if (bottom < 0) return null;
    const figH = bottom - top + 1;

    // 青のかたまり（8方向）
    const lab = new Int32Array(N).fill(-1);
    const comps = [];
    const stack = [];
    for (let i = 0; i < N; i++) {
      if (!blue[i] || lab[i] >= 0) continue;
      const c = { n: 0, x0: w, y0: h, x1: -1, y1: -1 };
      lab[i] = comps.length;
      stack.push(i);
      while (stack.length) {
        const j = stack.pop();
        const x = j % w, y = (j / w) | 0;
        c.n++;
        if (x < c.x0) c.x0 = x;
        if (x > c.x1) c.x1 = x;
        if (y < c.y0) c.y0 = y;
        if (y > c.y1) c.y1 = y;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const k = ny * w + nx;
            if (blue[k] && lab[k] < 0) { lab[k] = comps.length; stack.push(k); }
          }
        }
      }
      comps.push(c);
    }
    // 白いハイライトや黒目で分かれた近いかたまりはまとめる
    const minN = Math.max(6, N * 0.00015);
    let boxes = comps.filter((c) => c.n >= 3).map((c) => ({ n: c.n, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }));
    let merged = true;
    while (merged) {
      merged = false;
      for (let a = 0; a < boxes.length && !merged; a++) {
        for (let b = a + 1; b < boxes.length && !merged; b++) {
          const A = boxes[a], B = boxes[b];
          const pad = Math.max(1, Math.round(0.25 * Math.min(Math.max(A.x1 - A.x0, A.y1 - A.y0), Math.max(B.x1 - B.x0, B.y1 - B.y0))));
          if (A.x0 - pad <= B.x1 && B.x0 - pad <= A.x1 && A.y0 - pad <= B.y1 && B.y0 - pad <= A.y1) {
            boxes[a] = { n: A.n + B.n, x0: Math.min(A.x0, B.x0), y0: Math.min(A.y0, B.y0), x1: Math.max(A.x1, B.x1), y1: Math.max(A.y1, B.y1) };
            boxes.splice(b, 1);
            merged = true;
          }
        }
      }
    }

    // 目の候補：ほどよい大きさ・ほぼ丸〜縦長・絵の上の方・まわりが肌色
    const cands = [];
    boxes.forEach((B) => {
      if (B.n < minN) return;
      const bw = B.x1 - B.x0 + 1, bh = B.y1 - B.y0 + 1;
      if (bw > w * 0.35 || bh > figH * 0.35) return;
      const ratio = bh / bw;
      if (ratio < 0.5 || ratio > 3) return;
      // 塗りの割合（服のような細い線・ふちだけのものは除く）
      if (B.n < bw * bh * 0.3) return;
      const ecx = (B.x0 + B.x1) / 2, ecy = (B.y0 + B.y1) / 2;
      if (ecy > top + figH * 0.62) return;
      // まわり（大きさの1.0〜1.9倍の輪）を見て、肌色の割合を数える。黒いふち・まつげは数えない
      let skinN = 0, other = 0;
      for (let t = 0; t < 48; t++) {
        const ang = (t / 48) * Math.PI * 2;
        for (const k of [1.45, 1.9]) {
          const x = Math.round(ecx + Math.cos(ang) * (bw / 2) * k);
          const y = Math.round(ecy + Math.sin(ang) * (bh / 2) * k);
          if (x < 0 || y < 0 || x >= w || y >= h) { other++; continue; }
          const q = y * w + x;
          if (skin[q]) skinN++;
          else if (!dark[q]) other++;
        }
      }
      const frac = skinN / Math.max(1, skinN + other);
      if (frac < 0.45) return;
      cands.push({ B: B, bw: bw, bh: bh, cx: ecx, cy: ecy, frac: frac });
    });
    if (cands.length < 2) return null;

    // 2つ組：大きさが近い・高さがそろう・左右に離れている
    let best = null;
    for (let a = 0; a < cands.length; a++) {
      for (let b = a + 1; b < cands.length; b++) {
        const A = cands[a], B = cands[b];
        const sizeR = Math.max(A.B.n, B.B.n) / Math.min(A.B.n, B.B.n);
        if (sizeR > 2.2) continue;
        const mh = (A.bh + B.bh) / 2, mw = (A.bw + B.bw) / 2;
        if (Math.abs(A.cy - B.cy) > mh * 0.5) continue;
        const dx = Math.abs(A.cx - B.cx);
        if (dx < mw * 1.3 || dx > mw * 8) continue;
        const score = (A.B.n + B.B.n) * (A.frac + B.frac) / sizeR;
        if (!best || score > best.score) best = { score: score, pair: [A, B] };
      }
    }
    if (!best) return null;

    // v23：目全体（青い瞳・白目・上の黒いふちとまつげ・下のふち）を見つける。
    // 青い瞳から、つながっている黒と白をたどる（目のまわりの範囲だけ。眉は肌で離れているので入らない）
    const isWhite = (q) => {
      const p = q * 4;
      if (data[p + 3] < 160) return false;
      const mx = Math.max(data[p], data[p + 1], data[p + 2]), mn = Math.min(data[p], data[p + 1], data[p + 2]);
      return mx >= 200 && (mx - mn) / mx < 0.09;
    };
    const out = best.pair.sort((p, q) => p.cx - q.cx).map((E) => {
      const B = E.B;
      const gx0 = Math.max(0, Math.round(B.x0 - E.bw)), gx1 = Math.min(w - 1, Math.round(B.x1 + E.bw));
      const gy0 = Math.max(0, Math.round(B.y0 - E.bh * 0.6)), gy1 = Math.min(h - 1, Math.round(B.y1 + E.bh * 0.35));
      const eye = new Uint8Array(N);
      const q2 = [];
      for (let y = B.y0; y <= B.y1; y++) {
        for (let x = B.x0; x <= B.x1; x++) { const i = y * w + x; if (blue[i]) { eye[i] = 1; q2.push(i); } }
      }
      let x0 = B.x0, x1 = B.x1, y0 = B.y0, y1 = B.y1;
      for (let qh = 0; qh < q2.length; qh++) {
        const p = q2[qh];
        const px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = px + dx, ny = py + dy;
            if (nx < gx0 || nx > gx1 || ny < gy0 || ny > gy1) continue;
            const q = ny * w + nx;
            if (eye[q] || !(blue[q] || dark[q] || isWhite(q))) continue;
            eye[q] = 1;
            q2.push(q);
          }
        }
      }
      // 眉（目の上で、肌の次に出てくる目でないもの）の一番下
      let browY = -1;
      for (let x = x0; x <= x1; x++) {
        for (let y = y0 - 1; y >= Math.max(0, y0 - E.bh); y--) {
          const q = y * w + x;
          if (eye[q]) break;
          if (skin[q]) continue;
          if (y > browY) browY = y;
          break;
        }
      }
      // まぶたの色：目のすぐ下の肌の色のまん中の値
      const rs = [], gs = [], bs = [];
      const sy0 = y1 + 1, sy1 = Math.min(h - 1, y1 + Math.max(2, Math.round((y1 - y0) * 0.4)));
      for (let y = sy0; y <= sy1; y++) {
        for (let x = Math.round(x0 + (x1 - x0) * 0.2); x <= Math.round(x1 - (x1 - x0) * 0.2); x++) {
          const q = y * w + x;
          if (!skin[q]) continue;
          rs.push(data[q * 4]); gs.push(data[q * 4 + 1]); bs.push(data[q * 4 + 2]);
        }
      }
      const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
      const color = rs.length ? 'rgb(' + med(rs) + ', ' + med(gs) + ', ' + med(bs) + ')' : '#f3d6c4';
      const r3 = (v) => Math.round(v * 1000) / 1000;
      let ecy = (y0 + y1 + 1) / 2, ery = (y1 - y0 + 1) / 2;
      const bottom = ecy + ery * 1.12;
      if (browY >= 0 && ecy - ery * 1.12 < browY + 1) {
        // 下のはしはそのまま、上のはしを眉のすぐ下までにする
        ery = (bottom - (browY + 1)) / 2 / 1.12;
        ecy = bottom - ery * 1.12;
      }
      return {
        cx: r3((x0 + x1 + 1) / 2 / w),
        cy: r3(ecy / h),
        rx: r3((x1 - x0 + 1) / 2 / w),
        ry: r3(ery / h),
        color: color,
        auto: true
      };
    });
    return out;
  }

  // ミニキャラ：印を保存していれば印を、なければ自動で見つけた目を使う（コマ送りの絵はしない）
  function setupEyes(box, img, useKey, url, frameCount) {
    const lids = box.querySelector('.stage-lids');
    if (frameCount > 1 || (stage.regions.eyes[useKey] || []).length) return;
    const done = (eyes) => {
      if (box.getAttribute('data-use') !== useKey) return;
      lids.innerHTML = '';
      (eyes || []).forEach((e) => lids.appendChild(makeLid(e)));
    };
    if (stage.eyeCache.has(url)) {
      done(stage.eyeCache.get(url));
      return;
    }
    waitImage(img).then(() => {
      const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 30));
      later(() => {
        let res = null;
        try { res = detectEyes(img); } catch (e) { res = null; }
        stage.eyeCache.set(url, res);
        done(res);
      });
    });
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

  // v22：炎だけを確実に切り出す
  // 1) 色：赤〜オレンジ〜黄の「濃い」色だけ（彩度の低いクリーム色＝顔・お腹・腕・足は入れない）
  // 2) つながり：その色のかたまりのうち、絵の外（透明な背景）に面しているものだけ。
  //    口の中や背中の丸い模様のように、体の内側にある赤い部分は外に面していないので入れない
  // 3) 一番大きなかたまり（背中から外へ広がる炎）と、それと同じくらい大きく外に面した近くのかたまりだけを残す
  // 4) 炎の中の穴（淡い芯など）を埋め、炎のふちの輪郭線とにじみ（背景側だけ）も炎に含める（残ると二重に見えるため）
  // img: 読み込み済みの絵。limit: 探す範囲（楕円。任意）
  // いちばん大きく揺れたとき（camp.css の [data-fire="big"] と @keyframes fg-flame に合わせる）：[横の倍率, 縦の倍率, 傾き tan]
  const FLAME_WORST = (function () {
    const sz = 1.05, sy = 1.04, amp = 1.6 * Math.PI / 180;
    const out = [];
    [Math.tan(amp), -Math.tan(amp)].forEach((t) => {
      out.push([sz * 1.005, sz * sy, t]);
      out.push([sz, sz, t]);
    });
    return out;
  })();

  function analyzeFlame(img, limit) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return null;
    const sc = Math.min(1, 360 / Math.max(iw, ih));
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
    const alpha = new Uint8Array(N);
    const warm = new Uint8Array(N);
    const pale = new Uint8Array(N);   // 淡い黄色（炎の芯にも、顔やお腹のクリーム色にもある色。炎に囲まれたところだけ炎にする）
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
        alpha[i] = data[o + 3];
        if (data[o + 3] < 160 || !inLimit(x, y)) continue;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const v = max / 255;
        const s = max ? (max - min) / max : 0;
        const hue = hueOf(r, g, b, max, min);
        if ((hue <= 60 || hue >= 340) && s >= 0.55 && v >= 0.45 && r === max) warm[i] = 1;
        else if (hue >= 30 && hue <= 70 && s >= 0.1 && v >= 0.82) pale[i] = 1;
      }
    }

    // 8方向のとなり
    const nbr = (p, fn) => {
      const px = p % w, py = (p / w) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = py + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = px + dx;
          if (xx < 0 || xx >= w) continue;
          fn(yy * w + xx);
        }
      }
    };
    // 何かからの距離（マス目の数・8方向）
    const queue = new Int32Array(N);
    const distFrom = (isSrc, cap) => {
      const d = new Uint16Array(N).fill(65535);
      let qh = 0, qt = 0;
      for (let i = 0; i < N; i++) if (isSrc(i)) { d[i] = 0; queue[qt++] = i; }
      while (qh < qt) {
        const p = queue[qh++];
        if (d[p] >= cap) continue;
        nbr(p, (q) => { if (d[q] > d[p] + 1) { d[q] = d[p] + 1; queue[qt++] = q; } });
      }
      return d;
    };

    // 透明な背景（絵の外）からの距離
    const distOut = distFrom((i) => alpha[i] < 128, 64);
    const reach = Math.max(2, Math.round(Math.max(w, h) * 0.012)); // 輪郭線の太さぶん

    // 濃い暖色のかたまり
    const comp = new Int32Array(N).fill(-1);
    const comps = [];
    for (let i = 0; i < N; i++) {
      if (!warm[i] || comp[i] >= 0) continue;
      const id = comps.length;
      let qh = 0, qt = 0;
      queue[qt++] = i;
      comp[i] = id;
      const c = { size: 0, x0: w, x1: 0, y0: h, y1: 0, edge: 0 };
      while (qh < qt) {
        const p = queue[qh++];
        c.size++;
        const px = p % w, py = (p / w) | 0;
        if (px < c.x0) c.x0 = px;
        if (px > c.x1) c.x1 = px;
        if (py < c.y0) c.y0 = py;
        if (py > c.y1) c.y1 = py;
        if (distOut[p] <= reach + 1) c.edge++;
        nbr(p, (q) => { if (warm[q] && comp[q] < 0) { comp[q] = id; queue[qt++] = q; } });
      }
      comps.push(c);
    }
    // 外に面しているかたまりだけが炎の候補（体の内側の赤は外に面していない）
    const outer = comps.filter((c) => c.edge >= Math.max(3, c.size * 0.04));
    if (!outer.length) return null;
    const main = outer.reduce((a, b) => (b.size > a.size ? b : a));
    if (main.size < Math.max(30, N * 0.002)) return null;
    const padX = (main.x1 - main.x0 + 1) * 0.3;
    const padY = (main.y1 - main.y0 + 1) * 0.3;
    const keep = comps.map((c) => c === main || (outer.indexOf(c) >= 0 && c.size >= main.size * 0.15 &&
      c.x1 >= main.x0 - padX && c.x0 <= main.x1 + padX && c.y1 >= main.y0 - padY && c.y0 <= main.y1 + padY));
    const F = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (comp[i] >= 0 && keep[comp[i]]) F[i] = 1;

    // 炎の中の穴を埋める（絵のふちから炎以外をたどって行けないところ＝炎に囲まれたところ）
    {
      const seen = new Uint8Array(N);
      let qh = 0, qt = 0;
      for (let x = 0; x < w; x++) { [x, (h - 1) * w + x].forEach((p) => { if (!F[p] && !seen[p]) { seen[p] = 1; queue[qt++] = p; } }); }
      for (let y = 0; y < h; y++) { [y * w, y * w + w - 1].forEach((p) => { if (!F[p] && !seen[p]) { seen[p] = 1; queue[qt++] = p; } }); }
      while (qh < qt) {
        const p = queue[qh++];
        const px = p % w, py = (p / w) | 0;
        const n4 = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1];
        for (let k = 0; k < 4; k++) {
          const q = n4[k];
          if (q >= 0 && !F[q] && !seen[q]) { seen[q] = 1; queue[qt++] = q; }
        }
      }
      for (let i = 0; i < N; i++) if (!F[i] && !seen[i]) F[i] = 1;
    }

    // 炎の淡い芯：淡い黄色のうち、同じ行の左右と、同じ列の上に炎があるところだけ（顔・お腹のクリーム色は炎に囲まれていない）
    {
      const leftF = new Int32Array(N).fill(-1), rightF = new Int32Array(N).fill(-1), upF = new Int32Array(N).fill(-1);
      for (let y = 0; y < h; y++) {
        let last = -1;
        for (let x = 0; x < w; x++) { const i = y * w + x; if (F[i]) last = x; leftF[i] = last; }
        last = -1;
        for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (F[i]) last = x; rightF[i] = last; }
      }
      for (let x = 0; x < w; x++) {
        let last = -1;
        for (let y = 0; y < h; y++) { const i = y * w + x; if (F[i]) last = y; upF[i] = last; }
      }
      const span = Math.max(w, h) * 0.25;
      const core = (i) => {
        const x = i % w, y = (i / w) | 0;
        return pale[i] && leftF[i] >= 0 && rightF[i] >= 0 && upF[i] >= 0 &&
          x - leftF[i] <= span && rightF[i] - x <= span && y - upF[i] <= span;
      };
      // 炎につながっている芯だけを広げて足す
      let qh = 0, qt = 0;
      for (let i = 0; i < N; i++) if (F[i]) queue[qt++] = i;
      while (qh < qt) {
        const p = queue[qh++];
        nbr(p, (q) => { if (!F[q] && core(q)) { F[q] = 1; queue[qt++] = q; } });
      }
    }

    // 炎のふちの輪郭線とにじみ：炎のすぐそばで、しかも背景のすぐそばのところだけ（体の側は入れない）
    const distF = distFrom((i) => F[i] === 1, reach + 1);
    const R = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (F[i]) { R[i] = 1; continue; }
      // 背景側（透明なところも含む）は炎のまわり reach マスまで炎に含める：縮めた絵では消えている薄いにじみも残さない
      if (distF[i] <= reach && distOut[i] <= reach) R[i] = 1;
    }

    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let i = 0; i < N; i++) {
      if (!R[i]) continue;
      const px = i % w, py = (i / w) | 0;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
    if (x1 < x0) return null;

    // 3本に分ける（重なりはなめらかに。3本を合わせるとちょうど元の炎）
    const K = (x1 - x0) >= 24 ? 3 : 1;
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

    // v23：根元は動かさない。体（炎でない不透明なところ＝背中・頭）から m マス以内の炎は元の絵に残し、その先だけを揺らす。
    // m は「いちばん大きく揺れたときに、揺れる炎が体（頭）にかからない」いちばん小さい値（最低でも少し余裕をとる）
    const maxD = Math.max(w, h);
    const distB = distFrom((i) => alpha[i] >= 128 && !R[i], Math.round(maxD * 0.45));
    const fade = Math.max(2, Math.round(maxD * 0.03));
    const isBody = (q) => alpha[q] >= 128 && !R[q];
    const mvAt = (i, m) => (R[i] ? Math.max(0, Math.min(1, (distB[i] - m) / fade)) : 0);
    const tryMargin = (m) => {
      const out = [];
      let hits = 0, moving = 0;
      for (let k = 0; k < K; k++) {
        const pts = [];
        let bx0 = w, bx1 = -1, by1 = -1;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const i = y * w + x;
            if (!R[i] || mvAt(i, m) * weightAt(k, x) < 0.5) continue;
            pts.push(i);
            if (x < bx0) bx0 = x;
            if (x > bx1) bx1 = x;
            if (y > by1) by1 = y;
          }
        }
        if (!pts.length) { out.push({ ox: centers[k], oy: y1 + 1 }); continue; }
        moving += pts.length;
        const oy = by1 + 1;
        // 揺れの中心（横）は、炎のはし・まん中のうち体にかからないほうを選ぶ
        let best = null;
        [bx0, centers[k], bx1 + 1].forEach((ox) => {
          let n = 0;
          for (let p = 0; p < pts.length; p++) {
            const i = pts[p];
            const dx = (i % w) + 0.5 - ox, dy = ((i / w) | 0) + 0.5 - oy;
            for (let t = 0; t < FLAME_WORST.length; t++) {
              const T = FLAME_WORST[t];
              const nx = Math.floor(ox + T[0] * (dx + T[2] * dy));
              const ny = Math.floor(oy + T[1] * dy);
              if (nx >= 0 && ny >= 0 && nx < w && ny < h && isBody(ny * w + nx)) { n++; break; }
            }
          }
          if (!best || n < best.n) best = { n: n, ox: ox };
        });
        hits += best.n;
        out.push({ ox: best.ox, oy: oy });
      }
      return { m: m, pivots: out, hits: hits, moving: moving };
    };
    let pick = null;
    const step = Math.max(1, Math.round(maxD * 0.012));
    for (let m = Math.max(2, Math.round(maxD * 0.03)); m <= maxD * 0.25; m += step) {
      const r = tryMargin(m);
      if (!pick || r.hits < pick.hits) pick = r;
      if (r.hits <= Math.max(2, r.moving * 0.002)) { pick = r; break; }
    }
    const M = pick.m;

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
      bands.push({ mask: toUrl((i) => R[i] * mvAt(i, M) * weightAt(k, i % w)), ox: pick.pivots[k].ox / w, oy: pick.pivots[k].oy / h });
    }
    // 元の絵からは揺れる部分 R×(揺れの割合) をちょうどくり抜く（根元は元の絵のまま。重ねるとぴったり元の絵になる）
    return {
      base: toUrl((i) => 1 - R[i] * mvAt(i, M)),
      // 取り込み画面の水色：揺れるところは濃く、動かさない根元は薄く
      show: toUrl((i) => R[i] * (0.3 + 0.55 * mvAt(i, M))),
      bands: bands,
      still: M / maxD,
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

  // ---------- ヒノアラシとミニキャラが、ときどき少し歩いて戻る（1人ずつ） ----------

  function charBox(which) {
    return stage.el ? stage.el.querySelector('.stage-char[data-char="' + which + '"]') : null;
  }

  // 寝ている・うとうとしているポーズ
  function isAsleep(which) {
    const p = stage.scene[which];
    return p === 'pose6' || p === 'pose7' || p === 'hino_sleep';
  }

  function canWander() {
    return stage.visible && stage.built && motionOk() && !stage.calm && document.visibilityState === 'visible' &&
      stage.fireMode !== 'fading';
  }

  function scheduleWander() {
    clearTimeout(stage.wanderTimer);
    stage.wanderTimer = null;
    if (!canWander()) {
      resetWander();
      return;
    }
    stage.wanderTimer = setTimeout(wanderOnce, 20000 + Math.random() * 24000);
  }

  function resetWander() {
    if (!stage.built) return;
    ['mini', 'hino'].forEach((w) => {
      const box = charBox(w);
      box.classList.remove('is-walking');
      box.style.setProperty('--walk', '0px');
    });
  }

  function wanderOnce() {
    if (!canWander()) {
      scheduleWander();
      return;
    }
    const who = ['mini', 'hino'].filter((w) => !isAsleep(w));
    if (!who.length) {
      scheduleWander();
      return;
    }
    const which = who[Math.floor(Math.random() * who.length)];
    const box = charBox(which);
    const W = stage.el.clientWidth;
    // ミニキャラは左寄り、ヒノアラシは右寄りに歩く（2人がぶつからないように）
    let dist = which === 'mini'
      ? Math.round(W * (0.03 + Math.random() * 0.04)) * (Math.random() < 0.6 ? -1 : 1)
      : Math.round(W * (0.05 + Math.random() * 0.06)) * (Math.random() < 0.6 ? 1 : -1);
    // 画面の外へは出ない（ミニキャラはヒノアラシのほうへ歩きすぎない）
    const rect = box.getBoundingClientRect();
    const roomL = Math.max(0, rect.left - 4);
    const roomR = Math.max(0, W - rect.right - 4);
    if (dist < 0) dist = -Math.min(-dist, roomL || (which === 'hino' ? W * 0.08 : 0));
    else dist = Math.min(dist, which === 'mini' ? W * 0.05 : roomR);
    if (Math.abs(dist) < 6) dist = which === 'mini' ? Math.round(W * 0.04) : -Math.round(W * 0.06);
    box.classList.add('is-walking');
    box.style.setProperty('--walk', Math.round(dist) + 'px');
    stage.wanderTimer = setTimeout(() => {
      box.classList.remove('is-walking');
      stage.wanderTimer = setTimeout(() => {
        if (!canWander()) {
          resetWander();
          scheduleWander();
          return;
        }
        box.classList.add('is-walking');
        box.style.setProperty('--walk', '0px');
        stage.wanderTimer = setTimeout(() => {
          box.classList.remove('is-walking');
          scheduleWander();
        }, 2600);
      }, 2500 + Math.random() * 3500);
    }, 2600);
  }

  // ---------- v24：ポーズの切り替え・仕草・タップ・鳴き声 ----------

  // いまのポーズ＝しばらくだけのポーズ（あれば）か、いつものポーズ
  function refreshPoses() {
    const sc = stage.scene;
    ['mini', 'hino'].forEach((w) => {
      const want = stage.temp[w] || stage.base[w];
      if (sc[w] === want) return;
      sc[w] = want;
      if (stage.built) applyChar(w, want, w === 'mini' ? 'pose1' : 'hino_idle');
    });
    if (stage.built) updateFrameTimer();
  }

  // しばらくだけ別のポーズにする（その絵を取り込んでいなければ何もしない）
  function flashPose(which, key, ms) {
    if (!resolveSlot(key, null)) return false;
    clearTimeout(stage.tempTimers[which]);
    stage.temp[which] = key;
    refreshPoses();
    stage.tempTimers[which] = setTimeout(() => {
      stage.temp[which] = null;
      refreshPoses();
    }, ms || 3000);
    return true;
  }

  // 仕草：跳ねる（g-hop）・首をかしげる（g-tilt）・きょろきょろ（g-look）・伸び（g-stretch）・びっくり（g-jump）・小さくうなずく（g-nod）
  const GESTURE_CLASSES = ['g-hop', 'g-tilt', 'g-look', 'g-stretch', 'g-jump', 'g-nod'];
  function gesture(which, name) {
    if (!stage.built || !motionOk()) return;
    const box = charBox(which);
    if (!box || box.classList.contains('is-walking')) return;
    const act = box.querySelector('.stage-act');
    GESTURE_CLASSES.forEach((c) => act.classList.remove(c));
    void act.offsetWidth;
    act.classList.add(name);
    clearTimeout(act._gestureTimer);
    act._gestureTimer = setTimeout(() => act.classList.remove(name), 2400);
  }

  function canGesture() {
    return stage.visible && stage.built && motionOk() && !stage.calm && document.visibilityState === 'visible';
  }

  function scheduleGesture() {
    clearTimeout(stage.gestureTimer);
    stage.gestureTimer = null;
    if (!canGesture()) return;
    stage.gestureTimer = setTimeout(gestureOnce, 14000 + Math.random() * 22000);
  }

  // ときどき：仕草か、気まぐれのポーズ（手を振る・応援・喜ぶ）
  function gestureOnce() {
    if (canGesture()) {
      const who = ['mini', 'hino'].filter((w) => !isAsleep(w));
      if (who.length) {
        const which = who[Math.floor(Math.random() * who.length)];
        let done = false;
        if (Math.random() < 0.3) {
          done = which === 'mini'
            ? flashPose('mini', Math.random() < 0.5 ? 'pose3' : 'pose4', 3500)
            : flashPose('hino', 'hino_happy', 3500);
        }
        if (!done) {
          const list = which === 'hino' ? ['g-hop', 'g-tilt', 'g-look', 'g-stretch'] : ['g-hop', 'g-tilt', 'g-look', 'g-stretch'];
          gesture(which, list[Math.floor(Math.random() * list.length)]);
        }
      }
    }
    scheduleGesture();
  }

  // タップ：びっくり・跳ねる（ヒノアラシは鳴く）。集中中は小さくうなずくだけで鳴かない。寝ているときも小さく
  function onTap(which) {
    if (!stage.visible) return;
    if (stage.calm || isAsleep(which)) {
      gesture(which, 'g-nod');
      return;
    }
    gesture(which, Math.random() < 0.5 ? 'g-jump' : 'g-hop');
    if (which === 'hino') {
      flashPose('hino', 'hino_tap', 1600);
      playVoice(false);
    }
  }

  // できごとに合わせて（app.js から）：done＝完了／morning＝おはよう／start＝始まり／break＝休憩／error＝通信エラー
  function react(kind) {
    if (!stage.built) return;
    if (kind === 'done') {
      flashPose('mini', 'pose4', 5000);
      flashPose('hino', 'hino_happy', 5000);
      gesture('mini', 'g-hop');
      gesture('hino', 'g-hop');
    } else if (kind === 'morning') {
      flashPose('mini', 'pose3', 4500);
      gesture('hino', 'g-stretch');
    } else if (kind === 'start') {
      flashPose('mini', 'pose4', 2500);
    } else if (kind === 'break') {
      gesture('mini', 'g-stretch');
    } else if (kind === 'error') {
      flashPose('mini', 'pose8', 5000);
      gesture('mini', 'g-tilt');
    }
  }

  // 鳴き声：オンオフと音量はこの端末に保存（iPhone は音量を Web Audio で変える）
  const SOUND_KEY = 'fg_sound_v1';
  function soundSettings() {
    try {
      const v = JSON.parse(localStorage.getItem(SOUND_KEY) || 'null');
      if (v && typeof v.on === 'boolean') return { on: v.on, vol: Math.max(0, Math.min(1, Number(v.vol))) || 0 };
    } catch (e) {}
    return { on: true, vol: 0.6 };
  }

  function setSoundSettings(next) {
    const cur = soundSettings();
    const v = { on: next && typeof next.on === 'boolean' ? next.on : cur.on, vol: next && next.vol != null ? Math.max(0, Math.min(1, Number(next.vol) || 0)) : cur.vol };
    try { localStorage.setItem(SOUND_KEY, JSON.stringify(v)); } catch (e) {}
    return v;
  }

  let audioCtx = null;
  const voiceBuffers = new Map();
  function hasVoice() {
    return Boolean(stage.index && (stage.index.get('hino_voice') || []).length);
  }

  // force：試しに鳴らす（オフでも鳴らす）。鳴らせたら true
  // v30：音を出してはいけない間（写真の画面を開いている間など）。理由ごとに入れて、どれか1つでもあれば鳴らさない
  const quietReasons = new Set();
  function setQuiet(reason, on) {
    const had = quietReasons.has(reason);
    if (on) quietReasons.add(reason);
    else quietReasons.delete(reason);
    // v36：曲とチャイム（roomsound.js）にも知らせる
    if (had !== Boolean(on)) window.dispatchEvent(new CustomEvent('fg-quiet', { detail: { reasons: Array.from(quietReasons) } }));
  }

  function playVoice(force) {
    if (quietReasons.size) return Promise.resolve(false);
    const st = soundSettings();
    if ((!st.on && !force) || st.vol <= 0 || !hasVoice()) return Promise.resolve(false);
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.resolve(false);
    // 触ったその場で作る・起こす（iPhone は触ったときでないと鳴らせない）
    try {
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {
      return Promise.resolve(false);
    }
    const list = stage.index.get('hino_voice');
    const id = 'hino_voice:' + list[Math.floor(Math.random() * list.length)];
    const getBuf = voiceBuffers.has(id)
      ? Promise.resolve(voiceBuffers.get(id))
      : urlFor(id).then((url) => (url ? fetch(url).then((r) => r.arrayBuffer()) : null))
        .then((ab) => (ab ? new Promise((ok, ng) => audioCtx.decodeAudioData(ab, ok, ng)) : null))
        .then((buf) => { if (buf) voiceBuffers.set(id, buf); return buf; });
    return getBuf.then((buf) => {
      if (!buf) return false;
      const src = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      gain.gain.value = st.vol;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(audioCtx.destination);
      src.start();
      return true;
    }).catch(() => false);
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
      if (!stage.gestureTimer) scheduleGesture();
    } else {
      clearTimeout(stage.wanderTimer);
      stage.wanderTimer = null;
      resetWander();
      clearTimeout(stage.gestureTimer);
      stage.gestureTimer = null;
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

  // ---------- v26：右上の時計 ----------
  // 文字盤は取り込んだ「時計盤」（針のない版）。なければシンプルな丸い文字盤を描く
  // 針はアプリで描く（細身のクリーム色の刃・金のふち・根元に輪・中心に金の軸）。秒針はなし
  // 時刻は端末の時計を日本時間（UTC+9）にして読む。1分ごとに動かす

  const CLOCK_HAND_GRAD =
    '<linearGradient id="fg-clock-gold" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fff1b8"/><stop offset="0.45" stop-color="#e0b54a"/><stop offset="1" stop-color="#8f6418"/>' +
    '</linearGradient>' +
    '<radialGradient id="fg-clock-hub" cx="0.38" cy="0.35" r="0.7">' +
      '<stop offset="0" stop-color="#fff4c4"/><stop offset="0.5" stop-color="#d9a73a"/><stop offset="1" stop-color="#7a5212"/>' +
    '</radialGradient>';

  // 上向きの針。tip：先の長さ　ring：根元の輪の位置　w：刃の太さ
  function clockHandSvg(cls, tip, ring, w) {
    const b = ring + 5;          // 刃の根元
    const m1 = b + (tip - b) * 0.45;
    return '<g class="clock-hand ' + cls + '">' +
      '<path d="M-2 11 L2 11 L1.3 0 L-1.3 0 Z" fill="url(#fg-clock-gold)"/>' +
      '<rect x="-1.2" y="' + (-ring + 4) + '" width="2.4" height="' + (ring - 4) + '" fill="url(#fg-clock-gold)"/>' +
      '<circle cx="0" cy="' + (-ring) + '" r="4.2" fill="none" stroke="url(#fg-clock-gold)" stroke-width="1.8"/>' +
      '<path d="M0 ' + (-tip) + ' C' + (w * 0.7) + ' ' + (-m1 - (tip - m1) * 0.4) + ' ' + w + ' ' + (-m1) + ' ' + (w * 0.62) + ' ' + (-b) +
        ' L' + (-w * 0.62) + ' ' + (-b) + ' C' + (-w) + ' ' + (-m1) + ' ' + (-w * 0.7) + ' ' + (-m1 - (tip - m1) * 0.4) + ' 0 ' + (-tip) + ' Z"' +
        ' fill="#f6ead0" stroke="url(#fg-clock-gold)" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M0 ' + (-tip + 6) + ' L0 ' + (-b - 2) + '" stroke="#d8b25a" stroke-width="0.7" opacity="0.8"/>' +
    '</g>';
  }

  // 仮の文字盤（時計盤を取り込んでいないとき）
  function clockPlaceholderSvg() {
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 * Math.PI) / 180;
      const r1 = i % 3 === 0 ? 74 : 80;
      ticks += '<line x1="' + (Math.sin(a) * r1).toFixed(1) + '" y1="' + (-Math.cos(a) * r1).toFixed(1) +
        '" x2="' + (Math.sin(a) * 88).toFixed(1) + '" y2="' + (-Math.cos(a) * 88).toFixed(1) + '"' + (i % 3 === 0 ? ' class="is-main"' : '') + '/>';
    }
    return '<svg class="clock-ph" viewBox="-100 -100 200 200" aria-hidden="true">' +
      '<circle class="clock-ph-face" r="96"/>' +
      '<circle class="clock-ph-rim" r="96"/>' +
      '<g class="clock-ph-ticks">' + ticks + '</g>' +
    '</svg>';
  }

  const clock = { el: null, timer: 0, lastMin: -1, faceUrl: null };

  function buildClock() {
    if (clock.el) return true;
    const slot = document.getElementById('home-clock-slot');
    if (!slot) return false;
    slot.innerHTML =
      '<div class="clock-face">' +
        '<img class="clock-img" alt="" hidden>' +
        clockPlaceholderSvg() +
        '<svg class="clock-hands" viewBox="-100 -100 200 200" aria-hidden="true">' +
          '<defs>' + CLOCK_HAND_GRAD + '</defs>' +
          clockHandSvg('clock-hour', 44, 15, 4.2) +
          clockHandSvg('clock-min', 66, 19, 3.6) +
          '<circle r="6.2" fill="url(#fg-clock-hub)" stroke="#6b4810" stroke-width="0.8"/>' +
          '<circle r="1.8" fill="#5a3c0c"/>' +
        '</svg>' +
      '</div>';
    clock.el = slot;
    return true;
  }

  // 日本時間の「時」と「分」
  function jstNow() {
    const d = new Date(Date.now() + 9 * 3600e3);
    return { h: d.getUTCHours(), m: d.getUTCMinutes() };
  }

  function updateClock() {
    if (!buildClock()) return;
    const t = jstNow();
    const total = (t.h % 12) * 60 + t.m;
    const hour = clock.el.querySelector('.clock-hour');
    const min = clock.el.querySelector('.clock-min');
    // 長針が 59分 → 0分、短針が 12時をまたぐときは、逆回りに見えないよう、その1回だけ動きをつけない
    const wrap = clock.lastMin >= 0 && (total < clock.lastMin || t.m < clock.lastMin % 60);
    clock.el.classList.toggle('no-anim', clock.lastMin < 0 || wrap);
    hour.style.transform = 'rotate(' + (total * 0.5).toFixed(2) + 'deg)';
    min.style.transform = 'rotate(' + (t.m * 6) + 'deg)';
    clock.lastMin = total;
    clock.el.setAttribute('data-time', String(t.h).padStart(2, '0') + ':' + String(t.m).padStart(2, '0'));
  }

  function scheduleClock() {
    clearTimeout(clock.timer);
    if (document.hidden) return;
    updateClock();
    const msToNext = 60000 - (Date.now() % 60000) + 40;
    clock.timer = setTimeout(scheduleClock, msToNext);
  }

  function applyClockFace() {
    if (!buildClock()) return Promise.resolve();
    const img = clock.el.querySelector('.clock-img');
    const have = Boolean(stage.index && stage.index.has('clock_face'));
    const show = (url) => {
      img.hidden = !url;
      clock.el.classList.toggle('has-face', Boolean(url));
      if (url && img.getAttribute('src') !== url) img.src = url;
      if (!url) img.removeAttribute('src');
    };
    if (!have) { show(null); return Promise.resolve(); }
    return urlFor('clock_face:' + stage.index.get('clock_face')[0]).then(show);
  }

  function initClock() {
    if (!buildClock()) return;
    scheduleClock();
    document.addEventListener('visibilitychange', scheduleClock);
    const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
    later(() => loadIndex().then(() => applyClockFace()));
  }

  function reloadAssets() {
    stage.urls.forEach((url) => { try { URL.revokeObjectURL(url); } catch (e) {} });
    stage.urls.clear();
    stage.dims.clear();
    stage.flameCache.clear();
    stage.eyeCache.clear();
    stage.index = null;
    if (stage.el) {
      const bgImg = stage.el.querySelector('.bg-img');
      if (bgImg) bgImg.style.backgroundImage = '';
    }
    return loadIndex().then(() => { applyScene(); return applyClockFace(); });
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

  // いつものポーズ（mini・hino）を決める。しばらくだけのポーズが出ているときは、それが終わってから変わる
  function setScene(next) {
    next = next || {};
    ['mini', 'hino'].forEach((w) => { if (next[w]) stage.base[w] = next[w]; });
    if (next.bg && next.bg !== stage.scene.bg) {
      stage.scene.bg = next.bg;
      if (stage.built) applyBg();
    }
    refreshPoses();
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
    scheduleGesture();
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
      s.src = './asset-import.js?v=' + BUILD.replace(/^v/, '');   // v27：sw.js の SHELL_ASSETS（?v=27）とそろえる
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
    // v36：曲を入れ直したかもしれないので、曲の一覧を読み直す
    if (window.FGSound) window.FGSound.reloadTracks();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('btn-close-assets');
    if (closeBtn) closeBtn.addEventListener('click', closeImport);
    const modal = document.getElementById('assets-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeImport(); });
  });
  document.addEventListener('visibilitychange', updateFrameTimer);
  if (reducedMotion && reducedMotion.addEventListener) reducedMotion.addEventListener('change', updateFrameTimer);

  // v27：素材の1コマ目の絵（研究所の部屋・喜ぶミニキャラ。なければ null）
  function figure(key) {
    return loadIndex().then(() => {
      const frames = framesOf(key);
      return frames.length ? urlFor(key + ':' + frames[0]) : null;
    }).catch(() => null);
  }

  // v26：さんぽ道に立たせるミニキャラ（待機ポーズの1コマ目。なければ null → 影の形）
  function miniFigure() {
    return loadIndex().then(() => {
      const frames = framesOf('pose1');
      return frames.length ? urlFor('pose1:' + frames[0]) : null;
    }).catch(() => null);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initClock);
  else initClock();

  window.FGStage = {
    version: BUILD,
    // v26：右上の時計（お試し用）
    clock: { update: updateClock, applyFace: applyClockFace, now: jstNow },
    // v26：さんぽ道のミニキャラ
    miniFigure: miniFigure,
    // v27：研究所（部屋の絵・空になったときのミニキャラ）
    figure: figure,
    miniSilhouette: SIL_MINI,
    setVisible: setVisible,
    setScene: setScene,
    getScene: () => Object.assign({}, stage.scene),
    // v24：できごとへの反応・しばらくだけのポーズ・仕草・鳴き声
    react: react,
    flashPose: flashPose,
    gesture: gesture,
    tap: onTap,
    sound: { get: soundSettings, set: setSoundSettings, play: playVoice, hasVoice: hasVoice },
    // v30：写真の画面を開いている間は鳴らさない
    setQuiet: setQuiet,
    // v36：いま鳴らさない理由（class 授業中／place 大学・図書館／photo 写真 など）
    quietReasons: () => Array.from(quietReasons),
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
    detectEyes: detectEyes,
    openImport: openImport,
    closeImport: closeImport,
    reload: reloadAssets
  };
})();
