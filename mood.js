// mood.js — 集中ガード v46 段階2：気持ち（emotion.js）を、できごとと声と動きにつなぐ
// ・刺激：ブロックの開始・完了・見送り（種類と重さで強さを変える）・作業から離れた／戻った・タップ・天気と環境音・
//   食事や入浴が近い・22時を過ぎて寝間着・起きてからの時間
// ・評価（OCC の考え方）：できごとを「うれしい・望ましい」「先の見込み」「ほめられること」で見て、喜び・希望・誇り・
//   安堵・落胆・心配などに分け、それぞれの向き（快・覚醒・コントロール感。ALMA の対応表）を足して刺激にする
// ・慣れ：同じ刺激が続くと弱くなる（刺激ごとに数を持ち、時間で減る）
// ・疲れ：学習の長さ×重さでたまり、生活のブロック・食事・入浴・眠りで減る。続けている分（run）と一日の分（day）を持つ。
//   一日の分が多すぎた日の翌朝は、覚醒の基準が少し下がる
// ・声の調子（速さ・高さ・抑揚・大きさ・間）と動き（速さ・姿勢・表情）に写す
// ・設定の「声と気持ち」に、座標・ゾーン・疲れ・地図（快×覚醒、軌跡つき）を出す
// ・段階2の切り替えは FGVoice の設定 mood（切ると段階1と同じふるまい）。保存は emotion.js の ext（この端末だけ）
'use strict';

