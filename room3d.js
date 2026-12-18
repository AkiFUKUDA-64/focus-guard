// room3d.js — 集中ガード v33（v36：キャラのタップを fgroom-tap で知らせる・吹き出し用の頭の位置 headScreen）：私室の机の場面（段階1 土台・段階2 の動きは motion3d.js）
// three.js と three-vrm で机の場面を描く。仕様は「ソシャゲ風画面 仕様書」第9版の「段階1 土台」。
// - カメラは決まった構図（動かさない）。キャラは腰から上が画面の真ん中で、画面の左の方を向いて作業する。
// - キャラは IndexedDB に取り込んだ .vrm。なければ仮の形（丸と円柱のマネキン）。
// - 机・窓・壁掛け時計・椅子・小物は簡単な仮の形（段階5で Blender の .glb に差し替える）。
// - 1秒30コマまで。画面が隠れている・ホーム以外を見ているときは描かない。
// - 素材（.vrm）は端末の IndexedDB にだけ置く。リポジトリ・GitHub Pages には置かない。
// app.js から <script type="module"> で読む。three.js は start() したときだけ読む（v34：vendor/ に同梱。index.html の importmap）。

const BUILD = 'v36';

// ---------- 仮の値（色・位置・大きさ。本番の形・本人の好みが決まったらここを直す） ----------
const COLORS = {
  wall: 0x3a322e,        // 暗めの壁（木の板っぽい焦げ茶）
  wallTrim: 0x2a221e,
  wood: 0x6b4a32,        // 机
  woodDark: 0x4a3222,
  leather: 0x4b2d22,     // 椅子の背
  brass: 0xb8893e,       // 真鍮
  brassDark: 0x7a5a26,
  cyan: 0x5fe3ff,        // SF（ホログラム）
  purple: 0x9a6bff,      // 魔法（模様がかすかに光る程度）
  lampWarm: 0xffa04a,    // 部屋の灯り（暖かいオレンジ）
  coat: 0x1c1d22,        // 黒いコート
  inner: 0xe9e6df,       // 白いインナー
  skin: 0xc4926c,        // 日焼けした肌
  hair: 0x141416,
  hairTip: 0x7fcfb9,     // ミント（控えめ：毛先だけ）
  eye: 0x2f6fd6,
  cushion: 0x5a2f36,     // ドラゴンのクッション（深い赤）
  cushionRim: 0x3e2026,
  lens: 0x1d2a2e
};

// 構図（メートル。机の天板の高さ 0.74 を基準にした仮の値）
// v32 直し：参考画像の構図に合わせた。カメラはキャラ本人から見て左前（体の向きから CAM.offsetDeg ずれた所）、
// 目線より少し上から少し見下ろす。キャラは画面の左を向き、すぐ右後ろに大きな椅子の背、後ろに大きな窓。
// 縦画面と横画面でカメラの位置は同じ。変えるのは画角と見る高さだけ（縦は横の構図を縦に切り取った形）。
const CAM = {
  offsetDeg: 52,          // キャラの体の向きから、カメラがキャラの左へずれる角度（45〜60°）
  dist: 1.95,             // キャラ（腰の真上）からカメラまでの水平の距離
  aboveEye: 0.1,          // カメラの高さ＝キャラの目の高さ＋これ（目線より少し上から少し見下ろす）
  fovLandscape: 26,       // 横画面の上下の視野角（望遠寄り）
  portraitWidth: 0.68,    // 小さいほど縦画面の下（机の手前と床）が詰まり、キャラと机が大きくなる    // 縦画面で、キャラの位置で横に見える幅（キャラ＋椅子の背＋左の机とランプの一部）
  // 目と頭のてっぺんの高さは、キャラ（仮の形・取り込んだ .vrm）から測る（R.fit）
  headTopFrac: 0.15,      // 頭のてっぺんを画面の上端から何割下に置くか
  lookXLandscape: -0.04,   // 見る点の横のずれ（プラスでキャラが少し左寄りになる）
  lookXPortrait: 0.06,
  // 角度はそのまま、カメラと見る点を画面の左へ平行移動（机と小物をもっと入れる。キャラは中央より右寄り）
  shiftLandscape: 0,
  shiftPortrait: -0.27
};

const LAYOUT = {
  deskTop: 0.74,
  seatHip: 0.56,                 // 座ったときの腰の高さ
  charPos: [0, 0, 0],            // キャラの位置（腰の真下）
  charYaw: -CAM.offsetDeg * Math.PI / 180,   // キャラの向き（カメラはワールドの +Z 側から -Z を見る。キャラは画面の左を向く）
  wallZ: -1.55,                  // キャラの後ろの壁（カメラと向かい合う）
  window: { x: -0.8, y: 1.95, w: 2.2, h: 1.7 },
  clock: { x: 0.62, y: 1.62 },
  // 以下は机の上の物。キャラから見た位置 [左(+)/右(-), 0, 前(+)/後ろ(-)]
  desk: { x: -0.1, z: 0.6, w: 2.0, d: 0.95 },
  timer: [0.5, 0, 0.22],         // ホログラムのタイマー装置・横画面（机の手前右の角。キャラの体に重ならない所）
  timerPortrait: [0.3, 0, 0.62], // 縦画面（手元の手前。右端のボタンに隠れない所）
  lamp: [-0.36, 0, 0.6],        // ランプ（画面の左上に見える奥）
  cushion: [-0.12, 0, 0.72],     // ドラゴンのクッション
  goggles: [0.12, 0, 0.62],      // ゴーグル
  chair: { back: 0.36, w: 0.66, h: 0.76, bottom: 0.5, t: 0.24 }   // 椅子の背（キャラの背中からの距離・幅・高さ・下端の高さ）
};

// キャラから見た位置（左+・前+）をワールドの座標に
function charLocal(lx, lz) {
  const y = LAYOUT.charYaw, p = LAYOUT.charPos;
  return [p[0] + lx * Math.cos(y) + lz * Math.sin(y), p[2] - lx * Math.sin(y) + lz * Math.cos(y)];
}

