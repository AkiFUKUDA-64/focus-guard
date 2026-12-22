// v48：気持ちの地図を 3D で見る（設定から独立した「気持ち」の画面）。
// 軸は3つ：横＝快（不快〜快）・縦＝覚醒（眠い〜はりきり）・奥＝コントロール感（おどおど〜自信）。4つ目の疲れは点の色（水色→赤）。
// ゾーンは半透明の玉（いまのゾーンは金色）、線は最近の動き（5分ごと・最大6時間）。指で引っぱると回る。触らないとゆっくり回る。
// 中身の数は emotion.js（FGEmotion）と mood.js（FGMood）から読むだけで、何も書きかえない
import * as THREE from 'three';

const V3 = {
  size: 1,            // 箱の半分（-1〜1 を 1 で描く）
  dotR: 0.055,        // いまの気持ちの玉の半径（コントロール感ではなく、大きさは一定。色が疲れ）
  zoneR: 0.16,        // ゾーンの玉の半径
  trail: 72,          // 線に使う点の数（5分ごと → 6時間）
  spin: 0.18,         // 触らないときの回る速さ（ラジアン/秒）
  idleBack: 4,        // 指を離してから、また回り出すまで（秒）
  dist: 4.2           // カメラの距離
};
// 見る向き（決まった3つと、ななめ）。[横の回転, 縦の回転]
const VIEWS = { tilt: [0.6, 0.35], pa: [0, 0], pc: [0, Math.PI / 2 - 0.001], ca: [-Math.PI / 2, 0] };

let S = null;

function label(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px sans-serif';
  g.fillStyle = color || 'rgba(255,255,255,0.85)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sp.scale.set(0.6, 0.15, 1);
  return sp;
}

// 疲れ（0〜1）の色：水色 → 黄 → 赤
function fatigueColor(f) {
  const c = new THREE.Color();
  c.setHSL(0.52 - 0.52 * Math.max(0, Math.min(1, f)), 0.85, 0.6);
  return c;
}

// 気持ちの値（p・a・c）を 3D の位置へ（横 x＝快・縦 y＝覚醒・奥 z＝コントロール感）
const at = (p, a, c) => new THREE.Vector3(p * V3.size, a * V3.size, c * V3.size);

function build(el) {
  const W = Math.max(200, el.clientWidth || 300);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W, W);
  el.innerHTML = '';
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  const root = new THREE.Group();
  scene.add(root);
  // 箱と軸
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
  root.add(box);
  const axis = (a, b, col) => root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.55 })));
  axis(at(-1, 0, 0), at(1, 0, 0), 0xffd27a);
  axis(at(0, -1, 0), at(0, 1, 0), 0x8fe6ff);
  axis(at(0, 0, -1), at(0, 0, 1), 0xc9b2ff);
  [['快 →', at(1.18, 0, 0), '#ffd27a'], ['不快', at(-1.18, 0, 0), '#ffd27a'], ['覚醒 ↑', at(0, 1.15, 0), '#8fe6ff'], ['眠い', at(0, -1.15, 0), '#8fe6ff'],
    ['自信', at(0, 0, 1.18), '#c9b2ff'], ['おどおど', at(0, 0, -1.18), '#c9b2ff']].forEach(([t, pos, col]) => { const s = label(t, col); s.position.copy(pos); root.add(s); });
  const zones = new THREE.Group(); root.add(zones);
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x78ecff, transparent: true, opacity: 0.6 }));
  root.add(trail);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(V3.dotR, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd678 }));
  root.add(dot);
  // いまの点から床（覚醒の下）へ落とす細い線（位置が読みやすい）
  const drop = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.04, gapSize: 0.04, transparent: true, opacity: 0.35 }));
  root.add(drop);
  return { el, renderer, scene, camera, root, zones, trail, dot, drop, W, yaw: VIEWS.tilt[0], pitch: VIEWS.tilt[1], want: null, idleAt: 0, raf: 0, last: 0, key: '' };
}

