// lab.js — 集中ガード v27：研究所（ホームの紫のどんぐりを押したときだけ読み込む。ホームとさんぽ道では読まない）
// ・v30：カメラ台：タップで部屋がカメラ台へ寄ってぼけ、前に「写真」（音の出ない写真・photo.js）と「動画（教科書）」（ダッシュボードの読み取り画面）のどんぐり。
//   教科書の読み取りの進み具合（tb_list）を、ひもに吊るした写真で並べる（読むだけ。動画の撮影・送信はダッシュボードのまま）
// ・v29：承認ポストの件数は旗をやめて、通知バッジのような赤丸（白い数字）。なぞった線のいちばん右上の点に重ねる
// ・v28：承認ポストの件数の旗を小さくして、ポストのタップ場所の右肩にくっつける（どの絵でも離れない・絵や画面の端からはみ出さない）
// ・部屋は本人が取り込んだ絵1枚（取り込み枠「研究所」＝ lab_room。絵は端末の IndexedDB にだけある）。なければアプリで描いた仮の部屋
// ・機械は9つ。タップ場所は、絵の上を指でなぞって囲んで登録する（IndexedDB の meta 'lab'。絵の中の割合 0〜1 の多角形）。
//   取り込んだ絵で1つも登録がないときは、開くと登録の画面になる。あとから右上の「場所を直す」で直せる
// ・承認ポスト以外の機械は、作り直すまで一括管理ダッシュボードのその画面を別に開く（?open=画面&tab=タブ。画面を開くだけで送信はしない）
// ・承認ポスト：一括管理API（ダッシュボードと同じ GAS）の inbox と user_actions を読んで、手紙（スワイプでさばくもの）・小包（文字を入れるもの）・貼り紙（AI活用）にする
//   さばき方はダッシュボードの「はい/いいえでさばく」（js/inbox.js）と同じ：左＝はい、右＝いいえ、上＝あとで（束の下へ）。
//   本当に動くもの（応募依頼・レポート承認・ルールの提案・投稿予定）は10秒の「取り消す」のあとに送る。レポートは「はい」だけ（コメントはレポート画面から）
//   送ったものはダッシュボードと同じ場所（localStorage ikkatsu_inbox_sent）に1日覚えるので、どちらから送っても二重に送らない
// ・ログインはダッシュボードと同じ（Google でログイン → 7日有効の合言葉。切れたらログインし直し）。合言葉もダッシュボードと同じ場所（localStorage ikkatsu_session）に置く
// ・API の URL と OAuth クライアントID はこのリポジトリに書かない。ダッシュボードの config.js（同じ github.io）から読む
// ・中身は外から来た文なので、画面に出すときは必ず esc() を通す。リンクは https のものだけ
'use strict';