const FPS = 30;
const MAX_DPR = 1.5;             // 細かすぎる描画をしない（電池のため）

// 時間帯ごとの窓の外（仮の絵：木だけ。段階3で本人の絵4枚に差し替え）
const SKY = {
  morning: { top: '#8fbfe6', bottom: '#f5d6ae', tree: '#3e6a4b', far: '#6f9a86', light: 0xffe2c0, sun: 0.9, amb: 0.55 },
  day:     { top: '#5ea7e3', bottom: '#cfe7f5', tree: '#3b7444', far: '#7fae8a', light: 0xfff4e0, sun: 1.1, amb: 0.65 },
  evening: { top: '#39457a', bottom: '#f0955a', tree: '#2c3a2d', far: '#5d5a5e', light: 0xffb27a, sun: 0.7, amb: 0.45 },
  night:   { top: '#0a0f2c', bottom: '#1c2a4e', tree: '#0d1915', far: '#18263a', light: 0x6f86c8, sun: 0.18, amb: 0.28 }
};

// ---------- 取り込んだ .vrm の保存（IndexedDB。stage.js の素材とは別の箱） ----------
const DB_NAME = 'fg-room';
const STORE = 'files';
const VRM_KEY = 'vrm';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('この端末では保存できません（IndexedDB がない）')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('保存場所を開けませんでした'));
  });
}

function idb(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const st = tx.objectStore(STORE);
    let out;
    const req = fn(st);
    if (req) req.onsuccess = () => { out = req.result; };
    tx.oncomplete = () => { db.close(); resolve(out); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error('保存できませんでした')); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('保存できませんでした（容量が足りないかもしれません）')); };
  }));
}

function vrmInfo() {
  return idb('readonly', (st) => st.get(VRM_KEY)).then((rec) => (rec ? { name: rec.name, size: rec.size, at: rec.at } : null));
}

// .vrm は glTF のバイナリ（先頭4バイトが "glTF"）。拡張子だけでなく中身も確かめる
async function importVrm(file) {
  if (!file) throw new Error('ファイルが選ばれていません');
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const magic = String.fromCharCode(head[0], head[1], head[2], head[3]);
  if (magic !== 'glTF') throw new Error('.vrm のファイルではないようです（VRoid Studio で「VRMエクスポート」したファイルを選んでください）');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const rec = { blob: file, name: file.name || 'character.vrm', size: file.size, at: Date.now() };
  await idb('readwrite', (st) => st.put(rec, VRM_KEY));
  if (R.started) await loadVrm(true);
  return { name: rec.name, size: rec.size, at: rec.at };
}

async function removeVrm() {
  await idb('readwrite', (st) => st.delete(VRM_KEY));
  if (R.started) dropVrm();
}

// ---------- 場面 ----------
const R = {
  started: false, startPromise: null,
  T: null, el: null, renderer: null, scene: null, camera: null,
  visible: false, raf: 0, last: 0, t0: 0,
  data: { phase: 'free' }, preview: null,
  parts: {}, placeholder: null, vrm: null, vrmLoading: null,
  tod: null, timerKey: '', clockKey: '',
  fit: { eye: 1.4, headTop: 1.5 }   // キャラの目と頭のてっぺんの高さ（仮の形・.vrm から測る）
};

function phaseNow() {
  return Object.assign({}, R.data, R.preview || {});
}

function timeOfDay() {
  const p = R.preview && R.preview.tod;
  if (p) return p;
  if (window.FGStage && window.FGStage.timeOfDay) return window.FGStage.timeOfDay();
  const h = new Date().getHours();
  return h < 5 ? 'night' : h < 8 ? 'morning' : h < 16 ? 'day' : h < 18 ? 'evening' : 'night';
}

function std(color, opt) {
  return new R.T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.7, metalness: 0 }, opt || {}));
}
function brassMat() { return std(COLORS.brass, { metalness: 0.85, roughness: 0.32 }); }
function mesh(geo, mat, x, y, z) {
  const m = new R.T.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}

// 窓の外の仮の絵（空のグラデーション＋木だけ。夜は星を少し）
function drawOutside(tod) {
  const c = R.parts.outsideCanvas;
  const g = c.getContext('2d');
  const s = SKY[tod] || SKY.day;
  const W = c.width, H = c.height;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, s.top);
  grad.addColorStop(1, s.bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  if (tod === 'night') {
    g.fillStyle = 'rgba(255,255,240,0.8)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 97.3) % W, y = (i * 53.7) % (H * 0.55);
      g.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
  }
  // 遠くの木（うすい色）
  g.fillStyle = s.far;
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * W, r = 46 + (i % 3) * 14;
    g.beginPath(); g.arc(x, H * 0.62, r, 0, Math.PI * 2); g.fill();
  }
  g.fillRect(0, H * 0.62, W, H);
  // 近くの木（幹と丸い葉のかたまり）
  g.fillStyle = s.tree;
  const trees = [[0.12, 0.5, 70], [0.36, 0.44, 86], [0.62, 0.52, 64], [0.86, 0.42, 92]];
  trees.forEach(([fx, fy, r]) => {
    const x = fx * W, y = fy * H;
    g.fillRect(x - 7, y, 14, H - y);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x - r * 0.6, y + r * 0.35, r * 0.7, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + r * 0.6, y + r * 0.3, r * 0.72, 0, Math.PI * 2); g.fill();
  });
  g.fillRect(0, H * 0.82, W, H);
  R.parts.outsideTex.needsUpdate = true;
}

function applyTimeOfDay(force) {
  const tod = timeOfDay();
  if (!force && tod === R.tod) return;
  R.tod = tod;
  const s = SKY[tod] || SKY.day;
  drawOutside(tod);
  R.parts.sun.color.setHex(s.light);
  R.parts.sun.intensity = s.sun;
  R.parts.amb.intensity = s.amb;
  // ランプは夜だけ点く（暖かいオレンジ。台座のルーン模様は点けたときだけかすかに紫）
  const on = tod === 'night';
  R.parts.lampLight.intensity = on ? 2.2 : 0;
  R.parts.lampStone.material.emissiveIntensity = on ? 1.6 : 0.05;
  R.parts.lampGlass.material.opacity = on ? 0.35 : 0.18;
  R.parts.lampRune.material.emissiveIntensity = on ? 0.55 : 0;
}

