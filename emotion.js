// emotion.js — 集中ガード v46：キャラの気持ち（感情モデル）
// ・3つの軸：快（p。+ 快い・- 不快）、覚醒（a。+ 興奮・- 眠気）、コントロール感（c。+ 落ち着いて自分で動ける・- おどおど）。どれも -1〜1
// ・いまの値 ＝ 基準値（概日リズム：時刻で決まる）＋ できごとの寄与（刺激ベクトル。半減期で時間とともに減る）
//   刺激ベクトルは「向き（p・a・c）」と「距離」で表す。値が急に跳ばず、戻るのにも時間がかかる（気分の慣性）
// ・ゾーン：座標がどの領域に近いか（集中・ゆったり・眠そう・心配・うれしい・ふつう）。境目でちらつかないよう、
//   今のゾーンより十分近くならないと移らない（ヒステリシス）
// ・この端末にだけ保存する（fg_emotion_v1）。外へは送らない
'use strict';

(function () {
  const KEY = 'fg_emotion_v1';
  const HIST_MAX = 288;          // 軌跡（5分ごと×24時間）
  const HIST_GAP = 5 * 60e3;
  const HYST = 0.12;             // ゾーンを移るのに要る近さの差

  // 概日リズム（時刻 → 覚醒の基準）。深夜は基準そのものが下がる
  const AROUSAL_CURVE = [[0, -0.55], [3, -0.75], [6, -0.4], [8, 0.1], [10, 0.35], [12, 0.3], [14, 0.05], [16, 0.3], [18, 0.25], [20, 0.05], [22, -0.3], [24, -0.55]];
  const PLEASURE_CURVE = [[0, 0.05], [7, 0.15], [10, 0.2], [14, 0.15], [19, 0.15], [23, 0.08], [24, 0.05]];

  const DEFAULT_ZONES = [
    { id: 'focus', label: '集中', p: 0.1, a: 0.45, c: 0.4 },
    { id: 'happy', label: 'うれしい', p: 0.65, a: 0.45, c: 0.3 },
    { id: 'calm', label: 'ゆったり', p: 0.35, a: -0.15, c: 0.2 },
    { id: 'sleepy', label: '眠そう', p: 0.0, a: -0.6, c: 0.0 },
    { id: 'worry', label: '心配', p: -0.4, a: 0.15, c: -0.35 },
    { id: 'neutral', label: 'ふつう', p: 0.1, a: 0.05, c: 0.1 }
  ];

  // 段階1の刺激（向き＋距離＋半減期の分）。段階2で増やす（emotion の STIM に足す形）
  const STIM = {
    morning: { dir: [0.4, 0.8, 0.3], dist: 0.35, half: 90, label: 'おはよう' },
    start: { dir: [0.1, 0.7, 0.5], dist: 0.25, half: 40, label: 'ブロック開始' },
    done: { dir: [0.8, 0.3, 0.5], dist: 0.35, half: 50, label: 'ブロック完了' },
    skip: { dir: [-0.5, 0.0, -0.6], dist: 0.2, half: 40, label: '見送り' },
    tap: { dir: [0.7, 0.4, 0.1], dist: 0.12, half: 10, label: 'タップ' },
    sleep: { dir: [0.3, -0.8, 0.2], dist: 0.35, half: 120, label: 'おやすみ' }
  };

  const E = { st: null, listeners: [], extraBase: [], stim: STIM };

  function load() {
    if (E.st) return E.st;
    let o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') o = {};
    E.st = {
      imp: Array.isArray(o.imp) ? o.imp : [],
      hist: Array.isArray(o.hist) ? o.hist : [],
      zone: typeof o.zone === 'string' ? o.zone : 'neutral',
      zoneSince: o.zoneSince || Date.now(),
      zones: Array.isArray(o.zones) && o.zones.length ? o.zones : null,   // 段階4：自分で直したゾーン
      ext: o.ext && typeof o.ext === 'object' ? o.ext : {}                  // 段階2・3が使う入れ物（疲れ・習慣・愛着など）
    };
    return E.st;
  }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(E.st)); } catch (e) {} }, 300);
  }

  function curve(C, h) {
    for (let i = 1; i < C.length; i++) {
      if (h <= C[i][0]) { const [h0, v0] = C[i - 1], [h1, v1] = C[i]; return v0 + (v1 - v0) * (h - h0) / (h1 - h0); }
    }
    return C[C.length - 1][1];
  }
  const clamp = (v) => Math.max(-1, Math.min(1, v));

  // 基準値（時刻から）。段階2・3は addBase で足す（疲れで覚醒を下げる・日替わりの気質など）
  function baseline(now) {
    const d = new Date(now || Date.now());
    const h = d.getHours() + d.getMinutes() / 60;
    const b = { p: curve(PLEASURE_CURVE, h), a: curve(AROUSAL_CURVE, h), c: 0.15 };
    E.extraBase.forEach((fn) => {
      try { const x = fn(now || Date.now(), b); if (x) { b.p += x.p || 0; b.a += x.a || 0; b.c += x.c || 0; } } catch (e) {}
    });
    b.p = clamp(b.p); b.a = clamp(b.a); b.c = clamp(b.c);
    return b;
  }

  function zones() { const st = load(); return st.zones || DEFAULT_ZONES; }

  function dist(z, v) {
    const dp = z.p - v.p, da = z.a - v.a, dc = (z.c - v.c) * 0.6;
    return Math.sqrt(dp * dp + da * da + dc * dc);
  }

  // いまの座標とゾーン
  function now(t) {
    const st = load();
    const T = t || Date.now();
    const b = baseline(T);
    const v = { p: b.p, a: b.a, c: b.c };
    st.imp = st.imp.filter((m) => {
      const k = Math.pow(0.5, (T - m.t) / (m.h * 60e3));
      if (k < 0.01) return false;
      v.p += m.v[0] * k; v.a += m.v[1] * k; v.c += m.v[2] * k;
      return true;
    });
    v.p = clamp(v.p); v.a = clamp(v.a); v.c = clamp(v.c);
    // ゾーン（ヒステリシス）
    const Z = zones();
    const cur = Z.find((z) => z.id === st.zone) || Z[Z.length - 1];
    let best = cur, bd = dist(cur, v);
    Z.forEach((z) => { const d = dist(z, v); if (d + HYST < bd && (best === cur || d < dist(best, v))) { best = z; } });
    if (best !== cur) {
      const from = st.zone;
      st.zone = best.id;
      st.zoneSince = T;
      save();
      emit({ type: 'zone', from: from, to: best.id });
    }
    // 軌跡
    const last = st.hist[st.hist.length - 1];
    if (!last || T - last[0] >= HIST_GAP) {
      st.hist.push([T, +v.p.toFixed(3), +v.a.toFixed(3), +v.c.toFixed(3), st.zone]);
      if (st.hist.length > HIST_MAX) st.hist.splice(0, st.hist.length - HIST_MAX);
      save();
    }
    const zz = Z.find((z) => z.id === st.zone) || cur;
    return { p: v.p, a: v.a, c: v.c, base: b, zone: st.zone, zoneLabel: zz.label, zoneSince: st.zoneSince };
  }

  // 刺激：名前（STIM のもの）か { dir:[p,a,c], dist, half（分）, label }。scale で距離を変える
  function stimulus(s, opt) {
    const st = load();
    const S = typeof s === 'string' ? E.stim[s] : s;
    if (!S) return null;
    const o = opt || {};
    const len = Math.hypot(S.dir[0], S.dir[1], S.dir[2]) || 1;
    const k = (S.dist * (o.scale == null ? 1 : o.scale)) / len;
    const v = [S.dir[0] * k, S.dir[1] * k, S.dir[2] * k];
    if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) < 0.002) return null;
    st.imp.push({ v: v.map((x) => +x.toFixed(4)), t: Date.now(), h: o.half || S.half || 30, n: typeof s === 'string' ? s : (S.label || '') });
    if (st.imp.length > 60) st.imp.splice(0, st.imp.length - 60);
    save();
    emit({ type: 'stimulus', name: typeof s === 'string' ? s : S.label, v: v });
    return v;
  }

  function emit(ev) { E.listeners.forEach((fn) => { try { fn(ev); } catch (e) {} }); }

  window.FGEmotion = {
    now: now,
    baseline: baseline,
    stimulus: stimulus,
    zones: zones,
    DEFAULT_ZONES: DEFAULT_ZONES,
    STIM: E.stim,
    history: () => load().hist.slice(),
    impulses: () => load().imp.slice(),
    on: (fn) => { E.listeners.push(fn); },
    // 段階2以降が使う
    addBase: (fn) => { E.extraBase.push(fn); },
    ext: (name, val) => { const st = load(); if (val !== undefined) { st.ext[name] = val; save(); } return st.ext[name]; },
    setZones: (z) => { const st = load(); st.zones = Array.isArray(z) && z.length ? z : null; save(); emit({ type: 'zones' }); },
    reset: () => { E.st = { imp: [], hist: [], zone: 'neutral', zoneSince: Date.now(), zones: load().zones, ext: {} }; save(); }
  };
})();
