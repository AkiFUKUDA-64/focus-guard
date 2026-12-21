// stage.js — 集中ガード：素材の保管庫（IndexedDB）・取り込みの名前の表・日の出と日の入り・音の設定と鳴らさない理由
// ・v45：2D のステージ（背景・ミニキャラ・ヒノアラシ・炎・まばたき・吹き出し・右上の時計・鳴き声）を消す。
//   ホームは v34 から3Dの机の場面だけ。残すのは部屋の音（roomsound.js）と机の場面（room3d.js）が使う口だけ。
//   2D の素材（背景・ミニキャラ・ヒノアラシと鳴き声・時計盤・研究所の部屋）は、v45 を初めて開いたときに端末から消す
// ・v37：窓の外の絵（win_morning・win_day・win_evening・win_night）の取り込み枠。取り込んだら fg-assets-changed を知らせる
// ・v36：曲（bgm）の取り込み枠。鳴らさない理由が変わったら fg-quiet を知らせる（曲とチャイムは roomsound.js）
// ・v30：音を出さない間（setQuiet）。写真の画面を開いている間は鳴らさない
// ・画像と音はリポジトリにも GitHub Pages にも置かない。スマホで一度選んだファイルを IndexedDB に保存して使う
// ・コードが知っているのは「ファイル名」だけ（下の SLOTS）
// ・取り込み画面（asset-import.js）は開いたときに読み込む
'use strict';

(function () {
  // 素材の名前の表の版（名前を足したり変えたりしたら上げる）
  const MANIFEST_VERSION = 1;

  // 画面の版（config.js の APP_VERSION・index.html・app.js とそろえる。そろっていなければ app.js が入れ直す）
  const BUILD = 'v45.4.1';

  // file: 取り込むときのファイル名（拡張子なし）。alias: 同じ素材として受け付ける別名
  // frames: 何コマまで受け付けるか（末尾の数字 _2 _3 … がコマ番号。曲は 1, 2, … が曲の番号）
  const SLOTS = [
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

  // 名前の候補（長い順。長い名前を先に当てるため）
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
    // 取り込み・削除のあとに呼ぶ（机の場面の窓の絵・曲・環境音が読み直す）
    changed: () => { window.dispatchEvent(new Event('fg-assets-changed')); return Promise.resolve(); }
  };
  window.FGAssets = FGAssets;

  // ---------- v45：2D の素材を端末から消す（初めて v45 を開いたとき1回だけ） ----------
  // 背景（bg_*）・ミニキャラ（pose1〜8）・ヒノアラシ（hino_*。鳴き声も）・時計盤（clock_face）・研究所の部屋（lab_room）と、
  // 絵の中の場所（炎 fire・目 eyes・窓とカーテン room）。窓の外の絵・曲・環境音は残す
  const OLD_2D = /^(bg_noon|bg_evening|bg_night|pose[1-8]|hino_idle|hino_sleep|hino_happy|hino_tap|hino_voice|clock_face|lab_room):/;
  const CLEAN_KEY = 'fg_2d_cleared_v45';
  function clear2d() {
    try { if (localStorage.getItem(CLEAN_KEY)) return Promise.resolve(0); } catch (e) { return Promise.resolve(0); }
    return FGAssets.keys().then((keys) => {
      const old = keys.filter((k) => OLD_2D.test(String(k)));
      return old.reduce((p, k) => p.then(() => FGAssets.remove(k)), Promise.resolve())
        .then(() => ['fire', 'eyes', 'room'].reduce((p, k) => p.then(() => tx('meta', 'readwrite', (s) => s.delete(k))), Promise.resolve()))
        .then(() => {
          try { localStorage.setItem(CLEAN_KEY, String(Date.now())); } catch (e) {}
          if (old.length) {
            return FGAssets.getMeta().then((m) => FGAssets.setMeta({ version: (Number(m.version) || 0) + 1, savedAt: Date.now(), manifest: MANIFEST_VERSION }))
              .then(() => old.length);
          }
          return 0;
        });
    }).catch(() => 0);   // 保管庫が開けない端末では何もしない（次に開いたときにもう一度試す）
  }
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  later(() => { clear2d(); });

  // ---------- 日の出・日の入り（草津市） ----------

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

  // ---------- 音の設定（オンオフと音量。この端末に保存。鳴らすのは roomsound.js） ----------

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

  // v30：音を出してはいけない間（写真の画面を開いている間など）。理由ごとに入れて、どれか1つでもあれば鳴らさない
  const quietReasons = new Set();
  function setQuiet(reason, on) {
    const had = quietReasons.has(reason);
    if (on) quietReasons.add(reason);
    else quietReasons.delete(reason);
    // v36：曲とチャイム（roomsound.js）にも知らせる
    if (had !== Boolean(on)) window.dispatchEvent(new CustomEvent('fg-quiet', { detail: { reasons: Array.from(quietReasons) } }));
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

  window.FGStage = {
    version: BUILD,
    sound: { get: soundSettings, set: setSoundSettings },
    // v30：写真の画面を開いている間は鳴らさない
    setQuiet: setQuiet,
    // v36：いま鳴らさない理由（class 授業中／place 大学・図書館／photo 写真 など）
    quietReasons: () => Array.from(quietReasons),
    timeOfDay: timeOfDay,
    sunTimes: sunTimes,
    openImport: openImport,
    closeImport: closeImport
  };
})();