function buildRoom() {
  const T = R.T;
  const sc = R.scene;
  sc.background = new T.Color(0x1a1512);

  // 光：窓からの光（時間帯で色が変わる）と部屋の弱い光
  R.parts.amb = new T.HemisphereLight(0xfff0e0, 0x2a1d16, 0.6);
  sc.add(R.parts.amb);
  R.parts.sun = new T.DirectionalLight(0xffffff, 1);
  R.parts.sun.position.set(-0.6, 2.4, -2.2);
  sc.add(R.parts.sun);
  const fill = new T.DirectionalLight(0xffd9b0, 0.35);   // カメラ側からの弱い補助光（顔が真っ暗にならないように）
  fill.position.set(1.5, 1.6, 2.5);
  sc.add(fill);

  // 壁と窓
  const L = LAYOUT;
  const wallMat = std(COLORS.wall, { roughness: 0.9 });
  const w = L.window;
  const wallW = 8, wallH = 5;
  const wz = L.wallZ;
  // 窓の穴をあけた壁（4枚の板で囲む）
  const left = w.x - w.w / 2, right = w.x + w.w / 2, bottom = w.y - w.h / 2, top = w.y + w.h / 2;
  const addWall = (x0, x1, y0, y1) => {
    const m = mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), wallMat, (x0 + x1) / 2, (y0 + y1) / 2, wz);
    sc.add(m);
  };
  addWall(-wallW / 2, left, -0.5, wallH);
  addWall(right, wallW / 2, -0.5, wallH);
  addWall(left, right, top, wallH);
  addWall(left, right, -0.5, bottom);
  // 窓の外（平らな絵1枚）
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  R.parts.outsideCanvas = cv;
  R.parts.outsideTex = new T.CanvasTexture(cv);
  R.parts.outsideTex.colorSpace = T.SRGBColorSpace;
  const outside = mesh(new T.PlaneGeometry(w.w * 1.5, w.h * 1.5), new T.MeshBasicMaterial({ map: R.parts.outsideTex }), w.x, w.y, wz - 0.6);
  sc.add(outside);
  // 窓枠（木）と十字の桟
  const frameMat = std(COLORS.woodDark, { roughness: 0.6 });
  const fw = 0.07;
  [[w.x, top + fw / 2, w.w + fw * 2, fw], [w.x, bottom - fw / 2, w.w + fw * 2, fw]].forEach(([x, y, ww, hh]) => sc.add(mesh(new T.BoxGeometry(ww, hh, 0.08), frameMat, x, y, wz + 0.02)));
  [[left - fw / 2], [right + fw / 2]].forEach(([x]) => sc.add(mesh(new T.BoxGeometry(fw, w.h, 0.08), frameMat, x, w.y, wz + 0.02)));
  sc.add(mesh(new T.BoxGeometry(0.035, w.h, 0.04), frameMat, w.x, w.y, wz + 0.01));
  sc.add(mesh(new T.BoxGeometry(w.w, 0.035, 0.04), frameMat, w.x, w.y + 0.12, wz + 0.01));
  // 窓の下の棚板
  sc.add(mesh(new T.BoxGeometry(w.w + 0.3, 0.04, 0.18), frameMat, w.x, bottom - 0.08, wz + 0.09));

  // 床（暗い木）
  const floor = mesh(new T.PlaneGeometry(8, 8), std(0x2a1c14, { roughness: 0.85 }), 0, 0, 1);
  floor.rotation.x = -Math.PI / 2;
  sc.add(floor);

  buildClock();
  buildDesk();
  buildChair();
  buildLamp();
  buildCushion();
  buildGoggles();
  buildTimer();
}

// 壁掛け時計（真鍮の歯車・紫の魔法陣・水色のホログラムの歯車。正確な時刻は読めなくてよい）
function buildClock() {
  const T = R.T;
  const g = new T.Group();
  g.position.set(LAYOUT.clock.x, LAYOUT.clock.y, LAYOUT.wallZ + 0.03);
  const r = 0.15;
  // 文字盤：紺の板に紫の魔法陣（かすかに光る）
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#1a1a2e'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(170,130,255,0.85)'; c.lineWidth = 3;
  c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(128, 128, 80, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2;
  for (let k = 0; k < 2; k++) {   // 六芒星
    c.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2;
      const x = 128 + Math.cos(a) * 80, y = 128 + Math.sin(a) * 80;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
  }
  c.fillStyle = 'rgba(210,180,255,0.9)';   // 目盛りの代わりの小さなルーン（点）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.fillRect(128 + Math.cos(a) * 92 - 3, 128 + Math.sin(a) * 92 - 3, 6, 6);
  }
  const faceTex = new T.CanvasTexture(cv);
  faceTex.colorSpace = T.SRGBColorSpace;
  const face = mesh(new T.CircleGeometry(r, 40), new T.MeshStandardMaterial({ map: faceTex, emissive: 0x6a4ab0, emissiveMap: faceTex, emissiveIntensity: 0.35, roughness: 0.8 }), 0, 0, 0);
  g.add(face);
  const ring = mesh(new T.TorusGeometry(r + 0.012, 0.016, 10, 48), brassMat(), 0, 0, 0.01);
  g.add(ring);
  // 後ろの真鍮の歯車（左下からはみ出す）
  const gear = new T.Group();
  gear.add(mesh(new T.TorusGeometry(0.06, 0.012, 6, 20), brassMat()));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = mesh(new T.BoxGeometry(0.022, 0.018, 0.012), brassMat(), Math.cos(a) * 0.074, Math.sin(a) * 0.074, 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  gear.position.set(-0.13, -0.12, -0.012);
  g.add(gear);
  R.parts.clockGear = gear;
  // 水色のホログラムの歯車（前に浮く。ゆっくり回る）
  const holo = new T.Group();
  const holoMat = new T.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false });
  holo.add(mesh(new T.TorusGeometry(0.05, 0.004, 6, 32), holoMat));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = mesh(new T.BoxGeometry(0.014, 0.012, 0.002), holoMat, Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0);
    tooth.rotation.z = a;
    holo.add(tooth);
  }
  holo.position.set(0.1, 0.1, 0.05);
  g.add(holo);
  R.parts.clockHolo = holo;
  // 針（真鍮）
  const handMat = std(COLORS.brass, { metalness: 0.8, roughness: 0.3, emissive: 0x3a2a10, emissiveIntensity: 0.4 });
  const hour = new T.Group();
  hour.add(mesh(new T.BoxGeometry(0.012, 0.075, 0.004), handMat, 0, 0.034, 0));
  const min = new T.Group();
  min.add(mesh(new T.BoxGeometry(0.008, 0.115, 0.004), handMat, 0, 0.052, 0));
  hour.position.z = 0.012; min.position.z = 0.016;
  g.add(hour); g.add(min);
  g.add(mesh(new T.CylinderGeometry(0.01, 0.01, 0.01, 12), brassMat(), 0, 0, 0.02).rotateX(Math.PI / 2));
  R.parts.clockHour = hour;
  R.parts.clockMin = min;
  R.scene.add(g);
}