function refresh(s) {
  const E = window.FGEmotion, M = window.FGMood;
  if (!E) return;
  const e = E.now();
  const f = M && M.fatigue ? M.fatigue() : 0;
  const zs = E.zones();
  const key = JSON.stringify(zs) + '|' + e.zone;
  if (key !== s.key) {
    s.key = key;
    s.zones.children.slice().forEach((o) => { s.zones.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); });
    zs.forEach((z) => {
      const cur = z.id === e.zone;
      const m = new THREE.Mesh(new THREE.SphereGeometry(V3.zoneR, 18, 12), new THREE.MeshBasicMaterial({ color: cur ? 0xffd27a : 0x9fc8ff, transparent: true, opacity: cur ? 0.32 : 0.14, depthWrite: false }));
      m.position.copy(at(z.p, z.a, z.c));
      s.zones.add(m);
      const l = label(z.label, cur ? '#ffd27a' : 'rgba(255,255,255,0.8)');
      l.position.copy(at(z.p, z.a + 0.22, z.c));
      s.zones.add(l);
    });
  }
  const hs = E.history().slice(-V3.trail);
  const pts = hs.map((h) => at(h[1], h[2], h[3]));
  pts.push(at(e.p, e.a, e.c));
  s.trail.geometry.dispose();
  s.trail.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  s.dot.position.copy(at(e.p, e.a, e.c));
  s.dot.material.color.copy(fatigueColor(f));
  s.drop.geometry.dispose();
  s.drop.geometry = new THREE.BufferGeometry().setFromPoints([at(e.p, e.a, e.c), at(e.p, -1, e.c)]);
  s.drop.computeLineDistances();
}

function draw(s, now) {
  const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 0;
  s.last = now;
  if (s.want) {
    // 決まった向きへ、なめらかに回す
    s.yaw += (s.want[0] - s.yaw) * Math.min(1, dt * 6);
    s.pitch += (s.want[1] - s.pitch) * Math.min(1, dt * 6);
  } else if (!s.drag && now - s.idleAt > V3.idleBack * 1000) s.yaw += dt * V3.spin;
  const cp = Math.cos(s.pitch);
  s.camera.position.set(Math.sin(s.yaw) * cp * V3.dist, Math.sin(s.pitch) * V3.dist, Math.cos(s.yaw) * cp * V3.dist);
  s.camera.lookAt(0, 0, 0);
  s.renderer.render(s.scene, s.camera);
  s.raf = requestAnimationFrame((t) => draw(s, t));
}

function bindDrag(s) {
  const cv = s.renderer.domElement;
  cv.style.touchAction = 'none';
  const pt = (ev) => (window.fgLocal ? window.fgLocal(ev.clientX, ev.clientY) : { x: ev.clientX, y: ev.clientY });
  cv.addEventListener('pointerdown', (ev) => { s.drag = pt(ev); s.want = null; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove', (ev) => {
    if (!s.drag) return;
    const p = pt(ev);
    s.yaw -= (p.x - s.drag.x) * 0.01;
    s.pitch = Math.max(-1.5, Math.min(1.5, s.pitch + (p.y - s.drag.y) * 0.01));
    s.drag = p;
  });
  const up = () => { s.drag = null; s.idleAt = performance.now(); };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
}

export function open(el) {
  close();
  S = build(el);
  bindDrag(S);
  refresh(S);
  S.timer = setInterval(() => { if (S) refresh(S); }, 5000);
  S.raf = requestAnimationFrame((t) => draw(S, t));
  return true;
}

// 見る向き：'tilt'（ななめ）・'pa'（快×覚醒）・'pc'（快×コントロール感）・'ca'（コントロール感×覚醒）・'spin'（自由に回る）
export function view(name) {
  if (!S) return;
  if (name === 'spin') { S.want = null; S.idleAt = 0; return; }
  S.want = VIEWS[name] || null;
}

export function close() {
  if (!S) return;
  cancelAnimationFrame(S.raf);
  clearInterval(S.timer);
  S.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  S.renderer.dispose();
  if (S.renderer.domElement.parentNode) S.renderer.domElement.parentNode.removeChild(S.renderer.domElement);
  S = null;
}