(function () {
  const E = window.FGEmotion;
  if (!E) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const on = () => !window.FGVoice || window.FGVoice.settings().mood !== false;

  // OCC の感情 → 快・覚醒・コントロール感（ALMA：Gebhard 2005 の対応表。順に P・A・D）
  const OCC = {
    joy: [0.4, 0.2, 0.1], distress: [-0.4, -0.2, -0.5], hope: [0.2, 0.2, -0.1], fear: [-0.64, 0.6, -0.43],
    satisfaction: [0.3, -0.2, 0.4], relief: [0.2, -0.3, 0.4], disappointment: [-0.3, 0.1, -0.4],
    pride: [0.4, 0.3, 0.3], happyFor: [0.4, 0.2, 0.2], gratitude: [0.4, 0.2, -0.3], liking: [0.4, 0.16, -0.24],
    // 「意気込み」は OCC には無い。作業の始まりの、覚醒とコントロール感の上がり（希望＋誇りの寄せ）
    resolve: [0.1, 0.6, 0.5]
  };
  const OCC_JA = { joy: '喜び', distress: '苦しさ', hope: '希望', fear: '心配', satisfaction: '満足', relief: '安堵', disappointment: '落胆',
    pride: '誇り', happyFor: '一緒に喜ぶ', gratitude: '感謝', liking: '好き', resolve: '意気込み' };

  // 刺激の表（評価のもと）。half は半減期（分）、hab は慣れの半減期（分）、gain は距離の倍率
  //   L は重さ（kind.js の load。学習は 0.6〜1.3、生活は -0.8〜0.15）
  const TABLE = {
    morning: { half: 90, hab: 600, occ: () => ({ joy: 0.4, hope: 0.5 }) },
    start: { half: 40, hab: 90, occ: (L, g) => g === 'study' ? { resolve: 0.45 + 0.25 * L, hope: 0.2 } : { joy: 0.25, relief: L < 0 ? 0.3 : 0.1 } },
    done: { half: 50, hab: 120, occ: (L, g) => g === 'study' ? { joy: 0.35 + 0.15 * L, happyFor: 0.3, pride: 0.2 + 0.2 * L, satisfaction: 0.2 } : { satisfaction: 0.35 } },
    skip: { half: 40, hab: 120, occ: (L, g) => g === 'study' ? { disappointment: 0.25 + 0.25 * L } : { disappointment: 0.15 } },
    drift: { half: 20, hab: 30, occ: () => ({ fear: 0.45 }) },
    back: { half: 20, hab: 30, occ: () => ({ relief: 0.35, gratitude: 0.15 }) },
    tap: { half: 10, hab: 20, occ: () => ({ liking: 0.3 }) },
    rain: { half: 60, hab: 240, occ: () => ({ distress: 0.12 }) },
    sunny: { half: 60, hab: 240, occ: () => ({ joy: 0.25 }) },
    snow: { half: 60, hab: 240, occ: () => ({ joy: 0.2, hope: 0.1 }) },
    ambient: { half: 30, hab: 120, occ: () => ({ satisfaction: 0.1 }) },
    mealSoon: { half: 20, hab: 120, occ: () => ({ hope: 0.35 }) },
    bathSoon: { half: 20, hab: 120, occ: () => ({ hope: 0.2, relief: 0.15 }) },
    pajama: { half: 60, hab: 600, occ: () => ({ relief: 0.4 }) },
    sleep: { half: 120, hab: 600, occ: () => ({ satisfaction: 0.35, relief: 0.3 }) }
  };
  const GAIN = 0.6;

  const ext = (n, v) => E.ext(n, v);
  const rec = { last: [] };   // 最近の刺激（設定の表示用。保存しない）

  // 慣れ：刺激ごとの数（時間で半分ずつ減る）→ 強さの倍率
  function habituate(name, halfMin) {
    const H = ext('hab') || {};
    const now = Date.now();
    const h = H[name] || { n: 0, t: now };
    const n = h.n * Math.pow(0.5, (now - h.t) / (halfMin * 60e3));
    const k = 1 / (1 + 0.6 * n);
    H[name] = { n: +(n + 1).toFixed(3), t: now };
    ext('hab', H);
    return k;
  }

  // 評価して刺激にする（name は TABLE の名前。b はブロック）
  function appraise(name, b, opt) {
    const T = TABLE[name];
    if (!T) return null;
    const K = b && window.FGKind ? window.FGKind.of(b) : null;
    const L = K ? K.load : 1, g = K ? K.group : 'study';
    const occ = T.occ(L, g);
    const v = [0, 0, 0];
    Object.keys(occ).forEach((k) => { const d = OCC[k]; v[0] += d[0] * occ[k]; v[1] += d[1] * occ[k]; v[2] += d[2] * occ[k]; });
    const len = Math.hypot(v[0], v[1], v[2]);
    if (len < 1e-4) return null;
    const hab = habituate(name, T.hab);
    const scale = (opt && opt.scale) || 1;
    const out = E.stimulus({ dir: v, dist: len * GAIN * hab * scale, half: T.half, label: name }, {});
    rec.last.unshift({ t: Date.now(), name: name, kind: K ? K.label : '', occ: Object.keys(occ).map((k) => OCC_JA[k]).join('・'), hab: +hab.toFixed(2) });
    if (rec.last.length > 8) rec.last.pop();
    return out;
  }

  // ---------- 疲れ ----------
  // run：続けている分（時間×重さ）。day：一日の分。hang：前の日が多すぎたときの翌朝の下げ（昼までに消える）
  function fat() {
    const f = ext('fat');
    return f && typeof f === 'object' ? f : { run: 0, day: 0, date: '', t: Date.now(), hang: 0 };
  }
  function fatigue() {
    const F = fat();
    return clamp(0.65 * Math.tanh(F.run / 2.0) + 0.35 * Math.tanh(F.day / 8), 0, 1);
  }
  function stepFatigue(ctx, now) {
    const F = fat();
    const dtMin = Math.max(0, Math.min(360, (now - (F.t || now)) / 60000));
    F.t = now;
    if (ctx.date && F.date && ctx.date !== F.date) {
      // 日が変わった：前の日の分が多すぎたら翌朝に少し残す
      F.hang = F.day > 7 ? Math.min(0.15, (F.day - 7) * 0.03) : 0;
      F.day = 0; F.run = 0;
    }
    if (ctx.date) F.date = ctx.date;
    const running = (ctx.running || []).map((b) => (window.FGKind ? window.FGKind.of(b) : null)).filter(Boolean);
    const study = running.filter((k) => k.group === 'study');
    if (ctx.phase === 'sleep' || ctx.phase === 'before') {
      F.run *= Math.pow(0.5, dtMin / 30);
    } else if (study.length) {
      const L = Math.min(1.5, study.reduce((s, k) => s + Math.max(0, k.load), 0));
      F.run += dtMin / 60 * L;
      F.day += dtMin / 60 * L;
    } else if (running.length) {
      const k = running[0];
      const half = k.kind === 'bath' ? 12 : k.kind === 'meal' ? 15 : 40;
      F.run *= Math.pow(0.5, dtMin / half);
    } else {
      F.run *= Math.pow(0.5, dtMin / 30);
    }
    ext('fat', F);
  }

  // 基準値に足す：疲れ（覚醒・快・コントロール感を下げる）・前の日の残り・起きてからの時間（寝起きのぼんやりと、長く起きているときの眠気）
  E.addBase((now) => {
    if (!on()) return null;
    const f = fatigue();
    const F = fat();
    const d = new Date(now);
    const h = d.getHours() + d.getMinutes() / 60;
    const hang = F.hang && h < 14 ? F.hang * (1 - Math.max(0, h - 6) / 8) : 0;
    let wake = 0;
    const w = ext('wakeAt');
    if (w && now - w < 24 * 3600e3) {
      const m = (now - w) / 60000;
      if (m < 30) wake -= 0.25 * (1 - m / 30);
      if (m > 15 * 60) wake -= Math.min(0.2, 0.03 * (m / 60 - 15));
    }
    return { a: -0.4 * f - hang + wake, p: -0.12 * f - hang * 0.3, c: -0.15 * f };
  });

  // ---------- できごと（app.js の feelFor から） ----------
  function event(kind, ev) {
    if (!on()) { if (E.STIM[kind]) E.stimulus(kind); return; }
    const b = ev && ev.b ? ev.b : null;
    if (kind === 'morning') { ext('wakeAt', Date.now()); appraise('morning'); }
    else if (kind === 'start') appraise('start', b);
    else if (kind === 'break') appraise('start', b || { title: '休憩', mode: 'break' });
    else if (kind === 'done') {
      appraise('done', b);
      const K = b && window.FGKind ? window.FGKind.of(b) : null;
      if (K && K.group === 'study') queueMotion('done-guts');
    } else if (kind === 'skip') { appraise('skip', b); mq.skipAt = Date.now(); }
    else if (kind === 'tap') appraise('tap');
    else if (kind === 'sleep') appraise('sleep');
  }

  // ---------- 30秒ごとの様子（app.js の renderRoom から） ----------
  const tk = { at: 0, ambKey: null, phase: null };
  function tick(ctx) {
    const now = Date.now();
    if (now - tk.at < 30000) return;
    tk.at = now;
    stepFatigue(ctx, now);
    if (!on()) return;
    const seen = ext('seen') || {};
    const mark = (k) => { if (seen[k]) return false; seen[k] = now; return true; };
    // 作業から離れた・戻った（離脱の記録。戻った時刻が入ると「戻った」）
    (ctx.departures || []).slice(-3).forEach((dp) => {
      if (!dp || dp.id == null) return;
      if (mark('dep:' + dp.id)) appraise('drift');
      if (dp.returnedAt != null && mark('back:' + dp.id)) { appraise('back'); queueMotion('doubletake'); }
    });
    // 天気（変わったとき）。晴れは朝だけうれしい
    const h = new Date(now).getHours();
    const wt = ctx.weather;
    if (wt && wt !== tk.wt) {
      if (tk.wt !== undefined) {
        if (/Rain|thunder/.test(wt)) appraise('rain');
        else if (wt === 'snow') appraise('snow');
        else if (wt === 'clear' && h >= 6 && h < 11) appraise('sunny');
      }
      tk.wt = wt;
    }
    // 環境音が鳴りはじめた
    const S = window.FGSound && window.FGSound.state ? window.FGSound.state() : null;
    const ak = S && S.ambPlayed ? S.ambKey : null;
    if (ak && ak !== tk.ambKey) appraise('ambient');
    tk.ambKey = ak;
    // 食事・入浴が近い（15分前から。ブロックごとに1回）
    const nx = ctx.next;
    if (nx && window.FGKind && ctx.nowMs) {
      const K = window.FGKind.of(nx);
      const startMs = nx.startMs || null;
      const soon = startMs ? startMs - ctx.nowMs < 15 * 60e3 : true;
      if (soon && (K.kind === 'meal' || K.kind === 'bath') && mark('soon:' + ctx.date + ':' + nx.id)) appraise(K.kind === 'meal' ? 'mealSoon' : 'bathSoon');
    }
    // 22時を過ぎて寝間着（ベッドの場面へ移ったとき）
    if (ctx.phase === 'bedtime' && tk.phase && tk.phase !== 'bedtime' && mark('pajama:' + ctx.date)) appraise('pajama');
    tk.phase = ctx.phase;
    // 古い印を捨てる（2日）
    Object.keys(seen).forEach((k) => { if (now - seen[k] > 2 * 86400e3) delete seen[k]; });
    ext('seen', seen);
    E.now();   // ゾーンの変わり目を確かめる
  }

  // ---------- 気持ちの変わり目の動き ----------
  // ゾーンが変わったとき：眠そうへ入ったら あくび。完了の ガッツポーズ は完了の動き（room3d の done）が受け持つ
  const mq = { want: null, until: 0 };
  function queueMotion(name) {
    if (name === 'done-guts') return;   // 完了の動きはすでに出る（背もたれにもたれてガッツポーズ）
    mq.want = name; mq.until = Date.now() + 60000;
    tryMotion();
  }
  function tryMotion() {
    if (!mq.want || Date.now() > mq.until) { mq.want = null; return; }
    if (window.FGRoom && window.FGRoom.soft && window.FGRoom.soft(mq.want)) mq.want = null;
    else setTimeout(tryMotion, 1500);
  }
  E.on((ev) => {
    if (!on() || ev.type !== 'zone') return;
    if (ev.to === 'sleepy') queueMotion('yawn');
    // v47：ほかのゾーンへ入ったときも一発の動きで分かるように（本人「目に見えてはっきりした変化は感じない」）。どれも小さく短い
    else if (ev.to === 'focus' || ev.to === 'calm') queueMotion('breath');   // 深呼吸
    else if (ev.to === 'happy') queueMotion('perk');                        // 背すじがのびて小さくうなずく
    else if (ev.to === 'worry') {
      // v47 段階E：見送りのすぐあとは、ため息ではなく小さくうなずく（責めない）
      const P = window.FGRoom && window.FGRoom.PSY;
      queueMotion(mq.skipAt && Date.now() - mq.skipAt < (P ? P.skipKind : 120) * 1000 ? 'nod' : 'sigh');
    }
  });

  // ---------- 声と動きへ写す ----------
  function voiceTone(kind, reading) {
    const e = E.now();
    if (!on()) return { speed: 1 + e.a * 0.06, pitchShift: e.a * 0.04, pitchRange: 1, vol: 1 };
    const f = fatigue();
    const t = {
      speed: clamp(1 + 0.07 * e.a - 0.1 * f - (kind === 'sleep' ? 0.05 : 0), 0.8, 1.12),
      pitchShift: clamp(0.045 * e.a + 0.025 * e.p, -0.08, 0.08),
      pitchRange: clamp(1 + 0.3 * e.p + 0.2 * e.a - 0.2 * f, 0.6, 1.5),
      vol: clamp(0.92 + 0.1 * e.a - 0.15 * f, 0.6, 1.05)
    };
    // 疲れている・眠いときは間を増やす（語のくぎり / を、ひとつおきに 間 _ に）
    if (reading && (f > 0.45 || e.a < -0.35)) {
      let i = 0;
      t.reading = reading.replace(/\//g, () => (i++ % 2 === 0 ? '_' : '/'));
    }
    return t;
  }
  // 短いセリフを選ぶか（疲れている・とても眠い）
  function preferShort() {
    if (!on()) return false;
    return fatigue() > 0.55 || E.now().a < -0.45;
  }
  // 気持ちに合うセリフの組（lines.js の FG_LINES_MOOD のキー）
  function lineMood() {
    if (!on()) return null;
    const e = E.now(), f = fatigue();
    if (f > 0.55) return 'tired';
    if (e.zone === 'worry') return 'worry';
    if (e.zone === 'happy') return 'happy';
    if (e.zone === 'sleepy') return 'sleepy';
    return null;
  }
  function motion() {
    const e = E.now();
    if (!on()) return { a: e.a, p: e.p, c: e.c, f: 0, speed: 1, att: window.FGMemory && window.FGMemory.attachment ? window.FGMemory.attachment() : 0 };
    const f = fatigue();
    return {
      on: true, a: e.a, p: e.p, c: e.c, f: f,
      speed: clamp(1 + 0.18 * e.a - 0.25 * f, 0.7, 1.2),
      happy: clamp((e.p - 0.25) * 0.5, 0, 0.3),
      relaxed: clamp(e.p * 0.4 - e.a * 0.3, 0, 0.3) * (1 - f * 0.5),
      sad: clamp((-e.p - 0.15) * 0.6, 0, 0.4),
      att: window.FGMemory && window.FGMemory.attachment ? window.FGMemory.attachment() : 0   // 段階3：なじみ（目が合う回数）
    };
  }
  // 生活のブロックの動き（学習のブロックが動いていれば null）
  const LIFE = { meal: 'tea', morning: 'ready', bath: 'relax', chores: 'fold', commute: 'view', free: 'view' };
  function lifePose(running) {
    if (!on() || !window.FGKind || !running || !running.length) return null;
    const ks = running.map((b) => window.FGKind.of(b));
    if (ks.some((k) => k.group === 'study')) return null;
    return LIFE[ks[0].kind] || null;
  }

  // ---------- 設定の表示（座標・ゾーン・疲れ・地図） ----------
  const f2 = (v) => (v >= 0 ? '+' : '') + v.toFixed(2);
  function renderSettings(el, extra) {
    if (!el) return;
    const e = E.now(), f = fatigue(), F = fat();
    const att = window.FGMemory && window.FGMemory.attachment ? window.FGMemory.attachment() : null;
    let html = '<p class="dim-text-xs">気持ち：<strong>' + e.zoneLabel + '</strong>（快 ' + f2(e.p) + '・覚醒 ' + f2(e.a) + '・コントロール感 ' + f2(e.c) + '）</p>';
    html += '<p class="dim-text-xs">疲れ ' + Math.round(f * 100) + '%（続けている分 ' + F.run.toFixed(2) + '・今日の分 ' + F.day.toFixed(2) + '）' + (F.hang ? '・前の日の残り ' + F.hang.toFixed(2) : '') + (att != null ? '・なじみ ' + Math.round(att * 100) + '%' : '') + '</p>';
    html += '<canvas class="voice-map" width="240" height="240" aria-label="気持ちの地図（横が快、縦が覚醒。点の大きさがコントロール感）"></canvas>';
    if (rec.last.length) html += '<p class="dim-text-xs">最近の刺激：' + rec.last.slice(0, 4).map((r) => r.occ + (r.hab < 0.99 ? '（慣れ ' + r.hab + '）' : '')).join(' / ') + '</p>';
    el.innerHTML = html;
    drawMap(el.querySelector('canvas'), e);
    if (extra) renderFlags(extra);
  }
  function drawMap(cv, e) {
    if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const X = (p) => W / 2 + p * W * 0.45, Y = (a) => H / 2 - a * H * 0.45;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(20,24,40,0.55)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W / 2, H - 4); g.moveTo(4, H / 2); g.lineTo(W - 4, H / 2); g.stroke();
    g.font = '10px sans-serif'; g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fillText('快 →', W - 34, H / 2 - 4); g.fillText('覚醒 ↑', W / 2 + 4, 12);
    // ゾーン（円の大きさはコントロール感の高さ）
    E.zones().forEach((z) => {
      g.strokeStyle = z.id === e.zone ? 'rgba(255,214,120,0.9)' : 'rgba(160,200,255,0.35)';
      g.beginPath(); g.arc(X(z.p), Y(z.a), 6 + (z.c + 1) * 6, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(z.label, X(z.p) + 4, Y(z.a) - 8);
    });
    // 軌跡（5分ごと）
    const hs = E.history().slice(-72);
    g.strokeStyle = 'rgba(120,236,255,0.55)'; g.beginPath();
    hs.forEach((h, i) => { const x = X(h[1]), y = Y(h[2]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.stroke();
    g.fillStyle = 'rgba(255,214,120,1)'; g.beginPath(); g.arc(X(e.p), Y(e.a), 4 + (e.c + 1) * 2.5, 0, Math.PI * 2); g.fill();
  }
  // 段階ごとの切り替え（FGVoice の設定）
  function renderFlags(extra) {
    const V = window.FGVoice;
    if (!V) return;
    const s = V.settings();
    if (!extra.querySelector('.voice-flags')) {
      extra.innerHTML = '<div class="voice-flags">' +
        '<label class="voice-row"><input type="checkbox" data-flag="mood" /> <span>気持ちで声と動きが変わる（段階2）</span></label>' +
        '<label class="voice-row"><input type="checkbox" data-flag="memory" /> <span>前の日のことを覚えて話す・ひとりごと（段階3）</span></label>' +
        '<label class="voice-row"><input type="checkbox" data-flag="finish" /> <span>まれな動き・天気との連動（段階4）</span></label>' +
        '</div><div class="voice-extra-more"></div>';
      extra.addEventListener('change', (ev) => {
        const k = ev.target && ev.target.getAttribute('data-flag');
        if (k) { const p = {}; p[k] = ev.target.checked; V.set(p); }
      });
    }
    extra.querySelectorAll('[data-flag]').forEach((c) => { c.checked = s[c.getAttribute('data-flag')] !== false; });
    if (window.FGMemory && window.FGMemory.renderSettings) window.FGMemory.renderSettings(extra.querySelector('.voice-extra-more'));
    if (window.FGFinish && window.FGFinish.mount) window.FGFinish.mount(extra);   // 段階4：気持ちの地図を直す
  }

  window.FGMood = {
    event: event,
    tick: tick,
    voiceTone: voiceTone,
    preferShort: preferShort,
    lineMood: lineMood,
    motion: motion,
    lifePose: lifePose,
    fatigue: fatigue,
    renderSettings: renderSettings,
    appraise: appraise,
    TABLE: TABLE,
    OCC: OCC,
    recent: () => rec.last.slice(),
    _fat: fat,
    _reset: () => { ext('fat', null); ext('hab', null); ext('seen', null); }
  };
})();