function updateClockHands() {
  const d = new Date();
  const key = d.getHours() + ':' + d.getMinutes();
  if (key === R.clockKey) return;
  R.clockKey = key;
  const m = d.getMinutes(), h = (d.getHours() % 12) + m / 60;
  R.parts.clockMin.rotation.z = -(m / 60) * Math.PI * 2;
  R.parts.clockHour.rotation.z = -(h / 12) * Math.PI * 2;
}

function buildDesk() {
  const T = R.T;
  const top = LAYOUT.deskTop;
  const D = LAYOUT.desk;
  const g = new T.Group();
  const [x, z] = charLocal(D.x, D.z);
  g.position.set(x, 0, z);
  g.rotation.y = LAYOUT.charYaw;
  // 天板（キャラの前。画面では左手前から奥へ伸びる）
  g.add(mesh(new T.BoxGeometry(D.w, 0.05, D.d), std(COLORS.wood, { roughness: 0.55 }), 0, top - 0.025, 0));
  // キャラ側のふち（少し濃い木）
  g.add(mesh(new T.BoxGeometry(D.w, 0.06, 0.03), std(COLORS.woodDark, { roughness: 0.5 }), 0, top - 0.03, -D.d / 2));
  // 机の脚の板（キャラの左の端と前。机の下が空っぽに見えないように）
  const legMat = std(COLORS.woodDark, { roughness: 0.65 });
  g.add(mesh(new T.BoxGeometry(0.04, top - 0.05, D.d - 0.06), legMat, D.w / 2 - 0.04, (top - 0.05) / 2, 0));
  g.add(mesh(new T.BoxGeometry(D.w - 0.06, top - 0.05, 0.03), legMat, 0, (top - 0.05) / 2, D.d / 2 - 0.04));
  // 左端の家具（画面の左端で切れる棚）
  g.add(mesh(new T.BoxGeometry(0.5, 0.9, 0.45), std(COLORS.woodDark, { roughness: 0.6 }), -D.w / 2 + 0.1, top + 0.45, D.d / 2 - 0.2));
  R.scene.add(g);
}

function buildChair() {
  const T = R.T;
  // 大きな椅子の背（キャラのすぐ右後ろ。キャラの肩より高い。革張り＋真鍮のふちと鋲）
  const C = LAYOUT.chair;
  const g = new T.Group();
  const leather = std(COLORS.leather, { roughness: 0.55 });
  g.add(mesh(new T.BoxGeometry(C.w, C.h, C.t), leather, 0, C.h / 2, 0));
  // 上の丸み
  const topRoll = mesh(new T.CylinderGeometry(C.t / 2 + 0.02, C.t / 2 + 0.02, C.w, 16), leather, 0, C.h, 0);
  topRoll.rotation.z = Math.PI / 2;
  g.add(topRoll);
  // 両わきの張り出し（ウイング）
  [-1, 1].forEach((sx) => {
    const wing = mesh(new T.BoxGeometry(0.1, C.h * 0.7, C.t + 0.16), leather, sx * (C.w / 2 - 0.02), C.h * 0.6, 0.08);
    g.add(wing);
  });
  const rim = brassMat();
  [-1, 1].forEach((sx) => g.add(mesh(new T.CylinderGeometry(0.014, 0.014, C.h, 10), rim, sx * (C.w / 2 + 0.035), C.h / 2, -C.t / 2 + 0.02)));
  for (let i = 0; i < 7; i++) g.add(mesh(new T.SphereGeometry(0.012, 8, 6), rim, -C.w / 2 + 0.08 + i * ((C.w - 0.16) / 6), C.h - 0.1, C.t / 2 + 0.005));
  const [x, z] = charLocal(0, -C.back);
  g.position.set(x, C.bottom, z);
  g.rotation.y = LAYOUT.charYaw;
  R.scene.add(g);
}

