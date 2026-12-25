// voice.js — 集中ガード v46：キャラの声（段階1）
// ・声は chibi-tts（Apache-2.0）を、この端末の中で作る（voice-worker.js。文字も読みも外へ送らない）
// ・喋らないとき：声オフ・音オフ・音量0・鳴らさない理由（授業中・大学や図書館・写真）・画面が隠れている・
//   読みがない・声の準備ができていない（モデルが取れない・電波がない・WebAssembly SIMD がない）。そのときは吹き出しだけ
// ・同じ読み＋同じ声＋同じ調子（速さ・高さ）は一度作ったら端末に取っておく（Cache Storage fg-voice-v1。上限を超えたら古いものから消す）
// ・喋るあいだは曲と環境音を少し下げる（FGSound.duck）。口は音素ごとの長さ（chibi-tts の durations）に合わせて動かす
// ・主人公専用の声：設定から .gguf を取り込むと、そちらで作る（端末の IndexedDB にだけ置く）
'use strict';

(function () {
  const KEY = 'fg_voice_v1';
  const IDX_KEY = 'fg_voice_cache_idx_v1';
  const CACHE = 'fg-voice-v1';
  const CACHE_MAX_BYTES = 8 * 1024 * 1024;   // 声を取っておく上限（約 8MB。16bit で 1文 2秒ほど → 100KB 前後）
  const CACHE_MAX_ITEMS = 400;
  const VOICE_SCALE = 0.6;                    // v52：控えめに（前は 0.9）。音量（設定の 音量）に掛ける
  const DUCK = 0.45;                          // 喋るあいだ、曲と環境音をこの倍にする
  const FILE_ID = 'voice_model:1';            // 取り込んだ声のファイル（FGAssets）
  const READY_WAIT_MS = 6000;                 // 最初の一言で準備を待つ長さ（間に合わなければ吹き出しだけ）

  const DEFAULTS = { on: true, voice: 'yamato', mood: true, memory: true, finish: true };

  const V = {
    worker: null, state: 'idle', reason: '', source: '', voices: [], sampleRate: 24000, ready: null,
    pending: new Map(), seq: 0, cur: null, lastMs: 0, progress: 0, listeners: [], lastSay: null
  };

  function settings() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    return Object.assign({}, DEFAULTS, o);
  }
  function setSettings(patch) {
    const s = Object.assign(settings(), patch || {});
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    if (patch && patch.on === false) stop();
    emit({ type: 'settings', settings: s });
    return s;
  }

  // ---------- 使えるか（SIMD・Worker・安全な接続） ----------
  const SIMD_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 22, 1, 20, 0, 253, 12,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11]);
  function support() {
    if (typeof WebAssembly !== 'object' || !WebAssembly.validate) return 'nowasm';
    try { if (!WebAssembly.validate(SIMD_PROBE)) return 'nosimd'; } catch (e) { return 'nosimd'; }
    if (typeof Worker !== 'function') return 'noworker';
    if (!window.isSecureContext || !window.crypto || !crypto.subtle) return 'insecure';
    if (!(window.AudioContext || window.webkitAudioContext)) return 'noaudio';
    return '';
  }

  // ---------- 準備（Worker を起こし、声のモデルを読む） ----------
  function voiceFile() {
    if (!window.FGAssets) return Promise.resolve(null);
    return window.FGAssets.get(FILE_ID).then((rec) => (rec && rec.blob ? rec : null)).catch(() => null);
  }

  function prepare() {
    if (V.ready) return V.ready;
    const why = support();
    if (why) { V.state = 'unsupported'; V.reason = why; emit({ type: 'state' }); return Promise.resolve(false); }
    V.state = 'loading';
    V.reason = '';
    emit({ type: 'state' });
    V.ready = voiceFile().then((rec) => new Promise((resolve) => {
      let w;
      try {
        w = new Worker('./voice-worker.js?v=56', { type: 'module' });
      } catch (e) {
        V.state = 'unsupported'; V.reason = 'noworker'; resolve(false); return;
      }
      V.worker = w;
      w.onmessage = (e) => onWorker(e.data, resolve);
      w.onerror = () => { fail('worker'); resolve(false); };
      const send = (ab) => w.postMessage({ type: 'init', voiceFile: ab || null }, ab ? [ab] : []);
      if (rec) rec.blob.arrayBuffer().then(send, () => send(null));
      else send(null);
    })).then((ok) => {
      emit({ type: 'state' });
      if (!ok) {
        // 取り直せるように（電波が戻ったら・次に喋るとき）
        const r = V.reason;
        V.ready = null;
        if (V.worker) { try { V.worker.terminate(); } catch (e) {} V.worker = null; }
        V.state = V.state === 'unsupported' ? 'unsupported' : (navigator.onLine === false ? 'offline' : 'error');
        V.reason = r;
        emit({ type: 'state' });
      }
      return ok;
    });
    return V.ready;
  }

  function fail(reason) {
    V.state = 'error';
    V.reason = reason;
  }

  function onWorker(m, resolveInit) {
    if (!m) return;
    if (m.type === 'progress') { V.progress = m.f; emit({ type: 'progress', f: m.f }); return; }
    if (m.type === 'ready') {
      V.state = 'ready'; V.voices = m.voices || []; V.sampleRate = m.sampleRate || 24000; V.source = m.source || '';
      if (resolveInit) resolveInit(true);
      return;
    }
    if (m.type === 'error' && m.stage === 'init') {
      fail(/SIMD|simd|CompileError|validate/i.test(m.message) ? 'nosimd' : (/fetch|network|Failed|bytes|SHA|status/i.test(m.message) ? 'download' : 'init'));
      V.errorText = m.message;
      if (resolveInit) resolveInit(false);
      return;
    }
    const p = V.pending.get(m.id);
    if (!p) return;
    V.pending.delete(m.id);
    if (m.type === 'audio') { V.lastMs = m.ms; p.resolve(m); }
    else p.reject(new Error(m.message || 'error'));
  }

  function synth(job) {
    const id = ++V.seq;
    return new Promise((resolve, reject) => {
      V.pending.set(id, { resolve: resolve, reject: reject });
      V.worker.postMessage(Object.assign({ type: 'say', id: id }, job));
      setTimeout(() => { if (V.pending.has(id)) { V.pending.delete(id); reject(new Error('timeout')); } }, 15000);
    });
  }

  // ---------- 取っておく（Cache Storage。16bit にして小さく） ----------
  function idx() {
    try { const o = JSON.parse(localStorage.getItem(IDX_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function saveIdx(o) { try { localStorage.setItem(IDX_KEY, JSON.stringify(o)); } catch (e) {} }
  async function hashKey(s) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(d).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  const urlOf = (h) => 'https://fg-voice.invalid/' + h;

  function encode(r) {
    const meta = new TextEncoder().encode(JSON.stringify({ sr: r.sampleRate, hop: r.hop, tokens: r.tokens }));
    const pcm = new Int16Array(r.audio.length);
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-32767, Math.min(32767, Math.round(r.audio[i] * 32767)));
    const buf = new Uint8Array(4 + meta.length + pcm.byteLength + ((4 + meta.length) % 2));
    new DataView(buf.buffer).setUint32(0, meta.length, true);
    buf.set(meta, 4);
    const off = 4 + meta.length + ((4 + meta.length) % 2);
    buf.set(new Uint8Array(pcm.buffer), off);
    return buf;
  }
  function decode(ab) {
    const dv = new DataView(ab);
    const ml = dv.getUint32(0, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, ml)));
    const off = 4 + ml + ((4 + ml) % 2);
    const pcm = new Int16Array(ab.slice(off));
    const audio = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) audio[i] = pcm[i] / 32767;
    return { audio: audio, sampleRate: meta.sr, hop: meta.hop, tokens: meta.tokens, cached: true };
  }

  async function cacheGet(h) {
    if (!window.caches) return null;
    try {
      const c = await caches.open(CACHE);
      const res = await c.match(urlOf(h));
      if (!res) { const o = idx(); if (o[h]) { delete o[h]; saveIdx(o); } return null; }
      const o = idx();
      if (o[h]) { o[h].u = Date.now(); saveIdx(o); }
      return decode(await res.arrayBuffer());
    } catch (e) { return null; }
  }
  async function cachePut(h, r) {
    if (!window.caches) return;
    try {
      const body = encode(r);
      const c = await caches.open(CACHE);
      await c.put(urlOf(h), new Response(body));
      const o = idx();
      o[h] = { b: body.length, u: Date.now() };
      // 上限を超えたら、長く使っていないものから消す
      let keys = Object.keys(o).sort((a, b) => o[a].u - o[b].u);
      let total = keys.reduce((s, k) => s + (o[k].b || 0), 0);
      while (keys.length && (total > CACHE_MAX_BYTES || keys.length > CACHE_MAX_ITEMS)) {
        const k = keys.shift();
        total -= o[k].b || 0;
        delete o[k];
        await c.delete(urlOf(k));
      }
      saveIdx(o);
    } catch (e) {}
  }
  function cacheStats() {
    const o = idx();
    const ks = Object.keys(o);
    return { items: ks.length, bytes: ks.reduce((s, k) => s + (o[k].b || 0), 0) };
  }
  async function clearCache() {
    try { if (window.caches) await caches.delete(CACHE); } catch (e) {}
    saveIdx({});
    emit({ type: 'state' });
  }

  // ---------- 口の動き（音素ごとの長さから、あいうえお の重み） ----------
  const VOWEL = { a: 'aa', i: 'ih', u: 'ou', e: 'ee', o: 'oh' };
  function visemes(r) {
    const segs = [];
    let t = 0;
    const per = r.hop / r.sampleRate;
    const toks = r.tokens || [];
    for (let i = 0; i < toks.length; i++) {
      const d = (toks[i].f || 0) * per;
      const s = toks[i].s;
      let v = null, w = 0;
      if (VOWEL[s]) { v = VOWEL[s]; w = 1; }
      else if (s === 'N') { v = 'ou'; w = 0.25; }
      else if (s && s !== 'cl' && s !== '_' && s !== '<sp>' && s !== '<bos>' && s !== '<eos>' && s !== '?' && s !== '!' && s !== '<pad>') {
        // 子音：つぎの母音の形を半分ほど先に出す
        for (let j = i + 1; j < toks.length; j++) { if (VOWEL[toks[j].s]) { v = VOWEL[toks[j].s]; w = 0.4; break; } if (!toks[j].s || toks[j].s === '_' || toks[j].s === '<sp>') break; }
      }
      segs.push({ t0: t, t1: t + d, v: v, w: w });
      t += d;
    }
    return { segs: segs, dur: t };
  }
  const MOUTH0 = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
  let mouthNow = Object.assign({}, MOUTH0);
  function mouth() {
    const c = V.cur;
    const target = Object.assign({}, MOUTH0);
    if (c && c.ctx) {
      const t = c.ctx.currentTime - c.t0;
      if (t >= 0 && t <= c.vis.dur + 0.1) {
        const sg = c.vis.segs;
        for (let i = 0; i < sg.length; i++) {
          const s = sg[i];
          if (t >= s.t0 && t < s.t1) { if (s.v) target[s.v] = s.w * c.open; break; }
        }
      }
    }
    // 急に開け閉めしない（約 40ms でなじませる）
    Object.keys(mouthNow).forEach((k) => { mouthNow[k] += (target[k] - mouthNow[k]) * 0.45; if (mouthNow[k] < 0.01) mouthNow[k] = 0; });
    return mouthNow;
  }

  // ---------- 鳴らす ----------
  function emit(ev) { V.listeners.forEach((fn) => { try { fn(ev); } catch (e) {} }); }

  function stop() {
    const c = V.cur;
    V.cur = null;
    if (c && c.src) { try { c.src.onended = null; c.src.stop(); } catch (e) {} }
    if (c) { if (window.FGSound && window.FGSound.duck) window.FGSound.duck(false); emit({ type: 'end', cut: true }); }
  }

  function canSpeakNow() {
    if (!settings().on) return 'off';
    if (document.visibilityState === 'hidden') return 'hidden';
    if (!window.FGSound || !window.FGSound.allowed()) return 'muted';
    return '';
  }

  // opt: { text, reading, vol（0〜1.5 の倍）, speed, pitchShift, pitchRange, priority（大きいほど割り込む）, kind }
  async function say(opt) {
    const o = opt || {};
    const no = canSpeakNow();
    V.lastSay = { text: o.text, reading: o.reading, at: Date.now(), result: null };
    const done = (r) => { V.lastSay.result = r; emit({ type: 'result', result: r, text: o.text }); return r; };
    if (no) return done({ spoken: false, reason: no });
    const yomi = window.FGYomi;
    if (!o.reading || !yomi || !yomi.valid(o.reading)) return done({ spoken: false, reason: 'noreading' });
    if (V.cur && (o.priority || 0) <= (V.cur.priority || 0)) return done({ spoken: false, reason: 'busy' });
    const ready = await Promise.race([prepare(), new Promise((res) => setTimeout(() => res('wait'), READY_WAIT_MS))]);
    if (ready !== true) return done({ spoken: false, reason: ready === 'wait' ? 'loading' : (V.reason || V.state) });
    const s = settings();
    const voice = V.voices.indexOf(s.voice) >= 0 ? s.voice : (V.voices[0] || 0);
    const job = {
      reading: o.reading, sentence: o.text || '', voice: voice,
      speed: clamp(o.speed || 1, 0.7, 1.4), pitchShift: clamp(o.pitchShift || 0, -0.2, 0.2), pitchRange: clamp(o.pitchRange == null ? 1 : o.pitchRange, 0.5, 1.6)
    };
    // 同じ文＋同じ声＋同じ調子は取っておいたものを使う（声のモデルが替わったら別のもの）
    const tag = [V.source, voice, job.reading, job.sentence.slice(-1), job.speed.toFixed(2), job.pitchShift.toFixed(3), job.pitchRange.toFixed(2)].join('|');
    let r;
    try {
      const h = await hashKey(tag);
      r = await cacheGet(h);
      if (!r) {
        r = await synth(job);
        cachePut(h, r);
      }
    } catch (e) {
      return done({ spoken: false, reason: 'synth', error: String(e && e.message || e) });
    }
    // 作っているあいだに鳴らせなくなったら（音オフ・画面を閉じた）やめる
    const no2 = canSpeakNow();
    if (no2) return done({ spoken: false, reason: no2 });
    const ctx = window.FGSound && window.FGSound.ctx ? window.FGSound.ctx() : null;
    if (!ctx || ctx.state !== 'running') return done({ spoken: false, reason: 'locked' });
    if (V.cur && (o.priority || 0) <= (V.cur.priority || 0)) return done({ spoken: false, reason: 'busy' });
    stop();
    const buf = ctx.createBuffer(1, r.audio.length, r.sampleRate);
    (buf.copyToChannel ? buf.copyToChannel(r.audio, 0) : buf.getChannelData(0).set(r.audio));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const vol = (window.FGStage && window.FGStage.sound ? window.FGStage.sound.get().vol : 0.6) * VOICE_SCALE * clamp(o.vol == null ? 1 : o.vol, 0, 1.5);
    g.gain.value = vol;
    src.connect(g);
    g.connect(ctx.destination);
    const lead = 0.28;   // 小さな息つぎ（体の動き）のあとに声
    const t0 = ctx.currentTime + lead;
    const vis = visemes(r);
    const cur = { src: src, ctx: ctx, t0: t0, vis: vis, priority: o.priority || 0, open: clamp(0.55 + vol * 0.5, 0.5, 1), text: o.text, kind: o.kind };
    V.cur = cur;
    if (window.FGSound && window.FGSound.duck) window.FGSound.duck(true);
    emit({ type: 'start', dur: vis.dur, lead: lead, kind: o.kind, text: o.text });
    if (window.FGRoom && window.FGRoom.boost) window.FGRoom.boost((lead + vis.dur + 0.8) * 1000);
    src.onended = () => {
      if (V.cur !== cur) return;
      V.cur = null;
      if (window.FGSound && window.FGSound.duck) window.FGSound.duck(false);
      emit({ type: 'end', kind: o.kind });
    };
    src.start(t0);
    return done({ spoken: true, dur: vis.dur, cached: Boolean(r.cached), ms: r.cached ? 0 : V.lastMs });
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, Number(v) || 0)); }

  // 画面を閉じたら止める（戻ってきても言い直さない）
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stop(); });
  window.addEventListener('fg-quiet', () => { if (canSpeakNow()) stop(); });
  // 電波が戻ったら、取れなかった声のモデルを取り直す
  window.addEventListener('online', () => { if (settings().on && (V.state === 'offline' || V.state === 'error') && !V.ready) prepare(); });
  // 最初のタップのあと、手が空いたときに声の準備をしておく（最初の一言が遅れないように）
  let warmed = false;
  function warm() {
    if (warmed || !settings().on) return;
    warmed = true;
    const go = () => { if (!support()) prepare(); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500);
  }
  ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, warm, { capture: true, passive: true }));

  window.FGVoice = {
    settings: settings,
    set: setSettings,
    support: support,
    prepare: prepare,
    say: say,
    stop: stop,
    mouth: mouth,
    speaking: () => Boolean(V.cur),
    on: (fn) => { V.listeners.push(fn); },
    status: () => Object.assign({ state: V.state, reason: V.reason, source: V.source, voices: V.voices.slice(), synthMs: Math.round(V.lastMs),
      progress: V.progress, speaking: Boolean(V.cur), lastSay: V.lastSay, error: V.errorText || '' }, cacheStats()),
    clearCache: clearCache,
    // 主人公専用の声（.gguf）を端末に取り込む・外す。取り込んだら作り直す
    importVoiceFile: (file) => {
      if (!file || !window.FGAssets) return Promise.reject(new Error('取り込めません'));
      if (!/\.gguf$/i.test(file.name || '')) return Promise.reject(new Error('.gguf のファイルを選んでください'));
      if (file.size > 40 * 1024 * 1024) return Promise.reject(new Error('ファイルが大きすぎます（40MB まで）'));
      return window.FGAssets.put({ id: FILE_ID, blob: file, name: file.name, size: file.size, savedAt: new Date().toISOString() }).then(() => reset());
    },
    removeVoiceFile: () => (window.FGAssets ? window.FGAssets.remove(FILE_ID) : Promise.resolve()).then(() => reset()),
    voiceFileInfo: () => voiceFile().then((rec) => (rec ? { name: rec.name, size: rec.size, savedAt: rec.savedAt } : null))
  };
  function reset() {
    stop();
    if (V.worker) { try { V.worker.terminate(); } catch (e) {} }
    V.worker = null; V.ready = null; V.state = 'idle'; V.voices = []; V.source = '';
    emit({ type: 'state' });
    return clearCache();
  }
})();
