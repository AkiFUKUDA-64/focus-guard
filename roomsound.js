// roomsound.js — 集中ガード v36：机の場面の音（取り込んだ曲を小さく流す・ホログラムのチャイム・自動で鳴らさない決まり）
// ・曲はリポジトリに置かない。「素材の取り込み」で入れた曲（IndexedDB の bgm:1, bgm:2 …）だけを順に流す
// ・最初から小さめ：曲は 音量 × BGM_SCALE、チャイムは 音量 × CHIME_SCALE（音量は設定の 音 と同じ fg_sound_v1）
// ・鳴らさないとき：音オフ・音量0・画面が隠れている・FGStage の鳴らさない理由（photo 写真）がある・スマホの消音モード（v51：授業中・大学でも鳴らす）
// ・iPhone は最初のタップまで鳴らせないので、最初のタップで音を使える状態にする
// ・チャイムはファイルを使わず、その場で作る柔らかい2音（ホログラムが出るとき・消えるとき）
// ・v43：作業の小さな音（キーを打つ・ペンで書く・ページをめくる）。これもファイルなしでその場で作る（ごく小さく。WORK_SCALE）
// ・v44：窓の外の環境音（取り込んだ amb_*:1 の8つ。room3d.js が天気と時間帯で1つ選ぶ）。つなぎ目なく繰り返す。曲と同じ決まりで止める（AMB_SCALE）
'use strict';