// ランプ（真鍮の台座とアームにガラスの球。中で魔法の石が浮いて回る。夜だけ点く）
function buildLamp() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(LAYOUT.lamp[0], LAYOUT.lamp[2]);
  g.position.set(x, LAYOUT.deskTop, z);
  g.scale.setScalar(1.35);   // 画面の左上に見えるよう少し大きく（仮）
  const b = brassMat();
  g.add(mesh(new T.CylinderGeometry(0.075, 0.09, 0.025, 28), b, 0, 0.0125, 0));
  const rune = mesh(new T.TorusGeometry(0.082, 0.004, 6, 40), std(0x2a1d3a, { emissive: COLORS.purple, emissiveIntensity: 0 }), 0, 0.027, 0);
  rune.rotation.x = Math.PI / 2;
  g.add(rune);
  const arm = mesh(new T.CylinderGeometry(0.01, 0.01, 0.34, 10), b, 0.02, 0.18, 0);
  arm.rotation.z = -0.12;
  g.add(arm);
  const arm2 = mesh(new T.CylinderGeometry(0.009, 0.009, 0.16, 10), b, 0.08, 0.36, 0);
  arm2.rotation.z = -1.0;
  g.add(arm2);
  const glass = mesh(new T.SphereGeometry(0.07, 24, 16), new T.MeshStandardMaterial({ color: 0xfff2d8, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, depthWrite: false }), 0.15, 0.36, 0);
  g.add(glass);
  g.add(mesh(new T.CylinderGeometry(0.03, 0.035, 0.02, 16), b, 0.15, 0.43, 0));
  const stone = mesh(new T.OctahedronGeometry(0.026, 0), std(0xffb060, { emissive: COLORS.lampWarm, emissiveIntensity: 0, roughness: 0.3 }), 0.15, 0.36, 0);
  g.add(stone);
  const light = new T.PointLight(COLORS.lampWarm, 0, 3.2, 1.6);
  light.position.set(0.15, 0.36, 0);
  g.add(light);
  R.parts.lampLight = light;
  R.parts.lampStone = stone;
  R.parts.lampGlass = glass;
  R.parts.lampRune = rune;
  R.scene.add(g);
}

function buildCushion() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(LAYOUT.cushion[0], LAYOUT.cushion[2]);
  g.position.set(x, LAYOUT.deskTop, z);
  const body = mesh(new T.CylinderGeometry(0.1, 0.11, 0.045, 28), std(COLORS.cushion, { roughness: 0.95 }), 0, 0.03, 0);
  body.scale.set(1, 1, 0.82);
  g.add(body);
  const rim = mesh(new T.TorusGeometry(0.1, 0.026, 10, 32), std(COLORS.cushionRim, { roughness: 0.95 }), 0, 0.05, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 0.82, 1);
  g.add(rim);
  R.scene.add(g);
}

function buildGoggles() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(LAYOUT.goggles[0], LAYOUT.goggles[2]);
  g.position.set(x, LAYOUT.deskTop + 0.02, z);
  g.rotation.y = 0.5;
  const b = brassMat();
  [-0.045, 0.045].forEach((dx) => {
    const rim = mesh(new T.TorusGeometry(0.032, 0.009, 8, 24), b, dx, 0.012, 0);
    rim.rotation.x = -Math.PI / 2 + 0.25;
    g.add(rim);
    const lens = mesh(new T.CircleGeometry(0.03, 20), std(COLORS.lens, { metalness: 0.2, roughness: 0.15 }), dx, 0.014, 0.002);
    lens.rotation.x = -Math.PI / 2 + 0.25;
    g.add(lens);
  });
  g.add(mesh(new T.BoxGeometry(0.03, 0.008, 0.01), b, 0, 0.012, 0));
  const strap = mesh(new T.TorusGeometry(0.1, 0.007, 6, 30, Math.PI), std(0x3a2618, { roughness: 0.9 }), 0, 0.006, -0.01);
  strap.rotation.x = -Math.PI / 2;
  strap.rotation.z = Math.PI;
  g.add(strap);
  R.scene.add(g);
}

// ホログラムのタイマー装置（真鍮の小さな台座から水色のホログラム。作業中だけ残り時間と光の輪）
function buildTimer() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(LAYOUT.timer[0], LAYOUT.timer[2]);
  g.position.set(x, LAYOUT.deskTop, z);
  const b = brassMat();
  g.add(mesh(new T.CylinderGeometry(0.05, 0.058, 0.022, 24), b, 0, 0.011, 0));
  g.add(mesh(new T.CylinderGeometry(0.036, 0.042, 0.014, 24), std(COLORS.brassDark, { metalness: 0.8, roughness: 0.4 }), 0, 0.029, 0));
  const core = mesh(new T.CylinderGeometry(0.02, 0.02, 0.006, 20), new T.MeshBasicMaterial({ color: COLORS.cyan }), 0, 0.038, 0);
  g.add(core);
  // 光の柱（作業中だけ）
  const beam = mesh(new T.CylinderGeometry(0.075, 0.018, 0.13, 24, 1, true), new T.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 0.105, 0);
  g.add(beam);
  // 表示の板（いつもカメラの方を向く）
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const panel = mesh(new T.PlaneGeometry(0.15, 0.15), new T.MeshBasicMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), 0, 0.2, 0);
  g.add(panel);
  R.parts.timer = { group: g, core: core, beam: beam, panel: panel, canvas: cv, tex: tex };
  R.scene.add(g);
}

function fmtRemain(sec) {
  const over = sec < 0;
  let s = Math.abs(Math.round(sec));
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  const ss = s % 60;
  const p2 = (n) => (n < 10 ? '0' : '') + n;
  return (over ? '+' : '') + (h > 0 ? h + ':' + p2(m) : String(m)) + ':' + p2(ss);
}

