// finish.js — 集中ガード v46 段階4：まれな動き・天気との連動・気持ちの地図を直す
// ・まれな動き：あくび・伸び・目をこする・首を回す。疲れと眠さ（覚醒の低さ）で出やすくなる。
//   集中のブロック中は出にくく（4割）、20分あける。それ以外は8分あける。伸びは集中中には出さない
// ・天気との連動：雨が降りだしたら窓の外を見て「雨、降ってきたね」。晴れた朝（6〜10時）は1日1回、伸びをして
//   「朝の光、気持ちいいね」。集中のブロック中は動きもセリフも出さない。窓の絵を取り込んでいても、天気は本物の天気で決まる
// ・気持ちの地図を直す：ゾーンの点を引っぱって境目を動かす・足す・消す・名前を変える・JSON で書き出す／読み込む・
//   一つ戻す・初めに戻す。この端末に保存（emotion.js の zones）
// ・段階4の切り替えは FGVoice の設定 finish
'use strict';

(function () {
  const E = window.FGEmotion;
  if (!E) return;
  const on = () => !window.FGVoice || window.FGVoice.settings().finish !== false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- まれな動き ----------
  const RARE = { gapMin: 8, gapStudyMin: 20, studyScale: 0.4 };
  const st = { lastRare: 0, wt: undefined, sunnyDate: '', at: 0 };
  function isStudy(ctx) {
    return (ctx.running || []).some((b) => window.FGKind && window.FGKind.of(b).group === 'study');
  }
  function pickRare(e, f, study) {
    const sleepy = Math.max(0, -e.a);
    const W = [
      ['yawn', sleepy * 2 + f],
      ['rubeyes', f > 0.3 ? f * 1.5 : 0],
      ['neckroll', f * 1.0 + 0.15],
      ['stretch', study ? 0 : 0.3 + sleepy]
    ].filter((w) => w[1] > 0);
    const tot = W.reduce((s, w) => s + w[1], 0);
    let r = Math.random() * tot;
    for (let i = 0; i < W.length; i++) { r -= W[i][1]; if (r <= 0) return W[i][0]; }
    return W[W.length - 1][0];
  }
  function soft(name) {
    if (!window.FGRoom || !window.FGRoom.soft) return false;
    // 伸び・窓は空き時間の動きなので、作業中（生活のブロック）でも続くよう forced
    const opt = name === 'stretch' ? { forced: true, calm: true } : (name === 'window' ? { forced: true } : undefined);
    return window.FGRoom.soft(name, opt);
  }

  function tick(ctx) {
    const now = Date.now();
    if (now - st.at < 30000) return;
    st.at = now;
    if (!on()) return;
    if (ctx.phase !== 'work' && ctx.phase !== 'free') { st.wt = ctx.weather; return; }
    const study = isStudy(ctx);
    const e = E.now();
    const f = window.FGMood && window.FGMood.fatigue ? window.FGMood.fatigue() : 0;
    // 天気との連動（集中中は出さない）
    const wt = ctx.weather || null;
    const h = new Date(now).getHours();
    if (wt !== st.wt) {
      const before = st.wt;
      st.wt = wt;
      if (before !== undefined && wt && /Rain|thunder/.test(wt) && !/Rain|thunder/.test(before || '') && !study) {
        if (soft('window')) say('雨、降ってきたね');
        return;
      }
    }
    const today = ctx.date || '';
    if (wt === 'clear' && h >= 6 && h < 10 && st.sunnyDate !== today && !study) {
      if (soft('stretch')) { st.sunnyDate = today; say('朝の光、気持ちいいね'); return; }
    }
    // まれな動き
    const gap = (study ? RARE.gapStudyMin : RARE.gapMin) * 60e3;
    if (now - st.lastRare < gap) return;
    const p = (0.02 + 0.1 * f + 0.06 * Math.max(0, -e.a)) * (study ? RARE.studyScale : 1);
    if (Math.random() > p) return;
    if (soft(pickRare(e, f, study))) st.lastRare = now;
  }
  function say(tpl) {
    if (window.FGApp_say) window.FGApp_say(tpl, {}, { kind: 'mono', vol: 0.7 });
  }
  // ひとりごとに混ぜる天気のセリフ（memory.js から）
  function monoLines(ctx) {
    if (!on()) return [];
    const w = ctx.weather || '';
    if (w === 'heavyRain' || w === 'thunder') return ['雨、強くなってきたね'];
    if (w === 'snow') return ['雪だ…きれい'];
    if (w === 'wind') return ['風が強いね'];
    return [];
  }

  // ---------- 気持ちの地図を直す ----------
  const ED = { zones: null, sel: 0, undo: [], drag: null, el: null };
  const COLORS = ['#7ad0ff', '#ffd27a', '#9be59b', '#b9a2ff', '#ff9a9a', '#c8c8c8', '#ffb3e6', '#8ff0e0', '#f0e08f', '#a0c4ff', '#ffc09f', '#d0ffa0'];
  const cloneZ = (z) => JSON.parse(JSON.stringify(z));
  function snap() { ED.undo.push(JSON.stringify(ED.zones)); if (ED.undo.length > 20) ED.undo.shift(); }
  function commit() { E.setZones(cloneZ(ED.zones)); draw(); }
  function valid(z) {
    if (!Array.isArray(z) || z.length < 1 || z.length > 12) return false;
    const ids = {};
    return z.every((x) => x && typeof x.id === 'string' && x.id && !ids[x.id] && (ids[x.id] = 1) && typeof x.label === 'string' &&
      ['p', 'a', 'c'].every((k) => typeof x[k] === 'number' && isFinite(x[k]) && x[k] >= -1 && x[k] <= 1));
  }
  function mount(extra) {
    if (!extra || extra.querySelector('.voice-zone-editor')) { if (ED.el) draw(); return; }
    const d = document.createElement('details');
    d.className = 'settings-details voice-details voice-zone-editor';
    d.innerHTML = '<summary>気持ちの地図を直す（段階4）</summary>' +
      '<p class="dim-text-xs">点を引っぱると、ゾーンの境目が動きます。左は 快（横）×覚醒（縦）、右は 快（横）×コントロール感（縦）。色の塗り分けが今の境目です（もう一つの軸は今の気持ちの値で切った面）。</p>' +
      '<div class="voice-zone-maps"><canvas data-ax="a" width="200" height="200"></canvas><canvas data-ax="c" width="200" height="200"></canvas></div>' +
      '<div class="voice-zone-row"><select class="field-input" data-z="sel"></select><input class="field-input" data-z="label" placeholder="名前" /></div>' +
      '<div class="voice-zone-row">' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="add">足す</button>' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="del">消す</button>' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="undo">一つ戻す</button>' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="reset">初めに戻す</button></div>' +
      '<div class="voice-zone-row">' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="export">JSON に書き出す</button>' +
      '<button type="button" class="btn btn-xs btn-outline" data-z="import">JSON を読み込む</button></div>' +
      '<textarea class="field-input voice-zone-json hidden" rows="5" spellcheck="false"></textarea>' +
      '<p class="dim-text-xs" data-z="msg"></p>';
    extra.appendChild(d);
    ED.el = d;
    ED.zones = cloneZ(E.zones());
    const q = (k) => d.querySelector('[data-z="' + k + '"]');
    const ta = d.querySelector('.voice-zone-json');
    const msg = (t) => { q('msg').textContent = t || ''; };
    q('sel').addEventListener('change', (e) => { ED.sel = Number(e.target.value) || 0; draw(); });
    q('label').addEventListener('change', (e) => { const z = ED.zones[ED.sel]; if (!z) return; snap(); z.label = String(e.target.value || '').slice(0, 12) || z.label; commit(); });
    q('add').addEventListener('click', () => {
      if (ED.zones.length >= 12) { msg('ゾーンは12まで'); return; }
      snap();
      let n = 1; while (ED.zones.some((z) => z.id === 'z' + n)) n++;
      const e = E.now();
      ED.zones.push({ id: 'z' + n, label: '新しいゾーン' + n, p: +e.p.toFixed(2), a: +e.a.toFixed(2), c: +e.c.toFixed(2) });
      ED.sel = ED.zones.length - 1;
      commit(); msg('今の気持ちの場所に足しました');
    });
    q('del').addEventListener('click', () => {
      if (ED.zones.length <= 1) { msg('最後の1つは消せません'); return; }
      snap(); ED.zones.splice(ED.sel, 1); ED.sel = 0; commit(); msg('');
    });
    q('undo').addEventListener('click', () => { const u = ED.undo.pop(); if (!u) { msg('戻せる操作はありません'); return; } ED.zones = JSON.parse(u); ED.sel = Math.min(ED.sel, ED.zones.length - 1); commit(); msg('一つ戻しました'); });
    q('reset').addEventListener('click', () => { snap(); ED.zones = cloneZ(E.DEFAULT_ZONES); ED.sel = 0; E.setZones(null); draw(); msg('初めのゾーンに戻しました'); });
    q('export').addEventListener('click', () => {
      const json = JSON.stringify({ v: 1, zones: ED.zones }, null, 1);
      ta.classList.remove('hidden'); ta.value = json; ta.select();
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        a.download = 'fg_emotion_zones.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch (e) {}
      msg('書き出しました（下の欄の文をコピーしてもかまいません）');
    });
    q('import').addEventListener('click', () => {
      if (ta.classList.contains('hidden') || !ta.value.trim()) { ta.classList.remove('hidden'); ta.value = ''; ta.focus(); msg('書き出した JSON を下の欄に貼って、もう一度「JSON を読み込む」を押してください'); return; }
      let o = null;
      try { o = JSON.parse(ta.value); } catch (e) { o = null; }
      const z = o && Array.isArray(o.zones) ? o.zones : o;
      if (!valid(z)) { msg('読めませんでした（id・label・p・a・c（-1〜1）のゾーンを1〜12個。id は重ならない）'); return; }
      snap(); ED.zones = z.map((x) => ({ id: x.id, label: x.label.slice(0, 12), p: x.p, a: x.a, c: x.c })); ED.sel = 0; commit();
      ta.classList.add('hidden'); msg('読み込みました');
    });
    d.querySelectorAll('canvas').forEach((cv) => bindDrag(cv));
    draw();
  }
  function toXY(cv, v, ax) { const W = cv.width, H = cv.height; return [W / 2 + v.p * W * 0.45, H / 2 - v[ax] * H * 0.45]; }
  function fromXY(cv, x, y) { const W = cv.width, H = cv.height; return [clamp((x - W / 2) / (W * 0.45), -1, 1), clamp((H / 2 - y) / (H * 0.45), -1, 1)]; }
  function bindDrag(cv) {
    const ax = cv.getAttribute('data-ax');
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (ev) => {
      const [x, y] = pos(ev);
      let best = -1, bd = 14;
      ED.zones.forEach((z, i) => { const [zx, zy] = toXY(cv, z, ax); const d = Math.hypot(zx - x, zy - y); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return;
      ED.sel = best; snap(); ED.drag = { ax: ax, cv: cv };
      cv.setPointerCapture(ev.pointerId);
      draw();
    });
    cv.addEventListener('pointermove', (ev) => {
      if (!ED.drag || ED.drag.cv !== cv) return;
      const [x, y] = pos(ev);
      const [p, v] = fromXY(cv, x, y);
      const z = ED.zones[ED.sel];
      z.p = +p.toFixed(2); z[ax] = +v.toFixed(2);
      draw();
    });
    const end = () => { if (ED.drag && ED.drag.cv === cv) { ED.drag = null; commit(); } };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }
  function nearest(v) {
    let bi = 0, bd = Infinity;
    ED.zones.forEach((z, i) => { const dp = z.p - v.p, da = z.a - v.a, dc = (z.c - v.c) * 0.6; const d = dp * dp + da * da + dc * dc; if (d < bd) { bd = d; bi = i; } });
    return bi;
  }
  function draw() {
    if (!ED.el) return;
    const e = E.now();
    const sel = ED.el.querySelector('[data-z="sel"]');
    sel.innerHTML = ED.zones.map((z, i) => '<option value="' + i + '"' + (i === ED.sel ? ' selected' : '') + '>' + z.label.replace(/</g, '&lt;') + '</option>').join('');
    const lab = ED.el.querySelector('[data-z="label"]');
    if (document.activeElement !== lab) lab.value = ED.zones[ED.sel] ? ED.zones[ED.sel].label : '';
    ED.el.querySelectorAll('canvas').forEach((cv) => {
      const ax = cv.getAttribute('data-ax'), other = ax === 'a' ? 'c' : 'a';
      const g = cv.getContext('2d'), W = cv.width, H = cv.height, S = 8;
      g.clearRect(0, 0, W, H);
      for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S) {
        const [p, v] = fromXY(cv, x + S / 2, y + S / 2);
        const pt = { p: p }; pt[ax] = v; pt[other] = e[other];
        g.fillStyle = COLORS[nearest(pt) % COLORS.length] + '55';
        g.fillRect(x, y, S, S);
      }
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
      g.font = '10px sans-serif'; g.fillStyle = 'rgba(255,255,255,0.7)';
      g.fillText('快 →', W - 30, H / 2 - 4); g.fillText(ax === 'a' ? '覚醒 ↑' : 'コントロール感 ↑', W / 2 + 4, 11);
      ED.zones.forEach((z, i) => {
        const [x, y] = toXY(cv, z, ax);
        g.fillStyle = COLORS[i % COLORS.length]; g.beginPath(); g.arc(x, y, i === ED.sel ? 7 : 5, 0, Math.PI * 2); g.fill();
        if (i === ED.sel) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
        g.fillStyle = '#fff'; g.fillText(z.label, x + 8, y + 3);
      });
      const [ex, ey] = toXY(cv, e, ax);
      g.strokeStyle = '#ffd27a'; g.beginPath(); g.moveTo(ex - 5, ey); g.lineTo(ex + 5, ey); g.moveTo(ex, ey - 5); g.lineTo(ex, ey + 5); g.stroke();
    });
  }

  window.FGFinish = {
    tick: tick,
    monoLines: monoLines,
    mount: mount,
    RARE: RARE,
    _st: st,
    _ed: ED
  };
})();
