// roomsound.js — 集中ガード v36：机の場面の音（取り込んだ曲を小さく流す・ホログラムのチャイム・自動で鳴らさない決まり）
// ・曲はリポジトリに置かない。「素材の取り込み」で入れた曲（IndexedDB の bgm:1, bgm:2 …）だけを順に流す
// ・最初から小さめ：曲は 音量 × BGM_SCALE、チャイムは 音量 × CHIME_SCALE（音量は設定の 音 と同じ fg_sound_v1）
// ・鳴らさないとき：音オフ・音量0・画面が隠れている・FGStage の鳴らさない理由（class 授業中／place 大学や図書館／photo 写真）がある
// ・iPhone は最初のタップまで鳴らせないので、最初のタップで音を使える状態にする
// ・チャイムはファイルを使わず、その場で作る柔らかい2音（ホログラムが出るとき・消えるとき）
// ・v43：作業の小さな音（キーを打つ・ペンで書く・ページをめくる）。これもファイルなしでその場で作る（ごく小さく。WORK_SCALE）
'use strict';

(function () {
  const BGM_SCALE = 0.25;
  const CHIME_SCALE = 0.35;
  const WORK_SCALE = 0.1;
  const FADE_SEC = 1.2;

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
    return snd.ctx;
  }

  // 最初のタップで音を使える状態にする（無音を1回鳴らす）
  function unlock() {
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) {}
    if (!snd.unlocked) {
      snd.unlocked = true;
      refresh();
    }
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((t) => window.addEventListener(t, unlock, { capture: true, passive: true }));

  // ---------- チャイム ----------

  function chime(kind) {
    if (!allowed()) return false;
    const ctx = ensureCtx();
    if (!ctx || ctx.state !== 'running') return false;
    const now = Date.now();
    if (now - snd.lastChime < 400) return false;
    snd.lastChime = now;
    const vol = settings().vol * CHIME_SCALE;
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
    page: { type: 'lowpass', f0: 900, f1: 3800, q: 0.7, dur: 0.38, amp: 0.55 }
  };
  function work(kind) {
    if (!allowed() || !snd.wantBgm) return false;
    const S = WORK_SHAPES[kind];
    const ctx = snd.ctx;
    if (!S || !ctx || ctx.state !== 'running') return false;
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
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.006, S.dur / 4) + (kind === 'page' ? 0.08 : 0));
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
    return settings().vol * BGM_SCALE;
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
      if (ctx && ctx.state === 'suspended') ctx.resume();
      const p = snd.audio && snd.audio.src && snd.trackPos >= 0 ? startAudio() : playTrack(snd.trackPos + 1);
      return p.then((ok) => { if (!ok) snd.playing = false; });
    });
  }

  function shouldPlay() {
    return snd.unlocked && snd.wantBgm && allowed();
  }

  // 決まりが変わるたびに呼ぶ（音オンオフ・音量・鳴らさない理由・見え隠れ・場面）
  function refresh() {
    if (shouldPlay()) playBgm();
    else pauseBgm();
  }

  window.addEventListener('fg-quiet', refresh);
  document.addEventListener('visibilitychange', refresh);

  window.FGSound = {
    allowed: allowed,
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
    // 確認用（テスト）
    state: () => ({
      unlocked: snd.unlocked,
      playing: snd.playing,
      tracks: snd.tracks.slice(),
      allowed: allowed(),
      quiet: quietReasons(),
      wantBgm: snd.wantBgm,
      bgmVolume: snd.bgmGain ? snd.bgmGain.gain.value : (snd.audio ? snd.audio.volume : 0),
      ctx: snd.ctx ? snd.ctx.state : null,
      lastChime: snd.lastChime,
      lastWork: snd.lastWork || null,
      workCount: snd.workCount || 0
    })
  };
})();