function updateTimer(nowMs) {
  const tm = R.parts.timer;
  const d = phaseNow();
  const on = d.phase === 'work' && d.endMs && (!R.motion || R.motion.timerReady());
  const rem = on ? (d.endMs - nowMs) / 1000 : 0;
  const key = on ? Math.round(rem) + '|' + (d.title || '') + '|' + (d.paused ? 1 : 0) : 'off';
  tm.beam.visible = Boolean(on);
  tm.panel.visible = Boolean(on);
  tm.core.material.color.setHex(on ? COLORS.cyan : 0x2b5560);
  if (!on || key === R.timerKey) return;
  R.timerKey = key;
  const c = tm.canvas.getContext('2d');
  c.clearRect(0, 0, 256, 256);
  const total = Math.max(60, d.totalSec || 60);
  const frac = Math.max(0, Math.min(1, rem / total));
  const over = rem < 0;
  const col = over ? 'rgba(255,170,110,' : 'rgba(110,232,255,';
  // 光の輪（残りの割合）
  c.lineCap = 'round';
  c.strokeStyle = col + '0.22)';
  c.lineWidth = 10;
  c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = col + '0.95)';
  c.shadowColor = col + '1)';
  c.shadowBlur = 14;
  c.beginPath(); c.arc(128, 128, 104, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (over ? 1 : frac)); c.stroke();
  c.shadowBlur = 8;
  c.fillStyle = col + '1)';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 46px ui-monospace, Menlo, Consolas, monospace';
  c.fillText(fmtRemain(rem), 128, 122);
  c.font = '500 19px system-ui, sans-serif';
  let title = d.title || '';
  if (title.length > 9) title = title.slice(0, 8) + '…';
  c.fillText(title, 128, 168);
  if (d.paused) {
    c.font = '500 16px system-ui, sans-serif';
    c.fillText('一時停止中', 128, 78);
  }
  tm.tex.needsUpdate = true;
}

// ---------- 取り込んだ .vrm ----------
async function loadVrm(replace) {
  if (R.vrmLoading && !replace) return R.vrmLoading;
  const job = (async () => {
    const rec = await idb('readonly', (st) => st.get(VRM_KEY)).catch(() => null);
    if (!rec || !rec.blob) { dropVrm(); return null; }
    const [{ GLTFLoader }, V] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('@pixiv/three-vrm')
    ]);
    const loader = new GLTFLoader();
    loader.register((parser) => new V.VRMLoaderPlugin(parser));
    const url = URL.createObjectURL(rec.blob);
    let gltf;
    try {
      gltf = await loader.loadAsync(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('VRM として読めませんでした');
    V.VRMUtils.removeUnnecessaryVertices(gltf.scene);
    if (V.VRMUtils.combineSkeletons) V.VRMUtils.combineSkeletons(gltf.scene);
    V.VRMUtils.rotateVRM0(vrm);
    vrm.scene.traverse((o) => { o.frustumCulled = false; });
    dropVrm();
    poseVrm(vrm);
    R.scene.add(vrm.scene);
    R.vrm = vrm;
    if (R.placeholder) R.placeholder.root.visible = false;
    if (R.motion) R.motion.setRig(R.Mo.vrmRig(vrm));
    resize();
    return vrm;
  })();
  R.vrmLoading = job;
  try {
    return await job;
  } catch (err) {
    console.warn('[room3d] vrm', err);
    if (R.placeholder) R.placeholder.root.visible = true;
    throw err;
  } finally {
    if (R.vrmLoading === job) R.vrmLoading = null;
  }
}

function dropVrm() {
  if (R.vrm) {
    if (R.motion && R.phRig) R.motion.setRig(R.phRig);   // 手首の時計と羽根ペンを仮のキャラへ戻してから片づける
    R.scene.remove(R.vrm.scene);
    R.vrm.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach((m) => { Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); }); m.dispose(); });
    });
    R.vrm = null;
  }
  if (R.placeholder) R.placeholder.root.visible = true;
  if (R.phRig) R.fit = Object.assign({}, R.phRig.fit);
  resize();
}

// 座る形（脚を曲げる）と、椅子に合わせた位置。上半身の動きは motion3d.js
function poseVrm(vrm) {
  const h = vrm.humanoid;
  const bone = (name) => h.getNormalizedBoneNode(name);
  const set = (name, x, y, z) => { const b = bone(name); if (b) b.rotation.set(x, y, z); };
  set('leftUpperLeg', -1.45, 0, 0);
  set('rightUpperLeg', -1.45, 0, 0);
  set('leftLowerLeg', 1.45, 0, 0);
  set('rightLowerLeg', 1.45, 0, 0);
  vrm.update(0);
  // 腰の高さを椅子に合わせる
  const hips = bone('hips');
  vrm.scene.updateMatrixWorld(true);
  const hp = new R.T.Vector3();
  if (hips) hips.getWorldPosition(hp);
  const p = LAYOUT.charPos;
  vrm.scene.position.set(p[0], LAYOUT.seatHip - hp.y + 0.04, p[2]);
  vrm.scene.rotation.y = LAYOUT.charYaw;
  // 目と頭のてっぺんの高さを測って、カメラを合わせる（キャラの背の高さが違っても同じ構図になるように）
  vrm.scene.updateMatrixWorld(true);
  const headB = bone('head');
  const eyeB = h.getRawBoneNode('leftEye') || h.getRawBoneNode('rightEye');
  const v = new R.T.Vector3();
  if (headB) {
    headB.getWorldPosition(v);
    const headY = v.y;
    let eyeY = headY + 0.06;
    if (eyeB) { eyeB.getWorldPosition(v); eyeY = v.y; }
    // 頭のてっぺん：髪まで含めた見た目の上端（頭の骨より上にある点のいちばん上。測れなければ骨＋0.17）
    const box = new R.T.Box3().setFromObject(vrm.scene);
    const top = isFinite(box.max.y) && box.max.y > headY && box.max.y < headY + 0.45 ? box.max.y : headY + 0.17;
    R.fit = { eye: eyeY, headTop: top };
  }
}

function animateVrm(t, dt) {
  const vrm = R.vrm;
  if (!vrm) return;
  const d = phaseNow();
  // まばたき（表情があるときだけ。おやすみ中は目を閉じる）
  const em = vrm.expressionManager;
  if (em) {
    const ph = t % 4.2;
    em.setValue('blink', d.phase === 'sleep' ? 1 : ph < 0.12 ? 1 - Math.abs(ph - 0.06) / 0.06 : 0);
  }
  vrm.update(dt);
}