(function () {
  const BGM_SCALE = 0.25;
  const CHIME_SCALE = 0.35;
  const WORK_SCALE = 0.1;
  const AMB_SCALE = 0.3;
  // 小雨と雷雨がまだ取り込まれていないときは大雨で代える（ほかはなければ鳴らさない）
  const AMB_FALLBACK = { light_rain: 'heavy_rain', thunder: 'heavy_rain' };
  const FADE_SEC = 1.2;
  // v51：音の大きさと定位の基準（指示文の残り 11）。音量（設定）を 1 としたときの倍率と、だいたいの dB：
  //   声（voice.js） 1.0（0 dB・いちばん前）＞ チャイム 0.35（約 -9 dB）＞ 環境音 0.3（約 -10.5 dB）＞ 曲 0.25（約 -12 dB）＞ 作業の音 0.1（約 -20 dB）。
  //   声が出るあいだは曲と環境音を 0.45 倍（約 -7 dB）に下げる（duck）。
  //   定位（左右。-1 左・+1 右）：作業の音・チャイム・声は画面のまん中のキャラと机から（0）。環境音は窓から入るので窓の側（AMB_PAN）。
  //   机の場面は窓が左に見える（-0.35）。ベッドの場面は窓が画面の外の左うしろ（-0.55・少し遠く聞こえるよう高い音を落とす AMB_LP）
  const AMB_PAN = { desk: -0.35, bed: -0.55 };
  const AMB_LP = { desk: 12000, bed: 5000 };

  const snd = {
    ctx: null,
    bgmGain: null,
    audio: null,
    tracks: [],        // bgm の番号（IndexedDB の 'bgm:N' の N）
    trackPos: -1,
    url: null,
    loading: null,
    unlocked: false,
    playing: false,
    wantBgm: true,     // 机の場面を見ているときだけ（app.js が setScene で変える）
    lastChime: 0
  };

  function settings() {
    const S = window.FGStage && window.FGStage.sound;
    return S ? S.get() : { on: true, vol: 0.6 };
  }

  function quietReasons() {
    return (window.FGStage && window.FGStage.quietReasons) ? window.FGStage.quietReasons() : [];
  }

  // いま鳴らしてよいか（曲もチャイムも同じ決まり）
  function allowed() {
    const st = settings();
    return Boolean(st.on && st.vol > 0 && quietReasons().length === 0 && document.visibilityState === 'visible');
  }

  function ensureCtx() {
    if (snd.ctx) return snd.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      snd.ctx = new AC();
    } catch (e) {
      return null;
    }
    // v45：resume() は待たずに返るので、動き出したときに鳴らすかどうかを決め直す（v44 までは最初のタップで
    // 動き出す前に一度だけ判定して、環境音がそれきり鳴らなかった）
    try { snd.ctx.addEventListener('statechange', () => { if (snd.ctx.state === 'running') refresh(); }); } catch (e) {}
    return snd.ctx;
  }

  // v45：曲の <audio> を、タップの中で一度だけ無音で鳴らしておく。iPhone は、タップから時間がたってからの
  // play()（保存場所から曲を読み終わったあと）を止めるが、一度タップの中で鳴らした要素なら、あとから鳴らせる
  let silentUrl = null;
  function silentWav() {
    if (silentUrl) return silentUrl;
    const n = 800, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    return silentUrl;
  }
  // v45.4.1：試しに鳴らす用の短い音（660Hz・0.5秒）
  let toneUrl = null;
  function toneWav() {
    if (toneUrl) return toneUrl;
    const rate = 22050, n = Math.round(rate * 0.5), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s2) => { for (let i = 0; i < s2.length; i++) v.setUint8(o + i, s2.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / 400) * Math.exp(-i / (rate * 0.18));
      v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * 660 * i / rate) * env * 9000), true);
    }
    toneUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    return toneUrl;
  }

  function primeAudio() {
    if (snd.primed) return;
    const a = ensureAudio();
    if (a.src) { snd.primed = true; return; }
    try {
      a.src = silentWav();
      const p = a.play();
      snd.primed = true;
      Promise.resolve(p).then(() => {
        // 曲がまだ入っていなければ止めておく（曲を入れたあとは playTrack が src を替える）
        if (a.src === silentUrl) { a.pause(); a.removeAttribute('src'); }
      }).catch(() => { snd.primed = false; });
    } catch (e) {}
  }

  // v45.4.1：環境音の <audio>（Web Audio で読めないとき用）も、タップの中で一度無音で鳴らしておく
  function primeAmbAudio() {
    if (amb.primed) return;
    const a = ambAudioEl();
    if (a.src) { amb.primed = true; return; }
    try {
      a.src = silentWav();
      amb.primed = true;
      Promise.resolve(a.play()).then(() => { if (a.src === silentUrl) { a.pause(); a.removeAttribute('src'); } }).catch(() => { amb.primed = false; });
    } catch (e) {}
  }

  // v45.4：消音モード（横のスイッチ）のときは鳴らさない（本人の決定。v45.3 の「消音モードでも鳴らす」はやめる）。
  // 「ambient」にすると、曲（<audio>）も環境音・チャイム（Web Audio）も消音モードに従う
  function ambientSession() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) {}
  }
  ambientSession();

  // v45.4：iPhone は、ほかのアプリや通知のあと「interrupted」（中断）になって止まったままになる。suspended と同じく、タップで動かし直す
  function wake(ctx) {
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    try { Promise.resolve(ctx.resume()).then(refresh, () => {}); } catch (e) {}
  }

  // 最初のタップで音を使える状態にする（無音を1回鳴らす）
  function unlock() {
    ambientSession();
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      wake(ctx);
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) {}
    primeAudio();
    primeAmbAudio();
    if (!snd.unlocked) {
      snd.unlocked = true;
      refresh();
    } else if (shouldPlay() && ((!snd.playing && snd.tracks.length) || (amb.want && !amb.gain && !amb.audioOn))) {
      refresh();   // v45：前に鳴らせなかった（iPhone が止めた）ときは、次のタップでもう一度試す
    }
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((t) => window.addEventListener(t, unlock, { capture: true, passive: true }));

  // ---------- チャイム ----------

  function chime(kind, force) {
    if (!force && !allowed()) return false;
    const ctx = ensureCtx();
    if (!ctx || (!force && ctx.state !== 'running')) return false;
    const now = Date.now();
    if (!force && now - snd.lastChime < 400) return false;
    snd.lastChime = now;
    const vol = (force ? Math.max(settings().vol, 0.6) : settings().vol) * CHIME_SCALE;   // v45.4.1：試しに鳴らすは音量0でも聞こえるように
    // 出る（start）は上がる2音、消える（done）は下がる2音。正弦波に小さな倍音、ゆっくり消える
    const notes = kind === 'done' ? [1046.5, 784.0] : [784.0, 1174.7];
    const t0 = ctx.currentTime + 0.02;
    notes.forEach((f, i) => {
      const t = t0 + i * 0.14;
      [[1, 1], [2.01, 0.18]].forEach(([mul, amp]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * mul;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol * amp, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 1.2);
      });
    });
    return true;
  }

  // ---------- v43：作業の小さな音 ----------
  // ざらざらの音のもと（白い雑音 1 秒）を1つ作って使い回す
  let noiseBuf = null;
  function noise(ctx) {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  // kind：key（キーを打つ、短いカチ）・pen（羽根ペンのさらさら）・page（ページをめくる、ふわっ）
  const WORK_SHAPES = {
    key: { type: 'bandpass', f0: 3200, f1: 2600, q: 1.4, dur: 0.035, amp: 0.9 },
    pen: { type: 'bandpass', f0: 5200, f1: 4200, q: 0.9, dur: 0.22, amp: 0.35 },
    page: { type: 'lowpass', f0: 900, f1: 3800, q: 0.7, dur: 0.38, amp: 0.55 },
    // v52：cup（カップを木の机に置く、コト）・chair（椅子の革と木のきしみ）・breath（ドラゴンの寝息）
    cup: { type: 'bandpass', f0: 620, f1: 420, q: 5, dur: 0.11, amp: 1.6 },
    chair: { type: 'bandpass', f0: 260, f1: 420, q: 9, dur: 0.42, amp: 1.1, soft: 0.12 },
    breath: { type: 'lowpass', f0: 380, f1: 620, q: 0.6, dur: 1.5, amp: 0.3, soft: 0.6 }
  };
  // v52：音の種類ごとのオンオフ（この端末に保存。音全体のオンオフ・音量とは別の箱）
  const KINDS_KEY = 'fg_sound_kinds_v1';
  const KINDS = ['key', 'pen', 'page', 'cup', 'chair', 'breath'];
  let kindsNow = null;
  function kinds() {
    if (kindsNow) return kindsNow;
    let v = null;
    try { v = JSON.parse(localStorage.getItem(KINDS_KEY) || 'null'); } catch (e) {}
    kindsNow = {};
    KINDS.forEach((k) => { kindsNow[k] = !(v && v[k] === false); });
    return kindsNow;
  }
  function setKind(k, on) {
    if (KINDS.indexOf(k) < 0) return;
    kinds()[k] = Boolean(on);
    try { localStorage.setItem(KINDS_KEY, JSON.stringify(kindsNow)); } catch (e) {}
  }
  function work(kind) {
    if (!allowed() || !snd.wantBgm) return false;
    const S = WORK_SHAPES[kind];
    const ctx = snd.ctx;
    if (!S || !kinds()[kind] || !ctx || ctx.state !== 'running') return false;
    const vol = settings().vol * WORK_SCALE * S.amp * (0.75 + Math.random() * 0.5);
    const t = ctx.currentTime + 0.01;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx);
    const f = ctx.createBiquadFilter();
    f.type = S.type;
    f.Q.value = S.q;
    f.frequency.setValueAtTime(S.f0 * (0.9 + Math.random() * 0.2), t);
    f.frequency.linearRampToValueAtTime(S.f1, t + S.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.006, S.dur / 4) + (kind === 'page' ? 0.08 : S.soft || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, t + S.dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(t, Math.random() * 0.5);
    src.stop(t + S.dur + 0.02);
    snd.lastWork = kind;
    snd.workCount = (snd.workCount || 0) + 1;
    return true;
  }

  // ---------- 曲 ----------

  function loadTrackList() {
    if (!window.FGAssets) return Promise.resolve([]);
    return window.FGAssets.keys()
      .then((keys) => keys.filter((k) => /^bgm:\d+$/.test(String(k))).map((k) => Number(String(k).split(':')[1])).sort((a, b) => a - b))
      .catch(() => []);
  }

  function ensureAudio() {
    if (snd.audio) return snd.audio;
    const ctx = ensureCtx();
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('ended', () => nextTrack());
    a.addEventListener('error', () => {
      // 読めない曲はとばす（全部だめなら止まる）
      if (snd.playing) setTimeout(nextTrack, 500);
    });
    snd.audio = a;
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(a);
        snd.bgmGain = ctx.createGain();
        snd.bgmGain.gain.value = 0;
        src.connect(snd.bgmGain);
        snd.bgmGain.connect(ctx.destination);
      } catch (e) {
        snd.bgmGain = null;
      }
    }
    return a;
  }

  function bgmTarget() {
    return settings().vol * BGM_SCALE * (snd.duck || 1);
  }

  function setBgmVolume(v, fade) {
    const a = snd.audio;
    if (!a) return;
    if (snd.bgmGain && snd.ctx) {
      const g = snd.bgmGain.gain;
      const t = snd.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(v, t + (fade ? FADE_SEC : 0.05));
      a.volume = 1;
    } else {
      a.volume = Math.max(0, Math.min(1, v));   // iPhone では効かないことがある（Web Audio が使えないとき）
    }
  }

  function playTrack(pos) {
    if (!snd.tracks.length) return Promise.resolve(false);
    snd.trackPos = ((pos % snd.tracks.length) + snd.tracks.length) % snd.tracks.length;
    const id = 'bgm:' + snd.tracks[snd.trackPos];
    return window.FGAssets.get(id).then((rec) => {
      if (!rec || !rec.blob) return false;
      const a = ensureAudio();
      if (snd.url) URL.revokeObjectURL(snd.url);
      snd.url = URL.createObjectURL(rec.blob);
      a.src = snd.url;
      return startAudio();
    }).catch(() => false);
  }

  function startAudio() {
    const a = snd.audio;
    if (!a || !a.src) return Promise.resolve(false);
    setBgmVolume(0, false);
    return Promise.resolve(a.play()).then(() => {
      setBgmVolume(bgmTarget(), true);
      return true;
    }).catch(() => false);
  }

  function nextTrack() {
    if (!snd.playing) return;
    playTrack(snd.trackPos + 1);
  }

  function pauseBgm() {
    if (!snd.playing) return;
    snd.playing = false;
    const a = snd.audio;
    if (!a) return;
    if (snd.bgmGain && snd.ctx) {
      setBgmVolume(0, false);
      setTimeout(() => { if (!snd.playing) a.pause(); }, 120);
    } else {
      a.pause();
    }
  }

  function playBgm() {
    if (snd.playing) {
      setBgmVolume(bgmTarget(), false);
      return;
    }
    if (snd.loading) return;
    snd.loading = loadTrackList().then((list) => {
      snd.loading = null;
      snd.tracks = list;
      if (!list.length || !shouldPlay()) return;
      snd.playing = true;
      const ctx = ensureCtx();
      wake(ctx);
      const p = snd.audio && snd.audio.src && snd.trackPos >= 0 ? startAudio() : playTrack(snd.trackPos + 1);
      return p.then((ok) => { if (!ok) snd.playing = false; });
    });
  }

  function shouldPlay() {
    return snd.unlocked && snd.wantBgm && allowed();
  }

  // ---------- v44：窓の外の環境音 ----------
  const amb = { want: null, key: null, src: null, gain: null, buffers: {}, loading: null, info: {} };

  function ambBuffer(name) {
    if (amb.buffers[name] !== undefined) return Promise.resolve(amb.buffers[name]);
    const ctx = ensureCtx();
    if (!ctx || !window.FGAssets) return Promise.resolve(null);
    return window.FGAssets.get('amb_' + name + ':1').then((rec) => {
      if (!rec || !rec.blob) { amb.info[name] = 'ファイルなし'; return null; }
      const mb = (rec.blob.size / 1048576).toFixed(1) + 'MB';
      return rec.blob.arrayBuffer().then((ab) => new Promise((resolve) => {
        // 古い Safari は Promise を返さないので、コールバックの形で
        ctx.decodeAudioData(ab, (buf) => { amb.info[name] = '読めた ' + mb + '・' + Math.round(buf.duration) + '秒'; resolve(buf); }, (err) => {
          // v45.4.1：iPhone で Web Audio が読めない形のとき（取り込みの試聴は <audio> なので鳴る）は、<audio> で鳴らす
          amb.info[name] = 'Web Audio で読めない ' + mb + '（' + ((err && err.name) || 'エラー') + '）→ <audio> で鳴らす';
          resolve({ blob: rec.blob });
        });
      }));
    }).catch((err) => { amb.info[name] = '読み込みエラー（' + ((err && err.name) || '') + '）'; return null; }).then((buf) => { amb.buffers[name] = buf; return buf; });
  }

  // v51：環境音の出口（左右の定位と、ベッドでは少しこもらせる）。Web Audio の環境音も <audio> の環境音もここを通す
  function ambOut(ctx) {
    if (amb.out && amb.out.ctx === ctx) return amb.out.input;
    let input = ctx.destination;
    try {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = AMB_LP.desk;
      lp.Q.value = 0.5;
      let tail = lp;
      let pan = null;
      if (ctx.createStereoPanner) { pan = ctx.createStereoPanner(); pan.pan.value = AMB_PAN.desk; lp.connect(pan); tail = pan; }
      tail.connect(ctx.destination);
      input = lp;
      amb.out = { ctx: ctx, input: lp, lp: lp, pan: pan };
    } catch (e) { amb.out = { ctx: ctx, input: input, lp: null, pan: null }; }
    ambPan();
    return amb.out.input;
  }
  function ambPan() {
    const o = amb.out;
    if (!o || !o.ctx) return;
    let view = 'desk';
    try { const st = window.FGRoom && window.FGRoom.sceneState && window.FGRoom.sceneState(); if (st && st.charAt === 'bed') view = 'bed'; } catch (e) {}
    const t = o.ctx.currentTime;
    if (o.pan) o.pan.pan.setTargetAtTime(AMB_PAN[view], t, 0.8);
    if (o.lp) o.lp.frequency.setTargetAtTime(AMB_LP[view], t, 0.8);
  }
  setInterval(() => { if (amb.out && (amb.gain || amb.audioOn)) ambPan(); }, 2000);

  // v45.4.1：環境音を <audio> で鳴らす（Web Audio で読めなかったとき）。音量は Web Audio の gain でつける
  function ambAudioEl() {
    if (amb.audio) return amb.audio;
    const a = new Audio();
    a.loop = true;
    a.preload = 'auto';
    amb.audio = a;
    const ctx = ensureCtx();
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(a);
        amb.audioGain = ctx.createGain();
        amb.audioGain.gain.value = 0;
        src.connect(amb.audioGain);
        amb.audioGain.connect(ambOut(ctx));   // v51：窓の側から
      } catch (e) { amb.audioGain = null; }
    }
    return a;
  }
  function ambAudioStop() {
    const a = amb.audio;
    if (!a || a.paused) return;
    if (amb.audioGain && snd.ctx) {
      const g = amb.audioGain.gain, t = snd.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + FADE_SEC);
      setTimeout(() => { if (!amb.audioOn) a.pause(); }, FADE_SEC * 1000 + 100);
    } else a.pause();
    amb.audioOn = false;
  }
  function ambAudioPlay(name, blob) {
    const a = ambAudioEl();
    if (amb.audioName !== name) {
      if (amb.audioUrl) URL.revokeObjectURL(amb.audioUrl);
      amb.audioUrl = URL.createObjectURL(blob);
      a.src = amb.audioUrl;
      amb.audioName = name;
    }
    amb.audioOn = true;
    const v = settings().vol * AMB_SCALE * (snd.duck || 1);
    if (amb.audioGain && snd.ctx) amb.audioGain.gain.setTargetAtTime(v, snd.ctx.currentTime, 0.4);
    else a.volume = Math.max(0, Math.min(1, v));
    return Promise.resolve(a.play()).then(() => true, (err) => { amb.audioOn = false; amb.info[name] = (amb.info[name] || '') + '・<audio> も止められた（' + ((err && err.name) || '') + '）'; return false; });
  }


  function ambStop(fade) {
    ambAudioStop();
    const ctx = snd.ctx;
    if (!amb.src || !ctx) { amb.key = null; return; }
    const src = amb.src, g = amb.gain, t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + (fade ? FADE_SEC : 0.05));
    try { src.stop(t + (fade ? FADE_SEC : 0.05) + 0.05); } catch (e) {}
    amb.src = null;
    amb.gain = null;
    amb.key = null;
  }

  function ambUpdate() {
    if (!shouldPlay() || !amb.want) { ambStop(true); return; }
    const ctx = ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    if (amb.key === amb.want && amb.audioOn) {
      if (amb.audioGain) amb.audioGain.gain.setTargetAtTime(settings().vol * AMB_SCALE * (snd.duck || 1), ctx.currentTime, 0.2);
      return;
    }
    if (amb.key === amb.want && amb.gain) {
      // 音量だけ合わせる
      amb.gain.gain.setTargetAtTime(settings().vol * AMB_SCALE * (snd.duck || 1), ctx.currentTime, 0.2);
      return;
    }
    if (amb.loading) return;
    const want = amb.want;
    amb.loading = ambBuffer(want).then((buf) => {
      if (buf) return { name: want, buf: buf };
      const alt = AMB_FALLBACK[want];
      return alt ? ambBuffer(alt).then((b2) => ({ name: alt, buf: b2 })) : { name: want, buf: null };
    }).then((r) => {
      amb.loading = null;
      if (amb.want !== want || !shouldPlay()) { ambUpdate(); return; }
      ambStop(true);
      if (!r.buf) { amb.key = want; return; }
      if (r.buf.blob) {
        amb.key = want;
        amb.played = r.name;
        ambAudioPlay(r.name, r.buf.blob);
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = r.buf;
      src.loop = true;
      const g = ctx.createGain();
      const t = ctx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(settings().vol * AMB_SCALE * (snd.duck || 1), t + FADE_SEC * 2);
      src.connect(g);
      g.connect(ambOut(ctx));   // v51：窓の側から
      src.start(t, Math.random() * Math.max(0, r.buf.duration - 1));   // 毎回同じ所から始まらないように
      amb.src = src;
      amb.gain = g;
      amb.key = want;
      amb.played = r.name;
    });
  }

  // 決まりが変わるたびに呼ぶ（音オンオフ・音量・鳴らさない理由・見え隠れ・場面）
  function refresh() {
    if (shouldPlay()) playBgm();
    else pauseBgm();
    ambUpdate();
  }

  window.addEventListener('fg-quiet', refresh);
  // v44：素材を取り込み直したら、環境音を読み直す
  window.addEventListener('fg-assets-changed', () => { amb.buffers = {}; amb.info = {}; amb.audioName = null; ambStop(false); ambUpdate(); });
  document.addEventListener('visibilitychange', refresh);

  window.FGSound = {
    allowed: allowed,
    // v46：キャラの声（voice.js）が使う音の台（最初のタップで動き出したもの）
    ctx: () => snd.ctx,
    // v46：喋るあいだ、曲と環境音を少し下げる（on で下げる・false で戻す）
    duck: (on) => {
      const d = on ? 0.45 : 1;
      if (snd.duck === d) return;
      snd.duck = d;
      if (snd.playing) setBgmVolume(bgmTarget(), false);
      if (amb.gain && snd.ctx) amb.gain.gain.setTargetAtTime(settings().vol * AMB_SCALE * d, snd.ctx.currentTime, on ? 0.12 : 0.5);
      if (amb.audioOn && amb.audioGain && snd.ctx) amb.audioGain.gain.setTargetAtTime(settings().vol * AMB_SCALE * d, snd.ctx.currentTime, on ? 0.12 : 0.5);   // v45.4.1 の <audio> の環境音も
    },
    chime: chime,
    work: work,
    refresh: refresh,
    // 机の場面を見ているか（ほかの画面のあいだは曲を止める）
    setScene: (on) => {
      snd.wantBgm = Boolean(on);
      refresh();
    },
    // 曲を取り込み直したとき
    reloadTracks: () => {
      snd.tracks = [];
      snd.trackPos = -1;
      if (snd.audio) { snd.audio.pause(); snd.audio.removeAttribute('src'); }
      snd.playing = false;
      refresh();
    },
    // v44：窓の外の環境音（clear_day・clear_night・cloudy・light_rain・heavy_rain・thunder・snow・wind。null で止める）
    setAmbience: (name) => {
      if (name === amb.want) return;
      amb.want = name || null;
      ambUpdate();
    },
    // 環境音を取り込み直したとき
    reloadAmbience: () => {
      amb.buffers = {};
      amb.info = {};
      amb.audioName = null;
      ambStop(false);
      ambUpdate();
    },
    // v45.4：設定の「試しに鳴らす」。鳴らさない決まりを無視して、チャイムを1回だけ鳴らす（消音モードなら鳴らない）
    // v45.4.1：1回目（ピポン）は Web Audio、0.9秒後の2回目（ポーン）は <audio> だけで鳴らす。どちらが聞こえるかで、止まっている所が分かる
    test: () => {
      unlock();
      wake(snd.ctx);
      const ok = chime('start', true);
      const a = new Audio(toneWav());
      a.volume = 1;
      snd.testAudio = 'まだ';
      setTimeout(() => {
        Promise.resolve(a.play()).then(() => { snd.testAudio = '鳴らした'; }, (err) => { snd.testAudio = '止められた（' + ((err && err.name) || '') + '）'; });
      }, 900);
      return ok;
    },
    kinds: () => Object.assign({}, kinds()),   // v52
    setKind: setKind,
    // 確認用（テスト・設定の「音の状態」）
    state: () => ({
      session: (navigator.audioSession && navigator.audioSession.type) || null,
      ambBuffers: Object.keys(amb.buffers).map((k) => k + (amb.buffers[k] ? '' : '×')),
      ambAudio: amb.audio ? { paused: amb.audio.paused, err: amb.audio.error ? amb.audio.error.code : null } : null,
      ambLoading: Boolean(amb.loading),
      audioSrc: Boolean(snd.audio && snd.audio.src),
      audioPaused: snd.audio ? snd.audio.paused : null,
      audioErr: snd.audio && snd.audio.error ? snd.audio.error.code : null,
      vis: document.visibilityState,
      settings: settings(),
      ambWant: amb.want,
      ambKey: amb.key,
      ambPlayed: amb.src || amb.audioOn ? amb.played + (amb.audioOn ? '（<audio>）' : '') : null,
      ambInfo: Object.keys(amb.info).map((k) => k + '：' + amb.info[k]),
      ambPan: amb.out && amb.out.pan ? +amb.out.pan.pan.value.toFixed(2) : null,   // v51
      ambVolume: amb.gain ? +amb.gain.gain.value.toFixed(3) : amb.audioGain ? +amb.audioGain.gain.value.toFixed(3) : 0,
      unlocked: snd.unlocked,
      playing: snd.playing,
      tracks: snd.tracks.slice(),
      allowed: allowed(),
      quiet: quietReasons(),
      wantBgm: snd.wantBgm,
      bgmVolume: snd.bgmGain ? snd.bgmGain.gain.value : (snd.audio ? snd.audio.volume : 0),
      ctx: snd.ctx ? snd.ctx.state : null,
      lastChime: snd.lastChime,
      duck: snd.duck || 1,
      testAudio: snd.testAudio || null,
      lastWork: snd.lastWork || null,
      workCount: snd.workCount || 0
    })
  };
})();