(function () {
  const BUILD = (window.FGStage && window.FGStage.version) || '';
  const DASH = '../ikkatsu-dashboard/';
  const SESSION_KEY = 'ikkatsu_session';
  const CACHE_PREFIX = 'ikkatsu_data_';
  const SENT_KEY = 'ikkatsu_inbox_sent';
  const SENT_DAYS = 1;
  const UNDO_SEC = 10;
  const ROOM_W = 1600;
  const ROOM_H = 900;

  // 9つの機械。open/tab：ダッシュボードの☰メニューの画面（作り直すまで）
  const MACHINES = [
    { key: 'post', name: '承認ポスト', sub: 'あなた待ち' },
    { key: 'camera', name: 'カメラ台', sub: 'カメラ・動画', open: 'camera' },   // v30：タップでカメラ台へ寄る（open は「動画」のどんぐりで使う）
    { key: 'sorter', name: '仕分け箱', sub: '振り分け', open: '振り分け' },
    { key: 'meeting', name: '会議テーブル', sub: '会議', open: '会議' },
    { key: 'gear', name: '歯車マシン', sub: '自動化', open: '自動化', tab: 'list' },
    { key: 'bench', name: '作業台', sub: '開発', open: '開発' },
    { key: 'board', name: '黒板', sub: '院試', open: '院試', tab: 'rec' },
    { key: 'shelf', name: '本棚', sub: '勉強', open: '勉強', tab: 'report' },
    { key: 'pc', name: 'パソコン', sub: 'AI活用', open: 'AI活用', tab: 'judge' }
  ];
  const MACHINE_BY_KEY = new Map(MACHINES.map((m) => [m.key, m]));

  // 仮の部屋での機械の場所（1600×900 の中の四角）
  const PLACEHOLDER_BOXES = {
    shelf: [70, 150, 260, 500],
    gear: [360, 330, 210, 330],
    board: [610, 100, 420, 290],
    pc: [1000, 400, 200, 270],
    bench: [50, 650, 330, 220],
    meeting: [420, 660, 420, 210],
    sorter: [880, 670, 210, 200],
    camera: [1205, 470, 110, 400],
    post: [1320, 400, 200, 470]
  };

  // 手紙の種類：端に書く名前と封筒
  const KIND_SHORT = { sweep: '懸賞', report: 'レポート', meeting: '会議の判断', rule: 'ルールの提案', notice: '止まっている通知', post: '投稿予定' };
  const ENV_CLASS = { sweep: 'env-yellow', report: 'env-white', meeting: 'env-purple', rule: 'env-sky' };   // そのほかは茶色の紙袋
  // ダッシュボードの「はい/いいえでさばく」と同じ言葉
  const YES = { sweep: '応募を頼む', report: '承認する（コメントなし）', notice: '見た', rule: 'シートに書く', post: 'この文で承認' };
  const NO = { sweep: '見送り', report: 'レポート画面へ', notice: '画面で見る', rule: '却下', post: '却下' };
  const POST_KIND = { normal: '通常投稿', campaign_quote: 'キャンペーン（引用）', campaign_reply: 'キャンペーン（返信）' };
  // 小包の札（あなた待ちの項目の project）
  const PARCEL_TAG = { meeting: '会議の判断', grad: '院試チェックイン', exam_predict: '予想問題', dev: '開発', dashboard: '開発', sweep_won: '懸賞の当選', sweep: '懸賞', report: 'レポート' };
  const NOTICE_PROJECTS = ['focus', 'lms', 'infra', 'meal'];

  const lab = {
    built: false,
    visible: false,
    opts: {},
    root: null,
    art: { url: null, w: ROOM_W, h: ROOM_H, real: false },
    regions: {},          // 取り込んだ絵のタップ場所 { key: { pts: [[x,y], ...] } }
    editing: false,
    editKey: null,
    drawPts: null,
    scale: 1,
    centered: false,
    postOpen: false,
    zoom: null,
    // 一括管理のデータ
    inbox: null,
    actions: null,
    err: '',
    loading: false,
    loadedAt: '',
    needLogin: false,
    bundle: [],           // 手紙の束の並び（key の配列。先頭が一番上）
    letterOpen: false,
    pending: [],          // 10秒待ちの送信 { item, label, timer, until }
    inflight: {},
    wasEmpty: null,
    camOpen: false,       // v30：カメラ台
    tb: null,             // v30：教科書の読み取り（tb_list の結果）
    tbErr: '',
    tbLoading: false,
    loadSeq: 0
  };

  // ---------- 小さな道具 ----------

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function link(u, text) {
    return /^https:\/\//.test(u || '') ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : '';
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function hashNum(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    return e;
  }

  // ---------- ダッシュボードの設定（API の URL・クライアントID） ----------

  let cfgPromise = null;
  function dashConfig() {
    if (cfgPromise) return cfgPromise;
    cfgPromise = fetch(DASH + 'config.js', { cache: 'no-cache', credentials: 'same-origin' })
      .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
      .then((t) => {
        const api = (t.match(/API_URL\s*:\s*'([^']+)'/) || [])[1] || '';
        const cid = (t.match(/CLIENT_ID\s*:\s*'([^']+)'/) || [])[1] || '';
        if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(api) || !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(cid)) {
          throw new Error('形が違います');
        }
        return { api: api, clientId: cid };
      })
      .catch(() => {
        cfgPromise = null;
        throw new Error('一括管理ダッシュボードの設定を読めませんでした（通信を確かめてください）');
      });
    return cfgPromise;
  }

  // ---------- 合言葉（ダッシュボードと共通） ----------

  function session() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (s && /^[0-9a-f]{96}$/.test(s.key) && s.exp > Date.now()) return s;
    } catch (e) {}
    return null;
  }
  // ダッシュボードの Session.clear と同じ（前回の結果も消す）
  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      Object.keys(localStorage).forEach((k) => { if (k.indexOf(CACHE_PREFIX) === 0) localStorage.removeItem(k); });
    } catch (e) {}
  }
  function authError() {
    const e = new Error('ログインが必要です');
    e.auth = true;
    return e;
  }

  // ダッシュボードの js/api.js と同じ呼び方（text/plain で POST・合言葉は本文・空の応答＝合言葉が無効）
  function api(action, params) {
    const body = { action: action, params: params || {} };
    if (action !== 'login') {
      const s = session();
      if (!s) return Promise.reject(authError());
      body.key = s.key;
    }
    return dashConfig().then((cfg) => fetch(cfg.api, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'follow'
    })).then((r) => r.text(), (err) => {
      if (err && /設定/.test(err.message)) throw err;
      throw new Error('サーバーにつながりませんでした（通信状況を確かめてください）');
    }).then((text) => {
      if (!text) {
        if (action !== 'login') clearSession();
        throw authError();
      }
      let j;
      try { j = JSON.parse(text); } catch (e) { throw new Error('サーバーの応答を読めませんでした'); }
      if (!j.ok) throw new Error(j.error || 'エラーが起きました');
      return j.data;
    });
  }

  // ---------- この端末で送ったもの（1日覚える。ダッシュボードと共通） ----------

  function sentAll() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(SENT_KEY) || '{}') || {}; } catch (e) {}
    const lim = Date.now() - SENT_DAYS * 864e5;
    const out = {};
    Object.keys(o).forEach((k) => { if (o[k] > lim) out[k] = o[k]; });
    return out;
  }
  function sentPut(key) {
    const o = sentAll();
    o[key] = Date.now();
    try { localStorage.setItem(SENT_KEY, JSON.stringify(o)); } catch (e) {}
  }

  // ---------- 一括管理のデータ ----------

  function load() {
    if (!session()) {
      lab.needLogin = true;
      lab.loading = false;
      renderStatus();
      drawFlag();
      if (lab.postOpen) renderPost();
      return Promise.resolve();
    }
    lab.needLogin = false;
    lab.loading = true;
    const seq = ++lab.loadSeq;
    renderStatus();
    const settle = (p) => p.then((v) => ({ ok: true, v: v }), (e) => ({ ok: false, e: e }));
    return Promise.all([settle(api('inbox', {})), settle(api('user_actions', {}))]).then(([ib, ua]) => {
      if (seq !== lab.loadSeq) return;
      lab.loading = false;
      if ((!ib.ok && ib.e.auth) || (!ua.ok && ua.e.auth)) {
        lab.needLogin = true;
        lab.err = '';
        lab.inbox = null;
        lab.actions = null;
      } else {
        const errs = [];
        if (ib.ok) { lab.inbox = ib.v; (ib.v.errors || []).forEach((m) => errs.push(m)); }
        else errs.push('手紙を読み込めませんでした: ' + ib.e.message);
        if (ua.ok) lab.actions = Array.isArray(ua.v) ? ua.v : [];
        else errs.push('あなた待ちを読み込めませんでした: ' + ua.e.message);
        lab.err = errs.join(' / ');
        const d = new Date();
        lab.loadedAt = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      }
      syncBundle();
      renderStatus();
      drawFlag();
      // v28：開いて最初に件数が届いたときだけ、件数の印まで画面に入るよう少しずらす（そのあとは自分で動かした位置を保つ）
      if (lab.fitFlag && !lab.postOpen && !lab.editing && lab.visible) { lab.fitFlag = false; const v = $('lab-view'); scrollToPost(v.scrollLeft, v.scrollTop); updatePanHints(); }
      // 便箋を開いている間は描き直さない（指で動かしている途中の便箋が消えないように）。閉じたときに描き直す
      if (lab.postOpen && !lab.letterOpen) renderPost();
    });
  }

  // 手紙（スワイプでさばくもの）：送ったもの・送っている途中・取り消し待ちは出さない
  function letterItems() {
    if (!lab.inbox) return [];
    const sent = sentAll();
    const wait = {};
    lab.pending.forEach((p) => { wait[p.item.key] = 1; });
    return (lab.inbox.swipe || []).filter((x) => x && x.key && !sent[x.key] && !lab.inflight[x.key] && !wait[x.key]);
  }

  // 束の並びを今の手紙に合わせる（前の並び＝「あとで」で下へ回したもの は保つ。新しいものは下に足す）
  function syncBundle() {
    const items = letterItems();
    const have = new Set(items.map((x) => x.key));
    const next = lab.bundle.filter((k) => have.has(k));
    items.forEach((x) => { if (next.indexOf(x.key) < 0) next.push(x.key); });
    lab.bundle = next;
  }
  function bundleItems() {
    const map = new Map(letterItems().map((x) => [x.key, x]));
    return lab.bundle.map((k) => map.get(k)).filter(Boolean);
  }

  // 小包：文字を入れるもの（会議の判断・院試チェックイン）など、画面を開いて片づけるもの
  function parcels() {
    if (!lab.actions) return [];
    const kinds = new Set(letterItems().map((x) => x.kind));
    const out = [];
    lab.actions.forEach((a) => {
      const pj = String((a && a.project) || '');
      if (!a || !a.label) return;
      if (NOTICE_PROJECTS.indexOf(pj) >= 0 || pj === 'sweep_post') return;   // 手紙になるもの（止まっている通知・投稿予定）
      if ((pj === 'sweep' || pj === 'report') && kinds.has(pj)) return;      // 応募候補・レポート承認は手紙で出ている
      out.push({ project: pj, label: String(a.label), tag: PARCEL_TAG[pj] || '画面で見る' });
    });
    ((lab.inbox && lab.inbox.sweepWon) || []).forEach((w) => {
      out.push({ project: 'sweep_won', label: '懸賞に当選：' + w.name + (w.prize ? '（' + w.prize + '）' : ''), tag: PARCEL_TAG.sweep_won });
    });
    return out;
  }

  // 貼り紙（AI活用）。0件は出さない
  function posters() {
    const ib = lab.inbox;
    if (!ib) return [];
    const out = [];
    if (ib.aiJudge) out.push({ label: 'AI活用 判定待ち', n: ib.aiJudge, tab: 'judge' });
    if (ib.aiMaybe) out.push({ label: '導入済みかも', n: ib.aiMaybe, tab: 'maybe' });
    return out;
  }

  // 旗の数：手紙＋小包＋貼り紙の枚数
  function waitingCount() {
    if (!lab.inbox && !lab.actions) return null;
    return bundleItems().length + parcels().length + posters().length;
  }

  // ---------- ダッシュボードの画面を開く ----------

  function openDash(query) {
    const url = DASH + (query ? '?' + query : '');
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (e) {} }
    else location.href = url;
  }
  function openMachine(m) {
    openDash('open=' + encodeURIComponent(m.open) + (m.tab ? '&tab=' + encodeURIComponent(m.tab) : ''));
  }
  function openJump(project, label) {
    openDash('jump=' + encodeURIComponent(project) + '&label=' + encodeURIComponent(label || ''));
  }

  // ---------- 部屋の絵 ----------

  function loadArt() {
    const fig = window.FGStage && window.FGStage.figure ? window.FGStage.figure('lab_room') : Promise.resolve(null);
    const regs = window.FGAssets ? window.FGAssets.getRegions('lab').catch(() => ({})) : Promise.resolve({});
    return Promise.all([fig, regs]).then(([url, regions]) => {
      lab.regions = regions || {};
      if (!url) {
        lab.art = { url: null, w: ROOM_W, h: ROOM_H, real: false };
        return;
      }
      if (lab.art.url === url && lab.art.real) return;
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          lab.art = { url: url, w: img.naturalWidth || ROOM_W, h: img.naturalHeight || ROOM_H, real: true };
          resolve();
        };
        img.onerror = () => { lab.art = { url: null, w: ROOM_W, h: ROOM_H, real: false }; resolve(); };
        img.src = url;
      });
    });
  }

  // 仮の部屋（アプリで描く。1600×900）
  function placeholderArt() {
    return '' +
      '<defs>' +
        '<linearGradient id="lab-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e1cf"/><stop offset="1" stop-color="#d9ccb2"/></linearGradient>' +
        '<linearGradient id="lab-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48a5e"/><stop offset="1" stop-color="#8d6640"/></linearGradient>' +
        '<linearGradient id="lab-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#eaf6ff"/></linearGradient>' +
      '</defs>' +
      '<rect width="1600" height="900" fill="url(#lab-wall)"/>' +
      '<g stroke="#cfc0a2" stroke-width="2" opacity=".6">' + [100, 200, 300, 400, 500].map((y) => '<line x1="0" y1="' + y + '" x2="1600" y2="' + y + '"/>').join('') + '</g>' +
      '<rect y="640" width="1600" height="260" fill="url(#lab-floor)"/>' +
      '<g stroke="#7a5534" stroke-width="2" opacity=".5">' + [700, 770, 850].map((y) => '<line x1="0" y1="' + y + '" x2="1600" y2="' + y + '"/>').join('') + '</g>' +
      '<rect y="632" width="1600" height="12" fill="#7b5a3a"/>' +
      // 窓
      '<rect x="1080" y="90" width="300" height="230" rx="8" fill="#8a6a46"/><rect x="1094" y="104" width="272" height="202" fill="url(#lab-win)"/>' +
      '<line x1="1230" y1="104" x2="1230" y2="306" stroke="#8a6a46" stroke-width="8"/><line x1="1094" y1="205" x2="1366" y2="205" stroke="#8a6a46" stroke-width="8"/>' +
      // 本棚
      '<g><rect x="70" y="150" width="260" height="500" rx="6" fill="#8b5e34"/><rect x="84" y="166" width="232" height="468" fill="#6e4726"/>' +
      [166, 282, 398, 514].map((y, i) => '<rect x="84" y="' + (y + 110) + '" width="232" height="8" fill="#8b5e34"/>' +
        [0, 1, 2, 3, 4, 5, 6].map((j) => '<rect x="' + (92 + j * 31) + '" y="' + (y + 18 + ((i + j) % 3) * 8) + '" width="24" height="' + (88 - ((i + j) % 3) * 8) + '" rx="2" fill="' + ['#c0504d', '#4f81bd', '#9bbb59', '#f2c14e', '#8064a2', '#4bacc6', '#e08a3c'][(i * 2 + j) % 7] + '"/>').join('')).join('') + '</g>' +
      // 歯車マシン
      '<g><rect x="370" y="380" width="190" height="270" rx="12" fill="#7d8a96"/><rect x="386" y="396" width="158" height="120" rx="8" fill="#5d6873"/>' +
      gearPath(430, 455, 34, '#d9a441') + gearPath(495, 470, 24, '#c9c9c9') + gearPath(470, 600, 28, '#d9a441') +
      '<circle cx="520" cy="560" r="8" fill="#e5484d"/><circle cx="520" cy="590" r="8" fill="#3fb68b"/><rect x="395" y="335" width="20" height="50" fill="#5d6873"/><circle cx="405" cy="330" r="14" fill="#9aa5b0"/></g>' +
      // 黒板
      '<g><rect x="610" y="100" width="420" height="290" rx="8" fill="#9a6b3f"/><rect x="626" y="116" width="388" height="250" fill="#2f4f3a"/>' +
      '<path d="M660 170q40-30 80 0t80 0M660 230h180M660 280q60 20 120-10M880 160l60 60M940 160l-60 60M880 300h100" stroke="#e8efe6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>' +
      '<rect x="640" y="366" width="360" height="12" rx="4" fill="#9a6b3f"/><rect x="700" y="358" width="30" height="8" fill="#fff"/></g>' +
      // パソコン
      '<g><rect x="1005" y="560" width="190" height="20" rx="4" fill="#8b5e34"/><rect x="1018" y="580" width="16" height="80" fill="#6e4726"/><rect x="1166" y="580" width="16" height="80" fill="#6e4726"/>' +
      '<rect x="1030" y="410" width="140" height="104" rx="8" fill="#2c3440"/><rect x="1040" y="420" width="120" height="82" rx="4" fill="#7fb7e8"/><rect x="1086" y="514" width="28" height="34" fill="#2c3440"/><rect x="1060" y="546" width="80" height="12" rx="4" fill="#2c3440"/>' +
      '<path d="M1054 445h50M1054 465h80M1054 485h40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/></g>' +
      // 作業台
      '<g><rect x="50" y="700" width="330" height="26" rx="5" fill="#a2713f"/><rect x="66" y="726" width="20" height="140" fill="#7a5530"/><rect x="344" y="726" width="20" height="140" fill="#7a5530"/><rect x="86" y="800" width="258" height="12" fill="#7a5530"/>' +
      '<rect x="90" y="672" width="70" height="28" rx="4" fill="#e5484d"/><path d="M210 698l60-34M262 660l16 10" stroke="#555" stroke-width="10" stroke-linecap="round"/><circle cx="320" cy="686" r="14" fill="#f2c14e"/></g>' +
      // 会議テーブル
      '<g><ellipse cx="630" cy="760" rx="200" ry="60" fill="#8b5e34"/><ellipse cx="630" cy="750" rx="200" ry="60" fill="#a8774a"/><rect x="620" y="800" width="20" height="60" fill="#6e4726"/>' +
      '<g fill="#5b8def"><rect x="440" y="690" width="44" height="60" rx="10"/><rect x="776" y="690" width="44" height="60" rx="10"/><rect x="608" y="664" width="44" height="40" rx="10"/></g>' +
      '<rect x="560" y="730" width="50" height="34" rx="3" fill="#fff" opacity=".9"/><rect x="650" y="736" width="50" height="34" rx="3" fill="#fff" opacity=".9"/></g>' +
      // 仕分け箱
      '<g><rect x="890" y="700" width="190" height="160" rx="8" fill="#c99a5b"/><rect x="890" y="700" width="190" height="34" rx="8" fill="#b3854a"/>' +
      '<g fill="#7a5530"><rect x="905" y="750" width="50" height="16" rx="4"/><rect x="960" y="750" width="50" height="16" rx="4"/><rect x="1015" y="750" width="50" height="16" rx="4"/></g>' +
      '<g fill="#f7f1e3"><rect x="912" y="690" width="36" height="46" rx="2" transform="rotate(-8 930 712)"/><rect x="972" y="684" width="36" height="46" rx="2"/><rect x="1028" y="690" width="36" height="46" rx="2" transform="rotate(7 1046 712)"/></g></g>' +
      // カメラ台
      '<g stroke="#444" stroke-width="9" stroke-linecap="round"><path d="M1260 590l-48 270M1260 590l48 270M1260 590v270"/></g>' +
      '<rect x="1210" y="500" width="100" height="80" rx="14" fill="#333"/><circle cx="1260" cy="540" r="26" fill="#6aa0d8" stroke="#222" stroke-width="7"/><rect x="1218" y="488" width="30" height="16" rx="4" fill="#333"/><circle cx="1298" cy="512" r="5" fill="#e5484d"/>' +
      // 承認ポスト
      '<g><rect x="1404" y="660" width="32" height="210" fill="#6b6b6b"/><rect x="1370" y="860" width="100" height="14" rx="5" fill="#555"/>' +
      '<path d="M1330 500a90 90 0 0 1 180 0v170h-180z" fill="#d6403a"/><path d="M1330 500a90 90 0 0 1 180 0v24h-180z" fill="#b8322d"/>' +
      '<rect x="1360" y="560" width="120" height="16" rx="8" fill="#5a1a17"/><rect x="1380" y="600" width="80" height="44" rx="6" fill="#f3e6c8"/>' +
      '<text x="1420" y="630" text-anchor="middle" font-size="22" font-weight="800" fill="#b8322d">〒</text></g>' +
      // 機械の名札
      MACHINES.map((m) => {
        const b = PLACEHOLDER_BOXES[m.key];
        const x = b[0] + b[2] / 2;
        const y = Math.min(868, b[1] + b[3] + 2);
        return '<g class="lab-ph-name"><rect x="' + (x - 56) + '" y="' + (y - 26) + '" width="112" height="26" rx="13" fill="rgba(255,255,255,.82)"/>' +
          '<text x="' + x + '" y="' + (y - 7) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#3a2c26">' + esc(m.sub) + '</text></g>';
      }).join('');
  }

  function gearPath(cx, cy, r, color) {
    let d = '';
    const teeth = 8;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth;
      const rr = i % 2 === 0 ? r : r * 0.78;
      d += (i === 0 ? 'M' : 'L') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
    }
    return '<path d="' + d + 'Z" fill="' + color + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.3) + '" fill="#5d6873"/>';
  }

  // 機械のタップ場所（絵の中の割合の多角形）。仮の部屋は決まった四角
  function regionOf(key) {
    if (!lab.art.real) {
      const b = PLACEHOLDER_BOXES[key];
      if (!b) return null;
      const x0 = b[0] / ROOM_W, y0 = b[1] / ROOM_H, x1 = (b[0] + b[2]) / ROOM_W, y1 = (b[1] + b[3]) / ROOM_H;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    const r = lab.regions[key];
    return r && Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : null;
  }
  function bboxOf(pts) {
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function ptsAttr(pts) {
    return pts.map(([x, y]) => (x * lab.art.w).toFixed(1) + ',' + (y * lab.art.h).toFixed(1)).join(' ');
  }
  function registeredCount() {
    return MACHINES.filter((m) => lab.regions[m.key] && lab.regions[m.key].pts).length;
  }

  // ---------- 組み立て ----------

  const HOME_ICO = '<path d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3L12 3Z" fill="currentColor"/>';
  const LAB_ICO = '<path d="M9 3h6v2h-1v4.6l5.4 9A2.2 2.2 0 0 1 17.5 22h-11a2.2 2.2 0 0 1-1.9-3.4l5.4-9V5H9V3Zm-1.5 15h9l-2.6-4.4h-3.8L7.5 18Z" fill="currentColor"/>';
  function nutHtml(id, color, ico, label) {
    return '<div class="nut-item"><button type="button" id="' + id + '" class="nut nut-' + color + '" aria-label="' + esc(label) + '">' +
      '<span class="nut-cap" aria-hidden="true"></span><svg class="nut-ico" viewBox="0 0 24 24" aria-hidden="true">' + ico + '</svg></button>' +
      '<span class="nut-label">' + esc(label) + '</span></div>';
  }

  function build(panel) {
    panel.innerHTML = '';
    const root = el('div', 'lab-root');
    root.innerHTML =
      '<div id="lab-view" class="lab-view">' +
        '<div id="lab-scene" class="lab-scene">' +
          '<svg id="lab-svg" class="lab-svg" xmlns="' + NS + '" preserveAspectRatio="none" role="group" aria-label="研究所の部屋">' +
            '<g id="lab-art"></g><g id="lab-hits"></g><g id="lab-badge"></g><g id="lab-draw"></g>' +
          '</svg>' +
        '</div>' +
      '</div>' +
      '<span class="lab-pan lab-pan-l" aria-hidden="true">‹</span><span class="lab-pan lab-pan-r" aria-hidden="true">›</span>' +
      '<span class="lab-pan lab-pan-u" aria-hidden="true">‹</span><span class="lab-pan lab-pan-d" aria-hidden="true">›</span>' +
      '<div class="lab-top">' +
        '<button type="button" id="lab-status" class="lab-chip"></button>' +
        '<button type="button" id="lab-edit-btn" class="lab-chip lab-chip-edit hidden">場所を直す</button>' +
      '</div>' +
      '<div class="lab-nuts lab-room-nuts">' + nutHtml('lab-home', 'pink', HOME_ICO, '家') + '</div>' +
      '<div id="lab-edit" class="lab-edit hidden" role="region" aria-label="タップ場所の登録">' +
        '<p class="lab-edit-title">タップ場所の登録</p>' +
        '<p id="lab-edit-msg" class="lab-edit-msg"></p>' +
        '<div id="lab-edit-chips" class="lab-edit-chips"></div>' +
        '<div class="lab-edit-acts">' +
          '<button type="button" id="lab-edit-clear" class="btn btn-sm btn-outline">この機械を消す</button>' +
          '<button type="button" id="lab-edit-done" class="btn btn-sm btn-primary">おわる</button>' +
        '</div>' +
      '</div>' +
      '<div id="lab-post" class="lab-post hidden" role="dialog" aria-label="承認ポスト"></div>' +
      '<div id="lab-cam" class="lab-post lab-cam hidden" role="dialog" aria-label="カメラ台"></div>' +
      '<div id="lab-sheet" class="lab-sheet hidden" role="dialog" aria-modal="true" aria-label="一括管理にログイン">' +
        '<div class="lab-sheet-card">' +
          '<p class="lab-sheet-title">一括管理にログイン</p>' +
          '<p class="lab-sheet-text">ダッシュボードと同じ Google アカウントでログインします。7日間有効で、ダッシュボードと共通です。</p>' +
          '<div id="lab-gsi" class="lab-gsi"></div>' +
          '<p id="lab-login-msg" class="lab-sheet-msg"></p>' +
          '<button type="button" id="lab-sheet-close" class="btn btn-sm btn-outline">とじる</button>' +
        '</div>' +
      '</div>';
    panel.appendChild(root);
    lab.root = root;

    $('lab-home').addEventListener('click', () => lab.opts.goHome && lab.opts.goHome());
    $('lab-status').addEventListener('click', () => {
      if (lab.needLogin) openLogin();
      else if (!lab.loading) load();
    });
    $('lab-edit-btn').addEventListener('click', () => startEdit());
    $('lab-edit-done').addEventListener('click', () => endEdit());
    $('lab-edit-clear').addEventListener('click', () => clearRegion());
    $('lab-sheet-close').addEventListener('click', closeLogin);
    $('lab-hits').addEventListener('click', onHit);
    $('lab-hits').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onHit(ev); } });
    bindDraw();
    $('lab-view').addEventListener('scroll', updatePanHints, { passive: true });

    let rt = null;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (lab.visible) { lab.centered = false; layout(); if (lab.postOpen) zoomToPost(false); if (lab.camOpen) zoomToCam(false); } }, 120);
    });
    document.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', (ev) => { if (lab.pending.length) { ev.preventDefault(); ev.returnValue = ''; } });
    lab.built = true;
  }

  function renderArt() {
    const svg = $('lab-svg');
    svg.setAttribute('viewBox', '0 0 ' + lab.art.w + ' ' + lab.art.h);
    const g = $('lab-art');
    if (lab.art.real) {
      g.innerHTML = '';
      const img = svgEl('image', { x: 0, y: 0, width: lab.art.w, height: lab.art.h, preserveAspectRatio: 'none' });
      img.setAttribute('href', lab.art.url);
      g.appendChild(img);
    } else {
      g.innerHTML = placeholderArt();
    }
    renderHits();
    drawFlag();
    $('lab-edit-btn').classList.toggle('hidden', !lab.art.real);
  }

  function renderHits() {
    const g = $('lab-hits');
    g.innerHTML = '';
    g.classList.toggle('is-editing', lab.editing);
    MACHINES.forEach((m) => {
      const pts = regionOf(m.key);
      if (!pts) return;
      const poly = svgEl('polygon', { points: ptsAttr(pts), class: 'lab-hit' + (lab.editing && lab.editKey === m.key ? ' is-sel' : ''), 'data-key': m.key });
      if (!lab.editing) {
        poly.setAttribute('role', 'button');
        poly.setAttribute('tabindex', '0');
        poly.setAttribute('aria-label', m.name + '（' + m.sub + '）');
      }
      g.appendChild(poly);
      if (lab.editing) {
        const b = bboxOf(pts);
        const t = svgEl('text', { x: (b.x + b.w / 2) * lab.art.w, y: (b.y + b.h / 2) * lab.art.h, class: 'lab-hit-name', 'text-anchor': 'middle', 'font-size': Math.round(lab.art.h * 0.035) });
        t.textContent = m.name;
        g.appendChild(t);
      }
    });
  }

  // v29：件数はスマホの通知バッジのような赤丸（白い数字）。ポストのタップ場所の右上の角に重ねる（中心は角の少し内側）。0件なら出さない。
  // 角は囲みの外枠（四角）の角ではなく、なぞった線の上でいちばん右上の点を使う（丸いポストや大きめに囲んだときも、外枠の角は何もない所になるため）。
  // 大きさは画面の上でだいたい同じ（絵の拡大率で割る）。ただしポストより大きくしない。絵の端からははみ出さない
  const BADGE_SCREEN_R = 12;   // 画面の上での半径（px）
  function badgeGeom(pts) {
    const W = lab.art.w, H = lab.art.h;
    const P = pts.map(([x, y]) => [x * W, y * H]);
    let corner = P[0];
    P.forEach((p) => { if (p[0] - p[1] > corner[0] - corner[1]) corner = p; });   // 右上（右へ・上へ）にいちばん出ている点
    const gx = P.reduce((t, p) => t + p[0], 0) / P.length, gy = P.reduce((t, p) => t + p[1], 0) / P.length;
    const b = bboxOf(pts);
    const r = Math.max(4, Math.min(BADGE_SCREEN_R / (lab.scale || 1), b.w * W * 0.3, b.h * H * 0.3));
    const label = String(waitingCount() > 99 ? '99+' : waitingCount());
    const fs = r * (label.length >= 3 ? 0.95 : 1.15);
    const halfW = Math.max(r, label.length * fs * 0.32 + r * 0.45);   // 2けた以上は横長の丸
    // 角から、なぞった形のまん中へ少し寄せる（中心が角の少し内側）
    const dx = gx - corner[0], dy = gy - corner[1], d = Math.hypot(dx, dy) || 1;
    const pull = Math.min(d * 0.5, r * 0.55);
    const pad = r * 0.2;
    const cx = Math.min(W - halfW - pad, Math.max(halfW + pad, corner[0] + dx / d * pull));
    const cy = Math.min(H - r - pad, Math.max(r + pad, corner[1] + dy / d * pull));
    return { cx: cx, cy: cy, r: r, halfW: halfW, fs: fs, label: label, box: { x0: cx - halfW - pad, y0: cy - r - pad, x1: cx + halfW + pad, y1: cy + r + pad } };
  }

  function drawFlag() {
    const g = $('lab-badge');
    if (!g) return;
    g.innerHTML = '';
    const pts = regionOf('post');
    const n = waitingCount();
    if (!pts || !n || lab.editing) return;
    const f = badgeGeom(pts);
    const r = f.r;
    g.innerHTML =
      '<g class="lab-badge-dot">' +
        '<rect x="' + (f.cx - f.halfW) + '" y="' + (f.cy - r) + '" width="' + (f.halfW * 2) + '" height="' + (r * 2) + '" rx="' + r + '" fill="#e5484d" stroke="#fff" stroke-width="' + (r * 0.16) + '"/>' +
        '<text x="' + f.cx + '" y="' + f.cy + '" text-anchor="middle" dominant-baseline="central" font-size="' + f.fs + '" font-weight="800" fill="#fff">' + f.label + '</text>' +
      '</g>';
  }

  // ポストの囲み（赤丸を出しているときは赤丸も含める）の外枠。絵の中の割合 0〜1
  function postBox() {
    const pts = regionOf('post');
    if (!pts) return null;
    const b = bboxOf(pts);
    if (!waitingCount() || lab.editing) return b;
    const fb = badgeGeom(pts).box, W = lab.art.w, H = lab.art.h;
    const x0 = Math.max(0, Math.min(b.x, fb.x0 / W)), y0 = Math.max(0, Math.min(b.y, fb.y0 / H));
    const x1 = Math.min(1, Math.max(b.x + b.w, fb.x1 / W)), y1 = Math.min(1, Math.max(b.y + b.h, fb.y1 / H));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function renderStatus() {
    const b = $('lab-status');
    if (!b) return;
    let t;
    b.classList.toggle('is-login', lab.needLogin);
    b.classList.toggle('is-err', !lab.needLogin && Boolean(lab.err));
    if (lab.needLogin) t = '一括管理にログイン';
    else if (lab.loading && !lab.inbox) t = '読み込み中…';
    else {
      const n = waitingCount();
      t = (n == null ? 'あなた待ち —' : 'あなた待ち ' + n + '件') + (lab.loading ? '・更新中…' : (lab.loadedAt ? '・' + lab.loadedAt : '')) + (lab.err ? '・一部読めません' : '');
    }
    b.textContent = t;
    b.setAttribute('aria-label', lab.needLogin ? '一括管理にログイン' : t + '（タップで読み直す）');
    if (lab.err && !lab.needLogin) b.title = lab.err;
  }

  // 普段は絵で画面を覆う（はみ出した分は指で横に動かす）。登録中は絵の全体を見せる
  function layout() {
    const view = $('lab-view');
    const scene = $('lab-scene');
    if (!view || !scene) return;
    const vw = view.clientWidth || window.innerWidth;
    let vh = view.clientHeight || window.innerHeight;
    if (lab.editing) {
      const ed = $('lab-edit');
      vh = Math.max(120, vh - (ed ? ed.offsetHeight : 0) - 16);
    }
    const W = lab.art.w, H = lab.art.h;
    const s = lab.editing ? Math.min(vw / W, vh / H) : Math.max(vw / W, vh / H);
    lab.scale = s;
    scene.style.width = Math.round(W * s) + 'px';
    scene.style.height = Math.round(H * s) + 'px';
    view.classList.toggle('is-editing', lab.editing);
    if (!lab.editing && !lab.centered) {
      // まん中を出す。承認ポストがはみ出すときは、ポストが見えるところまでずらす
      scrollToPost(Math.max(0, (W * s - vw) / 2), Math.max(0, (H * s - vh) / 2));
      lab.centered = true;
    }
    drawFlag();   // v29：赤丸の大きさは拡大率で決まるので、並べ直したら描き直す
    updatePanHints();
  }

  // 今の位置（sl, st）から、承認ポスト（旗も入れて）がはみ出す分だけずらす
  function scrollToPost(sl, st) {
    const view = $('lab-view');
    if (!view) return;
    const vw = view.clientWidth || window.innerWidth, vh = view.clientHeight || window.innerHeight;
    const W = lab.art.w * lab.scale, H = lab.art.h * lab.scale;
    const b = postBox();   // v28：旗も画面に入れる
    if (b) {
      const l = b.x * W, r = (b.x + b.w) * W, t = b.y * H, btm = (b.y + b.h) * H;
      if (r > sl + vw - 12) sl = r - vw + 12;
      if (l < sl + 12) sl = l - 12;
      if (btm > st + vh - 12) st = btm - vh + 12;
      if (t < st + 12) st = t - 12;
    }
    view.scrollLeft = Math.max(0, Math.min(W - vw, sl));
    view.scrollTop = Math.max(0, Math.min(H - vh, st));
  }

  // 横・縦に動かせる向きに、うすい矢印を出す
  function updatePanHints() {
    const view = $('lab-view');
    if (!view || !lab.root) return;
    const off = lab.editing || lab.postOpen || lab.camOpen;
    const can = {
      l: !off && view.scrollLeft > 4,
      r: !off && view.scrollLeft < view.scrollWidth - view.clientWidth - 4,
      u: !off && view.scrollTop > 4,
      d: !off && view.scrollTop < view.scrollHeight - view.clientHeight - 4
    };
    Object.keys(can).forEach((k) => {
      const h = lab.root.querySelector('.lab-pan-' + k);
      if (h) h.classList.toggle('is-on', can[k]);
    });
  }

  // ---------- 機械をタップ ----------

  function onHit(ev) {
    if (lab.editing || lab.postOpen || lab.camOpen) return;
    const t = ev.target.closest && ev.target.closest('.lab-hit');
    if (!t) return;
    const m = MACHINE_BY_KEY.get(t.getAttribute('data-key'));
    if (!m) return;
    t.classList.remove('is-tap');
    void t.getBoundingClientRect();
    t.classList.add('is-tap');
    setTimeout(() => t.classList.remove('is-tap'), 500);
    if (m.key === 'post') openPost();
    else if (m.key === 'camera') openCam();
    else openMachine(m);
  }

  // ---------- タップ場所の登録（指でなぞって囲む） ----------

  function startEdit() {
    if (!lab.art.real) return;
    if (lab.postOpen) closePost();
    if (lab.camOpen) closeCam();
    lab.editing = true;
    lab.editKey = (MACHINES.find((m) => !regionOf(m.key)) || MACHINES[0]).key;
    $('lab-edit').classList.remove('hidden');
    lab.root.classList.add('is-editing');
    renderEdit();
    layout();
    renderHits();
    drawFlag();
  }

  function endEdit() {
    lab.editing = false;
    lab.drawPts = null;
    $('lab-draw').innerHTML = '';
    $('lab-edit').classList.add('hidden');
    lab.root.classList.remove('is-editing');
    lab.centered = false;
    layout();
    renderHits();
    drawFlag();
  }

  function renderEdit(msg) {
    const chips = $('lab-edit-chips');
    chips.innerHTML = '';
    MACHINES.forEach((m) => {
      const b = el('button', 'lab-edit-chip' + (m.key === lab.editKey ? ' is-sel' : '') + (regionOf(m.key) ? ' is-done' : ''));
      b.type = 'button';
      b.innerHTML = (regionOf(m.key) ? '✓ ' : '') + esc(m.name) + '<small>' + esc(m.sub) + '</small>';
      b.addEventListener('click', () => { lab.editKey = m.key; renderEdit(); renderHits(); });
      chips.appendChild(b);
    });
    const cur = MACHINE_BY_KEY.get(lab.editKey);
    const done = registeredCount();
    $('lab-edit-msg').textContent = msg || ('「' + cur.name + '」（' + cur.sub + '）のまわりを、指でなぞって囲んでください。' +
      (done ? '（' + done + '/9 登録ずみ。囲み直すと上書きします）' : '最初に一度だけ、9つの機械を登録します。あとで右上の「場所を直す」から直せます。') +
      (window.innerHeight > window.innerWidth && lab.art.w > lab.art.h ? '画面を横向きにすると、絵が大きく見えます。' : ''));
    $('lab-edit-clear').disabled = !regionOf(lab.editKey);
  }

  function svgPoint(ev) {
    const r = $('lab-svg').getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)),
      Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))
    ];
  }

  function bindDraw() {
    const svg = $('lab-svg');
    let pid = null;
    svg.addEventListener('pointerdown', (ev) => {
      if (!lab.editing) return;
      ev.preventDefault();
      pid = ev.pointerId;
      try { svg.setPointerCapture(pid); } catch (e) {}
      lab.drawPts = [svgPoint(ev)];
      paintDraw();
    });
    svg.addEventListener('pointermove', (ev) => {
      if (!lab.editing || pid !== ev.pointerId || !lab.drawPts) return;
      const p = svgPoint(ev);
      const last = lab.drawPts[lab.drawPts.length - 1];
      if (Math.hypot(p[0] - last[0], (p[1] - last[1]) * lab.art.h / lab.art.w) < 0.004) return;
      lab.drawPts.push(p);
      paintDraw();
    });
    const finish = (ev) => {
      if (pid !== ev.pointerId) return;
      pid = null;
      const pts = lab.drawPts;
      lab.drawPts = null;
      $('lab-draw').innerHTML = '';
      if (!lab.editing || !pts) return;
      saveDrawn(pts);
    };
    svg.addEventListener('pointerup', finish);
    svg.addEventListener('pointercancel', (ev) => { if (pid === ev.pointerId) { pid = null; lab.drawPts = null; $('lab-draw').innerHTML = ''; } });
  }

  function paintDraw() {
    const g = $('lab-draw');
    g.innerHTML = '';
    if (!lab.drawPts || lab.drawPts.length < 2) return;
    g.appendChild(svgEl('polyline', { points: ptsAttr(lab.drawPts), class: 'lab-draw-line', 'stroke-width': Math.max(3, lab.art.h * 0.006) }));
  }

  function polyArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      a += x1 * y2 - x2 * y1;
    }
    return Math.abs(a / 2);
  }

  function saveDrawn(raw) {
    let pts = raw;
    if (pts.length > 80) {
      const k = pts.length / 80;
      pts = Array.from({ length: 80 }, (_, i) => pts[Math.floor(i * k)]);
    }
    pts = pts.map(([x, y]) => [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000]);
    if (pts.length < 6 || polyArea(pts) < 0.0006) {
      renderEdit('小さすぎるか、囲めていません。機械のまわりを、ぐるっと一周なぞってください。');
      return;
    }
    const key = lab.editKey;
    window.FGAssets.setRegion('lab', key, { pts: pts }).then(() => {
      lab.regions = Object.assign({}, lab.regions, { [key]: { pts: pts } });
      const next = MACHINES.find((m) => !regionOf(m.key));
      if (next) lab.editKey = next.key;
      renderEdit(next ? null : '9つとも登録しました。囲み直したい機械を選んでなぞるか、「おわる」を押してください。');
      renderHits();
    }).catch((err) => renderEdit('保存できませんでした：' + (err.message || err)));
  }

  function clearRegion() {
    const key = lab.editKey;
    window.FGAssets.setRegion('lab', key, null).then(() => {
      const next = Object.assign({}, lab.regions);
      delete next[key];
      lab.regions = next;
      renderEdit();
      renderHits();
    }).catch((err) => renderEdit('消せませんでした：' + (err.message || err)));
  }

  // ---------- ログイン（ダッシュボードの js/auth.js と同じ） ----------

  function openLogin() {
    $('lab-sheet').classList.remove('hidden');
    loginMsg('', '');
    const box = $('lab-gsi');
    box.innerHTML = '<p class="dim-text">Google ログインを読み込み中…</p>';
    const started = Date.now();
    dashConfig().then((cfg) => {
      const draw = () => {
        if (!(window.google && google.accounts && google.accounts.id)) {
          if (Date.now() - started > 15000) { loginMsg('error', 'Google のログインを読み込めませんでした。通信状況を確かめて、開き直してください。'); return; }
          setTimeout(draw, 150);
          return;
        }
        box.innerHTML = '';
        google.accounts.id.initialize({
          client_id: cfg.clientId,
          callback: onCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
          itp_support: true
        });
        google.accounts.id.renderButton(box, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'ja', width: 260 });
      };
      draw();
    }).catch((err) => { box.innerHTML = ''; loginMsg('error', err.message); });
  }
  function closeLogin() { $('lab-sheet').classList.add('hidden'); }
  function loginMsg(cls, text) {
    const m = $('lab-login-msg');
    m.className = 'lab-sheet-msg ' + (cls || '');
    m.textContent = text || '';
  }
  function onCredential(resp) {
    loginMsg('', 'ログインしています…');
    api('login', { credential: resp.credential }).then((d) => {
      if (!d || !/^[0-9a-f]{96}$/.test(d.key) || !(d.exp > Date.now())) throw new Error('ログインの応答を読めませんでした');
      localStorage.setItem(SESSION_KEY, JSON.stringify({ key: d.key, exp: d.exp }));
      closeLogin();
      load();
      if (lab.camOpen) { lab.needLogin = false; loadTb(); }
    }).catch((e) => {
      loginMsg('error', e.auth || e.message === 'login failed'
        ? 'ログインできませんでした。許可されたアカウントか確かめて、少し時間をおいてもう一度どうぞ。'
        : e.message);
    });
  }

  // ---------- 承認ポスト ----------

  function openPost() {
    lab.postOpen = true;
    lab.letterOpen = false;
    lab.wasEmpty = null;
    lab.root.classList.add('is-post');
    zoomToPost(true);
    updatePanHints();
    renderPost();
    const post = $('lab-post');
    post.classList.remove('hidden');
    requestAnimationFrame(() => post.classList.add('is-in'));
    if (!lab.loading) load();
  }

  function closePost() {
    lab.postOpen = false;
    lab.letterOpen = false;
    lab.root.classList.remove('is-post');
    const post = $('lab-post');
    post.classList.remove('is-in');
    post.classList.add('hidden');
    post.innerHTML = '';
    const scene = $('lab-scene');
    scene.style.transform = '';
    $('lab-view').classList.remove('is-zoom');
    updatePanHints();
  }

  // 部屋の絵をポストへ寄せる（少しぼかすのは CSS の .is-zoom）
  function zoomToPost(animate) {
    const pts = regionOf('post');
    if (!pts) { lab.zoom = null; return; }
    zoomToBox(bboxOf(pts), postBox() || bboxOf(pts), animate);   // v28：寄るときも件数の印まで画面に入れる（貼り紙・小包の位置は lab.zoom のポストの囲みで決める）
  }

  // v30：カメラ台へ寄せる
  function zoomToCam(animate) {
    const pts = regionOf('camera');
    if (!pts) return;
    zoomToBox(bboxOf(pts), bboxOf(pts), animate);
  }

  // b：機械の囲み（lab.zoom に残す）　fb：画面に入れる範囲
  function zoomToBox(b, fb, animate) {
    const view = $('lab-view');
    const scene = $('lab-scene');
    const W = lab.art.w * lab.scale, H = lab.art.h * lab.scale;
    const vw = view.clientWidth, vh = view.clientHeight;
    const cx = (fb.x + fb.w / 2) * W, cy = (fb.y + fb.h / 2) * H;
    const bh = Math.max(1, fb.h * H), bw = Math.max(1, fb.w * W);
    const s = Math.max(1.2, Math.min(2.6, (vh * 0.6) / bh, (vw * 0.9) / bw));
    // 見た目の左上（ox, oy）。ポストを画面のまん中より少し上に。絵が画面からはみ出さない（下や横に何もない帯を作らない）ように止める
    let ox = vw / 2 - s * cx;
    let oy = vh * 0.42 - s * cy;
    ox = Math.min(0, Math.max(vw - s * W, ox));
    oy = Math.min(0, Math.max(vh - s * H, oy));
    const tx = ox + view.scrollLeft;
    const ty = oy + view.scrollTop;
    scene.classList.toggle('no-anim', !animate);
    scene.style.transformOrigin = '0 0';
    scene.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    view.classList.add('is-zoom');
    lab.zoom = { left: ox + s * b.x * W, right: ox + s * (b.x + b.w) * W, top: oy + s * b.y * H, bottom: oy + s * (b.y + b.h) * H, vw: vw, vh: vh };
  }

  function envSub(x) {
    if (x.kind === 'sweep') return (x.deadline ? '締切 ' + x.deadline : '') + (x.warn ? '・要注意' : '');
    if (x.kind === 'report') return x.state ? 'いま：' + x.state : '';
    if (x.kind === 'rule') return x.source ? '提案元：' + x.source : '';
    if (x.kind === 'post') return POST_KIND[x.postKind] || '';
    return '';
  }
  function envTitle(x) {
    if (x.kind === 'post') return String(x.text || '').slice(0, 40);
    return x.title || x.label || '';
  }
  function envDeco(kind) {
    if (kind === 'sweep') return '<span class="env-star" aria-hidden="true">★</span>';
    if (kind === 'report') return '<span class="env-clip" aria-hidden="true"></span>';
    if (kind === 'meeting') return '<span class="env-seal" aria-hidden="true"></span>';
    return '';
  }

  function renderPost() {
    const post = $('lab-post');
    if (!post || !lab.postOpen) return;
    const letters = bundleItems();
    const pcs = parcels();
    const pts = posters();
    let html = '<div class="post-head"><b>承認ポスト</b>';
    if (!lab.needLogin && lab.inbox) html += '<span class="post-count">手紙 ' + letters.length + '通' + (pcs.length ? '・小包 ' + pcs.length : '') + '</span>';
    html += '<button type="button" id="post-reload" class="post-reload" aria-label="読み直す"' + (lab.needLogin ? ' disabled' : '') + '>' + (lab.loading ? '…' : '↻') + '</button></div>';

    if (lab.needLogin) {
      html += '<div class="post-center"><div class="post-login"><p>手紙を読むには、一括管理にログインします（ダッシュボードと共通・7日間有効）。</p>' +
        '<button type="button" id="post-login" class="btn btn-md btn-primary">ログイン</button></div></div>';
    } else if (!lab.inbox && lab.loading) {
      html += '<div class="post-center"><p class="post-wait">ポストを開けています…</p></div>';
    } else {
      // 貼り紙（ポストの側面）
      if (pts.length) {
        html += '<div id="post-posters" class="post-posters">' + pts.map((p, i) =>
          '<button type="button" class="poster" data-tab="' + esc(p.tab) + '" style="--r:' + (i % 2 ? 3 : -4) + 'deg"><span class="poster-tape" aria-hidden="true"></span>' +
          '<span class="poster-label">' + esc(p.label) + '</span><span class="poster-n">' + esc(p.n) + '<small>件</small></span></button>').join('') + '</div>';
      }
      // 手紙の束
      html += '<div id="post-center" class="post-center">';
      if (letters.length) {
        const show = letters.slice(0, 4);
        html += '<div class="post-bundle" style="--n:' + show.length + '">';
        for (let i = show.length - 1; i >= 0; i--) {
          const x = show[i];
          const rot = ((hashNum(x.key) % 9) - 4) * (i === 0 ? 0.5 : 1);
          const cls = ENV_CLASS[x.kind] || 'env-bag';
          html += '<' + (i === 0 ? 'button type="button" id="post-top"' : 'div aria-hidden="true"') + ' class="env ' + cls + (i === 0 ? ' is-top' : '') + '" style="--i:' + i + ';--r:' + rot + 'deg"' +
            (i === 0 ? ' aria-label="' + esc((KIND_SHORT[x.kind] || 'そのほか') + '：' + envTitle(x) + '（タップで開く）') + '"' : '') + '>' +
            '<span class="env-paper" aria-hidden="true"></span>' +
            '<span class="env-flap" aria-hidden="true"></span>' +
            '<span class="env-tag">' + esc(KIND_SHORT[x.kind] || 'そのほか') + '</span>' +
            '<span class="env-title">' + esc(envTitle(x)) + '</span>' +
            '<span class="env-sub">' + esc(envSub(x)) + '</span>' +
            envDeco(x.kind) +
            '</' + (i === 0 ? 'button' : 'div') + '>';
        }
        html += '</div><p class="post-tip">いちばん上の封筒をタップすると開きます</p>';
      } else if (lab.inbox) {
        html += '<div id="post-empty" class="post-empty"><div class="post-empty-fig" id="post-empty-fig"></div>' +
          '<p class="post-empty-bubble">手紙はぜんぶ片づいた！</p></div>';
      }
      html += '</div>';
      // 小包（ポストの横）
      if (pcs.length) {
        html += '<div id="post-parcels" class="post-parcels">' + pcs.map((p, i) =>
          '<button type="button" class="parcel' + (p.project === 'meeting' ? ' parcel-meeting' : '') + '" data-i="' + i + '" style="--r:' + ((i % 3) - 1) * 3 + 'deg">' +
          '<span class="parcel-tag">' + esc(p.tag) + '</span><span class="parcel-label">' + esc(p.label) + '</span>' +
          (p.project === 'meeting' ? '<span class="env-seal parcel-seal" aria-hidden="true"></span>' : '') + '</button>').join('') + '</div>';
      }
    }
    if (lab.err) html += '<p class="post-err">' + esc(lab.err) + '</p>';
    html += '<p id="post-msg" class="post-msg hidden" role="status" aria-live="polite"></p>';
    html += '<div class="lab-nuts post-nuts">' + nutHtml('post-home', 'pink', HOME_ICO, '家') + nutHtml('post-back', 'purple', LAB_ICO, '研究所') + '</div>';
    html += '<div id="post-letter" class="post-letter hidden"></div>';
    const keepMsg = $('post-msg') ? { t: $('post-msg').textContent, c: $('post-msg').className } : null;
    post.innerHTML = html;
    if (keepMsg && keepMsg.t) { $('post-msg').textContent = keepMsg.t; $('post-msg').className = keepMsg.c; }

    $('post-home').addEventListener('click', () => { closePost(); if (lab.opts.goHome) lab.opts.goHome(); });
    $('post-back').addEventListener('click', closePost);
    $('post-reload').addEventListener('click', () => load());
    if ($('post-login')) $('post-login').addEventListener('click', openLogin);
    if ($('post-top')) $('post-top').addEventListener('click', openLetter);
    post.querySelectorAll('.poster').forEach((b) => b.addEventListener('click', () => openDash('open=' + encodeURIComponent('AI活用') + '&tab=' + encodeURIComponent(b.dataset.tab))));
    post.querySelectorAll('.parcel').forEach((b) => b.addEventListener('click', () => {
      const p = pcs[Number(b.dataset.i)];
      if (p) openJump(p.project, p.label);
    }));
    placePosters();
    if ($('post-empty')) celebrate();
    else lab.wasEmpty = false;
    if (lab.letterOpen) {
      const top = letters[0];
      if (top && top.key === lab.letterKey) showLetter(top, false);
      else lab.letterOpen = false;
    }
  }

  // 貼り紙はポストの左の側面、小包はポストの右の横に（はみ出すときは画面のはし）。下は手紙の束にかからないところまで
  function placePosters() {
    if (!lab.zoom) return;
    const z = lab.zoom;
    const w = 132;
    const top = Math.max(64, Math.min(z.vh * 0.45, z.top + (z.bottom - z.top) * 0.12));
    const center = $('post-center');
    const limit = center ? center.getBoundingClientRect().top - 12 : z.vh - 300;
    // 中身がおさまるところまで上へ寄せる（上の見出しにはかけない）
    const put = (box, left) => {
      if (!box) return;
      box.style.left = left + 'px';
      box.style.maxHeight = 'none';
      const t = Math.max(64, Math.min(top, limit - box.scrollHeight));
      box.style.top = t + 'px';
      box.style.maxHeight = Math.max(90, limit - t) + 'px';
    };
    put($('post-posters'), Math.max(8, Math.min(z.vw - w - 8, z.left - w * 0.55)));
    put($('post-parcels'), Math.max(8, Math.min(z.vw - w - 12, z.right - w * 0.45)));
  }

  // 空になったらミニキャラが喜ぶ（応援 → 手を振る → 待機の絵。なければ影の形）
  function celebrate() {
    const box = $('post-empty-fig');
    const justNow = lab.wasEmpty === false;
    lab.wasEmpty = true;
    $('post-empty').classList.toggle('is-cheer', justNow);
    const put = (url) => {
      if (!box) return;
      if (url) {
        const img = el('img', 'post-empty-img');
        img.alt = '';
        img.src = url;
        box.appendChild(img);
      } else if (window.FGStage && window.FGStage.miniSilhouette) {
        box.innerHTML = window.FGStage.miniSilhouette;
      }
    };
    const fig = window.FGStage && window.FGStage.figure;
    if (!fig) { put(null); return; }
    fig('pose4').then((u) => u || fig('pose3')).then((u) => u || fig('pose1')).then(put, () => put(null));
    if (justNow && window.FGStage.sound && window.FGStage.sound.play) {
      try { window.FGStage.sound.play(); } catch (e) {}
    }
  }

  function note(text, cls) {
    const m = $('post-msg');
    if (!m) return;
    m.className = 'post-msg ' + (cls || '');
    m.textContent = text || '';
    m.classList.toggle('hidden', !text);
    clearTimeout(note.t);
    if (text) note.t = setTimeout(() => { if ($('post-msg')) $('post-msg').classList.add('hidden'); }, 6000);
  }

  // ---------- 便箋（ダッシュボードのカードと同じ中身） ----------

  function letterBody(x) {
    let h = '<div class="letter-top"><span class="letter-tag env-chip-' + esc(x.kind) + '">' + esc(KIND_SHORT[x.kind] || 'そのほか') + '</span>' +
      (x.kind === 'sweep' && x.warn ? '<span class="letter-warn">要注意</span>' : '') + '</div>';
    if (x.kind === 'sweep') {
      h += '<h3>' + esc(x.title) + '</h3><dl class="letter-dl">' +
        (x.deadline ? '<dt>締切</dt><dd>' + esc(x.deadline) + '</dd>' : '') +
        (x.prize ? '<dt>賞品</dt><dd>' + esc(x.prize) + '</dd>' : '') +
        (x.verdict ? '<dt>判定</dt><dd>' + esc(x.verdict) + '</dd>' : '') +
        (x.note ? '<dt>注意点</dt><dd>' + esc(x.note) + '</dd>' : '') + '</dl>' +
        '<div class="letter-links">' + link(x.url, '応募ページを開く') + '</div>';
    } else if (x.kind === 'report') {
      h += '<h3>' + esc(x.title) + '</h3>' + (x.theme ? '<p class="letter-p">' + esc(x.theme) + '</p>' : '') +
        '<p class="letter-p letter-dim">いまの状態：' + esc(x.state) + '</p><div class="letter-links">' + link(x.url, 'レポートを開く') + '</div>' +
        '<p class="letter-p letter-dim">コメントをつけるときは、レポート画面から（「いいえ」でレポート画面を開きます）</p>';
    } else if (x.kind === 'notice') {
      h += '<h3>' + esc(x.label) + '</h3><p class="letter-p letter-dim">「見た」にすると、中身が変わるまで出ません（ダッシュボードのホームの下から戻せます）</p>';
    } else if (x.kind === 'post') {
      h += '<p class="letter-p letter-dim">' + esc(POST_KIND[x.postKind] || x.postKind) + (x.campaign ? '・' + esc(x.campaign) : '') + (x.deadline ? '・締切 ' + esc(x.deadline) : '') + '</p>' +
        '<div class="letter-quote">' + esc(x.text) + '</div><p class="letter-p letter-dim">' + esc(x.weight) + ' / 280　直してから承認するときは懸賞画面の「投稿予定」で</p>';
    } else if (x.kind === 'rule') {
      h += '<h3>' + esc(x.tabName) + (x.row ? '　' + esc(x.row) + '行目を変える' : '　に行を足す') + '</h3>';
      const before = x.before || [], after = x.after || [];
      const n = Math.max(before.length, after.length);
      let rows = '';
      for (let j = 0; j < n; j++) {
        const b = before[j] == null ? '' : before[j], a = after[j] == null ? '' : after[j], ch = String(b) !== String(a);
        if (!x.row && !a) continue;
        rows += '<tr class="' + (ch ? 'ch' : '') + '"><th>' + String.fromCharCode(65 + j) + '</th>' +
          (x.row ? '<td>' + esc(b) + '</td><td>' + (ch ? '→ ' : '') + esc(a) + '</td>' : '<td>' + esc(a) + '</td>') + '</tr>';
      }
      h += '<div class="letter-tablewrap"><table class="letter-rule"><tr><th>列</th>' + (x.row ? '<th>いま（提案時点）</th><th>変えたあと</th>' : '<th>足す行</th>') + '</tr>' + rows + '</table></div>' +
        '<p class="letter-p"><b>理由</b>　' + esc(x.reason) + '</p>' +
        '<p class="letter-p letter-dim">提案元：' + esc(x.source) + (x.count > 1 ? '（同じ提案 ' + esc(x.count) + '回）' : '') + '　' + esc(String(x.at || '').replace('T', ' ').slice(0, 16)) + '</p>';
    } else {
      h += '<h3>' + esc(x.title || x.label) + '</h3>';
    }
    return h;
  }

  function openLetter() {
    const x = bundleItems()[0];
    if (!x) return;
    const top = $('post-top');
    if (top) top.classList.add('is-opening');
    lab.letterOpen = true;
    lab.letterKey = x.key;
    setTimeout(() => { if (lab.letterOpen && lab.letterKey === x.key) showLetter(x, true); }, 260);
  }

  function showLetter(x, animate) {
    const box = $('post-letter');
    if (!box) return;
    const canLater = bundleItems().length > 1;
    box.innerHTML =
      '<div class="letter-dim-bg" id="letter-bg"></div>' +
      '<div class="letter-wrap">' +
        '<div id="letter-dir" class="letter-dir" aria-hidden="true"></div>' +
        '<article id="letter" class="letter' + (animate ? ' is-rise' : '') + '" tabindex="0" aria-label="便箋">' +
          '<div class="letter-paper">' + letterBody(x) +
          '<p class="letter-hint">左＝はい（' + esc(YES[x.kind] || 'はい') + '）　右＝いいえ（' + esc(NO[x.kind] || 'いいえ') + '）' + (canLater ? '　上＝あとで' : '') + '</p></div>' +
        '</article>' +
        '<div class="letter-acts">' +
          '<button type="button" id="letter-yes" class="btn btn-md letter-yes">はい<small>' + esc(YES[x.kind] || '') + '</small></button>' +
          '<button type="button" id="letter-later" class="btn btn-md btn-outline"' + (canLater ? '' : ' disabled') + '>あとで</button>' +
          '<button type="button" id="letter-no" class="btn btn-md letter-no">いいえ<small>' + esc(NO[x.kind] || '') + '</small></button>' +
        '</div>' +
        '<button type="button" id="letter-close" class="letter-close">封筒にもどす</button>' +
      '</div>';
    box.classList.remove('hidden');
    $('letter-yes').addEventListener('click', () => flyOut('yes'));
    $('letter-no').addEventListener('click', () => flyOut('no'));
    $('letter-later').addEventListener('click', () => flyOut('later'));
    $('letter-close').addEventListener('click', closeLetter);
    $('letter-bg').addEventListener('click', closeLetter);
    bindDrag($('letter'));
    try { $('letter').focus({ preventScroll: true }); } catch (e) {}
  }

  function closeLetter() {
    lab.letterOpen = false;
    const box = $('post-letter');
    if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
    const top = $('post-top');
    if (top) top.classList.remove('is-opening');
    if (lab.postOpen) renderPost();   // 開いている間に読み直した分を出す
  }

  // スワイプ（ダッシュボードの inbox.js と同じ：90px 以上で決まる。上は束に2通以上あるときだけ）
  function bindDrag(card) {
    let sx = 0, sy = 0, dx = 0, dy = 0, down = false;
    const LBL = { yes: 'はい', no: 'いいえ', later: 'あとで' };
    const dirEl = $('letter-dir');
    function dir() {
      if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'yes' : 'no';
      if (dy < -90 && Math.abs(dy) > Math.abs(dx) && bundleItems().length > 1) return 'later';
      return '';
    }
    card.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('a')) return;
      down = true; sx = ev.clientX; sy = ev.clientY; dx = dy = 0;
      try { card.setPointerCapture(ev.pointerId); } catch (e) {}
      card.classList.add('drag');
    });
    card.addEventListener('pointermove', (ev) => {
      if (!down) return;
      dx = ev.clientX - sx; dy = Math.min(ev.clientY - sy, 40);
      card.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (dx / 20) + 'deg)';
      const d = dir();
      dirEl.textContent = d ? LBL[d] : '';
      dirEl.className = 'letter-dir' + (d ? ' is-' + d : '');
    });
    function end() {
      if (!down) return;
      down = false;
      card.classList.remove('drag');
      const d = dir();
      if (d) flyOut(d, card, dy);
      else { card.style.transform = ''; dirEl.textContent = ''; dirEl.className = 'letter-dir'; }
    }
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', () => { dx = dy = 0; end(); });
  }

  function flyOut(d, card, dy) {
    card = card || $('letter');
    if (!card || card.classList.contains('is-gone')) return;
    if (d === 'later' && bundleItems().length < 2) return;
    card.classList.add('is-gone');
    card.style.transform = 'translate(' + (d === 'yes' ? -600 : d === 'no' ? 600 : 0) + 'px,' + (d === 'later' ? -600 : (dy || 0)) + 'px) rotate(' + (d === 'yes' ? -14 : d === 'no' ? 14 : 0) + 'deg)';
    card.style.opacity = '0';
    setTimeout(() => act(d), 170);
  }

  // ダッシュボードの inbox.js の act と同じ決まり
  function act(d) {
    const x = bundleItems()[0];
    lab.letterOpen = false;
    if (!x) { renderPost(); return; }
    const toBottom = () => { lab.bundle = lab.bundle.filter((k) => k !== x.key).concat([x.key]); };
    if (d === 'later') { toBottom(); renderPost(); return; }
    if (d === 'yes') {
      if (x.kind === 'notice') record(x, 'seen');
      else if (x.kind === 'sweep') later(x, '「' + x.title + '」の代理応募を頼みます', () => api('sweep_approve', { ids: [x.id] }), '代理応募を頼みました');
      else if (x.kind === 'report') later(x, x.rpt + ' を承認します', () => api('report_approve', { rpt: x.rpt, comment: '' }), '承認しました');
      else if (x.kind === 'rule') later(x, x.tabName + ' に提案を書きます', () => api('rule_proposal_decide', { id: x.id, yes: true }), 'ルールのシートに書きました');
      else if (x.kind === 'post') later(x, '投稿予定を承認します', () => api('sp_decide', { id: x.id, decision: 'approve' }), '承認しました（Muse が投稿します）');
      else { toBottom(); note('この手紙はここではさばけません。ダッシュボードで開いてください', 'error'); }
      syncBundle();
      renderPost();
      return;
    }
    // いいえ
    if (x.kind === 'sweep') { record(x, 'skip'); syncBundle(); renderPost(); return; }
    if (x.kind === 'post') { later(x, '投稿予定を却下します', () => api('sp_decide', { id: x.id, decision: 'reject' }), '却下しました'); syncBundle(); renderPost(); return; }
    if (x.kind === 'rule') { later(x, x.tabName + ' の提案を却下します', () => api('rule_proposal_decide', { id: x.id, yes: false }), '却下しました（同じ提案は30日出ません）'); syncBundle(); renderPost(); return; }
    // レポート・通知のいいえ：その画面へ（記録しない。手紙は束の下へ）
    toBottom();
    renderPost();
    if (x.kind === 'report') openJump('report', x.title);
    else openJump(x.project || '', x.label || '');
  }

  // 見た・見送り：すぐ記録（ダッシュボードのホームの下からいつでも戻せる）
  function record(x, mark) {
    lab.inflight[x.key] = true;
    api('inbox_mark', { key: x.key, mark: mark, label: x.title || x.label }).then((r) => {
      delete lab.inflight[x.key];
      if (!r || !r.ok) throw new Error((r && r.error) || '記録できませんでした');
      if (lab.inbox) lab.inbox.swipe = (lab.inbox.swipe || []).filter((y) => y.key !== x.key);
      note((mark === 'seen' ? '見たにしました' : '見送りにしました') + '：' + (x.title || x.label), 'ok');
      afterChange();
    }).catch((err) => {
      delete lab.inflight[x.key];
      lab.bundle = [x.key].concat(lab.bundle.filter((k) => k !== x.key));
      afterChange();
      if (err.auth) { lab.needLogin = true; renderStatus(); }
      note('記録できませんでした: ' + err.message, 'error');
    });
  }

  function afterChange() {
    syncBundle();
    renderStatus();
    drawFlag();
    if (lab.postOpen && !lab.letterOpen) renderPost();
  }

  // 本当に動くもの：10秒「取り消す」を出してから送る
  function later(x, label, run, done) {
    const p = { item: x, label: label, until: Date.now() + UNDO_SEC * 1000 };
    p.timer = setTimeout(() => fire(p, run, done), UNDO_SEC * 1000);
    lab.pending.push(p);
    drawPending();
  }

  function fire(p, run, done) {
    lab.pending = lab.pending.filter((q) => q !== p);
    drawPending();
    const x = p.item;
    if (lab.inflight[x.key] || sentAll()[x.key]) return;   // 二重に送らない
    lab.inflight[x.key] = true;
    run().then((r) => {
      delete lab.inflight[x.key];
      if (!r || !r.ok) {
        if (r && (r.stale || r.done || r.gone)) { sentPut(x.key); load(); }   // 古い提案・もう決まった：束に戻さない
        throw new Error((r && r.error) || '送れませんでした');
      }
      sentPut(x.key);
      note(done + '：' + (x.title || x.label), 'ok');
      load();
    }).catch((err) => {
      delete lab.inflight[x.key];
      if (!sentAll()[x.key]) lab.bundle = [x.key].concat(lab.bundle.filter((k) => k !== x.key));
      if (err.auth) { lab.needLogin = true; renderStatus(); }
      afterChange();
      note('「' + (x.title || x.label) + '」：' + err.message, 'error');
    });
  }

  function undoLast() {
    const p = lab.pending.pop();
    if (!p) return;
    clearTimeout(p.timer);
    lab.bundle = [p.item.key].concat(lab.bundle.filter((k) => k !== p.item.key));
    drawPending();
    syncBundle();
    renderStatus();
    drawFlag();
    if (lab.postOpen) { lab.letterOpen = false; renderPost(); }
    note('取り消しました：' + (p.item.title || p.item.label), 'ok');
  }

  // 取り消しの帯は body に置く（ホームやさんぽ道へ移っても10秒の間は取り消せる）
  let tick = null;
  function drawPending() {
    let bar = $('lab-undo');
    if (!bar) {
      bar = el('div', 'lab-undo hidden');
      bar.id = 'lab-undo';
      bar.setAttribute('role', 'status');
      document.body.appendChild(bar);
    }
    clearInterval(tick);
    if (!lab.pending.length) { bar.classList.add('hidden'); return; }
    const paint = () => {
      const p = lab.pending[lab.pending.length - 1];
      if (!p) return;
      const left = Math.max(0, Math.ceil((p.until - Date.now()) / 1000));
      bar.innerHTML = '<span>' + esc(p.label) + '…' + left + '秒' + (lab.pending.length > 1 ? '（ほか' + (lab.pending.length - 1) + '件）' : '') + '</span>' +
        '<button type="button" class="btn btn-sm btn-outline" id="lab-undo-btn">取り消す</button>';
      $('lab-undo-btn').onclick = undoLast;
    };
    bar.classList.remove('hidden');
    paint();
    tick = setInterval(paint, 500);
  }

  function onKey(ev) {
    if (!lab.visible || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (lab.camOpen && ev.key === 'Escape' && $('lab-sheet').classList.contains('hidden')) {
      ev.preventDefault();
      if ($('cam-sheet') && !$('cam-sheet').classList.contains('hidden')) closeCamSheet();
      else closeCam();
      return;
    }
    if (!lab.postOpen) return;
    if (!$('lab-sheet').classList.contains('hidden')) return;
    const k = ev.key;
    if (lab.letterOpen) {
      if (k === 'Escape') { ev.preventDefault(); closeLetter(); }
      else if (k === 'ArrowLeft') { ev.preventDefault(); flyOut('yes'); }
      else if (k === 'ArrowRight') { ev.preventDefault(); flyOut('no'); }
      else if (k === 'ArrowUp') { ev.preventDefault(); flyOut('later'); }
    } else if (k === 'Escape') { ev.preventDefault(); closePost(); }
    if (k === 'z' || k === 'Z') { ev.preventDefault(); undoLast(); }
  }

  // ---------- v30：カメラ台（写真・動画（教科書）・読み取りの進み具合を吊るした写真で） ----------

  const PHOTO_ICO = '<path fill="currentColor" fill-rule="evenodd" d="M8.6 4.5h6.8l1.5 2.2h2.6A2.5 2.5 0 0 1 22 9.2v8.3a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5V9.2a2.5 2.5 0 0 1 2.5-2.5h2.6l1.5-2.2ZM12 9a4.2 4.2 0 1 0 0 8.4A4.2 4.2 0 0 0 12 9Zm0 2a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z"/>';
  const VIDEO_ICO = '<path fill="currentColor" d="M3.5 6.5h11A2 2 0 0 1 16.5 8.5v1.6l4-2.5v8.8l-4-2.5v1.6a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z"/><path fill="#fff" opacity=".85" d="M5 9.2h4.2v1.3H5zM5 11.6h6.5v1.3H5z"/>';
  const TB_JOBS = 3;        // 吊るす読み取りの数（新しい順）
  const TB_MAX = 40;        // 1つの読み取りの写真は最大40枚（ダッシュボードと同じ）
  const TB_STAGE_CLASS = { '送信中': 'wait', '書き起こし中': 'wait', '書き起こし済み': 'done', '失敗': 'err' };

  function openCam() {
    lab.camOpen = true;
    lab.root.classList.add('is-post');
    zoomToCam(true);
    updatePanHints();
    renderCam();
    const cam = $('lab-cam');
    cam.classList.remove('hidden');
    requestAnimationFrame(() => cam.classList.add('is-in'));
    loadTb();
  }

  function closeCam() {
    lab.camOpen = false;
    lab.root.classList.remove('is-post');
    closeCamSheet();
    const cam = $('lab-cam');
    cam.classList.remove('is-in');
    cam.classList.add('hidden');
    cam.innerHTML = '';
    $('lab-scene').style.transform = '';
    $('lab-view').classList.remove('is-zoom');
    updatePanHints();
  }

  // 教科書の読み取りの一覧（ダッシュボードの「最近の読み取り」と同じ tb_list。読むだけ）
  function loadTb() {
    if (!session()) { lab.needLogin = true; renderStatus(); if (lab.camOpen) renderCam(); return Promise.resolve(); }
    if (lab.tbLoading) return Promise.resolve();
    lab.tbLoading = true;
    if (lab.camOpen) renderCam();
    return api('tb_list', {}).then((r) => {
      lab.tb = r && Array.isArray(r.jobs) ? r : { jobs: [] };
      lab.tbErr = '';
    }, (err) => {
      if (err.auth) { lab.needLogin = true; renderStatus(); }
      else lab.tbErr = '読み取りの進み具合を読めませんでした: ' + err.message;
    }).then(() => {
      lab.tbLoading = false;
      if (lab.camOpen) renderCam();
    });
  }

  function tbFails(j) {
    if (j.failedDetail && j.failedDetail.length) return j.failedDetail;
    return (j.failedPages || []).map((n) => ({ n: n }));
  }

  // 1枚ずつの様子：blank＝送信中（白紙）・dev＝書き起こし中（--dev の割合で浮き出る）・done＝済み（くっきり）・fail＝書き起こせなかった（赤いクリップ）
  // tb_list は1枚ごとの「済んだ」は返さない（数だけ）ので、書き起こし中は済んだ割合で全体をだんだん浮き出させる
  function tbPhotos(j) {
    const total = Math.min(TB_MAX, Math.max(Number(j.expected) || 0, Number(j.received) || 0));
    const fails = new Map(tbFails(j).map((f) => [Number(f.n), f]));
    const received = Number(j.received) || 0, ok = Number(j.ok) || 0;
    const dev = Math.max(0, Math.min(1, ok / Math.max(1, received - fails.size)));
    const out = [];
    for (let n = 1; n <= total; n++) {
      let st;
      if (j.stage === '送信中') st = 'blank';
      else if (fails.has(n)) st = 'fail';
      else if (j.stage === '書き起こし済み') st = 'done';
      else if (n > received) st = 'blank';
      else st = 'dev';
      out.push({ n: n, st: st, dev: st === 'done' ? 1 : st === 'dev' ? dev : 0, fail: fails.get(n) || null });
    }
    return out;
  }

  function tbHm(iso) {
    const m = String(iso || '').match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
    return m ? (+m[1]) + '/' + (+m[2]) + ' ' + m[3] : '';
  }

  function renderCam() {
    const cam = $('lab-cam');
    if (!cam || !lab.camOpen) return;
    let html = '<div class="post-head"><b>カメラ台</b><span class="post-count">教科書の読み取り</span>' +
      '<button type="button" id="cam-reload" class="post-reload" aria-label="読み直す"' + (lab.needLogin ? ' disabled' : '') + '>' + (lab.tbLoading ? '…' : '↻') + '</button></div>';
    html += '<div id="cam-rail" class="cam-rail">';
    if (lab.needLogin) {
      html += '<div class="cam-note">読み取りの進み具合は、一括管理にログインすると出ます。<button type="button" id="cam-login" class="btn btn-sm btn-primary">ログイン</button></div>';
    } else if (!lab.tb) {
      html += '<div class="cam-note">' + (lab.tbErr ? esc(lab.tbErr) : '読み取りの進み具合を読んでいます…') + '</div>';
    } else if (!lab.tb.jobs.length) {
      html += '<div class="cam-note">まだ教科書の読み取りはありません。「動画（教科書）」から撮れます</div>';
    } else {
      lab.tb.jobs.slice(0, TB_JOBS).forEach((j) => {
        const nums = j.stage === '送信中' ? '届いた ' + (j.received || 0) + ' / ' + (j.expected || 0)
          : '書き起こし ' + (j.ok || 0) + ' / ' + (j.received || 0) + (j.failed ? '・失敗 ' + j.failed : '');
        html += '<section class="cam-job"><p class="cam-job-head"><b>' + esc(j.subject) + '</b>' +
          '<span class="cam-badge is-' + (TB_STAGE_CLASS[j.stage] || 'wait') + '">' + esc(j.stage) + '</span>' +
          '<small>' + esc(tbHm(j.createdAt)) + '　' + esc(nums) + '</small></p>' +
          (j.error ? '<p class="cam-job-err">' + esc(j.error) + '</p>' : '') +
          '<div class="cam-string"><div class="cam-photos">' +
          tbPhotos(j).map((p) => {
            const rot = ((hashNum(String(j.id) + p.n) % 7) - 3) * 1.4;
            return '<button type="button" class="cam-ph is-' + p.st + '" data-job="' + esc(j.id) + '" data-n="' + p.n + '" style="--dev:' + p.dev.toFixed(2) + ';--r:' + rot.toFixed(1) + 'deg"' +
              ' aria-label="' + esc(j.subject + ' ' + p.n + '枚目（' + ({ blank: '送信中', dev: '書き起こし中', done: '書き起こし済み', fail: '書き起こせませんでした' })[p.st] + '）') + '">' +
              '<span class="cam-pin" aria-hidden="true"></span>' +
              '<span class="cam-ph-paper" aria-hidden="true"><span class="cam-ph-img" data-job="' + esc(j.id) + '" data-n="' + p.n + '"></span></span>' +
              (p.st === 'fail' ? '<span class="cam-clip" aria-hidden="true"></span><span class="cam-fail">' + p.n + '枚目</span>' : '<span class="cam-ph-n">' + p.n + '</span>') +
              '</button>';
          }).join('') +
          '</div></div></section>';
      });
      html += '<p class="cam-checked">' + esc(lab.tb.checkedAt || '') + ' 時点・写真をタップで「診断を見る」など</p>';
    }
    html += '</div>';
    html += '<div class="cam-front">' + nutHtml('cam-photo', 'teal', PHOTO_ICO, '写真') + nutHtml('cam-video', 'blue', VIDEO_ICO, '動画（教科書）') + '</div>';
    html += '<p id="cam-msg" class="post-msg hidden" role="status" aria-live="polite"></p>';
    html += '<div class="lab-nuts post-nuts">' + nutHtml('cam-home', 'pink', HOME_ICO, '家') + nutHtml('cam-back', 'purple', LAB_ICO, '研究所') + '</div>';
    html += '<div id="cam-sheet" class="lab-sheet hidden" role="dialog" aria-modal="true" aria-label="読み取りの写真"></div>';
    const keep = $('cam-rail') ? $('cam-rail').scrollTop : 0;
    cam.innerHTML = html;
    $('cam-rail').scrollTop = keep;

    $('cam-home').addEventListener('click', () => { closeCam(); if (lab.opts.goHome) lab.opts.goHome(); });
    $('cam-back').addEventListener('click', closeCam);
    $('cam-reload').addEventListener('click', () => loadTb());
    if ($('cam-login')) $('cam-login').addEventListener('click', openLogin);
    // 写真：音の出ない写真の画面（ホームの「写真」どんぐりと同じ）。押したらすぐ開く
    $('cam-photo').addEventListener('click', () => { if (lab.opts.openPhoto) lab.opts.openPhoto(); });
    // 動画（教科書）：撮る前に科目を選ぶ今の流れのまま、ダッシュボードの教科書の読み取りで（カメラの欄を開く）
    $('cam-video').addEventListener('click', () => openMachine(MACHINE_BY_KEY.get('camera')));
    cam.querySelectorAll('.cam-ph').forEach((b) => b.addEventListener('click', () => openCamSheet(b.dataset.job, Number(b.dataset.n))));
    fillTbThumbs(cam);
  }

  function camNote(text, cls) {
    const m = $('cam-msg');
    if (!m) return;
    m.className = 'post-msg ' + (cls || '');
    m.textContent = text || '';
    m.classList.toggle('hidden', !text);
    clearTimeout(camNote.t);
    if (text) camNote.t = setTimeout(() => { if ($('cam-msg')) $('cam-msg').classList.add('hidden'); }, 6000);
  }

  // 写真の中身：この端末から送った写真は、ダッシュボードが残した小さい控え（同じ github.io の IndexedDB「ikkatsu-textbook」）を使う。
  // 控えのない写真は、書き起こせなかったものだけ tb_thumb で聞く（ダッシュボードと同じ）。ほかは紙に字の線を描いておく
  let thumbDb = null;
  function tbThumbDb() {
    if (thumbDb) return thumbDb;
    thumbDb = new Promise((res) => {
      try {
        const rq = indexedDB.open('ikkatsu-textbook', 1);
        rq.onupgradeneeded = () => { rq.result.createObjectStore('thumbs'); };   // ダッシュボードと同じ形
        rq.onsuccess = () => res(rq.result);
        rq.onerror = rq.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return thumbDb;
  }
  function tbThumbLocal(job, n) {
    return tbThumbDb().then((d) => new Promise((res) => {
      if (!d) return res(null);
      try {
        const g = d.transaction('thumbs', 'readonly').objectStore('thumbs').get(String(job) + '|' + n);
        g.onsuccess = () => res(g.result && g.result.url ? g.result.url : null);
        g.onerror = () => res(null);
      } catch (e) { res(null); }
    }));
  }
  const tbAsked = {};
  function fillTbThumbs(box) {
    box.querySelectorAll('.cam-ph-img').forEach((el) => {
      const job = el.dataset.job, n = Number(el.dataset.n);
      const failed = Boolean(el.closest('.cam-ph.is-fail'));
      tbThumbLocal(job, n).then((u) => {
        if (u || !failed) return u;
        const k = job + '|' + n;
        if (!tbAsked[k]) tbAsked[k] = api('tb_thumb', { jobId: job, n: n }).then((r) => (r && r.ok && /^data:image\//.test(r.image || '') ? r.image : null), () => null);
        return tbAsked[k];
      }).then((u) => {
        if (!u || !el.isConnected || !/^(data:image\/|blob:)/.test(u)) return;
        el.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")';
        el.classList.add('has-img');
      });
    });
  }

  // 吊るした写真をタップ：その写真の様子と「もう一度読ませる」（失敗したものだけ）・「診断を見る」・ページ数の入れ直しと撮り直し（ダッシュボード）
  function openCamSheet(jobId, n) {
    const j = lab.tb && lab.tb.jobs.find((x) => String(x.id) === String(jobId));
    if (!j) return;
    const p = tbPhotos(j).find((x) => x.n === n);
    if (!p) return;
    const stText = { blank: '送信中（まだ届いていないか、届いたばかり）', dev: '書き起こし中', done: '書き起こし済み', fail: '書き起こせませんでした' }[p.st];
    const box = $('cam-sheet');
    box.innerHTML = '<div class="lab-sheet-card cam-sheet-card">' +
      '<p class="lab-sheet-title">' + esc(j.subject) + '　' + n + '枚目' + (p.fail && p.fail.pageNumber ? '（p.' + esc(p.fail.pageNumber) + '）' : '') + '</p>' +
      '<p class="lab-sheet-text">' + esc(stText) + (p.fail && p.fail.error ? '：' + esc(p.fail.error) : '') + '<br><small>「○枚目」は動画から切り出した順番です（教科書のページ番号ではありません）</small></p>' +
      '<div class="cam-sheet-btns">' +
        (p.st === 'fail' ? '<button type="button" id="cam-retry" class="btn btn-sm btn-primary">もう一度読ませる</button>' : '') +
        '<button type="button" id="cam-diag" class="btn btn-sm btn-outline">診断を見る</button>' +
        '<button type="button" id="cam-dash" class="btn btn-sm btn-outline">ページ数の入れ直し・撮り直し（ダッシュボード）</button>' +
      '</div>' +
      '<div id="cam-diag-body" class="cam-diag hidden"></div>' +
      '<p id="cam-sheet-msg" class="lab-sheet-msg"></p>' +
      '<button type="button" id="cam-sheet-close" class="btn btn-sm btn-outline">とじる</button></div>';
    box.classList.remove('hidden');
    const msg = (t, c) => { const m = $('cam-sheet-msg'); if (m) { m.className = 'lab-sheet-msg ' + (c || ''); m.textContent = t || ''; } };
    $('cam-sheet-close').addEventListener('click', closeCamSheet);
    box.addEventListener('click', (ev) => { if (ev.target === box) closeCamSheet(); });
    $('cam-dash').addEventListener('click', () => openMachine(MACHINE_BY_KEY.get('camera')));
    $('cam-diag').addEventListener('click', () => {
      const b = $('cam-diag'), body = $('cam-diag-body');
      if (!body.classList.contains('hidden')) { body.classList.add('hidden'); b.textContent = '診断を見る'; return; }
      b.disabled = true;
      body.classList.remove('hidden');
      body.textContent = '読んでいます…';
      api('tb_diag', { jobId: j.id }).then((r) => {
        b.disabled = false;
        b.textContent = '診断を閉じる';
        if (!r || !r.ok) throw new Error((r && r.error) || '読めませんでした');
        if (!r.text) { body.textContent = '診断の記録はありません'; return; }
        body.innerHTML = '<textarea class="cam-diag-text" readonly></textarea><button type="button" class="btn btn-sm btn-outline" id="cam-diag-copy">数値をコピー</button>';
        body.querySelector('textarea').value = r.text;
        $('cam-diag-copy').addEventListener('click', () => {
          const ta = body.querySelector('textarea');
          const ok = () => { $('cam-diag-copy').textContent = 'コピーしました'; };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, () => ta.select());
          else { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} }
        });
      }).catch((err) => {
        b.disabled = false;
        b.textContent = '診断を見る';
        if (err.auth) { lab.needLogin = true; renderStatus(); }
        body.textContent = '診断を読めませんでした: ' + err.message;
      });
    });
    if ($('cam-retry')) $('cam-retry').addEventListener('click', () => {
      const b = $('cam-retry');
      b.disabled = true;
      msg('頼んでいます…');
      api('tb_retry', { jobId: j.id, n: n }).then((r) => {
        if (!r || !r.ok) throw new Error((r && r.error) || 'できませんでした');
        msg('もう一度読ませます。数分のうちに書き起こします', 'ok');
        setTimeout(() => { if (lab.camOpen) loadTb(); }, 1500);
      }).catch((err) => {
        b.disabled = false;
        if (err.auth) { lab.needLogin = true; renderStatus(); }
        msg('できませんでした: ' + err.message, 'error');
      });
    });
  }

  function closeCamSheet() {
    const box = $('cam-sheet');
    if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
  }

  // ---------- 外から使う口（app.js） ----------

  function open(panel, opts) {
    lab.opts = opts || {};
    if (!lab.built || !panel.contains(lab.root)) build(panel);
    if (lab.visible) return;
    lab.visible = true;
    lab.centered = false;
    lab.fitFlag = true;
    loadArt().then(() => {
      renderArt();
      lab.centered = false;   // v28：仮の部屋で決めた位置ではなく、取り込んだ絵で決め直す
      layout();
      if (lab.art.real && registeredCount() === 0) startEdit();
    });
    renderArt();
    layout();
    renderStatus();
    load();
  }

  function setVisible(on) {
    if (on) return;
    if (!lab.visible) return;
    lab.visible = false;
    if (lab.postOpen) closePost();
    if (lab.camOpen) closeCam();
    if (lab.editing) endEdit();
    closeLogin();
  }

  window.FGLab = { version: BUILD, open: open, setVisible: setVisible };
})();