// 動きに渡す向き（キャラから見たタイマー装置・窓・カメラ）
function motionCtx() {
  const T = R.T;
  const frame = new T.Object3D();
  frame.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
  frame.rotation.y = LAYOUT.charYaw;
  frame.updateMatrixWorld(true);
  const toLocal = (v) => frame.worldToLocal(v.clone());
  const timerPos = R.parts.timer.group.getWorldPosition(new T.Vector3());
  // タイマー装置へ光の輪をはじく手の肩（v36：左利きなので左肩。キャラから見て +X が左）
  const shoulder = toLocal(new T.Vector3(LAYOUT.charPos[0], LAYOUT.seatHip + 0.58, LAYOUT.charPos[2])).add(new T.Vector3(R.Mo && R.Mo.LEFT_HANDED === false ? -0.18 : 0.18, 0, 0));
  const tl = toLocal(timerPos).add(new T.Vector3(0, 0.08, 0)).sub(shoulder).normalize();
  const head = new T.Vector3(0, R.fit.eye, 0);
  const win = toLocal(new T.Vector3(LAYOUT.window.x, LAYOUT.window.y, LAYOUT.wallZ)).sub(head);
  const cam = toLocal(R.camera.position).sub(head);
  return {
    timerPos: timerPos,
    timerDir: [tl.x, tl.y, tl.z],
    timerYaw: Math.atan2(tl.x, tl.z),
    windowYaw: Math.atan2(win.x, win.z),
    camYaw: Math.atan2(cam.x, cam.z),
    camQuat: R.camera.quaternion
  };
}

// ---------- 描画（1秒30コマまで。見ていないときは止める） ----------
function resize() {
  if (!R.renderer) return;
  const w = R.el.clientWidth || window.innerWidth;
  const h = R.el.clientHeight || window.innerHeight;
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
  R.renderer.setSize(w, h, false);
  const cam = R.camera;
  const aspect = w / h;
  cam.aspect = aspect;
  // カメラの位置はどの画面でも同じ（キャラの左前・目線の少し上）
  const p = LAYOUT.charPos;
  const shift = aspect < 1 ? CAM.shiftPortrait : CAM.shiftLandscape;
  cam.position.set(p[0] + shift, R.fit.eye + CAM.aboveEye, p[2] + CAM.dist);
  // 画角：横画面は望遠寄りの決まった値。縦画面は「キャラの位置で portraitWidth の幅が見える」ように上下を広げる
  let fov = CAM.fovLandscape;
  if (aspect < 1) {
    const hf = Math.atan(CAM.portraitWidth / 2 / CAM.dist);
    fov = Math.max(fov, 2 * Math.atan(Math.tan(hf) / aspect) * 180 / Math.PI);
  }
  cam.fov = fov;
  // 見る高さ：頭のてっぺんが画面の上端から headTopFrac 下に来るように（少し見下ろす）
  const half = CAM.dist * Math.tan((fov / 2) * Math.PI / 180);
  const lookY = R.fit.headTop - (1 - 2 * CAM.headTopFrac) * half;
  const lookX = p[0] + shift + (aspect < 1 ? CAM.lookXPortrait : CAM.lookXLandscape);
  cam.lookAt(lookX, lookY, p[2]);
  cam.updateProjectionMatrix();
  // タイマー装置は画面の向きで置き場所を変える
  if (R.parts.timer) {
    const tp = aspect < 1 ? LAYOUT.timerPortrait : LAYOUT.timer;
    const [tx, tz] = charLocal(tp[0], tp[2]);
    R.parts.timer.group.position.set(tx, LAYOUT.deskTop, tz);
  }
  if (R.started) frame(performance.now(), true);
}

function frame(now, force) {
  const t = (now - R.t0) / 1000;
  const dt = Math.min(0.1, (now - (R.last || now)) / 1000);
  R.last = now;
  R.frames = (R.frames || 0) + 1;
  applyTimeOfDay(false);
  updateClockHands();
  updateTimer(Date.now());
  R.parts.clockHolo.rotation.z = t * 0.4;
  R.parts.clockGear.rotation.z = -t * 0.15;
  R.parts.lampStone.rotation.y = t * 0.6;
  R.parts.lampStone.position.y = 0.36 + Math.sin(t * 1.2) * 0.006;
  const tm = R.parts.timer;
  const flash = R.motion ? R.motion.timerFlash() : 0;
  tm.core.scale.setScalar(1 + flash * 1.5);
  tm.beam.material.opacity = 0.08 + flash * 0.3;
  if (tm.panel.visible) {
    tm.panel.quaternion.copy(R.camera.quaternion);
    tm.panel.material.opacity = 0.88 + Math.sin(t * 2.2) * 0.06;
  }
  if (R.motion) R.motion.update(t, dt, phaseNow(), motionCtx());
  animateVrm(t, dt);
  R.renderer.render(R.scene, R.camera);
}

function loop(now) {
  R.raf = 0;
  if (!shouldRun()) return;
  R.raf = requestAnimationFrame(loop);
  if (now - R.lastDraw < 1000 / FPS - 2) return;   // 30コマまで
  R.lastDraw = now;
  frame(now);
}

function shouldRun() {
  return R.started && R.visible && document.visibilityState === 'visible';
}

function updateLoop() {
  if (shouldRun()) {
    if (!R.raf) { R.last = performance.now(); R.lastDraw = 0; R.raf = requestAnimationFrame(loop); }
  } else if (R.raf) {
    cancelAnimationFrame(R.raf);
    R.raf = 0;
  }
}

