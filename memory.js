// memory.js — 集中ガード v46 段階3：覚えていること・なじみ・ひとりごと・日替わりの気質
// ・この端末にだけ記録する（fg_memory_v1。30日分。外へは送らない）
//   日ごと：終わったブロック・見送ったブロック（種類ごとの数と、名前を少し）・作業から離れた時刻（時ごとの数）・タップの数・開いたか
// ・記録が裏づけるときだけ、前のことにふれるセリフを言う（昨日も終わった・続いている・この前見送ったのに今日は始めた・気がそれやすい時間）
// ・なじみ（attachment）：日ごとにゆっくり増える（いっしょにいた日・タップ・終わったブロック）。上限あり。
//   気持ちの3つ目の軸（コントロール感）とは別。セリフの近さと、目が合う回数にだけ効く
// ・ひとりごと：集中のブロック中は言わない。休憩・生活のブロック・空き時間に、小さな声で、1時間に2回まで・12分あける
// ・日替わりの気質：日付から決まる小さなずれを気持ちの基準に足す（同じ日なら何度開いても同じ）
// ・段階3の切り替えは FGVoice の設定 memory
'use strict';

(function () {
  const KEY = 'fg_memory_v1';
  const KEEP_DAYS = 30;
  const ATT_CAP = 0.85;
  const MONO = { perHour: 2, gapMin: 12 };
  const on = () => !window.FGVoice || window.FGVoice.settings().memory !== false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let st = null;
  function load() {
    if (st) return st;
    let o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') o = {};
    st = { days: o.days && typeof o.days === 'object' ? o.days : {}, att: typeof o.att === 'number' ? o.att : 0, attDate: o.attDate || '', mono: Array.isArray(o.mono) ? o.mono : [], seenDep: o.seenDep || {}, said: o.said || {} };
    return st;
  }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }, 300);
  }
  function ymd(d) { const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function addDays(date, n) { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
  function day(date) {
    const S = load();
    const k = date || ymd();
    if (!S.days[k]) S.days[k] = { done: {}, skip: {}, doneT: [], skipT: [], drift: {}, taps: 0, open: 1 };
    return S.days[k];
  }
  function prune() {
    const S = load();
    const cut = addDays(ymd(), -KEEP_DAYS);
    Object.keys(S.days).forEach((k) => { if (k < cut) delete S.days[k]; });
    Object.keys(S.seenDep).forEach((k) => { if (Date.now() - S.seenDep[k] > 3 * 86400e3) delete S.seenDep[k]; });
  }

  // ---------- 記録 ----------
  function note(kind, ev) {
    if (!on()) return;
    const D = day();
    const b = ev && ev.b ? ev.b : null;
    const K = b && window.FGKind ? window.FGKind.of(b) : null;
    if (kind === 'done' && K) {
      D.done[K.kind] = (D.done[K.kind] || 0) + 1;
      if (b.title) { D.doneT.push(b.title); if (D.doneT.length > 10) D.doneT.shift(); }
    } else if (kind === 'skip' && K) {
      D.skip[K.kind] = (D.skip[K.kind] || 0) + 1;
      if (b.title) { D.skipT.push(b.title); if (D.skipT.length > 5) D.skipT.shift(); }
    } else if (kind === 'tap') D.taps++;
    save();
  }
  function noteDrift(at) {
    const D = day(ymd(new Date(at)));
    const h = new Date(at).getHours();
    D.drift[h] = (D.drift[h] || 0) + 1;
    save();
  }

  // ---------- 記録から分かること ----------
  const sum = (o, f) => Object.keys(o || {}).reduce((s, k) => s + (!f || f(k) ? o[k] : 0), 0);
  const isStudy = (k) => ['assignment', 'grad', 'test', 'prep', 'class', 'job'].indexOf(k) >= 0;
  function facts() {
    const S = load();
    const today = ymd();
    const y = S.days[addDays(today, -1)];
    let streak = 0;
    for (let i = 1; i <= KEEP_DAYS; i++) {
      const d = S.days[addDays(today, -i)];
      if (d && sum(d.done, isStudy) > 0) streak++; else break;
    }
    if (S.days[today] && sum(S.days[today].done, isStudy) > 0) streak++;
    // 最近（3日）見送った名前
    const skipped = [];
    for (let i = 0; i <= 3; i++) { const d = S.days[addDays(today, -i)]; if (d) d.skipT.forEach((t) => { if (skipped.indexOf(t) < 0) skipped.push(t); }); }
    // 気がそれやすい時刻（14日で3回以上、いちばん多い時）
    const hours = {};
    const perKind = {};
    for (let i = 0; i < 14; i++) {
      const d = S.days[addDays(today, -i)];
      if (!d) continue;
      Object.keys(d.drift).forEach((h) => { hours[h] = (hours[h] || 0) + d.drift[h]; });
      Object.keys(d.done).forEach((k) => { (perKind[k] = perKind[k] || { done: 0, skip: 0 }).done += d.done[k]; });
      Object.keys(d.skip).forEach((k) => { (perKind[k] = perKind[k] || { done: 0, skip: 0 }).skip += d.skip[k]; });
    }
    let driftHour = null, best = 2;
    Object.keys(hours).forEach((h) => { if (hours[h] > best) { best = hours[h]; driftHour = Number(h); } });
    const td = S.days[today];
    return {
      yDone: y ? sum(y.done, isStudy) : 0, yTitles: y ? y.doneT.slice() : [], ySkip: y ? sum(y.skip) : 0, yOpen: Boolean(y),
      streak: streak, skipped: skipped, driftHour: driftHour, driftCount: best, perKind: perKind,
      todayDone: td ? sum(td.done, isStudy) : 0
    };
  }

  // ---------- 前のことにふれるセリフ（記録が裏づけるときだけ。同じ種類は1日1回） ----------
  const PAST = {
    yesterday: '昨日もがんばったね、今日もよろしく',
    streak: '毎日つづいてるね、えらい',
    easy: '今日はのんびりいこうね',
    again: '{block}、今日はいけそうだね',
    driftHour: 'この時間はそれやすいから、いっしょにがんばろ',
    finally: '{block}、ちゃんと終わったね！',
    bigDay: '今日はたくさんがんばったね、おやすみ'
  };
  function pastLine(kind, ev) {
    if (!on()) return null;
    const S = load();
    const today = ymd();
    const said = S.said[today] || (S.said = { [today]: {} })[today];
    const F = facts();
    const b = ev && ev.b ? ev.b : null;
    const K = b && window.FGKind ? window.FGKind.of(b) : null;
    let id = null;
    if (kind === 'morning') {
      if (F.streak >= 3 && !said.streak) id = 'streak';
      else if (F.yDone > 0 && !said.yesterday) id = 'yesterday';
      else if (F.yOpen && F.yDone === 0 && F.ySkip > 0 && !said.easy) id = 'easy';
    } else if (kind === 'start' && b) {
      if (F.skipped.indexOf(b.title) >= 0 && !said['again:' + b.title]) { id = 'again'; said['again:' + b.title] = 1; }
      else if (K && K.group === 'study' && F.driftHour === new Date().getHours() && !said.driftHour) id = 'driftHour';
    } else if (kind === 'done' && K) {
      const pk = F.perKind[K.kind];
      if (pk && pk.skip >= 2 && pk.skip >= pk.done && !said['finally:' + K.kind]) { id = 'finally'; said['finally:' + K.kind] = 1; }
    } else if (kind === 'sleep') {
      if (F.todayDone >= 4 && !said.bigDay) id = 'bigDay';
    }
    if (!id) return null;
    if (Math.random() < 0.3) return null;   // 毎回は言わない
    said[id] = 1;
    S.said = { [today]: said };
    save();
    return { tpl: PAST[id], id: id };
  }

  // ---------- なじみ ----------
  // 日が変わった最初に、前の日の分を足す：g = 0.003（開いた日）+ 0.0008×タップ（5まで）+ 0.0012×終わった学習（5まで）、
  //   A ← A + (1 − A/上限)×g（上限 0.85 に近づくほど増えにくい）
  function growAttachment(todayArg) {
    const S = load();
    const today = todayArg || ymd();
    if (S.attDate === today) return;
    const prev = S.attDate;
    S.attDate = today;
    if (prev) {
      const d = S.days[prev];
      if (d) {
        const g = 0.003 + 0.0008 * Math.min(5, d.taps) + 0.0012 * Math.min(5, sum(d.done, isStudy));
        S.att = clamp(S.att + (1 - S.att / ATT_CAP) * g, 0, ATT_CAP);
      }
    }
    if (!todayArg) { day(today); prune(); }
    save();
  }
  function attachment() { return on() ? load().att : 0; }

  // ---------- 日替わりの気質（同じ日付なら同じ） ----------
  function seedOf(date) {
    let h = 2166136261;
    for (let i = 0; i < date.length; i++) { h ^= date.charCodeAt(i); h = Math.imul(h, 16777619); }
    const r = (k) => { let x = (h ^ (k * 0x9e3779b9)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return ((x >>> 0) / 4294967296) * 2 - 1; };
    return { p: r(1) * 0.06, a: r(2) * 0.05, c: r(3) * 0.05 };
  }
  function temperament(date) { return seedOf(date || ymd()); }
  if (window.FGEmotion) window.FGEmotion.addBase((now) => (on() ? seedOf(ymd(new Date(now))) : null));

  // ---------- ひとりごと ----------
  // 集中のブロック中・寝ているあいだは言わない。休憩・生活のブロック・空き時間だけ。小さな声
  const MONO_LINES = {
    free: ['ふう…', 'ちょっと伸びしよ'],
    clear: ['いい天気だなあ'],
    rain: ['雨の音、落ちつくね'],
    meal: ['お茶おいしい'],
    bath: ['さっぱりした'],
    chores: ['たたむの、けっこう好き'],
    next: ['あとちょっとで{next}だね'],
    close: ['いつもありがとね', 'となりにいるからね']
  };
  function monologue(ctx) {
    const S = load();
    const now = Date.now();
    if (!on() || !window.FGApp_say) return;
    if (ctx.phase === 'sleep' || ctx.phase === 'before' || ctx.phase === 'bedtime' || ctx.phase === 'other') return;
    const running = (ctx.running || []).map((b) => (window.FGKind ? window.FGKind.of(b) : null)).filter(Boolean);
    if (running.some((k) => k.group === 'study')) return;   // 集中中は黙る
    S.mono = S.mono.filter((t) => now - t < 3600e3);
    if (S.mono.length >= MONO.perHour) return;
    if (S.mono.length && now - S.mono[S.mono.length - 1] < MONO.gapMin * 60e3) return;
    if (Math.random() > 0.25) return;   // 30秒ごとに 1/4（およそ2分に1回の見込みで、上の上限で止まる）
    let pool = MONO_LINES.free.slice();
    const k = running[0] ? running[0].kind : null;
    if (k === 'meal') pool = MONO_LINES.meal.concat(pool);
    if (k === 'bath') pool = MONO_LINES.bath;
    if (k === 'chores') pool = MONO_LINES.chores.concat(pool);
    if (ctx.weather === 'clear' && new Date().getHours() < 17) pool = pool.concat(MONO_LINES.clear);
    if (/Rain|thunder/.test(ctx.weather || '')) pool = pool.concat(MONO_LINES.rain);
    if (window.FGFinish && window.FGFinish.monoLines) pool = pool.concat(window.FGFinish.monoLines(ctx));
    const vars = {};
    if (ctx.next && ctx.next.title && ctx.next.startMs && ctx.next.startMs - now < 20 * 60e3 && ctx.next.startMs > now) { pool = pool.concat(MONO_LINES.next); vars.next = ctx.next.title; }
    if (S.att > 0.4) pool = pool.concat(MONO_LINES.close);
    const usable = pool.filter((t) => t.indexOf('{next}') < 0 || vars.next);
    if (!usable.length) return;
    const tpl = usable[Math.floor(Math.random() * usable.length)];
    if (window.FGApp_say(tpl, vars, { kind: 'mono', vol: 0.6 })) { S.mono.push(now); save(); }
  }

  // ---------- 30秒ごと（app.js の renderRoom から） ----------
  const tk = { at: 0 };
  function tick(ctx) {
    const now = Date.now();
    if (now - tk.at < 30000) return;
    tk.at = now;
    if (!on()) return;
    growAttachment();
    const S = load();
    (ctx.departures || []).slice(-5).forEach((dp) => {
      if (!dp || dp.id == null || S.seenDep[dp.id]) return;
      S.seenDep[dp.id] = now;
      const at = dp.startedAt || dp.leftAt || dp.at;
      const t = typeof at === 'number' ? at : Date.parse(at);
      noteDrift(isFinite(t) ? t : now);
    });
    save();
    monologue(ctx);
  }

  // ---------- 設定の表示 ----------
  const KIND_JA = (k) => (window.FGKind && window.FGKind.KINDS && window.FGKind.KINDS[k] ? window.FGKind.KINDS[k].label : k);
  function renderSettings(el) {
    if (!el) return;
    if (!on()) { el.innerHTML = ''; return; }
    const S = load(), F = facts();
    const pk = Object.keys(F.perKind).map((k) => KIND_JA(k) + ' 終わり' + F.perKind[k].done + '・見送り' + F.perKind[k].skip).join(' / ');
    el.innerHTML = '<div class="voice-memory dim-text-xs">' +
      '<p>覚えていること（この端末だけ・30日）：なじみ ' + Math.round(S.att * 100) + '%（上限 ' + Math.round(ATT_CAP * 100) + '%）・続いている日 ' + F.streak + '日・昨日終わった学習 ' + F.yDone + '</p>' +
      (F.skipped.length ? '<p>最近見送った：' + F.skipped.slice(0, 3).map(esc).join('、') + '</p>' : '') +
      (F.driftHour != null ? '<p>気がそれやすい時間：' + F.driftHour + '時台（14日で' + F.driftCount + '回）</p>' : '') +
      (pk ? '<p>14日の種類ごと：' + esc(pk) + '</p>' : '') +
      '<p>ひとりごと：この1時間 ' + S.mono.filter((t) => Date.now() - t < 3600e3).length + '回（上限 ' + MONO.perHour + '回）。今日の気質：' + fmtT(temperament()) + '</p>' +
      '<button type="button" class="btn btn-xs btn-outline" data-mem="clear">覚えていることを消す</button></div>';
    const btn = el.querySelector('[data-mem="clear"]');
    if (btn) btn.addEventListener('click', () => { if (confirm('覚えていること（記録・なじみ）を消しますか？')) { reset(); renderSettings(el); } });
  }
  function fmtT(t) { const f = (v) => (v >= 0 ? '+' : '') + v.toFixed(2); return '快 ' + f(t.p) + '・覚醒 ' + f(t.a) + '・コントロール感 ' + f(t.c); }
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function reset() { st = { days: {}, att: 0, attDate: '', mono: [], seenDep: {}, said: {} }; save(); }

  window.FGMemory = {
    note: note,
    noteDrift: noteDrift,
    tick: tick,
    facts: facts,
    pastLine: pastLine,
    attachment: attachment,
    temperament: temperament,
    renderSettings: renderSettings,
    MONO: MONO,
    PAST: PAST,
    MONO_LINES: MONO_LINES,
    reset: reset,
    _st: () => load(),
    _grow: (prev, next) => { const S = load(); S.attDate = prev; growAttachment(next); return S.att; }
  };
})();