async function start(el) {
  if (R.startPromise) return R.startPromise;
  R.startPromise = (async () => {
    const T = await import('three');
    R.T = T;
    R.el = el;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
    } catch (e) {
      throw new Error('この端末では3Dを表示できません（WebGL が使えない）');
    }
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    R.renderer = renderer;
    el.appendChild(renderer.domElement);
    R.scene = new T.Scene();
    R.camera = new T.PerspectiveCamera(50, 1, 0.05, 30);
    buildRoom();
    // 動き（段階2）と仮のキャラ（人型の骨で組んだもの）
    R.Mo = await import('./motion3d.js?v=' + BUILD.replace(/^v/, ''));
    const env = { T: T, scene: R.scene, mesh: mesh, std: std, brassMat: brassMat, COLORS: COLORS, LAYOUT: LAYOUT };
    R.phRig = R.Mo.buildPlaceholderRig(env);
    R.phRig.root.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
    R.phRig.root.rotation.y = LAYOUT.charYaw;
    R.scene.add(R.phRig.root);
    R.placeholder = { root: R.phRig.root };
    R.fit = Object.assign({}, R.phRig.fit);
    R.motion = R.Mo.createMotion(env);
    R.motion.setRig(R.phRig);
    applyTimeOfDay(true);
    R.t0 = performance.now();
    R.started = true;
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
    // 画面（キャラのいる所）をタップしたら、ちらっとこちらを見る
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 12 && performance.now() - down.t < 600) {
        event('glance');
        // v36：app.js へ知らせる（集中中でなければ一言しゃべる）
        window.dispatchEvent(new CustomEvent('fgroom-tap', { detail: { phase: phaseNow().phase } }));
      }
      down = null;
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(el);
    else window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', updateLoop);
    resize();
    updateLoop();
    loadVrm().catch(() => {
      if (window.FGRoomOnError) window.FGRoomOnError('取り込んだキャラ（.vrm）を読めなかったので、仮の形で表示しています。');
    });
    return true;
  })();
  R.startPromise.catch(() => { R.startPromise = null; });
  return R.startPromise;
}

function setVisible(on) {
  R.visible = Boolean(on);
  updateLoop();
}

// app.js から：いまの状態（phase：work 作業中／free 空き時間／before 始まる前／sleep おやすみ中／other 今日以外）
function update(d) {
  R.data = Object.assign({ phase: 'free' }, d || {});
  R.timerKey = '';
}

// できごと（app.js から）：start 作業開始／done 完了／error 通信エラー／glance ちらっと見る。
// 確認用の画面からは、空き時間の動き（stretch・window・puzzle）も試せる
// v36：吹き出しを出す場所（頭の少し上）を、画面の座標（CSS ピクセル）で返す
function headScreen() {
  if (!R.started || !R.camera || !R.renderer) return null;
  const T = R.T;
  const v = new T.Vector3();
  const hb = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : R.phRig.bone('head');
  if (hb) hb.getWorldPosition(v);
  else v.set(LAYOUT.charPos[0], R.fit.headTop, LAYOUT.charPos[2]);
  v.y += 0.2;
  v.project(R.camera);
  const r = R.renderer.domElement.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}

// v36：画面の上で隠してはいけない場所（CSS の px の四角）：顔・PC のホログラムの画面とキーボード・机のタイマーの表示
function avoidRects() {
  if (!R.started || !R.camera || !R.renderer) return [];
  const T = R.T;
  const r = R.renderer.domElement.getBoundingClientRect();
  const toScreen = (v) => { const p = v.clone().project(R.camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; };
  const rectOf = (pts, name) => {
    const s = pts.map(toScreen);
    const xs = s.map((p) => p.x), ys = s.map((p) => p.y);
    return { name: name, left: Math.min.apply(null, xs), right: Math.max.apply(null, xs), top: Math.min.apply(null, ys), bottom: Math.max.apply(null, ys) };
  };
  const boxRect = (o, name) => {
    o.updateWorldMatrix(true, true);
    const b = new T.Box3().setFromObject(o);
    if (b.isEmpty()) return null;
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
    return rectOf(pts, name);
  };
  const out = [];
  // 顔：頭の骨のまわり（横 ±0.13m、首の少し上から頭の上まで）
  const hb = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : (R.phRig && R.phRig.bone('head'));
  if (hb) {
    const c = hb.getWorldPosition(new T.Vector3());
    const pts = [];
    [-0.13, 0.13].forEach((dx) => [-0.06, 0.24].forEach((dy) => [-0.1, 0.1].forEach((dz) => pts.push(new T.Vector3(c.x + dx, c.y + dy, c.z + dz)))));
    out.push(rectOf(pts, 'face'));
  }
  if (R.motion && R.motion.avoidObjects) R.motion.avoidObjects().forEach((o, i) => { const x = boxRect(o, i ? 'keyboard' : 'screen'); if (x) out.push(x); });
  if (R.parts.timer && R.parts.timer.panel.visible) { const x = boxRect(R.parts.timer.panel, 'timer'); if (x) out.push(x); }
  return out;
}

function event(name) {
  if (!R.motion) return;
  R.motion.play(name, { forced: true });
  if (R.started && !R.raf) frame(performance.now(), true);
}

// 確認用：状態と時間帯を仮に変えて見る（本物のデータは変えない）。null で本物に戻す
function preview(p) {
  R.preview = p ? Object.assign({}, p) : null;
  R.timerKey = '';
  applyTimeOfDay(true);
  if (R.started && !R.raf) frame(performance.now(), true);
}

window.FGRoom = {
  version: BUILD,
  start: start,
  setVisible: setVisible,
  update: update,
  event: event,
  workKind: (key) => (R.Mo ? R.Mo.workKind(key) : null),
  motionState: () => (R.motion ? R.motion.state() : null),
  headScreen: headScreen,
  avoidRects: avoidRects,
  preview: preview,
  getPreview: () => (R.preview ? Object.assign({}, R.preview) : null),
  importVrm: importVrm,
  removeVrm: removeVrm,
  vrmInfo: vrmInfo,
  hasVrm: () => Boolean(R.vrm),
  // 確かめる用
  _debug: () => ({ frames: R.frames || 0, started: R.started, running: Boolean(R.raf), visible: R.visible, tod: R.tod, vrm: Boolean(R.vrm), placeholder: Boolean(R.placeholder && R.placeholder.root.visible), timerOn: Boolean(R.parts.timer && R.parts.timer.panel.visible), dpr: R.renderer ? R.renderer.getPixelRatio() : 0, cam: R.camera ? { pos: R.camera.position.toArray().map((x) => +x.toFixed(3)), fov: +R.camera.fov.toFixed(1), fit: R.fit } : null })
};
window.dispatchEvent(new Event('fgroom-ready'));
