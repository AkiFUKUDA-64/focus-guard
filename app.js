// app.js — 集中ガード 静的PWA v42（ブロック分割「分割」「ここで区切る」＋splitBlock API連動。v40: 服10着の取り込み改善。v39（予定は星座：さんぽ道を夜空の星座に置き換え。午前・午後・夜で星座を1つずつ、予定1つが星1つ。予定の数と星の数が合う本物の星座（1 北極星・2 カストルとポルックス・3 夏の大三角・4 南十字・5 カシオペヤ座・6 冬の大六角形・7 北斗七星・8 オリオン座・9 しし座・11 さそり座）、合う星座がない数は少ない側の星座に「はぐれ星」を足す。済んだ予定の星が灯り（まだ見せていない星は下から昇って灯る）、全部灯ると完成。予定を足す・消すと数の合う星座に入れ替え、灯った星は灯ったまま。編集は今までの時間割。v38: おやすみ（ベッドの場面へ移る・右上の「おやすみ」）を 22時に（v37 までは 23時）。v37: 段階3 夜と朝：ベッドの場面（仮の形）・机とベッドの間のカメラの移動・寝る前は本を読み、おやすみで本を閉じてランプを消して眠る・朝は左から光・おはようで起きて着替えて机へ・ドラゴン（仮）・着替え（普段着7着を1週間で回す・寝間着3着・設定の「着替え」・服の .vrm の取り込み。wardrobe.js）・窓の朝昼夕夜の絵・同時に動いている作業ごとに机のタイマー装置を1台ずつ並べ、装置の輪を長押しでその作業を終わる（v36 の半透明の札はやめた）。v36: 机の場面の段階2の残り：キャラの吹き出し（状態が変わったときと集中中以外のタップ）・取り込んだ曲を小さく流す（roomsound.js）・ホログラムのチャイム・授業中と大学・図書館では鳴らさない。キャラは左利き（書く・キーボードの先の手・パズルは左手、腕時計とホログラムは右手首）。同時に動いている作業ごとのホログラムの札（長押しでその作業だけ終わり）。v35: 新しい版を自分で確かめる：開いたとき・前面に戻ったときに version.json を見て、作業中でなければ自動で切り替え、作業中は下の帯だけ（押すと切り替え）。同じ版への自動の切り替えは1回まで。戻ったときに Service Worker の更新も確かめる（updateViaCache none）。v34: ホームは3Dの机の場面だけ：2Dのホームと2Dへの切り替え・設定の軽量モードをやめた。three.js と three-vrm は vendor/ に同梱して電波がなくても3Dが出る。3Dを読めなかったときは短い知らせと再読み込みボタン。PCの作業のホログラムのキーボードを手の高さまで浮かせて手前に傾けた。v33: 机の場面の動き（段階2）：motion3d.js。集中中のタイピング・羽根ペン、PCの作業の魔法陣とホログラム、開始の光の輪、完了の星、空き時間の伸び・窓・結晶のパズル、エラー、タップでちらっと見る。PC か書く作業かは作業ごとのランダム。v32: 3Dの机の場面（段階1 土台）：room3d.js・room.css。左上の日付と時刻・右上の一時停止とこの作業終わり・右端の真鍮の丸ボタン・下の音のオンオフ・設定に軽量モード（今までの2D）と .vrm の取り込みと状態の確認。v31 は欠番（カメラ台の続き用に空けた）。v30: ホームの輪に青緑の「写真」どんぐり（音の出ない写真・共有）・研究所のカメラ台（写真と動画（教科書）のどんぐり・読み取りの進み具合を吊るした写真で）。v29: 研究所のポストの件数を通知バッジのような赤丸に。さんぽ道の足あとをつま先が進む向きに見える形に・予定の札が左下の家のどんぐりの下に入らないように。v28: 研究所の旗をポストの右肩に。v27: 研究所：取り込んだ部屋の絵・9つの機械のタップ場所・承認ポストの手紙と小包と貼り紙。中身は開いたときに読む lab.js。v26: さんぽ道の作り直し：木の看板「15番道路」・前の日／次の日・草地の曲がりくねった道に予定の立ち寄り場所・済んだ予定に足あと・今の予定にミニキャラ・左下の家のどんぐり。編集は今までの時間割。v25: ホーム：金色のどんぐり1つで おはよう・この作業終わり・おやすみ・回るどんぐりは4つ見える・弧の道筋。v24: ホーム：左上のタイマー・右上は時計の場所・下は金色のどんぐりのまわりを回るどんぐり・音の設定・再配置はさんぽ道へ。キャラのポーズ切り替え。v23: 背景を時間帯で切り替え・炎の根元は動かさず小さく揺らす・ミニキャラの目は目全体。v22: ヒノアラシの炎だけを切り出す・ミニキャラの目を自動で見つけてまばたき。v21: ホームのどんぐりを弧に・にぎやかし・状態が変わったときのひと言・研究所の赤い点の仕組み。v20: ホームの作り直し：背景を画面いっぱい・上の帯・木の実の丸ボタン・下タブなし・ヒノアラシの火。v19: 素材の取り込みの進み具合・音の形式・メニューの押した反応・版のそろい確認。v18: 下タブとキャンプのステージ。v17: 候補の手動×削除・タイムライン拡大スライダー）
'use strict';

(function () {
  // ---------- Constants ----------

  // 画面の版。config.js の APP_VERSION・index.html の fg-build・stage.js とそろえる（起動時に確かめる）
  const APP_BUILD = 'v60';
  // v38：おやすみ（ベッドへ移る・右上の金色の「おやすみ」）の時刻。v37 までは 23:00
  const BEDTIME_MIN = 22 * 60;
  // v59：自動おはよう。この時刻から BEDTIME_MIN までに携帯の操作があったら起きて、1日を始める（起床時刻の設定はないので朝6時）
  const AUTO_MORNING_MIN = 6 * 60;
  const AUTO_MORNING_KEY = 'fg_auto_morning';
  const UPDATE_FROM_KEY = 'fg_update_from';
  const UPDATE_TARGET_KEY = 'fg_update_target';
  const MIXED_RELOAD_KEY = 'fg_mixed_reload_tried';
  const AUTO_UPDATE_TRIED_KEY = 'fg_auto_update_tried';   // v35：自動で切り替えを試した版（同じ版で読み直しをくり返さない）

  const STORAGE_KEYS = {
    TOKEN: 'fg_pwa_session_token',
    EMAIL: 'fg_pwa_session_email',
    EXPIRES: 'fg_pwa_session_expires',
    OVERRIDE_GAS_URL: 'fg_pwa_override_gas_url',
    OVERRIDE_CLIENT_ID: 'fg_pwa_override_client_id',
    TIMELINE_ZOOM: 'fg_timeline_zoom'
  };

  const TIMELINE_ZOOM_MIN = 1;
  const TIMELINE_ZOOM_MAX = 4.5;
  const TIMELINE_ZOOM_STEP = 0.25;

  const MODE_META = {
    focus: { label: '集中', color: '#e5484d' },
    search: { label: '検索OK', color: '#f5a524' },
    paper: { label: '紙勉強', color: '#5b8def' },
    break: { label: '休憩・食事', color: '#3fb68b' },
    life: { label: '生活', color: '#8a8f98' }
  };
  // 新規作成は休憩(break)廃止方針に合わせ focus/search/paper/life を主軸（既存break編集時は自動表示）
  const CREATE_MODE_ORDER = ['focus', 'search', 'paper', 'life'];
  const ALL_MODE_ORDER = ['focus', 'search', 'paper', 'life', 'break'];

  const REASON_OPTIONS = [
    { value: 'research', label: '調べ物' },
    { value: 'contact', label: '連絡' },
    { value: 'toilet', label: 'トイレ・水' },
    { value: 'entertainment', label: '娯楽を見た' },
    { value: 'mistake', label: '誤検知（ロック・通知など）' },
    { value: 'other', label: 'その他' }
  ];

  const MIN_ESTIMATE_SAMPLES = 5;
  const FULL_PX_PER_MIN = 1.2; // 72px/hour
  const MINI_PX_PER_MIN = 1.15; // 69px/hour (4h ≈ 276px)
  const FULL_START_MIN = 0;
  const FULL_END_MIN = 1440;

  // ---------- App State ----------

  const state = {
    sessionToken: null,
    email: null,
    expiresAt: null,

    activeTab: 'now', // 'now'（キャンプ） | 'timeline'（予定：v39 星座。v26〜v38 はさんぽ道） | 'lab'（研究所）
    editMode: false,
    dragMode: 'push', // 'push' | 'overlap'
    timelineZoom: 1, // 1.0 .. 4.5 (step 0.25)
    zoomRafId: null,
    pendingZoomValue: null,

    date: todayStr(),
    activeDate: null,
    dateUserSelected: false,
    justEndedPrevMidnight: false,
    loading: false,
    error: null,
    busy: false,

    schemaVersion: 2,
    rev: 0,
    // v44：書き込み（完了・分割など）の始まりと終わりで1つ増やす。読み込みの返事が古くないかを見分ける
    writeGen: 0,
    blocks: [],
    unplacedCandidates: [],
    dismissedCandidateIds: [],
    dismissedCandidateTitles: [],
    departures: [],
    dayState: null,
    detectionStatus: null,
    locationState: null,

    notice: null,
    noticeIsError: false,

    detailBlockId: null,
    editorEditingId: null,
    splitBlockId: null,
    pendingReasonId: null,

    // Form draft state
    formMode: 'focus',
    formPlacementMode: 'push', // 'push' | 'overlap'
    selectedCandidate: null,
    formDurationTouched: false,
    estimateTimer: null,
    lastEstimateQuery: '',

    // Toast + Undo state
    toastTimer: null,
    lastUndoDiffs: null,

    // Drag gesture state
    drag: null,

    syncInFlight: false,
    lastRenderSignature: '',
    scrolledFullOnce: false
  };

  const $ = (id) => document.getElementById(id);

  // ---------- Config & Utilities ----------

  function getDefaultConfig() {
    const cfg = window.FG_CONFIG || {};
    return {
      appVersion: String(cfg.APP_VERSION || 'v42').trim(),
      gasUrl: String(cfg.GAS_WEB_APP_URL || '').trim(),
      clientId: String(cfg.GOOGLE_CLIENT_ID || '').trim()
    };
  }

  function normalizeTimelineZoom(raw) {
    if (raw === null || raw === undefined) return TIMELINE_ZOOM_MIN;
    if (typeof raw === 'string' && raw.trim() === '') return TIMELINE_ZOOM_MIN;
    const n = Number(raw);
    if (!Number.isFinite(n)) return TIMELINE_ZOOM_MIN;
    const clamped = Math.max(TIMELINE_ZOOM_MIN, Math.min(TIMELINE_ZOOM_MAX, n));
    const snapped = Math.round(clamped / TIMELINE_ZOOM_STEP) * TIMELINE_ZOOM_STEP;
    const rounded = Math.round(snapped * 100) / 100;
    return Math.max(TIMELINE_ZOOM_MIN, Math.min(TIMELINE_ZOOM_MAX, rounded));
  }

  function formatTimelineZoom(zoom) {
    const v = normalizeTimelineZoom(zoom);
    const rounded = Math.round(v * 100) / 100;
    const label = (Math.round(rounded * 10) === rounded * 10)
      ? rounded.toFixed(1)
      : rounded.toFixed(2);
    return label + 'x';
  }

  function loadTimelineZoom() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TIMELINE_ZOOM);
      return normalizeTimelineZoom(raw);
    } catch (e) {
      return TIMELINE_ZOOM_MIN;
    }
  }

  function saveTimelineZoom(zoom) {
    const valid = normalizeTimelineZoom(zoom);
    try {
      localStorage.setItem(STORAGE_KEYS.TIMELINE_ZOOM, String(valid));
    } catch (e) {}
    return valid;
  }

  function getFullPxPerMin() {
    return FULL_PX_PER_MIN * normalizeTimelineZoom(state.timelineZoom);
  }

  function getActiveConfig() {
    const def = getDefaultConfig();
    const ovGas = String(localStorage.getItem(STORAGE_KEYS.OVERRIDE_GAS_URL) || '').trim();
    const ovCid = String(localStorage.getItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID) || '').trim();
    return {
      appVersion: def.appVersion,
      gasUrl: ovGas || def.gasUrl,
      clientId: ovCid || def.clientId,
      overrideGasUrl: ovGas,
      overrideClientId: ovCid
    };
  }

  function isPlaceholderClientId(cid) {
    return !cid || cid.indexOf('YOUR_GOOGLE_CLIENT_ID') >= 0;
  }

  function newUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function dateToStr(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayStr() {
    return dateToStr(new Date());
  }

  function parseDateStr(s) {
    const parts = String(s || '').split('-').map(Number);
    return new Date(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1);
  }

  function addDays(dateStr, n) {
    const d = parseDateStr(dateStr);
    d.setDate(d.getDate() + n);
    return dateToStr(d);
  }

  function dateLabel(dateStr) {
    const d = parseDateStr(dateStr);
    const week = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()] || '';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + week + '）';
  }

  function shortDatePrefix(dateStr) {
    if (dateStr === effectiveActiveDate()) return '今日';
    const d = parseDateStr(dateStr);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  function effectiveActiveDate() {
    return state.activeDate || todayStr();
  }

  function isActiveBusinessDay() {
    return state.date === effectiveActiveDate();
  }

  function isMidnightWindowNow() {
    return minutesOfDayNow() < 4 * 60;
  }

  function businessNowMinutesForDisplay() {
    const m = minutesOfDayNow();
    if (isActiveBusinessDay() && state.date < todayStr() && m < 4 * 60) {
      return m + 1440;
    }
    return m;
  }

  function isFixedStartUnsyncedTask(b) {
    if (!b || b.status !== 'done' || b.end_reason !== 'fixed_start') return false;
    const hasTask = Boolean(
      b.taskId || b.task_id ||
      (b.meta && (b.meta.taskId || b.meta.task_id)) ||
      (b.source_candidate && b.source_candidate.meta && (b.source_candidate.meta.taskId || b.source_candidate.meta.task_id))
    );
    return hasTask && b.tasks_synced !== true;
  }

  // v54：GAS が「完了」にしたが、やったと確かめられていない予定（本人「院試タスクが完了扱いになっていた」）
  // 'none'＝入る場所がなく取りやめ（実績0分）、'auto'＝授業の開始で自動終了した勉強。'' はふつうの完了・まだの予定
  function unconfirmedKind(b) {
    if (!b || b.status !== 'done') return '';
    if (b.end_reason === 'squeezed' || blockActualMinutes(b) === 0) return 'none';
    const study = b.mode === 'focus' || b.mode === 'search' || b.mode === 'paper';
    return study && !b.fixed && b.end_reason === 'fixed_start' && b.tasks_synced !== true ? 'auto' : '';
  }
  const UNCONFIRMED_LABEL = { none: '未実施', auto: '自動終了（未確認）' };

  function captureStateSnapshot() {
    return {
      date: state.date,
      activeDate: state.activeDate,
      dateUserSelected: state.dateUserSelected,
      justEndedPrevMidnight: state.justEndedPrevMidnight,
      rev: state.rev,
      blocks: cloneBlocks(state.blocks),
      unplacedCandidates: (state.unplacedCandidates || []).map((c) => Object.assign({}, c)),
      dismissedCandidateIds: (state.dismissedCandidateIds || []).slice(),
      dismissedCandidateTitles: (state.dismissedCandidateTitles || []).slice(),
      dayState: state.dayState ? Object.assign({}, state.dayState) : null,
      locationState: state.locationState ? Object.assign({}, state.locationState) : null
    };
  }

  function restoreStateSnapshot(snap) {
    if (!snap) return;
    state.date = snap.date;
    state.activeDate = snap.activeDate;
    state.dateUserSelected = snap.dateUserSelected;
    state.justEndedPrevMidnight = snap.justEndedPrevMidnight;
    state.rev = snap.rev;
    state.blocks = snap.blocks;
    state.unplacedCandidates = snap.unplacedCandidates;
    state.dismissedCandidateIds = Array.isArray(snap.dismissedCandidateIds) ? snap.dismissedCandidateIds.slice() : [];
    state.dismissedCandidateTitles = Array.isArray(snap.dismissedCandidateTitles) ? snap.dismissedCandidateTitles.slice() : [];
    state.dayState = snap.dayState;
    state.locationState = snap.locationState;
    updateAddButtonBadges();
    renderAll();
  }

  function fmtMin(min) {
    const m = Math.max(0, Math.round(min));
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  }

  function blockStartMs(dateStr, startMinutes) {
    const d = parseDateStr(dateStr);
    d.setHours(0, startMinutes, 0, 0);
    return d.getTime();
  }

  function minutesOfDayNow() {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

  function exactMinutesOfDayNow() {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60;
  }

  function fmtCountdown(totalSec) {
    const sign = totalSec < 0 ? '+' : '';
    const abs = Math.abs(Math.round(totalSec));
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60);
    const s = abs % 60;
    return sign + pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }

  function fmtDurationSec(sec) {
    const sAll = Math.max(0, Math.round(sec || 0));
    if (sAll < 60) return sAll + '秒';
    const m = Math.floor(sAll / 60);
    const s = sAll % 60;
    if (m < 60) return s > 0 ? m + '分' + s + '秒' : m + '分';
    const h = Math.floor(m / 60);
    return h + '時間' + (m % 60) + '分';
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function isClassBlock(b) {
    return Boolean(b && b.fixed && b.mode === 'focus');
  }

  function blockActualMinutes(b) {
    if (!b) return null;
    const raw = b.actualMinutes != null ? b.actualMinutes : b.actual_min;
    return (raw != null && isFinite(Number(raw))) ? Math.round(Number(raw)) : null;
  }

  function blockDisplayDurationMin(b) {
    const actual = blockActualMinutes(b);
    if (b && b.status === 'done' && actual != null && actual > 0) {
      return actual;
    }
    const rawDur = b && (b.durationMinutes != null ? b.durationMinutes : b.duration_min);
    return Math.max(1, Math.round(Number(rawDur) || 1));
  }

  function blockEndMin(b) {
    return b.startMinutes + blockDisplayDurationMin(b);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cloneBlocks(list) {
    return (list || []).map((b) => Object.assign({}, b));
  }

  // ---------- Session & API Layer ----------

  function loadStoredSession() {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const email = localStorage.getItem(STORAGE_KEYS.EMAIL);
    const expires = localStorage.getItem(STORAGE_KEYS.EXPIRES);
    if (!token) return false;
    if (expires) {
      const expMs = Date.parse(expires);
      if (!isNaN(expMs) && expMs <= Date.now()) {
        clearStoredSession();
        return false;
      }
    }
    state.sessionToken = token;
    state.email = email || null;
    state.expiresAt = expires || null;
    return true;
  }

  function saveStoredSession(token, email, expiresAt) {
    state.sessionToken = token;
    state.email = email || null;
    state.expiresAt = expiresAt || null;
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    if (email) localStorage.setItem(STORAGE_KEYS.EMAIL, email);
    if (expiresAt) localStorage.setItem(STORAGE_KEYS.EXPIRES, expiresAt);
  }

  function clearStoredSession() {
    state.sessionToken = null;
    state.email = null;
    state.expiresAt = null;
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.EMAIL);
    localStorage.removeItem(STORAGE_KEYS.EXPIRES);
  }

  async function postGas(payload) {
    const { gasUrl } = getActiveConfig();
    if (!gasUrl) {
      throw new Error('GAS Web App URL が設定されていません。右上メニューから確認してください。');
    }

    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    if (res.status === 401) {
      handleUnauthorized('セッションが無効です。再度Googleログインしてください。');
      const err = new Error('UNAUTHORIZED');
      err.isAuthError = true;
      throw err;
    }

    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('GASからの応答を解析できませんでした（デプロイ設定やURLを確認してください）。');
    }

    if (data && (data.status === 401 || data.code === 'UNAUTHORIZED')) {
      handleUnauthorized(data.error || 'セッションの有効期限が切れました。再度Googleログインしてください。');
      const err = new Error(data.error || 'UNAUTHORIZED');
      err.isAuthError = true;
      throw err;
    }

    return data;
  }

  async function apiCall(action, args, extraTop) {
    if (!state.sessionToken) {
      handleUnauthorized('ログインが必要です。');
      const err = new Error('UNAUTHORIZED');
      err.isAuthError = true;
      throw err;
    }
    const payload = Object.assign(
      { action: action, session_token: state.sessionToken, args: args || {} },
      extraTop || {}
    );
    const data = await postGas(payload);
    if (!data || data.ok === false) {
      const msg = (data && (data.error || data.message)) || '操作に失敗しました。';
      const err = new Error(msg);
      err.data = data;
      throw err;
    }
    return data;
  }

  function handleUnauthorized(message) {
    clearStoredSession();
    showAuthScreen(message || '', true);
  }

  // ---------- Toast UI (with Undo support) ----------

  function showToast(message, opts) {
    const options = opts || {};
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    const bar = $('toast-bar');
    const msgEl = $('toast-message');
    const undoBtn = $('btn-toast-undo');

    msgEl.textContent = message;
    bar.classList.toggle('is-error', Boolean(options.isError));

    if (Array.isArray(options.undoDiffs) && options.undoDiffs.length > 0) {
      state.lastUndoDiffs = options.undoDiffs;
      undoBtn.classList.remove('hidden');
      undoBtn.disabled = false;
    } else {
      state.lastUndoDiffs = null;
      undoBtn.classList.add('hidden');
    }

    bar.classList.remove('hidden');
    const duration = options.durationMs || (state.lastUndoDiffs ? 9000 : 4500);
    state.toastTimer = setTimeout(hideToast, duration);
  }

  function hideToast() {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    state.lastUndoDiffs = null;
    $('toast-bar').classList.add('hidden');
  }

  // ---------- Google Identity Services (GIS) ----------

  let gsiRetryTimer = null;

  function showAuthScreen(statusMsg, isError) {
    $('auth-screen').classList.remove('hidden');
    $('app-main').classList.add('hidden');
    $('btn-refresh').classList.add('hidden');
    $('top-status-chip').classList.add('hidden');
    const pb = $('btn-place-badge');
    if (pb) pb.classList.add('hidden');
    updateMenuModalFields();

    const statusEl = $('auth-status');
    statusEl.textContent = statusMsg || '';
    statusEl.classList.toggle('error', Boolean(isError));
    renderGsiButton();
  }

  function renderGsiButton() {
    if (gsiRetryTimer) {
      clearTimeout(gsiRetryTimer);
      gsiRetryTimer = null;
    }
    const container = $('gsi-button-container');
    container.innerHTML = '';

    const { clientId } = getActiveConfig();
    if (isPlaceholderClientId(clientId)) {
      const statusEl = $('auth-status');
      statusEl.textContent =
        'GOOGLE_CLIENT_ID が未設定です。config.js を編集するか、下の「接続設定」から設定してください。';
      statusEl.classList.add('error');
      return;
    }

    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
      container.innerHTML = '<p class="dim-text">Google ログインを読み込み中…</p>';
      gsiRetryTimer = setTimeout(renderGsiButton, 400);
      return;
    }

    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: onGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
      ux_mode: 'popup'
    });
    window.google.accounts.id.renderButton(container, {
      theme: isDark ? 'filled_black' : 'outline',
      size: 'large',
      width: 280,
      text: 'signin_with',
      shape: 'rectangular',
      locale: 'ja'
    });
  }

  async function onGoogleCredential(response) {
    const statusEl = $('auth-status');
    if (!response || !response.credential) {
      statusEl.textContent = 'Google 認証トークンを取得できませんでした。';
      statusEl.classList.add('error');
      return;
    }
    statusEl.textContent = 'Google 認証を検証しています…';
    statusEl.classList.remove('error');

    try {
      const data = await postGas({ action: 'auth_google', id_token: response.credential });
      if (!data || !data.ok || !data.session_token) {
        statusEl.textContent = (data && data.error) || 'ログインに失敗しました。';
        statusEl.classList.add('error');
        return;
      }
      saveStoredSession(data.session_token, data.email, data.expires_at);
      enterMainApp();
    } catch (err) {
      if (!err.isAuthError) {
        statusEl.textContent = err.message || '通信エラーが発生しました。';
        statusEl.classList.add('error');
      }
    }
  }

  function enterMainApp() {
    $('auth-screen').classList.add('hidden');
    $('app-main').classList.remove('hidden');
    $('btn-refresh').classList.remove('hidden');
    $('top-status-chip').classList.remove('hidden');
    const pb = $('btn-place-badge');
    if (pb) pb.classList.remove('hidden');
    state.dateUserSelected = false;
    updateMenuModalFields();
    loadDay(true, { useActiveDate: true });
  }

  // ---------- Data Loading & Background Sync ----------

  function applyDayPayload(dayObj, rootRes) {
    if (!dayObj) return;
    const incomingActiveDate = (rootRes && rootRes.active_date) || dayObj.active_date;
    if (incomingActiveDate) {
      state.activeDate = incomingActiveDate;
    }
    if (dayObj.date && (!state.dateUserSelected || dayObj.date === state.date)) {
      state.date = dayObj.date;
    }
    if (dayObj.schema_version != null) state.schemaVersion = dayObj.schema_version;
    if (dayObj.rev != null) state.rev = dayObj.rev;
    if (Array.isArray(dayObj.blocks)) {
      state.blocks = dayObj.blocks.map((b) => Object.assign(
        { pinned: false, overlapped_during_run: false },
        b
      ));
    }
    if (Array.isArray(dayObj.unplaced_candidates)) {
      state.unplacedCandidates = dayObj.unplaced_candidates.slice().sort(
        (a, b) => (Number(a.priority ?? 99) - Number(b.priority ?? 99))
      );
    }
    if (Array.isArray(dayObj.dismissed_candidate_ids)) {
      state.dismissedCandidateIds = dayObj.dismissed_candidate_ids.slice();
    } else if (Array.isArray(dayObj.blocks)) {
      state.dismissedCandidateIds = [];
    }
    if (Array.isArray(dayObj.dismissed_candidate_titles)) {
      state.dismissedCandidateTitles = dayObj.dismissed_candidate_titles.slice();
    } else if (Array.isArray(dayObj.blocks)) {
      state.dismissedCandidateTitles = [];
    }
    if (Array.isArray(dayObj.departures)) state.departures = dayObj.departures;
    if (dayObj.dayState) state.dayState = dayObj.dayState;
    if (dayObj.detectionStatus) state.detectionStatus = dayObj.detectionStatus;
    if (dayObj.locationState) state.locationState = dayObj.locationState;
    if (state.dayState && state.dayState.dayStarted) {
      state.justEndedPrevMidnight = false;
    }
    renderPlaceBadge();
    updateAddButtonBadges();
    updateMenuModalFields();
  }

  function placeDisplayLabel(placeKey) {
    const key = String(placeKey || 'unknown').trim();
    const loc = state.locationState;
    if (loc && Array.isArray(loc.places)) {
      const hit = loc.places.find((p) => p && (p.place_key === key || ('building:' + p.place_key) === key));
      if (hit && hit.label) return hit.label;
    }
    if (key === 'home') return '自宅';
    if (key === 'campus') return '大学';
    if (key === 'library') return '図書館';
    if (key === 'transit') return '移動中';
    if (key === 'out') return '外出中';
    if (key === 'unknown') return '不明';
    if (key.indexOf('building:') === 0) return key.slice('building:'.length) || '校舎';
    return key;
  }

  function holdReasonText(block) {
    const pKey = (block && block.held_place) || (state.locationState && state.locationState.current_place) || 'campus';
    const label = placeDisplayLabel(pKey);
    if (pKey === 'transit') return 'ホールド中（移動中の判定）';
    return 'ホールド中（' + label + 'にいる判定）';
  }

  function renderPlaceBadge() {
    const btn = $('btn-place-badge');
    if (!btn) return;
    if (!state.sessionToken) {
      btn.classList.add('hidden');
      return;
    }
    const loc = state.locationState;
    const pKey = (loc && loc.current_place) ? loc.current_place : 'unknown';
    const label = (loc && loc.current_place_label) ? loc.current_place_label : placeDisplayLabel(pKey);
    btn.classList.remove('hidden', 'is-home', 'is-away', 'is-transit', 'is-unknown');
    if (pKey === 'home') btn.classList.add('is-home');
    else if (pKey === 'transit') btn.classList.add('is-transit');
    else if (pKey === 'campus' || pKey === 'library' || pKey.indexOf('building:') === 0) btn.classList.add('is-away');
    else btn.classList.add('is-unknown');
    btn.textContent = '📍' + label;
    // v20: ホームの帯の右端にも小さく出す
    const hp = $('home-place');
    if (hp) {
      hp.className = 'home-mini-btn home-place ' + Array.from(btn.classList).filter((c) => c.indexOf('is-') === 0).join(' ');
      hp.textContent = '📍' + label;
    }
  }

  function extractBlockTaskId(obj) {
    if (!obj || typeof obj !== 'object') return '';
    const meta = (obj.meta && typeof obj.meta === 'object') ? obj.meta : {};
    const sc = (obj.source_candidate && typeof obj.source_candidate === 'object') ? obj.source_candidate : {};
    const scMeta = (sc.meta && typeof sc.meta === 'object') ? sc.meta : {};
    return String(
      obj.taskId || obj.task_id ||
      meta.task_id || meta.taskId ||
      scMeta.task_id || scMeta.taskId || ''
    ).trim();
  }

  function normalizeCandidateTitle(raw) {
    return String(raw == null ? '' : raw).replace(/[\u3000\s]+/g, ' ').trim();
  }

  /**
   * v17 重複復活・手動削除防止（PWA層防御）：
   * 表示中の日の blocks（scheduled / active / done すべて）に既に存在する
   * taskId / source_candidate.id / candidate_id / 正規化タイトル、および
   * 当日の dismissed_candidate_ids / dismissed_candidate_titles に一致する候補を除外した一覧を返す。
   */
  function getAvailableUnplacedCandidates() {
    const usedCandIds = new Set();
    const usedTaskIds = new Set();
    const usedTitles = new Set();
    (state.blocks || []).forEach((b) => {
      if (!b || typeof b !== 'object') return;
      if (b.source_candidate && b.source_candidate.id != null && String(b.source_candidate.id).trim() !== '') {
        usedCandIds.add(String(b.source_candidate.id).trim());
      }
      if (b.candidate_id != null && String(b.candidate_id).trim() !== '') {
        usedCandIds.add(String(b.candidate_id).trim());
      }
      const tid = extractBlockTaskId(b);
      if (tid) usedTaskIds.add(tid);
      const normTitle = normalizeCandidateTitle(b.title);
      if (normTitle) usedTitles.add(normTitle);
      const normBaseTitle = normalizeCandidateTitle(b.split_base_title);
      if (normBaseTitle) usedTitles.add(normBaseTitle);
    });

    const dismissedIds = new Set();
    (state.dismissedCandidateIds || []).forEach((id) => {
      const s = String(id || '').trim();
      if (s) dismissedIds.add(s);
    });
    const dismissedTitles = new Set();
    (state.dismissedCandidateTitles || []).forEach((t) => {
      const s = normalizeCandidateTitle(t);
      if (s) dismissedTitles.add(s);
    });

    const seenIds = new Set();
    const seenTaskIds = new Set();
    const seenTitles = new Set();
    const out = [];
    const list = Array.isArray(state.unplacedCandidates) ? state.unplacedCandidates : [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c || typeof c !== 'object') continue;
      const cid = String(c.id || '').trim();
      const tid = extractBlockTaskId(c);
      const cNormTitle = normalizeCandidateTitle(c.title);
      if (cid && (usedCandIds.has(cid) || dismissedIds.has(cid) || seenIds.has(cid))) continue;
      if (tid && (usedTaskIds.has(tid) || dismissedIds.has(tid) || seenTaskIds.has(tid))) continue;
      if (cNormTitle && (usedTitles.has(cNormTitle) || dismissedTitles.has(cNormTitle) || seenTitles.has(cNormTitle))) continue;
      if (cid) seenIds.add(cid);
      if (tid) seenTaskIds.add(tid);
      if (cNormTitle) seenTitles.add(cNormTitle);
      out.push(c);
    }
    return out.sort((a, b) => (Number(a.priority ?? 99) - Number(b.priority ?? 99)));
  }

  function updateAddButtonBadges() {
    const count = getAvailableUnplacedCandidates().length;
    const badgeHtml = count > 0 ? ' <span class="cand-count-pill">' + count + '</span>' : '';
    const tlAdd = $('btn-tl-add');
    if (tlAdd) tlAdd.innerHTML = '＋ 追加' + badgeHtml;
    const nowAdd = $('btn-now-add');
    if (nowAdd) nowAdd.innerHTML = '＋ 追加' + badgeHtml;
  }

  async function loadDay(showSpinner, opts) {
    if (!state.sessionToken) return;
    const useActiveDate = Boolean(opts && opts.useActiveDate);
    if (showSpinner) {
      state.loading = true;
      state.error = null;
      renderAll();
    }
    setRefreshSpin(true);
    const gen = state.writeGen;
    try {
      const reqArgs = useActiveDate ? {} : { date: state.date };
      const data = await apiCall('getDay', reqArgs);
      // v44：読み込みのあいだに完了などの書き込みが始まった・終わったら、この返事は書き込みの前の古い中身なので使わない
      // （ホロタイマーの長押しで終えた作業が、古い返事でもう一度表示され、すぐまた終わる、を防ぐ）
      if (gen !== state.writeGen && !showSpinner) return;
      state.loading = false;
      state.error = null;
      if (useActiveDate && data.active_date) {
        state.activeDate = data.active_date;
        state.date = data.date || data.active_date;
      }
      applyDayPayload(data, data);
      renderAll();
      checkAndRunScheduleSync();
      autoStartDay();   // v60
    } catch (err) {
      if (err.isAuthError) return;
      state.loading = false;
      if (showSpinner) {
        state.error = err.message || '読み込みに失敗しました。再読み込みしてください。';
      } else {
        showToast(err.message || '更新に失敗しました。', { isError: true });
        speak('error', {});
        roomEvent('error');
      }
      renderAll();
    } finally {
      setRefreshSpin(false);
    }
  }

  function setRefreshSpin(on) {
    const icon = $('refresh-icon');
    if (icon) icon.classList.toggle('spin', Boolean(on));
    const homeIcon = $('home-refresh-icon');
    if (homeIcon) homeIcon.classList.toggle('spin', Boolean(on));
  }

  function setNotice(msg, isError) {
    state.notice = msg || null;
    state.noticeIsError = Boolean(isError);
    renderNotice();
  }

  function isScheduleSyncNeeded() {
    if (!state.sessionToken || state.loading || state.syncInFlight || state.drag) return false;
    const activeDate = effectiveActiveDate();
    if (state.date > activeDate) return false;
    if (state.dayState && !state.dayState.dayStarted) return false;
    if (state.dayState && state.dayState.dayEnded && state.date === activeDate) return false;

    const past = state.date < activeDate;
    const nowMin = businessNowMinutesForDisplay();
    const list = state.blocks;
    if (past) return list.some((b) => b.status !== 'done');

    const overrunners = list.filter((b) => b.status === 'active' && !b.fixed && !b.pinned);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b || b.status === 'done') continue;
      if (b.status === 'scheduled' && nowMin >= b.startMinutes) {
        if (b.fixed || b.pinned) return true;
        const blocked = overrunners.some((ov) => b.startMinutes >= ov.startMinutes + ov.durationMinutes);
        if (!blocked) return true;
      }
      if (b.status === 'active') {
        if (b.fixed && nowMin >= b.startMinutes + b.durationMinutes) return true;
        if (!b.fixed) {
          const nextFixed = list.slice(i + 1).find((r) => {
            if (!r.fixed || r.status !== 'scheduled') return false;
            return (b.startMinutes + b.durationMinutes) <= r.startMinutes;
          });
          if (nextFixed && nowMin >= nextFixed.startMinutes) return true;
        }
      }
    }
    return false;
  }

  async function checkAndRunScheduleSync() {
    if (!isScheduleSyncNeeded()) return;
    state.syncInFlight = true;
    const gen = state.writeGen;
    try {
      const activeDate = effectiveActiveDate();
      const res = await apiCall('syncDayBlocks', {
        date: state.date,
        nowMinutes: state.date < activeDate ? 2880 : businessNowMinutesForDisplay(),
        nowMs: Date.now(),
        dayStartMs: blockStartMs(state.date, 0)
      });
      if (res.day && (res.started + res.completed > 0) && gen === state.writeGen) {
        applyDayPayload(res.day, res);
        renderAll();
      }
    } catch (err) {
    } finally {
      state.syncInFlight = false;
    }
  }

  // ---------- Computed View Models ----------

  function computeActiveModels() {
    const isToday = isActiveBusinessDay();
    const dayStarted = state.dayState ? state.dayState.dayStarted : true;
    const dayEnded = state.dayState ? state.dayState.dayEnded : false;
    const nowMin = businessNowMinutesForDisplay();
    const nowMs = Date.now();

    const activeBlocks = (isToday && dayStarted && !dayEnded)
      ? state.blocks.filter((b) => b.status === 'active')
      : [];

    // 現在時刻を含む未同期ブロック（pinned/fixed の重ね配置、または active 0件時の時刻到達ブロック）も確実に進行中カードへ表示
    // ※位置情報でホールド中（held_by_location=true）の自宅タスクは進行中に含めない
    const dueScheduled = (isToday && dayStarted && !dayEnded)
      ? state.blocks.filter(
        (b) =>
          b.status === 'scheduled' &&
          !b.held_by_location &&
          b.startMinutes <= nowMin &&
          nowMin < b.startMinutes + b.durationMinutes &&
          (b.pinned === true || b.fixed === true || activeBlocks.length === 0)
      )
      : [];

    const runningMap = new Map();
    activeBlocks.forEach((b) => runningMap.set(b.id, b));
    dueScheduled.forEach((b) => { if (!runningMap.has(b.id)) runningMap.set(b.id, b); });
    const runningBlocks = Array.from(runningMap.values()).sort(
      (a, b) => (a.startMinutes - b.startMinutes) || (a.id - b.id)
    );

    const nextBlock = (isToday && !dayEnded)
      ? (state.blocks.find((b) => b.status === 'scheduled' && b.startMinutes > nowMin) || null)
      : null;

    const pullOffPriority = runningBlocks.length >= 2 && runningBlocks.some(
      (b) => b.mode === 'life' || b.mode === 'break' || b.fixed === true
    );

    return {
      isToday,
      dayStarted,
      dayEnded,
      nowMin,
      nowMs,
      activeBlocks,
      runningBlocks,
      nextBlock,
      pullOffPriority
    };
  }

  function remainingSecForBlock(b, nowMs) {
    const endMs = blockStartMs(state.date, b.startMinutes) + b.durationMinutes * 60000;
    return Math.round((endMs - nowMs) / 1000);
  }

  // ---------- Overlap Layout Engine (Google Calendar Style) ----------
  // 仕様：
  // - 開始時刻が同一のブロックは横並び（等幅複数列）
  // - 開始時刻がズレて重複するブロックは遅い方を右オフセットして手前に重ね表示

  function computeOverlapLayout(blocks) {
    const items = blocks
      .map((b) => ({
        block: b,
        start: b.startMinutes,
        end: Math.max(b.startMinutes + 15, blockEndMin(b))
      }))
      .sort((a, b) => (a.start - b.start) || (b.end - a.end) || (a.block.id - b.block.id));

    const results = [];
    let cluster = [];
    let clusterEnd = -1;

    const flushCluster = (cl) => {
      if (cl.length === 0) return;

      // 開始時刻ごとにグループ化
      const startGroups = [];
      for (let i = 0; i < cl.length; i++) {
        const it = cl[i];
        const last = startGroups[startGroups.length - 1];
        if (last && last.start === it.start) {
          last.items.push(it);
        } else {
          startGroups.push({ start: it.start, items: [it] });
        }
      }

      // 各開始時刻グループの「先に始まってまだ終わっていないグループ数」＝右オフセット段数(layer)
      const placedGroups = [];
      for (let gIdx = 0; gIdx < startGroups.length; gIdx++) {
        const grp = startGroups[gIdx];
        let layer = 0;
        for (let p = 0; p < placedGroups.length; p++) {
          const pg = placedGroups[p];
          if (pg.maxEnd > grp.start) {
            layer = Math.max(layer, pg.layer + 1);
          }
        }
        const baseOffsetPct = Math.min(layer * 14, 42);
        const availWidthPct = 100 - baseOffsetPct;
        const n = grp.items.length;
        const colWidthPct = availWidthPct / n;

        let maxEnd = grp.start;
        for (let k = 0; k < n; k++) {
          const it = grp.items[k];
          if (it.end > maxEnd) maxEnd = it.end;
          results.push({
            block: it.block,
            leftPct: baseOffsetPct + colWidthPct * k,
            widthPct: colWidthPct,
            zIndex: 10 + layer * 2 + (n > 1 ? 0 : 1),
            layer: layer
          });
        }
        placedGroups.push({ start: grp.start, maxEnd: maxEnd, layer: layer });
      }
    };

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (cluster.length === 0) {
        cluster = [it];
        clusterEnd = it.end;
      } else if (it.start < clusterEnd) {
        cluster.push(it);
        if (it.end > clusterEnd) clusterEnd = it.end;
      } else {
        flushCluster(cluster);
        cluster = [it];
        clusterEnd = it.end;
      }
    }
    flushCluster(cluster);
    return results;
  }

  // ---------- Mutations ----------

  async function runBusyAction(fn, fallbackErr) {
    if (state.busy) return;
    state.busy = true;
    state.writeGen++;
    renderBusyButtons();
    try {
      await fn();
    } catch (err) {
      if (!err.isAuthError) {
        showToast(err.message || fallbackErr, { isError: true });
        roomEvent('error');
      }
    } finally {
      state.busy = false;
      state.writeGen++;
      renderBusyButtons();
    }
  }

  function renderBusyButtons() {
    document.querySelectorAll('[data-busy-lock]').forEach((btn) => {
      btn.disabled = state.busy;
    });
    if ($('home-btn-main')) applyHomeButtonsDisabled();
  }

  async function doStartDay() {
    if (isMidnightWindowNow()) {
      if (!window.confirm('まだ4:00前ですが、今日の1日を開始しますか？')) return;
    }
    const snap = captureStateSnapshot();
    await runBusyAction(async () => {
      try {
        const r = await apiCall('startDay', {
          date: state.date,
          nowMs: Date.now(),
          dayStartMs: blockStartMs(state.date, 0)
        });
        state.justEndedPrevMidnight = false;
        if (r.active_date) state.activeDate = r.active_date;
        if (r.alreadyStarted) {
          setNotice('今日はすでに開始しています。');
        } else if (r.deltaMinutes > 0) {
          setNotice('おはようございます。予定より' + r.deltaMinutes + '分遅い開始です（後続 ' + r.movedBlocks + '件調整）。');
        } else if (r.deltaMinutes < 0) {
          setNotice('おはようございます。予定より' + (-r.deltaMinutes) + '分早い開始です（後続 ' + r.movedBlocks + '件前倒し）。');
        } else {
          setNotice('おはようございます。今日を開始しました。');
        }
        if (r.day) applyDayPayload(r.day, r);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, '開始の記録に失敗しました。');
  }

  async function doEndDay() {
    if (!isActiveBusinessDay() || !state.dayState || !state.dayState.dayStarted || state.dayState.dayEnded) {
      return;
    }
    const sendDate = effectiveActiveDate();
    const snap = captureStateSnapshot();
    // 楽観的更新（失敗時・stale_active_date 時は必ず直前スナップショットへロールバック）
    if (state.dayState) {
      state.dayState = Object.assign({}, state.dayState, { dayEnded: true });
      renderAll();
    }
    await runBusyAction(async () => {
      try {
        const r = await apiCall('endDay', { date: sendDate, nowMs: Date.now() });
        const nextActive = r.active_date || effectiveActiveDate();
        state.activeDate = nextActive;

        // 00:00〜03:59 に前日のおやすみを押した直後は当日表示へ切り替え、「おやすみ済み。今日は4:00から」を表示
        if (isMidnightWindowNow() && nextActive && nextActive !== sendDate) {
          state.date = nextActive;
          state.dateUserSelected = false;
          state.justEndedPrevMidnight = true;
          setNotice('おやすみ済み。今日は4:00から');
          await loadDay(false);
          return;
        }

        setNotice(r.already_ended ? 'すでに就寝済みです。' : 'おやすみなさい。引き戻しを終了しました。');
        if (r.day) applyDayPayload(r.day, r);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        if (err && err.data && (err.data.error === 'stale_active_date' || err.data.code === 'STALE_ACTIVE_DATE')) {
          if (err.data.active_date) {
            state.activeDate = err.data.active_date;
            state.date = err.data.active_date;
            state.dateUserSelected = false;
          }
          showToast('営業日が更新されていたため最新の状態を再読込しました。', { isError: true });
          await loadDay(false, { useActiveDate: true });
          return;
        }
        throw err;
      }
    }, '終了の記録に失敗しました。');
  }

  async function doCompleteBlock(block) {
    if (state.busy) return;   // v44：ほかの書き込みの途中は送らない（仮の「済み」だけが残って、あとの読み込みで戻るのを防ぐ）
    const snap = captureStateSnapshot();
    const optTarget = state.blocks.find((x) => x.id === block.id);
    if (optTarget) {
      optTarget.status = 'done';
      renderAll();
    }
    await runBusyAction(async () => {
      try {
        const r = await apiCall('completeBlock', {
          id: block.id,
          nowMs: Date.now(),
          fallbackStartMs: blockStartMs(block.date, block.startMinutes)
        });
        closeDetailModal();
        const shift =
          r.deltaMinutes > 0
            ? '予定より' + r.deltaMinutes + '分遅く終了。'
            : r.deltaMinutes < 0
              ? '予定より' + (-r.deltaMinutes) + '分早く終了（後続' + r.movedBlocks + '件前倒し）。'
              : '';
        const avgNote = r.excludedFromAverage
          ? (block.fixed ? '（固定枠・平均母数外）' : '')
          : '平均約' + Math.round(r.averageMinutes) + '分（' + r.count + '回）。';
        const linkNote =
          r.taskLink === 'failed'
            ? '（Google Tasks連携失敗）'
            : r.taskLink === 'ok'
              ? (r.parentTaskCompleted ? '（Google Tasks＆親タスク完了）' : '（Google Tasks完了済み）')
              : '';
        if (r.taskLink === 'failed' && r.taskLinkError) {
          console.error('Google Tasks linkage failed:', r.taskLinkError);
        }
        showToast('「' + block.title + '」実績 ' + r.actualMinutes + '分を記録。' + shift + avgNote + linkNote);
        if (r.day) applyDayPayload(r.day, r);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, '完了の記録に失敗しました。');
  }

  async function doCompleteLinkedTask(block) {
    const snap = captureStateSnapshot();
    const optTarget = state.blocks.find((x) => x.id === block.id);
    if (optTarget) {
      optTarget.tasks_synced = true;
      renderAll();
    }
    await runBusyAction(async () => {
      try {
        const r = await apiCall('complete_linked_task', { id: block.id });
        if (state.detailBlockId === block.id) closeDetailModal();
        if (r.day) applyDayPayload(r.day, r);
        showToast(
          r.parentTaskCompleted
            ? 'Google Tasks を完了にしました（親タスクも自動完了）。'
            : 'Google Tasks を完了にしました。'
        );
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, 'Google Tasks の完了同期に失敗しました。');
  }

  async function doUncompleteBlock(block) {
    const snap = captureStateSnapshot();
    await runBusyAction(async () => {
      try {
        const r = await apiCall('uncompleteBlock', { id: block.id });
        closeDetailModal();
        let msg;
        if (r.taskLink === 'failed') {
          msg = '未完了に戻しました（Google Tasks取り消し連携は失敗）。';
        } else if (r.taskLink === 'ok') {
          msg = '未完了に戻しました（Google Tasksも未完了に戻しました）。';
        } else if (block.fixed && r.restoredState === 'done') {
          msg = '「' + block.title + '」を元の定刻終了（予定時間）へ戻しました。';
        } else if (block.fixed && r.restoredState === 'active') {
          msg = '「' + block.title + '」を実行中へ戻しました。';
        } else {
          msg = '「' + block.title + '」を未完了に戻しました。';
        }
        showToast(msg);
        if (r.day) applyDayPayload(r.day, r);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, '取り消しに失敗しました。');
  }

  async function doSetCurrentPlace(placeKey) {
    const snap = captureStateSnapshot();
    if (state.locationState) {
      state.locationState = Object.assign({}, state.locationState, {
        current_place: placeKey,
        current_place_label: placeDisplayLabel(placeKey)
      });
      renderPlaceBadge();
    }
    await runBusyAction(async () => {
      try {
        const r = await apiCall('set_current_place', { place: placeKey, date: state.date });
        closePlaceModal();
        if (r.day) applyDayPayload(r.day, r);
        const label = r.current_place_label || placeDisplayLabel(placeKey);
        const releasedNote = (r.action_taken && r.action_taken.indexOf('release_held_home_tasks') >= 0)
          ? '（ホールド中の自宅タスクを解除しました）'
          : '';
        showToast('現在地を「' + label + '」に切り替えました' + releasedNote);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, '現在地の切り替えに失敗しました。');
  }

  async function doShiftDay() {
    const snap = captureStateSnapshot();
    await runBusyAction(async () => {
      try {
        const r = await apiCall('shiftDay', { date: state.date, nowMinutes: businessNowMinutesForDisplay() });
        showToast(r.moved > 0 ? '残りのブロックを再配置しました（' + r.moved + '件移動）。' : '再配置の必要なブロックはありませんでした。');
        if (r.day) applyDayPayload(r.day, r);
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, '再配置に失敗しました。');
  }

  async function doPauseDetection() {
    await runBusyAction(async () => {
      const data = await postGas({
        action: 'pauseDetection',
        session_token: state.sessionToken,
        args: { minutes: 30 }
      });
      if (data.detectionStatus) state.detectionStatus = data.detectionStatus;
      showToast(data.message || (data.ok ? '一時停止しました（30分）。' : '一時停止できませんでした。'), { isError: !data.ok });
      renderAll();
    }, '一時停止の送信に失敗しました。');
  }

  async function doUnpauseDetection() {
    await runBusyAction(async () => {
      const r = await apiCall('unpauseDetection', {});
      if (r.detectionStatus) state.detectionStatus = r.detectionStatus;
      showToast(r.message || '一時停止を解除しました。');
      renderAll();
    }, '一時停止の解除に失敗しました。');
  }

  async function doAddBlock(values) {
    await runBusyAction(async () => {
      const requestId = newUuid();
      const payloadArgs = Object.assign({ date: state.date }, values);
      const r = await apiCall('addBlock', payloadArgs, { request_id: requestId });
      closeEditorModal();
      if (r.day) applyDayPayload(r.day);
      const candNote = r.removed_candidate_id ? '（未配置候補から配置）' : '';
      showToast('「' + values.title + '」を追加しました' + candNote);
      renderAll();
    }, 'ブロックの追加に失敗しました。');
  }

  async function doUpdateBlock(id, values) {
    await runBusyAction(async () => {
      const r = await apiCall('updateBlock', Object.assign({ id: id }, values));
      closeEditorModal();
      if (r.day) applyDayPayload(r.day);
      showToast('ブロックを更新しました。');
      renderAll();
    }, 'ブロックの更新に失敗しました。');
  }

  async function doDeleteBlock(block) {
    if (!window.confirm('「' + block.title + '」を削除しますか？')) return;
    const snap = captureStateSnapshot();
    state.blocks = state.blocks.filter((x) => x.id !== block.id);
    renderAll();
    await runBusyAction(async () => {
      try {
        const r = await apiCall('deleteBlock', { id: block.id }, { request_id: newUuid() });
        closeDetailModal();
        closeEditorModal();
        if (r.day) applyDayPayload(r.day, r);
        showToast(
          r.restored_candidate
            ? '「' + block.title + '」を削除し、未配置候補へ戻しました。'
            : '「' + block.title + '」を削除しました。'
        );
        renderAll();
      } catch (err) {
        restoreStateSnapshot(snap);
        throw err;
      }
    }, 'ブロックの削除に失敗しました。');
  }

  async function doCorrectActual(id, minutes) {
    await runBusyAction(async () => {
      const r = await apiCall('correctActualMinutes', { id: id, actualMinutes: minutes });
      closeDetailModal();
      closeEditorModal();
      if (r.day) applyDayPayload(r.day);
      const msg = r.excludedFromAverage
        ? '実績を' + minutes + '分に訂正しました。'
        : '実績を' + minutes + '分に訂正しました（平均約' + Math.round(r.averageMinutes) + '分・' + r.count + '回）。';
      showToast(msg);
      renderAll();
    }, '実績の訂正に失敗しました。');
  }

  async function doSetDepartureReason(id, reason) {
    await runBusyAction(async () => {
      const r = await apiCall('setDepartureReason', { id: id, reason: reason });
      closeReasonModal();
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '理由の保存に失敗しました。');
  }

  /**
   * ドラッグドロップ後の即時 move_block 送信（デバウンスなし・楽観的更新＋失敗時ロールバック）
   */
  async function commitDragMove(blockId, newStartMin, mode) {
    const prevSnapshot = cloneBlocks(state.blocks);
    const target = state.blocks.find((b) => b.id === blockId);
    if (!target) return;

    // 1) 即座に楽観的更新
    target.startMinutes = newStartMin;
    target.pinned = true;
    state.blocks.sort((a, b) => (a.startMinutes - b.startMinutes) || (a.id - b.id));
    renderAll();

    // 2) デバウンスなしで即座に GAS doPost(move_block) 送信
    const requestId = newUuid();
    try {
      const res = await postGas({
        action: 'move_block',
        session_token: state.sessionToken,
        request_id: requestId,
        block_id: blockId,
        start_min: newStartMin,
        mode: mode
      });

      if (!res || res.ok === false) {
        // 拒否（24:00超過・ロック失敗等）→ 元の位置へ戻して理由をトースト表示
        state.blocks = prevSnapshot;
        renderAll();
        showToast((res && res.error) || '移動できませんでした。元の位置に戻しました。', { isError: true });
        return;
      }

      if (res.day) applyDayPayload(res.day);
      renderAll();

      const movedTarget = state.blocks.find((b) => b.id === blockId);
      const finalStart = movedTarget ? movedTarget.startMinutes : newStartMin;
      const prefix = shortDatePrefix(state.date);
      showToast(prefix + ' ' + fmtMin(finalStart) + ' に移動しました', {
        undoDiffs: Array.isArray(res.moved_diffs) ? res.moved_diffs : []
      });
    } catch (err) {
      if (err.isAuthError) return;
      state.blocks = prevSnapshot;
      renderAll();
      showToast(err.message || '通信エラーのため元の位置に戻しました。', { isError: true });
    }
  }

  /**
   * トースト「元に戻す」タップ時（All-or-Nothing undo_move）
   */
  async function doUndoMove() {
    const diffs = state.lastUndoDiffs;
    if (!Array.isArray(diffs) || diffs.length === 0) return;

    const undoBtn = $('btn-toast-undo');
    undoBtn.disabled = true;
    const requestId = newUuid();

    try {
      const res = await postGas({
        action: 'undo_move',
        session_token: state.sessionToken,
        request_id: requestId,
        moved_diffs: diffs
      });

      if (!res || res.ok === false) {
        showToast((res && res.error) || '状態が更新されたため元に戻せませんでした', { isError: true });
        loadDay(false);
        return;
      }

      if (res.day) applyDayPayload(res.day);
      renderAll();
      showToast('移動を元に戻しました');
    } catch (err) {
      if (err.isAuthError) return;
      showToast('状態が更新されたため元に戻せませんでした', { isError: true });
      loadDay(false);
    }
  }

  async function doSyncServerNow() {
    // v19: 押したことが分かるよう、終わるまでボタンの文を変える
    const btn = $('btn-sync-now');
    const label = btn ? btn.textContent : '';
    if (btn) btn.textContent = '同期中…';
    try {
      await runBusyAction(async () => {
        const r = await apiCall('syncScheduleNow', {});
        closeMenuModal();
        showToast('サーバー同期完了（rev=' + (r.rev || state.rev) + ' / 開始:' + (r.started || 0) + ' / 完了:' + (r.completed || 0) + '）');
        await loadDay(false);
      }, 'サーバー同期に失敗しました。');
    } finally {
      if (btn) btn.textContent = label;
    }
  }

  async function doLogout() {
    const btn = $('btn-logout');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'ログアウト中…';
    }
    try {
      if (state.sessionToken) {
        await postGas({ action: 'auth_logout', session_token: state.sessionToken });
      }
    } catch (e) {}
    clearStoredSession();
    closeMenuModal();
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'ログアウト（この端末のセッションを削除）';
    }
    showAuthScreen('ログアウトしました。', false);
  }

  // ---------- 版の確認と更新（v19） ----------

  // 画面のファイルの版（どれか1つでも違えば、古いファイルが混ざっている）
  function fileVersions() {
    const meta = document.querySelector('meta[name="fg-build"]');
    return {
      'index.html': meta ? meta.getAttribute('content') : '不明',
      'config.js': getDefaultConfig().appVersion,
      'app.js': APP_BUILD,
      'stage.js': (window.FGStage && window.FGStage.version) || '不明'
    };
  }

  function versionsConsistent() {
    const v = fileVersions();
    return Object.keys(v).every((k) => v[k] === APP_BUILD);
  }

  async function fetchLatestVersion() {
    const t0 = Date.now();
    let result = 'error';
    try {
      const r = await Promise.race([
        fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }),
        new Promise((res) => setTimeout(() => res(null), 6000))
      ]);
      if (!r) { result = 'timeout'; return null; }
      if (!r.ok) { result = 'HTTP ' + r.status; return null; }
      const j = await r.json();
      const v = (j && typeof j.v === 'string') ? j.v : null;
      result = v || 'bad';
      return v;
    } catch (e) {
      return null;
    } finally {
      noteUpdateDiag('check', { result: result, ms: Date.now() - t0, online: navigator.onLine !== false });
    }
  }

  // ---------- v56：学校の Wi-Fi などで更新が遅い件を、本人が設定の「音と画面の状態」で見られるように ----------
  // 版の確かめ（version.json）と、切り替え（新しい画面を受け取って読み直すまで）にかかった時間を端末に残す
  const UPDATE_DIAG_KEY = 'fg_update_diag';
  function readUpdateDiag() {
    try { return JSON.parse(localStorage.getItem(UPDATE_DIAG_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function noteUpdateDiag(kind, info) {
    try {
      const d = readUpdateDiag();
      d[kind] = Object.assign({ at: Date.now() }, info);
      localStorage.setItem(UPDATE_DIAG_KEY, JSON.stringify(d));
    } catch (e) {}
  }
  function updateDiagText() {
    const d = readUpdateDiag();
    const ago = (at) => (at ? fmtDateTime(new Date(at).toISOString()) : '');
    const sec = (ms) => (ms / 1000).toFixed(1) + '秒';
    const parts = [];
    if (d.check) parts.push('版の確かめ ' + ago(d.check.at) + '：' + d.check.result + '・' + sec(d.check.ms) + (d.check.online ? '' : '・電波なし'));
    else parts.push('版の確かめ：まだ');
    if (d.switch) parts.push('切り替え ' + ago(d.switch.at) + '：' + d.switch.from + '→' + d.switch.to + '・受け取り ' + d.switch.how + '・' + sec(d.switch.ms));
    if (d.boot) parts.push('最後に開いたとき ' + ago(d.boot.at) + '：' + d.boot.v + '・画面が出るまで ' + sec(d.boot.ms));
    return parts.join('\n');
  }

  function setUpdateStatus(text, kind) {
    const el = $('menu-update-status');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'menu-update-status' + (kind ? ' is-' + kind : '');
  }

  // 起動時：古いファイルが混ざっていたら1回だけ自動で入れ直す（'reloading'）。直らなければ知らせる（'mixed'）
  function checkFileVersionsOnBoot() {
    let tried = null;
    try { tried = sessionStorage.getItem(MIXED_RELOAD_KEY); } catch (e) {}
    if (versionsConsistent()) {
      try { sessionStorage.removeItem(MIXED_RELOAD_KEY); } catch (e) {}
      return 'ok';
    }
    const v = fileVersions();
    const detail = Object.keys(v).map((k) => k + ' ' + v[k]).join(' / ');
    if (!tried) {
      try { sessionStorage.setItem(MIXED_RELOAD_KEY, '1'); } catch (e) {}
      clearCachesAndReload();
      return 'reloading';
    }
    setNotice('画面のファイルの版がそろっていません（' + detail + '）。公開の直後は数分かかることがあります。少し待ってから「設定」（ほかの画面では右上の ≡）→「更新」を押してください。', true);
    return 'mixed';
  }

  // 更新して読み込み直したあとに結果を出す
  function afterUpdateCheck() {
    let from = null;
    let target = null;
    try {
      from = sessionStorage.getItem(UPDATE_FROM_KEY);
      target = sessionStorage.getItem(UPDATE_TARGET_KEY);
      sessionStorage.removeItem(UPDATE_FROM_KEY);
      sessionStorage.removeItem(UPDATE_TARGET_KEY);
    } catch (e) {}
    if (!from) return;
    if (target && target !== APP_BUILD) {
      // 新しい版を取りに行ったのに、まだ前の版が届いた（公開の直後）
      const warn = 'まだ ' + target + ' を受け取れていません（いまは ' + APP_BUILD + '）。公開の直後は数分かかることがあります。少し待ってからもう一度「更新」を押してください。';
      showToast(warn, { isError: true });
      setUpdateStatus(warn, 'error');
      return;
    }
    const msg = from === APP_BUILD ? '入れ直しました（' + APP_BUILD + '）' : from + ' → ' + APP_BUILD + ' に更新しました';
    showToast(msg);
    setUpdateStatus(msg, 'ok');
  }

  /**
   * v19：押すとまず「確認中…」→ 最新なら「最新です」、新しい版があれば入れ替えて「更新しました」。
   * 「最新です」のあと 20 秒以内にもう一度押すと、キャッシュを消して入れ直す。
   */
  async function doForceUpdateApp() {
    const btn = $('btn-force-update');
    if (!btn || btn.disabled) return;
    const forceNow = btn.dataset.force === '1';
    btn.disabled = true;
    if (!forceNow) {
      btn.textContent = '確認中…';
      setUpdateStatus('新しい版があるか確かめています…', 'busy');
      const latest = await fetchLatestVersion();
      if (!latest) {
        btn.disabled = false;
        btn.textContent = '入れ直す';
        btn.dataset.force = '1';
        setUpdateStatus('確かめられませんでした（通信を確かめてください）。「入れ直す」を押すと、画面のファイルを取り直します。', 'error');
        return;
      }
      if (latest === APP_BUILD && versionsConsistent()) {
        btn.disabled = false;
        btn.textContent = '入れ直す';
        btn.dataset.force = '1';
        setUpdateStatus('最新です（' + APP_BUILD + '）。表示がおかしいときだけ「入れ直す」を押してください。', 'ok');
        showToast('最新です（' + APP_BUILD + '）');
        clearTimeout(doForceUpdateApp.resetTimer);
        doForceUpdateApp.resetTimer = setTimeout(() => {
          btn.textContent = '更新';
          delete btn.dataset.force;
        }, 20000);
        return;
      }
      setUpdateStatus((latest !== APP_BUILD ? latest + ' に切り替えます…' : 'ファイルをそろえ直します…'), 'busy');
      try { sessionStorage.setItem(UPDATE_TARGET_KEY, latest); } catch (e) {}
      // v56：新しい版があるときは、消して取り直さずに受け取る（自動の切り替えと同じ）。「入れ直す」は今まで通り取り直す
      if (latest !== APP_BUILD) {
        btn.textContent = '更新中…';
        setUpdateStatus(latest + ' を受け取っています…（ネットが遅いと少しかかります）', 'busy');
        await switchToVersion(latest);
        return;
      }
    } else {
      setUpdateStatus('画面のファイルを取り直しています…', 'busy');
    }
    btn.textContent = '更新中…';
    try { sessionStorage.setItem(UPDATE_FROM_KEY, APP_BUILD); } catch (e) {}
    await clearCachesAndReload();
  }

  // ---------- v35：新しい版を自分で確かめる（設定の「更新」を押さなくても） ----------
  // 開いたとき・前面に戻ったときに version.json（no-store＋時刻クエリ）を見る。
  // 新しい版があれば、作業中でなく画面の操作中でもなければ自動で切り替える。作業中などは下の帯だけ出す（押すと切り替え）。
  // 学校のネットなどで古いファイルが返り続けても読み直しをくり返さないよう、自動で試すのは同じ版につき1回まで（あとは帯）。
  const autoUpdate = { lastAt: 0 };

  function updateWouldInterrupt() {
    if (state.busy || state.drag) return true;
    if (document.querySelector('.modal-backdrop:not(.hidden)')) return true;
    try {
      const m = computeActiveModels();
      if (m.isToday && m.runningBlocks.length > 0) return true;
    } catch (e) {}
    return false;
  }

  function showUpdateBar(latest) {
    $('update-bar-text').textContent = '新しい版があります（' + APP_BUILD + ' → ' + latest + '）。押すと切り替えます';
    $('update-bar').dataset.target = latest;
    $('update-bar').classList.remove('hidden');
  }

  function hideUpdateBar() {
    $('update-bar').classList.add('hidden');
  }

  // v56：版の切り替えは、キャッシュを全部消して取り直すのをやめた（学校の Wi-Fi で「更新できない・とても遅い」件）。
  //   前は Service Worker を外してキャッシュを全部消していたので、three.js など 約3.4MB を2回取り直し、声のモデルまで消えていた。
  //   いまは新しい Service Worker に新しい版を受け取らせ（変わらない vendor/ は取り直さない）、受け取り終わってから読み直す
  async function switchToVersion(latest) {
    const t0 = Date.now();
    try {
      sessionStorage.setItem(UPDATE_FROM_KEY, APP_BUILD);
      sessionStorage.setItem(UPDATE_TARGET_KEY, latest);
    } catch (e) {}
    if (latest) {
      $('update-bar-text').textContent = latest + ' を受け取っています…';
      $('update-bar').classList.remove('hidden');
    }
    const how = await receiveNewWorker();
    noteUpdateDiag('switch', { from: APP_BUILD, to: latest || APP_BUILD, how: how, ms: Date.now() - t0 });
    const url = new URL(window.location.href);
    url.searchParams.set('_v', String(Date.now()));   // sw.js は _v のときだけ画面を待って取る（ふだんは4秒で入っている画面）
    window.location.replace(url.toString());
  }

  // 新しい sw.js を取りに行き、入れ終わる（activated）まで待つ。'sw'＝受け取った・'same'＝sw.js が変わっていない（公開の直後など）・'none'＝Service Worker なし
  async function receiveNewWorker() {
    if (!('serviceWorker' in navigator)) return 'none';
    let reg = null;
    try { reg = await navigator.serviceWorker.getRegistration(); } catch (e) {}
    if (!reg) return 'none';
    const waitActive = (w) => new Promise((res) => {
      if (!w) return res(false);
      if (w.state === 'activated') return res(true);
      const done = () => { if (w.state === 'activated' || w.state === 'redundant') res(w.state === 'activated'); };
      w.addEventListener('statechange', done);
      setTimeout(() => res(false), 90000);
    });
    try { await Promise.race([reg.update(), new Promise((res) => setTimeout(res, 20000))]); } catch (e) {}
    const w = reg.installing || reg.waiting;
    if (!w) return 'same';
    if (reg.waiting) { try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} }
    return (await waitActive(w)) ? 'sw' : 'timeout';
  }

  async function checkForNewVersion(force) {
    if (navigator.onLine === false) return;   // 電波がないときは確かめない（次に戻ったときに）
    if (!force && Date.now() - autoUpdate.lastAt < 60000) return;   // 1分に1回まで
    autoUpdate.lastAt = Date.now();
    const latest = await fetchLatestVersion();
    if (!latest || latest === APP_BUILD) {
      if (latest) hideUpdateBar();
      return;
    }
    let tried = null;
    try { tried = sessionStorage.getItem(AUTO_UPDATE_TRIED_KEY); } catch (e) {}
    // 開いた直後で予定をまだ読めていないときは、作業中かどうか分からないので、読めるまで少し待ってから決める
    if (state.sessionToken && !state.dayState && (autoUpdate.waits || 0) < 10) {
      autoUpdate.waits = (autoUpdate.waits || 0) + 1;
      setTimeout(() => checkForNewVersion(true), 2000);
      return;
    }
    if (tried === latest || updateWouldInterrupt()) {
      showUpdateBar(latest);
      return;
    }
    try { sessionStorage.setItem(AUTO_UPDATE_TRIED_KEY, latest); } catch (e) {}
    await switchToVersion(latest);
  }

  // 前面に戻ったとき：Service Worker（sw.js）が新しくなっていないかも確かめる
  function pokeServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then((reg) => (reg ? reg.update() : null)).catch(() => {});
  }

  /**
   * ダッシュボード流用：SW 更新 ＋ 全キャッシュ削除 ＋ 強制再読み込み
   */
  async function clearCachesAndReload() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(async (reg) => {
          try { await reg.update(); } catch (e) {}
          if (reg.waiting) {
            try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
          }
          try { await reg.unregister(); } catch (e) {}
        }));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        // v56：消すのは画面のファイルだけ。声のモデル（chibi-runtime・数十MB）と取っておいた声（fg-voice-v1）は残す
        await Promise.all(keys.filter((k) => /^focus-guard-/.test(k)).map((k) => caches.delete(k)));
      }
    } catch (e) {}

    // キャッシュバスター付きで強制リロード
    const url = new URL(window.location.href);
    url.searchParams.set('_v', String(Date.now()));
    window.location.replace(url.toString());
  }

  // ---------- Rendering ----------

  function renderNotice() {
    const banner = $('notice-banner');
    if (!state.notice) {
      banner.classList.add('hidden');
      return;
    }
    $('notice-text').textContent = state.notice;
    banner.classList.toggle('error', state.noticeIsError);
    banner.classList.remove('hidden');
  }

  function renderTopStatus(model) {
    const chip = $('top-status-chip');
    const dot = $('top-status-dot');
    const text = $('top-status-text');
    if (!state.sessionToken) {
      chip.classList.add('hidden');
      return;
    }
    chip.classList.remove('hidden');
    dot.className = 'status-dot';

    const det = state.detectionStatus;
    const pausedActive = det && det.pausedUntilMs && det.pausedUntilMs > Date.now();
    if (pausedActive) {
      dot.classList.add('paused');
      const remMin = Math.max(1, Math.ceil((det.pausedUntilMs - Date.now()) / 60000));
      text.textContent = '一時停止 ' + remMin + '分';
    } else if (model.runningBlocks.length >= 2) {
      dot.classList.add(model.pullOffPriority ? 'ok' : 'active');
      text.textContent = '同時進行 ' + model.runningBlocks.length + '件';
    } else if (model.runningBlocks.length === 1) {
      const m = model.runningBlocks[0].mode;
      if (m === 'focus' || m === 'search' || m === 'paper') dot.classList.add('active');
      else dot.classList.add('ok');
      text.textContent = (MODE_META[m] || MODE_META.focus).label;
    } else if (state.dayState && state.dayState.awaitingSleep && !state.dayState.dayEnded) {
      if (minutesOfDayNow() >= 22 * 60) {
        dot.classList.add('active');
        text.textContent = 'おやすみ待ち(集中)';
      } else {
        dot.classList.add('ok');
        text.textContent = 'おやすみ待ち';
      }
    } else {
      dot.classList.add('ok');
      text.textContent = 'エアポケット';
    }
  }

  function buildRenderSignature(model) {
    return [
      state.activeTab,
      state.editMode,
      state.dragMode,
      state.timelineZoom,
      state.date,
      state.activeDate || '',
      state.justEndedPrevMidnight,
      state.rev,
      model.dayStarted,
      model.dayEnded,
      model.runningBlocks.map((b) => b.id + ':' + b.status + ':' + b.overlapped_during_run).join(','),
      state.blocks.filter((b) => b.held_by_location).map((b) => b.id).join(','),
      state.blocks.filter((b) => isFixedStartUnsyncedTask(b)).map((b) => b.id).join(','),
      (state.locationState && state.locationState.current_place) || 'unknown',
      model.nextBlock ? model.nextBlock.id : 'none',
      model.nowMin >= BEDTIME_MIN ? 'night' : (model.nowMin >= 22 * 60 ? 'late' : 'early')   // v25：おやすみの時刻（v38：22:00）で金色の「おやすみ」を出す
    ].join('|');
  }

  function renderZoomControlsUI(displayZoom) {
    const curZoom = normalizeTimelineZoom(displayZoom != null ? displayZoom : state.timelineZoom);
    const slider = $('timeline-zoom-slider');
    if (slider) slider.value = String(curZoom);
    const resetBtn = $('btn-zoom-reset');
    if (resetBtn) {
      resetBtn.textContent = formatTimelineZoom(curZoom);
      resetBtn.classList.toggle('is-zoomed', curZoom > TIMELINE_ZOOM_MIN);
      resetBtn.setAttribute(
        'aria-label',
        '現在 ' + formatTimelineZoom(curZoom) + '（タップで1.0xにリセット）'
      );
    }
  }

  function renderTabsUI() {
    const tabs = [['now', 'tab-now', 'panel-now'], ['timeline', 'tab-timeline', 'panel-timeline'], ['lab', 'tab-lab', 'panel-lab']];
    tabs.forEach(([key, tabId, panelId]) => {
      const on = state.activeTab === key;
      $(tabId).classList.toggle('active', on);
      $(tabId).setAttribute('aria-selected', String(on));
      // v45：予定は部屋の右に出る板。部屋（panel-now）は後ろに見えたまま（カメラも動かさない）
      $(panelId).classList.toggle('hidden', !on && !(key === 'now' && state.activeTab === 'timeline'));
      document.body.classList.toggle('tab-' + key, on);
    });
    if (window.FGRoom && window.FGRoom.boost) window.FGRoom.boost(700);   // 板が出入りするあいだは 60コマ
    roomSetVisible();
    // v27：研究所は開いたときだけ lab.js・lab.css を読む（ホームとさんぽ道では読まない）
    if (state.activeTab === 'lab') openLab();
    else if (window.FGLab) window.FGLab.setVisible(false);

    // v26：予定は道（v39 から星座）を出す。「編集」を押したときだけ今までの時間割（ドラッグ）を出す
    const walk = state.activeTab === 'timeline' && !state.editMode;
    $('panel-timeline').classList.toggle('is-editing', state.editMode);
    applyRotation();   // v47：編集に入る・出るときに、回す・回さないを決め直す
    document.body.classList.toggle('tl-walk', walk);
    document.body.classList.toggle('tl-edit', state.activeTab === 'timeline' && state.editMode);   // v41：編集の画面も夜空と真鍮

    // 編集モードUI
    const editBtn = $('btn-toggle-edit');
    editBtn.textContent = state.editMode ? '完了' : '編集';
    editBtn.classList.toggle('is-editing', state.editMode);
    $('edit-mode-bar').classList.toggle('hidden', !state.editMode);

    const isPush = state.dragMode === 'push';
    $('btn-drag-push').classList.toggle('active', isPush);
    $('btn-drag-push').setAttribute('aria-checked', String(isPush));
    $('btn-drag-overlap').classList.toggle('active', !isPush);
    $('btn-drag-overlap').setAttribute('aria-checked', String(!isPush));

    // タイムライン倍率スライダーUI（1.0x〜4.5x）
    renderZoomControlsUI();
  }

  function renderAll() {
    const isActiveDay = isActiveBusinessDay();
    $('date-label').textContent = dateLabel(state.date);
    renderWalkSign();
    $('btn-jump-today').classList.toggle('hidden', isActiveDay);
    // キャンプには日付の切り替えを置かない。ほかの日を表示中のときだけ知らせる
    $('camp-date-note').classList.toggle('hidden', isActiveDay);
    $('camp-date-text').textContent = dateLabel(state.date) + ' を表示中';

    renderNotice();
    renderTabsUI();

    $('state-loading').classList.toggle('hidden', !state.loading);
    const errEl = $('state-error');
    if (!state.loading && state.error) {
      errEl.textContent = state.error;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }

    const content = $('day-content');
    // ホームは背景を画面いっぱいに出す。読み込み中・エラーのときは上のバーを残す（メニューを開けるように）
    document.body.classList.toggle('home-live', !(state.loading || state.error));
    // v36：曲はホーム（机の場面）を見ているあいだだけ
    if (window.FGSound) window.FGSound.setScene(state.activeTab === 'now' && roomOn() && !(state.loading || state.error));
    if (state.loading || state.error) {
      content.classList.add('hidden');
      return;
    }
    content.classList.remove('hidden');

    const model = computeActiveModels();
    state.lastRenderSignature = buildRenderSignature(model);
    updateAutoQuiet(model, model.runningBlocks);
    speakOnChange(model);
    // v24：再配置はさんぽ道の中に移した（表示している日が今日のときだけ押せる）
    homeEnabled.shift = Boolean(model.isToday);
    applyHomeButtonsDisabled();

    renderTopStatus(model);
    renderPlaceBadge();

    if (state.activeTab === 'now') {
      renderHome(model);
    } else if (state.activeTab === 'timeline') {
      renderFullTimeline(model);
      renderStars(model);
      renderStats();
    }
  }

  // ---------- ホーム（v20：背景は画面いっぱい。v24：左上のタイマー・右上は時計の場所・下は金色のどんぐりのまわりを回るどんぐり） ----------

  // 経過時間：実行中のブロックは始まった時刻（startedAt）から、なければ予定の開始時刻から
  function blockElapsedSec(b, nowMs) {
    let startMs = null;
    if (b && b.startedAt != null) {
      const t = typeof b.startedAt === 'number' ? b.startedAt : Date.parse(b.startedAt);
      if (isFinite(t)) startMs = t;
    }
    if (startMs == null) startMs = blockStartMs(state.date, b.startMinutes);
    return Math.max(0, Math.round((nowMs - startMs) / 1000));
  }

  function fmtElapsed(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return '+' + (h > 0 ? h + ':' + pad2(m) : String(m)) + ':' + pad2(ss);
  }

  function isPausedNow() {
    const det = state.detectionStatus;
    return Boolean(det && det.pausedUntilMs && det.pausedUntilMs > Date.now());
  }

  // ホームのボタンが押せるか（保存中・前回の表示中は renderBusyButtons と同じく止める）
  const homeEnabled = { main: false, pause: false, shift: false };
  let homeMainAction = null;

  function applyHomeButtonsDisabled() {
    const lock = state.busy;
    [['main', 'home-btn-main'], ['pause', 'home-btn-pause'], ['shift', 'home-btn-shift'], ['main', 'room-btn-main'], ['pause', 'room-btn-pause']].forEach(([k, id]) => {
      const b = $(id);
      if (b) b.disabled = lock || !homeEnabled[k];
    });
  }

  function homeIsBeforeStart(model) {
    const ds = state.dayState;
    return Boolean(model.isToday && ds && !ds.dayStarted && (state.blocks.length > 0 || (state.justEndedPrevMidnight && isMidnightWindowNow()) || isMidnightWindowNow()));
  }

  // ---------- v21：吹き出しのひと言（状態が変わったときだけ。セリフは lines.js） ----------

  const speech = { prev: null, lastText: '', times: [] };

  function speechSnapshot(model) {
    const ds = state.dayState || {};
    const status = new Map();
    state.blocks.forEach((b) => status.set(b.id, b.status));
    return {
      date: state.date,
      dayStarted: Boolean(ds.dayStarted),
      dayEnded: Boolean(ds.dayEnded),
      running: model.runningBlocks.slice(),
      runIds: new Set(model.runningBlocks.map((b) => b.id)),
      status: status,
      blocks: state.blocks.map((b) => ({ id: b.id, title: b.title, status: b.status, fixed: b.fixed, mode: b.mode, startMinutes: b.startMinutes, durationMinutes: b.durationMinutes, taskId: b.taskId, meta: b.meta, source_candidate: b.source_candidate }))
    };
  }

  // 状態の移り変わり → セリフの種類
  function speechEventFor(prev, cur, model) {
    if (!prev.dayEnded && cur.dayEnded) return { kind: 'sleep' };
    if (!prev.dayStarted && cur.dayStarted) return { kind: 'morning' };
    if (!cur.dayStarted || cur.dayEnded) return null;
    const doneNow = state.blocks.filter((b) => b.status === 'done' && prev.status.has(b.id) && prev.status.get(b.id) !== 'done' && !unconfirmedKind(b));   // v54：自動終了では「できた」と言わない
    if (doneNow.length) return { kind: 'done', block: doneNow[0].title, b: doneNow[0] };
    const started = cur.running.filter((b) => !prev.runIds.has(b.id));
    if (started.length) return { kind: started[0].mode === 'break' ? 'break' : 'start', block: started[0].title, b: started[0] };
    // v46：見送り（始まる時刻を過ぎた・もうすぐのブロックが、終わらないまま消えた）
    const nowMin = (Date.now() - blockStartMs(state.date, 0)) / 60000;
    const gone = (prev.blocks || []).filter((b) => !cur.status.has(b.id) && b.status !== 'done' && !b.fixed && b.startMinutes <= nowMin + 10);
    if (gone.length) return { kind: 'skip', block: gone[0].title, b: gone[0] };
    if (prev.running.length > 0 && cur.running.length === 0) return { kind: 'gap', next: model.nextBlock ? model.nextBlock.title : '' };
    return null;
  }

  function pickLine(kind, vars) {
    let all = (window.FG_LINES && window.FG_LINES[kind]) || [];
    // v46 段階2：気持ちに合うセリフを混ぜる（合うときは6割その組から）。疲れているときは短いほうから選ぶ
    const Md = window.FGMood;
    const mk = Md && Md.lineMood ? Md.lineMood() : null;
    const moodSet = mk && window.FG_LINES_MOOD && window.FG_LINES_MOOD[mk] ? (window.FG_LINES_MOOD[mk][kind] || []) : [];
    // v46 段階3：なじみが育つと、タップの返事に近いセリフが混ざる
    if (kind === 'tap' && window.FGMemory && window.FGMemory.attachment() > 0.4) all = all.concat(window.FGMemory.MONO_LINES.close);
    if (moodSet.length) all = Math.random() < 0.6 ? moodSet.concat(Math.random() < 0.5 ? [] : all) : all.concat(moodSet);
    const usable = all.filter((t) => (t.indexOf('{next}') < 0 || vars.next) && (t.indexOf('{block}') < 0 || vars.block));
    const fill = (t) => t.split('{block}').join(vars.block || '').split('{next}').join(vars.next || '');
    let pool = usable.filter((t) => fill(t) !== speech.lastText);
    if (!pool.length && moodSet.length) pool = ((window.FG_LINES && window.FG_LINES[kind]) || []).filter((t) => (t.indexOf('{next}') < 0 || vars.next) && (t.indexOf('{block}') < 0 || vars.block) && fill(t) !== speech.lastText);
    if (Md && Md.preferShort && Md.preferShort() && pool.length > 1) {
      const lens = pool.map((t) => fill(t).length).sort((x, y) => x - y);
      const cut = lens[Math.floor((lens.length - 1) / 2)];
      pool = pool.filter((t) => fill(t).length <= cut);
    }
    if (!pool.length) return '';
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    speech.lastTpl = tpl;
    return fill(tpl);
  }

  // v46：声（voice.js）。読みは lines.js の FG_YOMI（差し込みの読みは yomi.js）。読めないときは吹き出しだけ
  const VOICE_KINDS = { morning: 1, start: 2, done: 3, skip: 2, gap: 1, break: 1, sleep: 2, tap: 1, mono: 0.5 };
  function voiceFor(kind, text, tpl, vars, extra) {
    const V = window.FGVoice;
    if (!V || !VOICE_KINDS[kind] || !roomOn()) return;
    const yt = window.FG_YOMI && tpl ? window.FG_YOMI[tpl] : null;
    const reading = yt && window.FGYomi ? window.FGYomi.fill(yt, vars) : null;
    // 気持ちで声の調子を少し変える（段階1は覚醒だけ：朝は少し速く高め、夜はゆっくり低め）
    const em = window.FGEmotion ? window.FGEmotion.now() : null;
    const tone = window.FGMood && window.FGMood.voiceTone ? window.FGMood.voiceTone(kind, reading) : (em ? { speed: 1 + em.a * 0.06, pitchShift: em.a * 0.04, pitchRange: 1, vol: 1 } : {});
    const o = Object.assign({ text: text, reading: reading, kind: kind, priority: VOICE_KINDS[kind] }, tone);
    if (extra && extra.vol != null) o.vol = (o.vol == null ? 1 : o.vol) * extra.vol;   // v46 段階3：ひとりごとは小さな声
    V.say(o);
  }

  // v46：気持ちへの刺激（ブロックの種類で強さを変えるのは段階2の FGMood。なければ決まった強さ）
  function feelFor(kind, ev) {
    if (window.FGMemory && window.FGMemory.note) window.FGMemory.note(kind, ev);   // v46 段階3：覚えておく
    if (window.FGMood && window.FGMood.event) { window.FGMood.event(kind, ev); return; }
    if (window.FGEmotion && window.FGEmotion.STIM[kind]) window.FGEmotion.stimulus(kind);
  }

  function speak(kind, vars) {
    if (state.activeTab !== 'now' || document.visibilityState === 'hidden') return;
    const now = Date.now();
    const limit = (window.FG_LINES && window.FG_LINES.LIMIT_PER_HOUR) || 8;
    speech.times = speech.times.filter((t) => now - t < 3600e3);
    if (speech.times.length >= limit) return;
    // v46 段階3：記録が裏づけるときは、前のことにふれるセリフ（memory.js）
    const vv = vars || {};
    const past = window.FGMemory && window.FGMemory.pastLine ? window.FGMemory.pastLine(kind, vv) : null;
    let text = '';
    if (past && (past.tpl.indexOf('{block}') < 0 || vv.block)) {
      text = past.tpl.split('{block}').join(vv.block || '');
      speech.lastTpl = past.tpl;
    } else text = pickLine(kind, vv);
    if (!text) return;
    speech.lastText = text;
    speech.times.push(now);
    // v36：机の場面ではキャラの頭の上の吹き出し
    if (roomOn()) showRoomBubble(text, 5000);   // v45：2D のステージの吹き出しはなくした
    voiceFor(kind, text, speech.lastTpl, vars || {});
  }

  // v46 段階3：ひとりごと（memory.js から。集中中は memory.js が呼ばない）。言えたら true
  window.FGApp_say = function (tpl, vars, opt) {
    if (state.activeTab !== 'now' || document.visibilityState === 'hidden' || !roomOn()) return false;
    if (!$('menu-modal').classList.contains('hidden') || !$('mood-modal').classList.contains('hidden')) return false;
    const now = Date.now();
    const limit = (window.FG_LINES && window.FG_LINES.LIMIT_PER_HOUR) || 8;
    speech.times = speech.times.filter((t) => now - t < 3600e3);
    if (speech.times.length >= limit) return false;
    if (speech.times.length && now - speech.times[speech.times.length - 1] < 3 * 60e3) return false;   // ほかのセリフのすぐあとは言わない
    const v = vars || {};
    const text = tpl.split('{block}').join(v.block || '').split('{next}').join(v.next || '');
    speech.times.push(now);
    showRoomBubble(text, 3500);
    voiceFor((opt && opt.kind) || 'mono', text, tpl, v, opt || {});
    return true;
  };

  // v36：机の場面の吹き出し（キャラの頭の位置について行く。読めないときは画面の上のほう）
  const bubble = { timer: null, raf: 0, until: 0 };
  function showRoomBubble(text, ms) {
    const el = $('room-bubble');
    if (!el) return;
    $('room-bubble-text').textContent = text;
    el.classList.remove('hidden');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    bubble.until = Date.now() + (ms || 5000);
    clearTimeout(bubble.timer);
    bubble.timer = setTimeout(hideRoomBubble, ms || 5000);
    placeRoomBubble();
  }

  function hideRoomBubble() {
    const el = $('room-bubble');
    if (el) el.classList.add('hidden');
    cancelAnimationFrame(bubble.raf);
    bubble.raf = 0;
  }

  function placeRoomBubble() {
    const el = $('room-bubble');
    if (!el || el.classList.contains('hidden')) return;
    const p = window.FGRoom && window.FGRoom.headScreen ? window.FGRoom.headScreen() : null;
    const W = rot.on ? window.innerHeight : window.innerWidth;   // v45：縦持ちで回しているときは横と縦が入れ替わる
    const H = rot.on ? window.innerWidth : window.innerHeight;
    let x = W * 0.42;
    let y = H * 0.3;
    if (p && isFinite(p.x) && isFinite(p.y) && p.x > 0 && p.x < W && p.y > 0 && p.y < H) {
      x = p.x;
      y = p.y;
    }
    const w = el.offsetWidth || 160;
    const h = el.offsetHeight || 40;
    const left = Math.max(8, Math.min(W - w - 8, x - w / 2));
    const top = Math.max(60, Math.min(H - h - 90, y - h - 6));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    // しっぽはキャラの頭のほうを向く
    el.style.setProperty('--tail-x', Math.round(Math.max(14, Math.min(w - 14, x - left))) + 'px');
    if (Date.now() < bubble.until) bubble.raf = requestAnimationFrame(() => setTimeout(placeRoomBubble, 100));
  }

  // renderAll のたびに呼ぶ。最初の表示・日付の切り替えでは黙る
  function speakOnChange(model) {
    if (!model.isToday) {
      speech.prev = null;
      return;
    }
    const cur = speechSnapshot(model);
    const prev = speech.prev;
    speech.prev = cur;
    if (!prev || prev.date !== cur.date) return;
    const ev = speechEventFor(prev, cur, model);
    if (ev) {
      feelFor(ev.kind, ev);
      speak(ev.kind, ev);
    }
  }

  // v27：研究所（lab.js・lab.css）を読み込んで出す。読めなければ研究所の枠に理由を出す
  let labLoader = null;
  function loadLabModule() {
    if (window.FGLab) return Promise.resolve(window.FGLab);
    if (labLoader) return labLoader;
    labLoader = new Promise((resolve, reject) => {
      if (!document.getElementById('lab-css')) {
        const link = document.createElement('link');
        link.id = 'lab-css';
        link.rel = 'stylesheet';
        link.href = './lab.css?v=' + APP_BUILD.replace(/^v/, '');
        document.head.appendChild(link);
      }
      const s = document.createElement('script');
      s.src = './lab.js?v=' + APP_BUILD.replace(/^v/, '');
      s.onload = () => (window.FGLab ? resolve(window.FGLab) : reject(new Error('研究所を読み込めませんでした')));
      s.onerror = () => reject(new Error('研究所を読み込めませんでした（通信を確かめてください）'));
      document.head.appendChild(s);
    }).catch((err) => {
      labLoader = null;
      throw err;
    });
    return labLoader;
  }

  function openLab() {
    const panel = $('panel-lab');
    loadLabModule()
      .then((lab) => { if (state.activeTab === 'lab') lab.open(panel, { goHome: () => $('tab-now').click(), openPhoto: openPhoto }); })
      .catch((err) => {
        panel.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'lab-loading form-error';
        p.textContent = err.message || String(err);
        panel.appendChild(p);
      });
  }

  // v30：音の出ない写真（photo.js）。押したときだけ読み込む。ホームの「写真」どんぐりと、研究所のカメラ台から開く
  let photoLoader = null;
  function loadPhotoModule() {
    if (window.FGPhoto) return Promise.resolve(window.FGPhoto);
    if (photoLoader) return photoLoader;
    photoLoader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './photo.js?v=' + APP_BUILD.replace(/^v/, '');
      s.onload = () => (window.FGPhoto ? resolve(window.FGPhoto) : reject(new Error('写真の画面を読み込めませんでした')));
      s.onerror = () => reject(new Error('写真の画面を読み込めませんでした（通信を確かめてください）'));
      document.head.appendChild(s);
    }).catch((err) => {
      photoLoader = null;
      throw err;
    });
    return photoLoader;
  }

  function openPhoto(opts) {
    return loadPhotoModule()
      .then((ph) => ph.open(opts))
      .catch((err) => showToast(err.message || String(err), { isError: true }));
  }
  window.FGOpenPhoto = openPhoto;

  // v21：研究所のどんぐりの赤い点（承認待ちの件数）。いまは件数の情報が集中ガードにないので出さない
  function labPendingCount() {
    return 0; // 件数の出どころ（GAS の応答など）ができたら、ここで返す
  }

  function setNutBadge(btnId, on) {
    const btn = $(btnId);
    if (!btn) return;
    let dot = btn.querySelector('.nut-dot');
    if (on && !dot) {
      dot = document.createElement('span');
      dot.className = 'nut-dot';
      dot.setAttribute('aria-hidden', 'true');
      btn.appendChild(dot);
    } else if (!on && dot) {
      dot.remove();
    }
  }

  function renderHome(model) {
    const ds = state.dayState;
    const running = model.runningBlocks;
    const paused = isPausedNow();
    const beforeStart = homeIsBeforeStart(model);

    // ---- 左上のタイマー：いまの作業・経過時間（大きく）・予定の長さに対する進み具合の輪・次の予定 ----
    const head = (title, extra) => '<p class="w-title">' + title + (extra || '') + '</p>';
    let main = '';
    if (!model.isToday) {
      main += head(escHtml(dateLabel(state.date)));
    } else if (beforeStart) {
      const midnightWaitNote = state.justEndedPrevMidnight && isMidnightWindowNow();
      main += head(midnightWaitNote ? 'おやすみ済み。今日は4:00から' : 'まだ始まっていません');
    } else if (ds && ds.dayEnded) {
      main += head('おやすみ中');
      if (ds.sleptAt) main += '<p class="w-sub mono">' + escHtml(fmtDateTime(ds.sleptAt)) + '〜</p>';
    } else if (running.length > 0) {
      const b = running[0];
      const over = remainingSecForBlock(b, model.nowMs) < 0;
      main +=
        '<div class="w-now">' +
          homeRingSvg(b, model.nowMs) +
          '<div class="w-now-text">' +
            '<p class="w-title">' + escHtml(b.title) + '</p>' +
            '<p class="w-time mono' + (over ? ' overdue' : '') + '" data-elapsed-id="' + b.id + '">' + fmtElapsed(blockElapsedSec(b, model.nowMs)) + '</p>' +
          '</div>' +
        '</div>';
      running.slice(1, 3).forEach((o) => {
        const ov = remainingSecForBlock(o, model.nowMs) < 0;
        main += '<p class="w-sub w-also">＋ ' + escHtml(o.title) + ' <span class="mono' + (ov ? ' overdue' : '') + '" data-elapsed-id="' + o.id + '">' + fmtElapsed(blockElapsedSec(o, model.nowMs)) + '</span></p>';
      });
      if (running.length > 3) main += '<p class="w-sub">ほか ' + (running.length - 3) + '件 同時進行中</p>';
    } else if (ds && ds.awaitingSleep) {
      main += head('おやすみ待ち', model.nowMin >= 22 * 60 ? '<span class="w-flag">引き戻しON</span>' : '');
    } else {
      main += head('エアポケット', '<span class="w-flag is-off">引き戻しOFF</span>');
    }
    if (model.nextBlock) {
      main += '<p class="w-sub">次：' + escHtml(model.nextBlock.title) + ' <span class="mono">' + fmtMin(model.nextBlock.startMinutes) + '〜</span></p>';
    }
    if (paused) {
      const remSec = Math.max(0, Math.round((state.detectionStatus.pausedUntilMs - Date.now()) / 1000));
      main += '<p class="w-sub w-pause" id="pause-countdown-text">一時停止中（残り ' + escHtml(fmtDurationSec(remSec)) + '）</p>';
    }
    $('home-widget-main').innerHTML = main;

    // ---- タイマーの下のお知らせ ----
    const unreasoned = state.departures.filter((d) => d.returnedAt != null && !d.reason);
    let notes = renderHeldBannerHtml(model) + renderUnsyncedTasksBannerHtml();
    if (unreasoned.length > 0) {
      notes += '<button type="button" id="home-reason-note" class="home-note home-note-btn">離脱の理由が未入力です（' + unreasoned.length + '件）　入力する ›</button>';
    }
    const notesEl = $('home-notes-dynamic');
    notesEl.innerHTML = notes;
    bindHeldBanner();
    bindUnsyncedTasksBanner(notesEl);
    const reasonNote = $('home-reason-note');
    if (reasonNote) reasonNote.addEventListener('click', () => openReasonModal(unreasoned[0].id));

    // ---- 回るどんぐり：一時停止／音（おやすみは金色のどんぐり、再配置はさんぽ道の中） ----
    const det = state.detectionStatus;
    const used = det ? (det.pauseCountToday || 0) : 0;
    const max = det ? (det.pauseMaxPerDay || 3) : 3;
    const dayLive = Boolean(model.isToday && ds && ds.dayStarted && !ds.dayEnded);
    homeEnabled.pause = model.isToday && (paused || used < max);
    updateSoundNut();
    $('home-pause-label').textContent = paused ? '解除' : (det && used >= max ? '一時停止(上限)' : '一時停止');
    $('home-btn-pause').setAttribute('aria-label', paused ? '一時停止を解除' : '一時停止30分' + (det ? '（今日 ' + used + '/' + max + '）' : ''));
    $('home-pause-ico').innerHTML = paused
      ? '<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>'
      : '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/>';

    // ---- 下のまん中（v25：金色のどんぐり1つ）：おはよう → この作業終わり → おやすみ ----
    //   1日が始まる前：おはよう／作業が進行中：この作業終わり
    //   進行中の作業がなく、22:00（v38。BEDTIME_MIN）を過ぎた・または今日の予定がすべて終わった：おやすみ
    //   昼間の空き時間（エアポケット）・おやすみ中・今日以外の日：出さない
    const wrap = document.querySelector('.nut-main-wrap');
    let label = '';
    let icon = '';
    homeMainAction = null;
    if (beforeStart) {
      label = 'おはよう';
      icon = '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></g>';
      homeMainAction = doStartDay;
    } else if (model.isToday && running.length > 0) {
      label = 'この作業終わり';
      icon = '<path fill="currentColor" d="M9.5 16.2 5.3 12l-1.6 1.6 5.8 5.8L20.4 8.5 18.8 7Z"/>';
      homeMainAction = running.length === 1 ? () => doCompleteBlock(running[0]) : () => openFinishChooser();
    } else if (dayLive && (model.nowMin >= BEDTIME_MIN || homeAllDone())) {
      label = 'おやすみ';
      icon = '<path fill="currentColor" d="M20.5 15A8.6 8.6 0 0 1 9 3.5a8.6 8.6 0 1 0 11.5 11.5Z"/>';
      homeMainAction = confirmSleep;
    }
    wrap.classList.toggle('hidden', !homeMainAction);
    homeEnabled.main = Boolean(homeMainAction);
    if (homeMainAction) {
      $('home-main-label').textContent = label;
      $('home-btn-main').setAttribute('aria-label', label);
      $('home-main-ico').innerHTML = icon;
    }
    applyHomeButtonsDisabled();

    const pending = labPendingCount();
    setNutBadge('tab-lab', pending > 0);
    $('tab-lab').setAttribute('aria-label', pending > 0 ? '研究所（お知らせあり）' : '研究所');
    layoutNutRing();
    renderRoom(model, running, paused, label, icon, beforeStart);
  }

  // 進み具合の輪（予定の長さに対する経過。予定の終わりを過ぎたら赤）
  function blockProgress(b, nowMs) {
    const total = Math.max(60, (Number(b.durationMinutes) || 0) * 60);
    const el = blockElapsedSec(b, nowMs);
    return { pct: Math.min(100, Math.round((el / total) * 1000) / 10), over: remainingSecForBlock(b, nowMs) < 0 };
  }

  function homeRingSvg(b, nowMs) {
    const p = blockProgress(b, nowMs);
    return '<svg class="w-ring' + (p.over ? ' is-over' : '') + '" viewBox="0 0 48 48" data-ring-id="' + b.id + '" aria-hidden="true">' +
      '<circle class="w-ring-bg" cx="24" cy="24" r="20"/>' +
      '<circle class="w-ring-fg" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="' + p.pct + ' 100"/>' +
    '</svg>';
  }

  // ---------- v24：下のどんぐり（金色の「この作業終わり」のまわりの弧の上を回る） ----------
  // 並べる順。最初に見えるのは先頭の4つ（左から）。1行足せばどんぐりが増える（v25：おやすみは金色のどんぐりへ）
  //   id：ボタンの id（押したときの処理は、id で結びつけてあるか onClick に書く）
  //   label：名前　color：どんぐりの色（camp.css の .nut-○○）　icon：24×24 の SVG の中身　labelId：名前を書きかえるときの id
  const SOUND_ICON_ON = '<path fill="currentColor" d="M4 9h4l5-4.5v15L8 15H4V9Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const SOUND_ICON_OFF = '<path fill="currentColor" d="M4 9h4l5-4.5v15L8 15H4V9Z"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const PHOTO_ICON = '<path fill="currentColor" fill-rule="evenodd" d="M8.6 4.5h6.8l1.5 2.2h2.6A2.5 2.5 0 0 1 22 9.2v8.3a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5V9.2a2.5 2.5 0 0 1 2.5-2.5h2.6l1.5-2.2ZM12 9a4.2 4.2 0 1 0 0 8.4A4.2 4.2 0 0 0 12 9Zm0 2a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z"/>';
  const HOME_NUTS = [
    { id: 'tab-lab', label: '研究所', color: 'purple', icon: '<path d="M9 3h6v2h-1v4.6l5.4 9A2.2 2.2 0 0 1 17.5 22h-11a2.2 2.2 0 0 1-1.9-3.4l5.4-9V5H9V3Zm-1.5 15h9l-2.6-4.4h-3.8L7.5 18Z" fill="currentColor"/>' },
    { id: 'tab-timeline', label: '予定', color: 'green', icon: '<ellipse cx="8" cy="16.5" rx="2.8" ry="3.6" fill="currentColor"/><ellipse cx="16" cy="9" rx="2.8" ry="3.6" fill="currentColor"/><circle cx="5.4" cy="11.6" r="1.2" fill="currentColor"/><circle cx="18.6" cy="4.2" r="1.2" fill="currentColor"/>' },
    { id: 'home-btn-settings', label: '設定', color: 'sky', icon: '<path fill="currentColor" fill-rule="evenodd" d="M10.6 2h2.8l.5 2.6c.7.2 1.3.5 1.9.9l2.3-1.4 2 2-1.4 2.3c.4.6.7 1.2.9 1.9l2.6.5v2.8l-2.6.5c-.2.7-.5 1.3-.9 1.9l1.4 2.3-2 2-2.3-1.4c-.6.4-1.2.7-1.9.9l-.5 2.6h-2.8l-.5-2.6c-.7-.2-1.3-.5-1.9-.9l-2.3 1.4-2-2 1.4-2.3c-.4-.6-.7-1.2-.9-1.9L2 13.4v-2.8l2.6-.5c.2-.7.5-1.3.9-1.9L4.1 5.9l2-2 2.3 1.4c.6-.4 1.2-.7 1.9-.9L10.6 2ZM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/>' },
    { id: 'home-btn-pause', label: '一時停止', color: 'blue', labelId: 'home-pause-label', icon: '<g id="home-pause-ico"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></g>' },
    { id: 'home-btn-sound', label: '音', color: 'orange', labelId: 'home-sound-label', icon: '<g id="home-sound-ico">' + SOUND_ICON_ON + '</g>', onClick: () => openSoundPanel() },
    // v30：音の出ない写真（押したらすぐ撮影画面。研究所のカメラ台の「写真」と同じ画面）
    { id: 'home-btn-photo', label: '写真', color: 'teal', icon: PHOTO_ICON, onClick: () => openPhoto() }
  ];
  const NUT_STEP_DEG = 50;   // となりのどんぐりとの角度
  const NUT_VISIBLE = 4;     // 弧の上に一度に見える数（v25：4つ。左右対称に並ぶ）
  const nutRing = { pos: 0, anim: 0, drag: null, suppressClick: false };
  const homeReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function buildNutRing() {
    const el = $('nut-ring');
    if (!el || el.childElementCount) return;
    HOME_NUTS.forEach((nut) => {
      const item = document.createElement('div');
      item.className = 'nut-item';
      item.innerHTML =
        '<button type="button" id="' + nut.id + '" class="nut nut-' + nut.color + '" aria-label="' + escHtml(nut.label) + '">' +
          '<span class="nut-cap" aria-hidden="true"></span>' +
          '<svg class="nut-ico" viewBox="0 0 24 24" aria-hidden="true">' + nut.icon + '</svg>' +
        '</button>' +
        '<span class="nut-label"' + (nut.labelId ? ' id="' + nut.labelId + '"' : '') + '>' + escHtml(nut.label) + '</span>';
      if (nut.onClick) item.querySelector('button').addEventListener('click', nut.onClick);
      el.appendChild(item);
    });
    // 弧の道筋（うっすら赤い線）を、見えるどんぐりの範囲に合わせる
    const dial = document.querySelector('.nut-dial');
    if (dial) dial.style.setProperty('--path-span', (((NUT_VISIBLE - 1) / 2) * NUT_STEP_DEG + 10) + 'deg');
    bindNutDial();
    layoutNutRing();
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => layoutNutRing()).observe(el);
  }

  // i 番目のどんぐりが、まん中（上）からいくつ横にあるか（-n/2 〜 n/2。最後まで行くと最初に戻る）
  //   pos が整数のとき、見える4つは -1.5・-0.5・0.5・1.5 の位置に来る
  function nutRel(i, pos) {
    const n = HOME_NUTS.length;
    let r = (((i - pos - (NUT_VISIBLE - 1) / 2) % n) + n) % n;
    if (r > n / 2) r -= n;
    return r;
  }

  function layoutNutRing() {
    const el = $('nut-ring');
    if (!el) return;
    const R = el.offsetWidth || 110;   // 弧の半径（camp.css の --dial-r を幅にしてある）
    Array.from(el.children).forEach((item, i) => {
      const rel = nutRel(i, nutRing.pos);
      const a = (rel * NUT_STEP_DEG * Math.PI) / 180;
      item.style.transform = 'translate(' + (Math.sin(a) * R).toFixed(1) + 'px, ' + (-Math.cos(a) * R).toFixed(1) + 'px)';
      // 見えるのは NUT_VISIBLE 個だけ（回している途中だけ、入ってくる・出ていくものが少し見える）
      const half = NUT_VISIBLE / 2;
      const op = Math.max(0, Math.min(1, (half - Math.abs(rel)) / 0.5));
      item.style.opacity = op >= 1 ? '' : op.toFixed(2);
      const on = Math.abs(rel) <= half - 0.48;
      item.classList.toggle('is-off', !on);
      item.classList.toggle('is-gone', op <= 0);
      const btn = item.querySelector('button');
      btn.tabIndex = on ? 0 : -1;
      if (on) item.removeAttribute('aria-hidden');
      else item.setAttribute('aria-hidden', 'true');
    });
  }

  function rotateNutsTo(target) {
    cancelAnimationFrame(nutRing.anim);
    const n = HOME_NUTS.length;
    const finish = () => {
      nutRing.pos = ((Math.round(target) % n) + n) % n;
      layoutNutRing();
    };
    const from = nutRing.pos;
    if ((homeReduce && homeReduce.matches) || Math.abs(target - from) < 0.001) {
      finish();
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 260);
      const e = 1 - Math.pow(1 - t, 3);
      nutRing.pos = from + (target - from) * e;
      layoutNutRing();
      if (t < 1) nutRing.anim = requestAnimationFrame(step);
      else finish();
    };
    nutRing.anim = requestAnimationFrame(step);
  }

  // 左右にスワイプで回す（指についてくる。離すと近いところで止まる）。キーボードは ← →
  function bindNutDial() {
    const dial = document.querySelector('.nut-dial');
    if (!dial) return;
    dial.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      cancelAnimationFrame(nutRing.anim);
      nutRing.drag = { x: ev.clientX, y: ev.clientY, pos: nutRing.pos, id: ev.pointerId, moved: false };
    });
    dial.addEventListener('pointermove', (ev) => {
      const d = nutRing.drag;
      if (!d || ev.pointerId !== d.id) return;
      const dx = ev.clientX - d.x;
      if (!d.moved) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(ev.clientY - d.y)) return;
        d.moved = true;
        try { dial.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      const R = $('nut-ring').offsetWidth || 110;
      nutRing.pos = d.pos - dx / ((R * NUT_STEP_DEG * Math.PI) / 180);
      layoutNutRing();
    });
    const end = (ev) => {
      const d = nutRing.drag;
      if (!d || ev.pointerId !== d.id) return;
      nutRing.drag = null;
      if (!d.moved) return;
      // 回したあとの「押した」は取り消す
      nutRing.suppressClick = true;
      setTimeout(() => { nutRing.suppressClick = false; }, 400);
      const moved = nutRing.pos - d.pos;
      let target = Math.round(nutRing.pos);
      if (target === Math.round(d.pos) && Math.abs(moved) > 0.18) target = Math.round(d.pos) + Math.sign(moved);
      rotateNutsTo(target);
    };
    dial.addEventListener('pointerup', end);
    dial.addEventListener('pointercancel', end);
    dial.addEventListener('click', (ev) => {
      if (!nutRing.suppressClick) return;
      nutRing.suppressClick = false;
      ev.stopPropagation();
      ev.preventDefault();
    }, true);
    dial.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      rotateNutsTo(Math.round(nutRing.pos) + (ev.key === 'ArrowRight' ? 1 : -1));
    });
  }

  // ---------- v24：音（オンオフと音量。この端末に保存。v45：鳴き声はなくした） ----------

  function updateSoundNut() {
    const S = window.FGStage && window.FGStage.sound;
    const ico = $('home-sound-ico');
    if (!S || !ico) return;
    const st = S.get();
    const on = st.on && st.vol > 0;
    ico.innerHTML = on ? SOUND_ICON_ON : SOUND_ICON_OFF;
    $('home-sound-label').textContent = on ? '音' : '音オフ';
    $('home-btn-sound').setAttribute('aria-label', on ? '音（いまはオン）' : '音（いまはオフ）');
  }

  function openSoundPanel() {
    const S = window.FGStage && window.FGStage.sound;
    if (!S) return;
    const st = S.get();
    $('detail-title').textContent = '音';
    $('detail-body').innerHTML =
      '<div class="sound-panel">' +
        '<label class="sound-row"><span class="sound-name">曲と環境音</span><input type="checkbox" id="sound-on" class="sound-switch" role="switch"' + (st.on ? ' checked' : '') + ' /></label>' +
        '<label class="sound-row"><span class="sound-name">音量</span><input type="range" id="sound-vol" class="sound-vol" min="0" max="100" step="5" value="' + Math.round(st.vol * 100) + '" /><span id="sound-vol-text" class="mono sound-vol-text">' + Math.round(st.vol * 100) + '%</span></label>' +
        '<p class="dim-text-xs">曲と環境音は「素材の取り込み」で入れたものを、机の場面で小さく流します。</p>' +
      '</div>';
    $('sound-on').addEventListener('change', (e) => {
      S.set({ on: e.target.checked });
      updateSoundNut();
    });
    $('sound-vol').addEventListener('input', (e) => {
      const v = S.set({ vol: Number(e.target.value) / 100 });
      $('sound-vol-text').textContent = Math.round(v.vol * 100) + '%';
      updateSoundNut();
    });
    $('detail-modal').classList.remove('hidden');
  }

  // 同時進行のとき「この作業終わり」：どれを終えるか選ぶ（各ブロックを別々に終えられるのは今まで通り）
  function openFinishChooser() {
    const model = computeActiveModels();
    const running = model.runningBlocks;
    $('detail-title').textContent = '終わった作業を選ぶ';
    $('detail-body').innerHTML =
      '<div class="finish-chooser">' +
        running.map((b) => {
          const meta = MODE_META[b.mode] || MODE_META.focus;
          return (
            '<div class="finish-row">' +
              '<div>' +
                '<span class="mode-pill" style="background-color:' + meta.color + ';">' + escHtml(meta.label) + '</span> ' +
                '<span class="dim-text-xs mono">' + fmtMin(b.startMinutes) + '〜' + fmtMin(b.startMinutes + b.durationMinutes) + '</span>' +
                '<p class="finish-title">' + escHtml(b.title) + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-sm btn-primary" data-busy-lock data-complete-id="' + b.id + '">この作業終わり</button>' +
            '</div>'
          );
        }).join('') +
      '</div>';
    $('detail-body').querySelectorAll('button[data-complete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-complete-id'));
        const blk = state.blocks.find((x) => x.id === id);
        closeDetailModal();
        if (blk) doCompleteBlock(blk);
      });
    });
    $('detail-modal').classList.remove('hidden');
    renderBusyButtons();
  }

  // 今日の予定がすべて終わったか（おやすみ待ち、または残っているブロックがない）
  function homeAllDone() {
    const ds = state.dayState;
    if (ds && ds.awaitingSleep) return true;
    return !state.blocks.some((b) => b.status === 'scheduled' || b.status === 'active');
  }

  // おやすみ（v25：金色のどんぐりから。押し間違いに備えて確かめる）
  function confirmSleep() {
    const ds = state.dayState;
    const msg = (ds && ds.awaitingSleep) ? 'おやすみにしますか？（今日を終えます）' : 'まだ予定が残っています。今日を終えて、おやすみにしますか？';
    if (!window.confirm(msg)) return;
    doEndDay();
  }


  // ---------- v32：3D の机の場面（段階1 土台。中身は room3d.js・見た目は room.css） ----------
  // v34：ホームはいつも3D（2D のホームと設定の軽量モードはやめた）。3Dを読めなかったときは、
  // 机の場面の代わりに短い知らせと再読み込みボタンを出す（右上・右端のボタンはそのまま使える）。
  // ボタンは今までのボタンと同じ処理を呼ぶ（作業の開始・一時停止・終わり・おやすみは変えない）。
  const room = { failed: false, loader: null, starting: false, clockText: '' };

  // ---------- v45：縦に持っても、中身を90度回して横の部屋で描く（画面の上＝本体の右側。本人の決定） ----------
  // 指で触る端末で縦長のときだけ。ページ全体（body）を回す（room.css の html.fg-rot）。--rot-w・--rot-h は回した後の横と縦
  const rot = { on: false };

  // v45.2：iPhone のホーム画面から開いたとき、innerHeight が本体の高さより短く（上のステータスバーの分）なり、
  // 回した部屋の右に黒い帯が出た。画面いっぱい（100lvh）の高さも測って、大きい方を使う
  let rotProbe = null;
  function isStandalone() {
    return navigator.standalone === true || Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  function fullHeight() {
    if (!rotProbe) {
      rotProbe = document.createElement('div');
      rotProbe.setAttribute('aria-hidden', 'true');
      rotProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none;';
      document.documentElement.appendChild(rotProbe);
    }
    // v45.4.1：ホーム画面からのときは 100lvh を使わない（iOS 26 は 100lvh＝本体の高さ 874 なのに、下の 62pt は描かない）
    if (isStandalone()) return Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
    return Math.max(window.innerHeight || 0, rotProbe.offsetHeight || 0, document.documentElement.clientHeight || 0);
  }

  function applyRotation() {
    const coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const W = window.innerWidth;
    const H = fullHeight();
    // v45.4.1：v45.4 の「ホーム画面からなら本体の高さ（screen.height）で回す」はやめる。iOS 26 のホーム画面のアプリは、
    // 下（回すと右）の 62pt を描かない（WebKit の不具合。本人の「音と画面の状態」で内側 812・本体 874）。
    // 本体の高さで並べると、右端の丸いタイマーとボタンがその帯の下に隠れていた。描ける所（innerHeight）に収める
    // v47：予定の編集（時間割のドラッグ）だけは回さず、縦の画面で使う（本人の指示。縦長の時間割は縦のほうが使いやすい）
    const editing = Boolean(state && state.activeTab === 'timeline' && state.editMode);
    const on = coarse && H > W && !editing;
    const root = document.documentElement;
    root.style.setProperty('--rot-w', (on ? H : W) + 'px');
    root.style.setProperty('--rot-h', (on ? W : H) + 'px');
    if (on === rot.on) return;
    rot.on = on;
    root.classList.toggle('fg-rot', on);
    if (!on) closePortraitInput(false);
    // 部屋の大きさが変わった（room3d.js は描く所の大きさの変化を見て描き直す）。吹き出し・押し場所も置き直す
    setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
  }

  // 画面の上の指の位置（clientX・Y）を、回したページの中の位置に直す
  function fgLocal(x, y) {
    return rot.on ? { x: y, y: window.innerWidth - x } : { x: x, y: y };
  }
  window.fgLocal = fgLocal;

  // 回した画面で文字を打つと、キーボードが横の部屋と合わない。文字の欄に触ったら、回さない縦の欄で打つ（本人の決定）
  const PORTRAIT_TEXT = ['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number'];
  const pin = { src: null };

  function bindPortraitInput() {
    document.addEventListener('focusin', (e) => {
      const el = e.target;
      if (!rot.on || !el || !el.tagName || el.closest('#portrait-input')) return;
      const isText = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && PORTRAIT_TEXT.indexOf((el.getAttribute('type') || '').toLowerCase()) >= 0);
      if (!isText || el.readOnly || el.disabled) return;
      el.blur();
      openPortraitInput(el);
    });
  }

  function portraitLabel(el) {
    const lab = el.id ? document.querySelector('label[for="' + el.id + '"]') : el.closest('label');
    return el.getAttribute('aria-label') || (lab && lab.textContent.trim()) || el.getAttribute('placeholder') || '入力';
  }

  function openPortraitInput(src) {
    let box = $('portrait-input');
    if (!box) {
      box = document.createElement('div');
      box.id = 'portrait-input';
      box.className = 'portrait-input';
      box.innerHTML = '<div class="pi-card"><p class="pi-label"></p><p class="pi-hint">本体を縦に持って入力してください</p>' +
        '<div class="pi-slot"></div><div class="pi-row"><button type="button" class="btn btn-outline pi-cancel">やめる</button>' +
        '<button type="button" class="btn pi-ok">決定</button></div></div>';
      document.body.appendChild(box);
      box.querySelector('.pi-cancel').addEventListener('click', () => closePortraitInput(false));
      box.querySelector('.pi-ok').addEventListener('click', () => closePortraitInput(true));
    }
    pin.src = src;
    const multi = src.tagName === 'TEXTAREA';
    const field = document.createElement(multi ? 'textarea' : 'input');
    field.className = 'pi-field';
    if (!multi) {
      field.type = src.getAttribute('type') || 'text';
      field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); closePortraitInput(true); } });
    } else field.rows = 5;
    ['inputmode', 'maxlength', 'placeholder', 'autocomplete', 'min', 'max', 'step'].forEach((a) => { if (src.hasAttribute(a)) field.setAttribute(a, src.getAttribute(a)); });
    field.value = src.value;
    const slot = box.querySelector('.pi-slot');
    slot.innerHTML = '';
    slot.appendChild(field);
    box.querySelector('.pi-label').textContent = portraitLabel(src);
    // 回したページの中で、もう一度逆に回して、本体に対してまっすぐの縦の欄にする
    box.style.width = window.innerWidth + 'px';
    box.style.height = window.innerHeight + 'px';
    box.style.transform = 'translate(0, ' + window.innerWidth + 'px) rotate(-90deg)';
    box.classList.add('open');
    try { field.focus(); } catch (e) {}
  }

  function closePortraitInput(apply) {
    const box = $('portrait-input');
    if (!box || !box.classList.contains('open')) return;
    const src = pin.src;
    const field = box.querySelector('.pi-field');
    if (apply && src && field) {
      src.value = field.value;
      src.dispatchEvent(new Event('input', { bubbles: true }));
      src.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (field) field.blur();
    box.classList.remove('open');
    pin.src = null;
  }

  function roomOn() {
    return !room.failed;
  }

  function applyRoomMode() {
    document.body.classList.add('fg-room');
    $('room-fail').classList.toggle('hidden', !room.failed);
  }

  // room3d.js は <script type="module">。読むだけでは three.js を読まない（3Dを始めたときに読む）
  function loadRoomModule() {
    if (window.FGRoom) return Promise.resolve(window.FGRoom);
    if (room.loader) return room.loader;
    room.loader = new Promise((resolve, reject) => {
      const done = () => (window.FGRoom ? resolve(window.FGRoom) : reject(new Error('3Dの画面を読み込めませんでした')));
      window.addEventListener('fgroom-ready', done, { once: true });
      const s = document.createElement('script');
      s.type = 'module';
      s.src = './room3d.js?v=' + APP_BUILD.replace(/^v/, '');
      s.onerror = () => reject(new Error('3Dの画面を読み込めませんでした'));
      document.head.appendChild(s);
      setTimeout(() => reject(new Error('3Dの画面の読み込みに時間がかかりすぎました')), 20000);
    }).catch((err) => {
      room.loader = null;
      throw err;
    });
    return room.loader;
  }

  // 3Dを始められなかったら、机の場面の代わりに知らせと再読み込みボタン（真っ白にしない）
  function roomFail(err) {
    room.failed = true;
    // 細かい理由はコンソールへ（画面には短い言い方だけ）
    if (err) console.warn('[room]', err);
    $('room-fail-detail').textContent = 'アプリの更新が途中か、この端末で3Dが使えないのかもしれません。予定や作業のボタンはこのまま使えます。';
    applyRoomMode();
    renderAll();
  }

  window.FGRoomOnError = (msg) => showToast(msg, { isError: true });

  // v33：机の場面のできごと（start 作業開始／done 完了／error 通信エラー）。3Dでないときは何もしない
  // v36：集中中以外にキャラ（机の場面）をタップしたら一言。集中中はちらっと見るだけ（room3d.js が fgroom-tap を出す）
  window.addEventListener('fgroom-tap', (e) => {
    const ph = e.detail && e.detail.phase;
    // v37：眠っているとき（おやすみ中・おはようの前）もしゃべらない
    if (ph === 'work' || ph === 'other' || ph === 'sleep' || ph === 'before' || roomPreview.key) return;
    feelFor('tap', {});
    speak('tap', {});
  });

  function updateAutoQuiet(model, running) {
    const S = window.FGStage;
    if (!S || !S.setQuiet) return;
    // v51：本人「大学とか場所関係なく音なるようにして」。授業中・大学にいるあいだも止めない。
    // 鳴らさないのはスマホの消音モードだけ（roomsound.js が navigator.audioSession を ambient にしてあるので、消音モードに従う）
    S.setQuiet('class', false);
    S.setQuiet('place', false);
    updateRoomSound();
  }

  // v49：開始の儀式。同じ種類の作業を同じ時刻（時）に始めるときは、いつも同じ儀式（習慣の手がかり。motion3d.js の PSY.rituals）
  function startRitual(ids) {
    const P = window.FGRoom && window.FGRoom.PSY;
    const b = state.blocks.find((x) => x.id === ids[0]);
    if (!P || !P.rituals || !b) return {};
    const K = window.FGKind ? window.FGKind.of(b) : null;
    const key = (K ? K.kind : 'x') + '|' + Math.floor((b.startMinutes || 0) / 60);
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return { ritual: P.rituals[h % P.rituals.length] };
  }

  function roomEvent(name, opt) {
    // v36：ホログラムが出る（start）・消える（done）ときの柔らかいチャイム
    if ((name === 'start' || name === 'done') && window.FGSound) window.FGSound.chime(name);
    if (!roomOn() || !window.FGRoom || !window.FGRoom.event) return;
    window.FGRoom.event(name, opt);
  }

  function roomSetVisible() {
    const on = (state.activeTab === 'now' || state.activeTab === 'timeline') && roomOn() && document.body.classList.contains('home-live');
    if (!on) {
      if (window.FGRoom) window.FGRoom.setVisible(false);
      return;
    }
    if (room.starting) return;
    room.starting = true;
    loadRoomModule()
      .then((R) => R.start($('room-3d')).then(() => R))
      .then((R) => {
        room.starting = false;
        R.setVisible((state.activeTab === 'now' || state.activeTab === 'timeline') && roomOn());
      })
      .catch((err) => {
        room.starting = false;
        roomFail(err);
      });
  }

  // 左上の日付と時刻（ふつうの表示。端末の時刻）
  // v51：日付と時刻（とお知らせ）は、机でもベッドでも画面の左上に固定する（本人「設定とか気持ちとかのボタンと同じような、
  //   場所に関係なく全て左上に」）。見た目（ホロの文字と真鍮のふち）はそのまま。v45〜v50 の「3D の額の中へ貼る」はやめた
  function bindRoomInfo() {
    const box = $('room-info');
    if (!box) return;
    box.classList.add('pinned');
    box.classList.remove('off');
    const setBottom = () => document.documentElement.style.setProperty('--info-bottom', Math.round(box.offsetTop + box.offsetHeight) + 'px');
    setBottom();
    if (typeof ResizeObserver === 'function') new ResizeObserver(setBottom).observe(box);
  }

  function updateRoomClock() {
    if (!document.body.classList.contains('fg-room')) return;
    const d = new Date();
    const text = (d.getMonth() + 1) + '月' + d.getDate() + '日（' + '日月火水木金土'[d.getDay()] + '）|' + d.getHours() + ':' + pad2(d.getMinutes());
    if (text === room.clockText) return;
    room.clockText = text;
    const [date, time] = text.split('|');
    $('room-date').textContent = date;
    $('room-time').textContent = time;
  }

  function updateRoomSound() {
    const S = window.FGStage && window.FGStage.sound;
    if (!S || !$('room-sound')) return;
    const on = S.get().on;
    $('room-sound-ico').innerHTML = on ? SOUND_ICON_ON : SOUND_ICON_OFF;
    // v45.4.1：音量0のときはボタンに理由を出す（v51：授業中・大学で止めるのはやめた）
    const why = S.get().vol <= 0 ? '音量0' : '';
    $('room-sound-label').textContent = !on ? '音オフ' : why ? '音（' + why + '）' : '音オン';
    $('room-sound').setAttribute('aria-label', on ? '音（いまはオン。押すとオフ）' : '音（いまはオフ。押すとオン）');
    $('room-sound').setAttribute('aria-pressed', String(on));
  }

  // v46：気持ち・覚えていること（mood.js・memory.js）に渡す今の様子
  function moodCtx(phase, running, model) {
    return { phase: phase, running: running, next: model.nextBlock ? Object.assign({}, model.nextBlock, { startMs: blockStartMs(state.date, model.nextBlock.startMinutes) }) : null, nowMs: model.nowMs, departures: state.departures, weather: window.FGRoom && window.FGRoom.weather ? window.FGRoom.weather() : null, date: state.date };
  }

  // renderHome の最後に呼ぶ：右上のボタンと机のホログラムのタイマー
  function renderRoom(model, running, paused, mainLabel, mainIcon, beforeStart) {
    if (!roomOn()) return;
    roomSetVisible();
    updateRoomClock();
    updateRoomSound();
    // 右上：作業中（と一時停止中）は「一時停止」。おはよう・この作業終わり・おやすみは金色のどんぐりと同じ
    const showPause = Boolean(model.isToday && (running.length > 0 || paused));
    $('room-btn-pause').classList.toggle('hidden', !showPause);
    $('room-pause-label').textContent = $('home-pause-label').textContent;
    $('room-btn-pause').setAttribute('aria-label', $('home-btn-pause').getAttribute('aria-label') || '一時停止');
    $('room-pause-ico').innerHTML = $('home-pause-ico').innerHTML;
    $('room-btn-main').classList.toggle('hidden', !homeMainAction);
    if (homeMainAction) {
      $('room-main-label').textContent = mainLabel;
      $('room-btn-main').setAttribute('aria-label', mainLabel);
      $('room-main-ico').innerHTML = mainIcon;
    }
    setNutBadge('room-btn-lab', labPendingCount() > 0);
    applyHomeButtonsDisabled();
    // 机の場面へ：いまの状態（work 作業中／free 空き時間／before 始まる前／sleep おやすみ中／other 今日以外）
    // v37：bedtime 寝る前（作業がなく、22時（v38。v37 は23時）を過ぎたか今日の作業が全部済んだ。ベッドで本を読む。右上は「おやすみ」）。
    //       before と sleep と bedtime はベッドの場面（作業中＝active のブロックがあるあいだは移らない）
    const ds = state.dayState;
    let phase = 'free';
    if (!model.isToday) phase = 'other';
    else if (ds && ds.dayEnded) phase = 'sleep';
    else if (beforeStart) phase = autoMorningOn() ? 'free' : 'before';   // v59：朝、携帯を操作していたら起きている
    else if (running.length > 0) phase = 'work';
    else if (isBedtime(model)) phase = 'bedtime';
    const d = { phase: phase, paused: paused };
    // v46 段階2：気持ちに今の様子を渡す（30秒ごと。mood.js）と、生活のブロックの動き（kind.js の種類から）
    if (window.FGMood) {
      if (model.isToday) window.FGMood.tick(moodCtx(phase, running, model));
      if (phase === 'work') { const life = window.FGMood.lifePose(running); if (life) d.life = life; }
      // v49：作業の重さ（認知負荷。kind.js の load）。重いほど目が合う間隔を広げる（motion3d.js）
      if (phase === 'work' && window.FGKind && running[0]) { const K = window.FGKind.of(running[0]); if (K) d.load = K.load; }
    }
    // v58：学習の種類（kind.js）。種類ごとの動きと小物（motion3d.js の STUDY_KIND。予習などは前のまま）
    if (phase === 'work' && window.FGKind && running[0]) { const K = window.FGKind.of(running[0]); if (K && K.group === 'study') d.study = K.kind; }
    if (window.FGMemory && model.isToday) window.FGMemory.tick(moodCtx(phase, running, model));   // v46 段階3
    if (window.FGFinish && model.isToday) window.FGFinish.tick(moodCtx(phase, running, model));   // v46 段階4
    // v37：着替え（普段着はその日の1着。寝間着はベッドへ行った晩に1着使う。朝は前の晩の寝間着のまま）
    const W = window.FGWardrobe;
    if (W) {
      d.outfitDay = W.dayOutfit(state.date);
      if (phase === 'bedtime' || phase === 'sleep') d.outfitNight = W.nightOutfit(state.date, true);
      else if (phase === 'before') d.outfitNight = W.morningOutfit(state.date);
      else d.outfitNight = W.nightOutfit(state.date, false);
    }
    // v33：空き時間の長さ（次の予定まで。10分以下なら短い動きだけ）
    if (phase === 'free' && model.nextBlock) d.freeMin = Math.max(0, (blockStartMs(state.date, model.nextBlock.startMinutes) - model.nowMs) / 60000);
    // v33：作業が始まった・終わったときの動き（開いた直後と、ほかの日を見ているときは出さない）
    const runIds = model.isToday ? running.map((b) => b.id) : null;
    if (runIds && room.prevRunIds && room.prevDate === state.date) {
      const ended = room.prevRunIds.filter((id) => { const b = state.blocks.find((x) => x.id === id); return runIds.indexOf(id) < 0 && b && b.status === 'done' && !unconfirmedKind(b); });
      const started = runIds.filter((id) => room.prevRunIds.indexOf(id) < 0);
      if (ended.length) {
        // v47 段階E：喜び方の大きさは、終えた作業の長さで（短い＝うなずき・ふつう・長い＝伸びてからガッツポーズ）
        const mins = Math.max.apply(null, ended.map((id) => (state.blocks.find((b) => b.id === id) || {}).durationMinutes || 0));
        const P = window.FGRoom && window.FGRoom.PSY;
        const cut = P ? P.doneMin : [15, 45];
        roomEvent('done', { size: mins >= cut[1] ? 'big' : mins >= cut[0] ? 'mid' : 'small' });
        if (started.length) setTimeout(() => roomEvent('start', startRitual(started)), 4000);
      } else if (started.length) {
        roomEvent('start', startRitual(started));
      }
    }
    room.prevRunIds = runIds;
    room.prevDate = state.date;
    if (phase === 'work') {
      const b = running[0];
      d.title = b.title;
      d.taskKey = state.date + ':' + b.id;   // v33：PC か書く作業かを作業ごとにランダムで決める札
      d.endMs = model.nowMs + remainingSecForBlock(b, model.nowMs) * 1000;
      d.totalSec = Math.max(60, (Number(b.durationMinutes) || 0) * 60);
      // v37：同時に動いている作業ごとに机のタイマー装置を1台ずつ（残り時間・名前・長押しで終わる作業）
      d.blocks = running.map((x) => ({
        id: x.id,
        title: x.title,
        endMs: model.nowMs + remainingSecForBlock(x, model.nowMs) * 1000,
        totalSec: Math.max(60, (Number(x.durationMinutes) || 0) * 60)
      }));
    }
    renderRoomCards(phase === 'work' && !roomPreview.key ? running : [], model, paused);
    room.last = d;
    if (window.FGRoom) window.FGRoom.update(d);
    else loadRoomModule().then((R) => R.update(room.last)).catch(() => {});
  }

  // ---------- v45.2：右上の丸いタイマー（Chill with you のように。机のホログラムのタイマー装置はやめた。本人の決定） ----------
  // ・いま動いている作業の残り時間と光の輪。同時に2つ以上動いているときは「1/2」を出し、ふつうのタップで次の作業へ切り替える
  // ・長押し（LONG_PRESS_MS）で、いま出している作業だけ終わり（v37 からの決まりのまま）。1つだけのときのふつうのタップは「長押しで終わり」と出すだけ
  const LONG_PRESS_MS = 900;
  const cards = { ids: '', timer: 0, press: null, list: [], idx: 0, paused: false };
  const DIAL_R = 46;
  const DIAL_LEN = 2 * Math.PI * DIAL_R;

  function renderRoomCards(running, model, paused) {
    const box = $('room-cards');
    if (!box) return;
    cards.list = running.slice();
    cards.paused = Boolean(paused);
    const ids = running.map((b) => b.id + ':' + b.title).join('|');
    if (ids !== cards.ids) {
      cards.ids = ids;
      cancelCardPress();
      box.innerHTML = running.length ? (
        '<button type="button" class="room-holo room-dial" id="room-dial">' +
          '<svg class="room-dial-svg" viewBox="0 0 100 100" aria-hidden="true">' +
            '<circle class="room-dial-track" cx="50" cy="50" r="' + DIAL_R + '"></circle>' +
            '<circle class="room-dial-bar" id="room-dial-bar" cx="50" cy="50" r="' + DIAL_R + '" stroke-dasharray="' + DIAL_LEN.toFixed(2) + '"></circle>' +
          '</svg>' +
          '<span class="room-dial-body">' +
            '<span class="room-dial-count mono" id="room-dial-count"></span>' +
            '<span class="room-dial-title" id="room-dial-title"></span>' +
            '<span class="room-dial-time mono" id="room-dial-time"></span>' +
            '<span class="room-dial-state" id="room-dial-state"></span>' +
          '</span>' +
          '<span class="room-holo-ring" aria-hidden="true"></span>' +
        '</button>'
      ) : '';
      const el = $('room-dial');
      if (el) bindCardPress(el);
    }
    if (cards.idx >= cards.list.length) cards.idx = 0;
    document.documentElement.classList.toggle('fg-dial-on', running.length > 0);
    tickRoomDial();
    clearInterval(cards.timer);
    cards.timer = running.length ? setInterval(tickRoomDial, 1000) : 0;
  }

  function fmtDial(sec) {
    const over = sec < 0;
    let s = Math.abs(Math.round(sec));
    const h = Math.floor(s / 3600);
    s -= h * 3600;
    const m = Math.floor(s / 60);
    const p2 = (n) => (n < 10 ? '0' : '') + n;
    return (over ? '+' : '') + (h > 0 ? h + ':' + p2(m) : p2(m)) + ':' + p2(s % 60);
  }

  // 1秒ごと：残り時間と輪を書き直す（いま出している作業）
  function tickRoomDial() {
    const el = $('room-dial');
    const b = cards.list[cards.idx];
    if (!el || !b) return;
    el.setAttribute('data-card-id', String(b.id));
    const rem = remainingSecForBlock(b, Date.now());
    const total = Math.max(60, (Number(b.durationMinutes) || 0) * 60);
    const frac = rem < 0 ? 1 : Math.max(0, Math.min(1, rem / total));
    $('room-dial-bar').style.strokeDashoffset = (DIAL_LEN * (1 - frac)).toFixed(2);
    el.classList.toggle('over', rem < 0);
    const n = cards.list.length;
    $('room-dial-count').textContent = n > 1 ? (cards.idx + 1) + '/' + n : '';
    $('room-dial-title').textContent = b.title || '';
    $('room-dial-time').textContent = fmtDial(rem);
    $('room-dial-time').classList.toggle('long', fmtDial(rem).length > 6);
    $('room-dial-time').classList.toggle('xlong', fmtDial(rem).length > 8);   // v52：長い表示も輪の中に収める
    $('room-dial-state').textContent = cards.paused ? '一時停止中' : '';
    el.setAttribute('aria-label', (b.title || 'この作業') + '（残り ' + fmtDial(rem) + '・〜' + fmtMin(b.startMinutes + b.durationMinutes) + '。長押しでこの作業を終わる' + (n > 1 ? '・タップで次の作業' : '') + '）');
  }

  function bindCardPress(el) {
    const idNow = () => Number(el.getAttribute('data-card-id'));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button > 0) return;
      e.preventDefault();
      cancelCardPress();
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      const t0 = performance.now();
      const id = idNow();
      el.classList.add('pressing');
      cards.press = { el: el, id: id, raf: 0, done: false };
      const step = () => {
        const pr = cards.press;
        if (!pr || pr.el !== el) return;
        const p = Math.min(1, (performance.now() - t0) / LONG_PRESS_MS);
        el.style.setProperty('--p', p.toFixed(3));
        if (p >= 1) {
          pr.done = true;
          finishByCard(el, id);
          return;
        }
        pr.raf = requestAnimationFrame(step);
      };
      cards.press.raf = requestAnimationFrame(step);
    });
    const release = (e) => {
      const pr = cards.press;
      if (!pr || pr.el !== el) return;
      const short = !pr.done;
      cancelCardPress();
      if (!short || e.type !== 'pointerup') return;
      if (cards.list.length > 1) {   // 2つ以上：次の作業を出す
        cards.idx = (cards.idx + 1) % cards.list.length;
        tickRoomDial();
        return;
      }
      showToast('長押しすると「' + ((state.blocks.find((b) => b.id === pr.id) || {}).title || 'この作業') + '」を終わります');
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  function cancelCardPress() {
    const pr = cards.press;
    if (!pr) return;
    cancelAnimationFrame(pr.raf);
    pr.el.classList.remove('pressing');
    if (!pr.done) pr.el.style.setProperty('--p', '0');
    cards.press = null;
  }

  function finishByCard(el, id) {
    cards.press = null;
    el.classList.remove('pressing');
    const blk = state.blocks.find((b) => b.id === id);
    if (!blk || blk.status === 'done') return;
    if (state.busy) {   // v44：ほかの記録の途中。輪を戻して、もう一度押してもらう
      el.style.setProperty('--p', '0');
      showToast('いま記録しています。少ししてからもう一度長押ししてください');
      return;
    }
    el.classList.add('ending');
    if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
    doCompleteBlock(blk);
  }

  // v59：自動おはよう。朝（AUTO_MORNING_MIN 以降）に画面が表示に戻った・触ったら、寝間着とベッドから普段着と机へ移る。
  // v60：1日の開始（startDay。予定の組み直し・最初の予定の開始・引き戻し）まで自動で行う（本人「開始まで自動で」）。手動の「おはよう」もそのまま使える
  // 夜中（0:00〜5:59）と夜（22:00〜）の操作は数えない
  function autoMorningHours() {
    const m = minutesOfDayNow();
    return m >= AUTO_MORNING_MIN && m < BEDTIME_MIN;
  }

  let autoMorningDate = null;   // 起きた日（同じ日に開き直しても起きたまま）
  try { autoMorningDate = localStorage.getItem(AUTO_MORNING_KEY); } catch (e) {}

  function autoMorningOn() {
    return autoMorningHours() && autoMorningDate === state.date && state.date === todayStr();
  }

  function noteUserActive() {
    if (!autoMorningHours() || document.visibilityState !== 'visible') return;
    autoStart.activeAt = Date.now();
    const first = autoMorningDate !== todayStr();
    if (first) {
      autoMorningDate = todayStr();
      try { localStorage.setItem(AUTO_MORNING_KEY, autoMorningDate); } catch (e) {}
    }
    // 押している途中でボタンを描き直さないよう、少し待ってから
    setTimeout(() => {
      if (first && state.sessionToken && state.dayState) renderAll();
      autoStartDay();
    }, 600);
  }

  // v60：操作があってから AUTO_START.recentMs のあいだだけ、まだ始まっていない今日を始める（操作のあと・予定を読み込んだあとに呼ぶ）。
  // 予定がまだ入っていない日は始めない（homeIsBeforeStart）。失敗したら retryMs あけてからやり直す
  const AUTO_START = { recentMs: 10 * 60000, retryMs: 2 * 60000 };
  const autoStart = { activeAt: 0, triedAt: 0 };
  function autoStartDay() {
    const now = Date.now();
    if (!state.sessionToken || state.busy || state.loading || state.drag || !autoMorningOn()) return;
    if (now - autoStart.activeAt > AUTO_START.recentMs || now - autoStart.triedAt < AUTO_START.retryMs) return;
    if (!homeIsBeforeStart(computeActiveModels())) return;
    autoStart.triedAt = now;
    doStartDay();
  }

  // v37：寝る前（ベッドへ移る）：今日の1日が始まっていて終わっていない・作業中のブロック（active）がない・
  // 22時（BEDTIME_MIN）を過ぎたか、今日の作業が全部済んだ（右上が「おやすみ」になるのと同じ決まり）
  function isBedtime(model) {
    const ds = state.dayState;
    if (!model.isToday || !ds || !ds.dayStarted || ds.dayEnded) return false;
    if (model.runningBlocks.length > 0) return false;
    if (state.blocks.some((b) => b.status === 'active')) return false;
    return model.nowMin >= BEDTIME_MIN || homeAllDone();
  }

  function toggleRoomSound() {
    const S = window.FGStage && window.FGStage.sound;
    if (!S) return;
    S.set({ on: !S.get().on });
    updateRoomSound();
    updateSoundNut();
    if (window.FGSound) window.FGSound.refresh();
  }

  // 設定の「画面」：キャラ（.vrm）の取り込み・状態の確認
  function fmtBytes(n) {
    return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  }

  // ---------- v37：設定の「着替え」（手で選んだ服はその日だけ。服の .vrm の取り込み） ----------
  const wardrobeUi = { target: null, busy: false };

  // v40：服の欄の名前（「服01 工房のベスト（服01_工房のベスト.vrm）」）
  function outfitTitle(W, id) {
    return W.label(id) + ' ' + (W.NAME ? W.NAME[id] : '') + '（' + W.fileName(id) + '）';
  }

  // v40：端末の保存場所（分かる端末だけ）
  function refreshWardrobeStorage() {
    const el = $('wardrobe-storage');
    if (!el) return;
    if (!navigator.storage || !navigator.storage.estimate) { el.classList.add('hidden'); return; }
    navigator.storage.estimate().then((e) => {
      const used = e.usage || 0;
      const quota = e.quota || 0;
      if (!quota) { el.classList.add('hidden'); return; }
      el.textContent = 'この端末の保存場所：使っている量 ' + fmtBytes(used) + '・空き およそ ' + fmtBytes(Math.max(0, quota - used));
      el.classList.remove('hidden');
    }).catch(() => el.classList.add('hidden'));
  }

  // v40：取り込みの結果（まとめて取り込み・1着ずつ取り込みのあと、設定を開いているあいだ残す）
  function showWardrobeResult(ok, bad) {
    const el = $('wardrobe-bulk');
    if (!el) return;
    let html = '';
    if (ok.length) html += '<div>取り込めた：' + ok.length + '着<ul>' + ok.map((t) => '<li>' + escHtml(t) + '</li>').join('') + '</ul></div>';
    if (bad.length) html += '<div class="bad">入らなかったファイル：' + bad.length + '個<ul>' + bad.map((b) => '<li>' + escHtml(b.name) + '：' + escHtml(b.why) + '</li>').join('') + '</ul></div>';
    el.innerHTML = html;
    el.classList.toggle('hidden', !html);
  }

  function refreshWardrobe() {
    const W = window.FGWardrobe;
    if (!W || !$('wardrobe-list')) return;
    const date = state.date || todayStr();
    const man = W.manual(date);
    const autoDay = W.autoDay(date);
    const autoNight = W.autoNight(date);
    const opts = (ids, auto, cur) => '<option value="">自動（' + escHtml(W.label(auto)) + '）</option>' +
      ids.map((id) => '<option value="' + id + '"' + (cur === id ? ' selected' : '') + '>' + escHtml(W.label(id)) + '</option>').join('');
    $('wardrobe-day').innerHTML = opts(W.DAY, autoDay, man.day || '');
    $('wardrobe-night').innerHTML = opts(W.NIGHT, autoNight, man.night || '');
    $('wardrobe-now').textContent = '今日の服：' + W.label(W.dayOutfit(date)) + (man.day ? '（手で選んだ）' : '') + '・今夜の寝間着：' + W.label(W.nightOutfit(date, false)) + (man.night ? '（手で選んだ）' : '');
    refreshWardrobeStorage();
    loadRoomModule()
      .then((R) => Promise.all([R.outfitInfo(), R]))
      .then(([list, R]) => {
        const n = list.filter((o) => o.has).length;
        $('wardrobe-count').textContent = '取り込み済み ' + n + '/' + list.length + '着';
        // v40：その日の服が読めず、もとのキャラで出しているとき
        let st = null;
        try { st = R.outfitStatus ? R.outfitStatus() : null; } catch (e) { st = null; }
        const err = $('wardrobe-error');
        if (st && st.failedId) {
          err.textContent = W.label(st.failedId) + 'を読み込めませんでした。取り込み直してください';
          err.classList.remove('hidden');
        } else {
          err.textContent = '';
          err.classList.add('hidden');
        }
        $('wardrobe-list').innerHTML = list.map((o) => {
          const wrong = o.has && W.idFromFileName(o.name) !== o.id;
          return '<div class="wardrobe-row">' +
            '<span class="wardrobe-text">' +
              '<span class="wardrobe-name">' + escHtml(outfitTitle(W, o.id)) + '</span>' +
              '<span class="wardrobe-state dim-text-xs' + (wrong ? ' warn' : '') + '">' +
                (o.has ? '取り込み済み：' + escHtml(o.name || '名前なし') + '（' + fmtBytes(o.size || 0) + '）' + (wrong ? '　※この欄のファイル名ではありません' : '') : 'まだ入っていません') +
              '</span>' +
            '</span>' +
            '<button type="button" class="btn btn-xs btn-outline" data-outfit-import="' + o.id + '">取り込む</button>' +
            (o.has ? '<button type="button" class="btn btn-xs btn-outline" data-outfit-remove="' + o.id + '">外す</button>' : '') +
          '</div>';
        }).join('');
        $('wardrobe-list').querySelectorAll('[data-outfit-import]').forEach((b) => b.addEventListener('click', () => {
          if (wardrobeUi.busy) return;
          wardrobeUi.target = b.getAttribute('data-outfit-import');
          $('wardrobe-file').click();
        }));
        $('wardrobe-list').querySelectorAll('[data-outfit-remove]').forEach((b) => b.addEventListener('click', () => {
          if (wardrobeUi.busy) return;
          const id = b.getAttribute('data-outfit-remove');
          if (!window.confirm(W.label(id) + ' の .vrm をこの端末から消しますか？')) return;
          loadRoomModule().then((R) => R.removeOutfit(id)).then(() => { showToast(W.label(id) + ' を外しました'); refreshWardrobe(); })
            .catch((err) => showToast(err.message || String(err), { isError: true }));
        }));
      })
      .catch((err) => { $('wardrobe-list').textContent = err.message || String(err); });
  }

  // v40：まとめて取り込み。ファイル名の頭で入れる場所を決め、1つずつ取り込む（同時に読まない）
  async function importWardrobeFiles(files) {
    const W = window.FGWardrobe;
    if (!W || !files.length || wardrobeUi.busy) return;
    const bad = [];
    const byId = {};
    files.forEach((f) => {
      const name = f.name || '名前なし';
      if (!/\.vrm$/i.test(name)) { bad.push({ name: name, why: '.vrm のファイルではありません' }); return; }
      const id = W.idFromFileName(name);
      if (!id) { bad.push({ name: name, why: 'ファイル名の頭が「服01_〜服07_」「寝01_〜寝03_」ではないので、入れる場所が決まりません' }); return; }
      (byId[id] = byId[id] || []).push(f);
    });
    const plan = [];
    Object.keys(byId).forEach((id) => {
      if (byId[id].length > 1) {
        byId[id].forEach((f) => bad.push({ name: f.name, why: W.label(id) + ' に入るファイルが ' + byId[id].length + '個あるので、どれも入れませんでした（1つだけ選んでください）' }));
      } else {
        plan.push({ id: id, file: byId[id][0] });
      }
    });
    const order = W.DAY.concat(W.NIGHT);
    plan.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    let R;
    try {
      R = await loadRoomModule();
    } catch (err) {
      showToast(err.message || String(err), { isError: true });
      return;
    }
    const info = await R.outfitInfo().catch(() => []);
    const has = new Set(info.filter((o) => o.has).map((o) => o.id));
    const over = plan.filter((p) => has.has(p.id));
    let todo = plan;
    if (over.length) {
      const ok = window.confirm('すでに入っている ' + over.length + '着（' + over.map((p) => W.label(p.id)).join('・') + '）を新しいファイルで置き換えます。\n\n［OK］置き換える\n［キャンセル］入っている服はそのまま（空いている場所にだけ入れます）');
      if (!ok) {
        todo = plan.filter((p) => !has.has(p.id));
        over.forEach((p) => bad.push({ name: p.file.name, why: W.label(p.id) + ' はもう入っているので、置き換えませんでした' }));
      }
    }
    const done = [];
    wardrobeUi.busy = true;
    $('btn-wardrobe-bulk').disabled = true;
    const box = $('wardrobe-bulk');
    try {
      for (let i = 0; i < todo.length; i++) {
        const p = todo[i];
        box.textContent = '取り込み中 ' + (i + 1) + '/' + todo.length + '：' + p.file.name + '（' + fmtBytes(p.file.size) + '）';
        box.classList.remove('hidden');
        try {
          await R.importOutfit(p.id, p.file, { sync: false });
          done.push(W.label(p.id) + '：' + p.file.name);
        } catch (err) {
          bad.push({ name: p.file.name, why: (err && err.message) || String(err) });
        }
        await new Promise((r) => setTimeout(r, 30));   // 1つ終わるごとに、片づけの時間をとる
      }
    } finally {
      wardrobeUi.busy = false;
      $('btn-wardrobe-bulk').disabled = false;
    }
    if (done.length && R.syncOutfitNow) await R.syncOutfitNow().catch(() => {});
    showWardrobeResult(done, bad);
    showToast('取り込み：' + done.length + '着' + (bad.length ? '・入らなかったファイル ' + bad.length + '個' : ''), { isError: bad.length > 0 });
    refreshWardrobe();
  }

  function bindWardrobe() {
    const W = () => window.FGWardrobe;
    $('wardrobe-day').addEventListener('change', (e) => {
      if (!W()) return;
      W().setManual(state.date || todayStr(), 'day', e.target.value || null);
      refreshWardrobe();
      renderAll();
    });
    $('wardrobe-night').addEventListener('change', (e) => {
      if (!W()) return;
      W().setManual(state.date || todayStr(), 'night', e.target.value || null);
      refreshWardrobe();
      renderAll();
    });
    $('wardrobe-file').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      const id = wardrobeUi.target;
      if (!file || !id || wardrobeUi.busy) return;
      wardrobeUi.busy = true;
      showToast(W().label(id) + ' を取り込み中…（' + fmtBytes(file.size) + '）');
      loadRoomModule()
        .then((R) => R.importOutfit(id, file))
        .then(() => { showToast(W().label(id) + ' を取り込みました'); showWardrobeResult([W().label(id) + '：' + file.name], []); })
        .catch((err) => {
          const why = (err && err.message) || String(err);
          showToast(W().label(id) + ' に「' + file.name + '」を取り込めませんでした：' + why, { isError: true });
          showWardrobeResult([], [{ name: file.name, why: why }]);
        })
        .then(() => { wardrobeUi.busy = false; refreshWardrobe(); });
    });
    // v40：まとめて取り込み
    $('btn-wardrobe-bulk').addEventListener('click', () => { if (!wardrobeUi.busy) $('wardrobe-files').click(); });
    $('wardrobe-files').addEventListener('change', (e) => {
      const files = Array.prototype.slice.call(e.target.files || []);
      e.target.value = '';
      importWardrobeFiles(files);
    });
    // v40：その日の服が読めなかったら、設定の「着替え」を書き直す
    window.addEventListener('fgroom-outfit', () => refreshWardrobe());
  }

  // v36：設定の音量と、いま鳴らさない理由
  function refreshRoomSoundSettings() {
    const S = window.FGStage && window.FGStage.sound;
    if (!S || !$('room-vol')) return;
    const st = S.get();
    $('room-vol').value = String(Math.round(st.vol * 100));
    $('room-vol-text').textContent = Math.round(st.vol * 100) + '%';
    const KS = window.FGSound && window.FGSound.kinds ? window.FGSound.kinds() : {};
    document.querySelectorAll('#room-sound-kinds input').forEach((el) => { el.checked = KS[el.dataset.kind] !== false; });   // v52
    const names = { photo: '写真の画面' };
    const q = (window.FGStage.quietReasons ? window.FGStage.quietReasons() : []).map((r) => names[r] || r);
    const base = '曲は「素材の取り込み」で入れたものを小さく流します。場所や授業に関係なく鳴らします。スマホの消音モードのあいだは鳴りません（イヤホンのときと消音モードを切ったときは鳴ります）。';
    $('room-sound-status').textContent = !st.on ? base + '（いまは音オフ）' : q.length ? base + '（いまは鳴らさない：' + q.join('・') + '）' : base;
  }

  function refreshRoomSettings() {
    loadRoomModule()
      .then((R) => R.vrmInfo())
      .then((info) => {
        $('room-vrm-status').textContent = info ? '取り込み済み：' + info.name + '（' + fmtBytes(info.size) + '）' : '取り込んでいません（仮の形で表示）';
        $('btn-room-vrm-remove').classList.toggle('hidden', !info);
      })
      .catch((err) => { $('room-vrm-status').textContent = err.message || String(err); });
    // v43：段階5の形（.glb）
    loadRoomModule()
      .then((R) => (R.modelInfo ? R.modelInfo() : null))
      .then((m) => {
        if (!m) return;
        const LABEL = { dragon: 'ドラゴン', cushion: 'クッション', goggles: 'ゴーグル', chair: '椅子', blanket_n1: '毛布（寝01）', blanket_n2: '毛布（寝02）', blanket_n3: '毛布（寝03）' };
        const used = m.used.map((n) => LABEL[n] || n);
        const kept = m.names.length - m.used.length;
        $('room-glb-status').textContent = m.names.length
          ? '取り込み済み：' + (used.length ? used.join('・') + 'を入れ替え中' : '入れ替える形はまだありません') + (kept > 0 ? '（ほか' + kept + '個は保存のみ）' : '')
          : '取り込んでいません（仮の形で表示）';
        $('btn-room-glb-remove').classList.toggle('hidden', !m.names.length);
      })
      .catch((err) => { $('room-glb-status').textContent = err.message || String(err); });
  }

  // v45.4：音と画面の状態（本人がスクショで送れるように）。秘密の値は出さない
  function showRoomDiag(head) {
    const out = $('room-diag');
    if (!out) return;
    const lines = [];
    if (head) lines.push(head);
    lines.push('画面 ' + APP_BUILD);
    lines.push(updateDiagText());   // v56：版の確かめと切り替えにかかった時間（学校の Wi-Fi で遅い件）
    const st = window.FGSound && window.FGSound.state ? window.FGSound.state() : null;
    if (st) {
      lines.push('音：設定 ' + (st.settings.on ? 'オン' : 'オフ') + '・音量 ' + Math.round(st.settings.vol * 100) + '%・使える ' + (st.unlocked ? 'はい' : 'まだ') + '・鳴らしてよい ' + (st.allowed ? 'はい' : 'いいえ'));
      lines.push('止める理由：' + (st.quiet.length ? st.quiet.join('・') : 'なし') + '・机の場面 ' + (st.wantBgm ? 'はい' : 'いいえ') + '・見えている ' + st.vis);
      const loc = state.locationState;
      lines.push('いまの場所：' + ((loc && (loc.current_place_label || loc.current_place)) || '不明') + '（' + (loc && loc.current_place_updated_at ? fmtDateTime(loc.current_place_updated_at) + ' に記録' : '記録の時刻なし') + '）');
      lines.push('Web Audio：' + (st.ctx || 'なし') + '・扱い ' + (st.session || '不明'));
      lines.push('環境音：ほしい ' + (st.ambWant || 'なし') + '・鳴っている ' + (st.ambPlayed || 'なし') + '（' + st.ambVolume + '）・読んだ ' + (st.ambBuffers.join(' ') || 'なし') + (st.ambLoading ? '・読み込み中' : ''));
      if (st.ambInfo && st.ambInfo.length) lines.push('環境音のファイル：' + st.ambInfo.join(' / '));
      if (st.ambAudio) lines.push('環境音の <audio>：止まっている ' + st.ambAudio.paused + (st.ambAudio.err ? '・エラー ' + st.ambAudio.err : ''));
      lines.push('曲：' + st.tracks.length + '曲・再生中 ' + (st.playing ? 'はい' : 'いいえ') + '・止まっている ' + st.audioPaused + '・音量 ' + (+st.bgmVolume).toFixed(2) + (st.audioErr ? '・エラー ' + st.audioErr : ''));
      lines.push('チャイム ' + (st.lastChime ? Math.round((Date.now() - st.lastChime) / 1000) + '秒前' : 'まだ') + '・作業の音 ' + st.workCount + '回');
    } else {
      lines.push('音：読み込めていません');
    }
    const cs = getComputedStyle(document.documentElement);
    const probe = rotProbe ? rotProbe.offsetHeight : 0;
    const standalone = isStandalone();
    lines.push('画面：内側 ' + window.innerWidth + '×' + window.innerHeight + '・100lvh ' + probe + '・html ' + document.documentElement.clientWidth + '×' + document.documentElement.clientHeight);
    lines.push('本体 ' + screen.width + '×' + screen.height + '・ホーム画面から ' + (standalone ? 'はい' : 'いいえ') + '・回す ' + (rot.on ? 'はい' : 'いいえ') + '（' + cs.getPropertyValue('--rot-w').trim() + '×' + cs.getPropertyValue('--rot-h').trim() + '）');
    const vv = window.visualViewport;
    if (vv) lines.push('見えている所 ' + Math.round(vv.width) + '×' + Math.round(vv.height) + '・ずれ ' + Math.round(vv.offsetTop));
    const b = document.body.getBoundingClientRect();
    lines.push('body ' + Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
    out.textContent = lines.join('\n');
    out.classList.remove('hidden');
  }

  function bindRoomSettings() {
    bindWardrobe();
    $('room-sound-kinds').addEventListener('change', (e) => { if (window.FGSound && window.FGSound.setKind) window.FGSound.setKind(e.target.dataset.kind, e.target.checked); });   // v52
    $('room-vol').addEventListener('input', (e) => {
      const S = window.FGStage && window.FGStage.sound;
      if (!S) return;
      S.set({ vol: Number(e.target.value) / 100 });
      refreshRoomSoundSettings();
      updateRoomSound();
      if (window.FGSound) window.FGSound.refresh();
    });
    $('btn-room-reload').addEventListener('click', () => window.location.reload());
    // v45.4：試しに鳴らす・音と画面の状態
    $('btn-room-sound-test').addEventListener('click', () => {
      const ok = window.FGSound && window.FGSound.test ? window.FGSound.test() : false;
      setTimeout(() => showRoomDiag((ok ? '1回目（ピポン・Web Audio）を鳴らしました' : '1回目（ピポン・Web Audio）を鳴らせませんでした') + '。2回目（ポーン・<audio>）：' + ((window.FGSound.state().testAudio) || '不明')), 1500);
    });
    $('btn-room-diag').addEventListener('click', () => showRoomDiag(''));
    $('btn-room-glb').addEventListener('click', () => $('room-glb-file').click());
    $('room-glb-file').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      $('room-glb-status').textContent = '取り込み中…（' + files.length + '個）';
      loadRoomModule()
        .then((R) => R.importModels(files))
        .then((r) => {
          showToast(r.saved.length + '個の小物を取り込みました' + (r.skipped.length ? '（.glb でない ' + r.skipped.length + '個は飛ばしました）' : ''));
          refreshRoomSettings();
        })
        .catch((err) => { showToast(err.message || String(err), { isError: true }); refreshRoomSettings(); });
    });
    $('btn-room-glb-remove').addEventListener('click', () => {
      if (!window.confirm('取り込んだ小物（.glb）をこの端末から消して、仮の形に戻しますか？')) return;
      loadRoomModule()
        .then((R) => R.removeModels())
        .then(() => { showToast('仮の形に戻しました'); refreshRoomSettings(); })
        .catch((err) => showToast(err.message || String(err), { isError: true }));
    });
    $('btn-room-vrm').addEventListener('click', () => $('room-vrm-file').click());
    $('room-vrm-file').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      $('room-vrm-status').textContent = '取り込み中…（' + fmtBytes(file.size) + '）';
      loadRoomModule()
        .then((R) => R.importVrm(file))
        .then(() => { showToast('キャラを取り込みました'); refreshRoomSettings(); })
        .catch((err) => {
          showToast(err.message || String(err), { isError: true });
          refreshRoomSettings();
        });
    });
    $('btn-room-vrm-remove').addEventListener('click', () => {
      if (!window.confirm('取り込んだキャラ（.vrm）をこの端末から消して、仮の形に戻しますか？')) return;
      loadRoomModule()
        .then((R) => R.removeVrm())
        .then(() => { showToast('仮の形に戻しました'); refreshRoomSettings(); })
        .catch((err) => showToast(err.message || String(err), { isError: true }));
    });
    $('btn-room-preview').addEventListener('click', () => {
      closeMenuModal();
      openRoomPreview();
    });
    $('room-preview-chip').addEventListener('click', () => setRoomPreview(null, null));
  }

  // 確認用の画面：机の場面の状態を1つずつ試す（本物のデータは変えない・何も送らない）
  const ROOM_PREVIEW_STATES = [
    ['work', '作業中・書く（残り25分）', { phase: 'work', kind: 'write', title: '数学Ⅱ 演習', remainSec: 25 * 60, totalSec: 50 * 60 }],
    ['work-pc', '作業中・PC（残り25分）', { phase: 'work', kind: 'pc', title: 'レポート作成', remainSec: 25 * 60, totalSec: 50 * 60 }],
    ['work-short', '作業中（残り1分）', { phase: 'work', title: '英語 長文読解', remainSec: 60, totalSec: 30 * 60 }],
    ['over', '作業中（予定を過ぎた）', { phase: 'work', title: '院試の過去問', remainSec: -4 * 60, totalSec: 60 * 60 }],
    ['paused', '作業中・一時停止中', { phase: 'work', title: '数学Ⅱ 演習', remainSec: 18 * 60, totalSec: 50 * 60, paused: true }],
    ['free-short', '空き時間（10分以下）', { phase: 'free', freeMin: 5 }],
    ['free', '空き時間（長い）', { phase: 'free', freeMin: 60 }],
    // v37：夜から朝まで（寝る前 → おやすみ中 → おはようの前 → 空き時間を押すと起きて机へ）
    ['bedtime', '寝る前（ベッドで本を読む）', { phase: 'bedtime' }],
    ['sleep', 'おやすみ中', { phase: 'sleep' }],
    ['before', 'おはようの前', { phase: 'before' }]
  ];
  // 動きを1回だけ試す（押すとこの画面を閉じて動く）
  const ROOM_PREVIEW_EVENTS = [
    ['start', '作業開始'], ['done', '作業完了'], ['error', '通信エラー'], ['glance', 'ちらっと見る'],
    ['stretch', '伸び'], ['window', '窓の外を見る'], ['puzzle', '結晶のパズル']
  ];
  const ROOM_PREVIEW_TOD = [['morning', '朝'], ['day', '昼'], ['evening', '夕方'], ['night', '夜']];
  // v59：ドラゴンの寝相（room3d.js の DRAGON_NAPS）。「状態」を選んでいなければ、おやすみ中（もたれるだけは机のクッション）で見せる
  const ROOM_PREVIEW_NAPS = [
    ['belly', 'ヘソ天'], ['bellyTwist', 'ヘソ天（半ひねり）'], ['curl', '丸まる'], ['side', '横向き'], ['chin', 'うつ伏せ（あご乗せ）'],
    ['hug', 'しっぽを抱える'], ['lean', 'クッションにもたれる'], ['drape', '布団に抱きつく']
  ];
  const roomPreview = { key: null, tod: null, nap: null };

  function setRoomPreview(key, tod, nap) {
    roomPreview.key = key || null;
    roomPreview.tod = tod || null;
    roomPreview.nap = nap || null;
    const st = ROOM_PREVIEW_STATES.find((x) => x[0] === roomPreview.key);
    let p = null;
    if (st || roomPreview.tod) {
      p = st ? Object.assign({}, st[2]) : {};
      if (st && p.remainSec != null) p.endMs = Date.now() + p.remainSec * 1000;
      if (roomPreview.tod) p.tod = roomPreview.tod;
    }
    if (roomPreview.nap) p = Object.assign({ phase: roomPreview.nap === 'lean' ? 'free' : 'sleep' }, p || {}, { nap: roomPreview.nap, dragon: 'sleep' });
    $('room-preview-chip').classList.toggle('hidden', !p);
    loadRoomModule().then((R) => R.preview(p)).catch(() => {});
  }

  function openRoomPreview() {
    if (!roomOn()) {
      showToast('3Dの画面を読み込めていないので使えません（ホームの「もう一度読み込む」を押してください）');
      return;
    }
    const draw = () => {
      $('detail-title').textContent = '状態の確認（机の場面）';
      $('detail-body').innerHTML =
        '<p class="dim-text-xs">机の場面の見た目だけを切り替えます。本物の予定や状態は変わらず、どこにも送りません。</p>' +
        '<p class="field-label">状態</p>' +
        '<div class="room-preview-grid">' +
          ROOM_PREVIEW_STATES.map((x) => '<button type="button" class="btn btn-sm btn-outline' + (roomPreview.key === x[0] ? ' is-on' : '') + '" data-room-state="' + x[0] + '">' + escHtml(x[1]) + '</button>').join('') +
        '</div>' +
        '<p class="field-label">動き（1回だけ）</p>' +
        '<div class="room-preview-grid">' +
          ROOM_PREVIEW_EVENTS.map((x) => '<button type="button" class="btn btn-sm btn-outline" data-room-event="' + x[0] + '">' + escHtml(x[1]) + '</button>').join('') +
        '</div>' +
        '<p class="field-label">ドラゴンの寝相</p>' +
        '<div class="room-preview-grid">' +
          ROOM_PREVIEW_NAPS.map((x) => '<button type="button" class="btn btn-sm btn-outline' + (roomPreview.nap === x[0] ? ' is-on' : '') + '" data-room-nap="' + x[0] + '">' + escHtml(x[1]) + '</button>').join('') +
        '</div>' +
        '<p class="field-label">時間帯（窓の外とランプ）</p>' +
        '<div class="room-preview-grid">' +
          ROOM_PREVIEW_TOD.map((x) => '<button type="button" class="btn btn-sm btn-outline' + (roomPreview.tod === x[0] ? ' is-on' : '') + '" data-room-tod="' + x[0] + '">' + escHtml(x[1]) + '</button>').join('') +
        '</div>' +
        '<button type="button" id="room-preview-reset" class="btn btn-md btn-primary btn-full">本物の表示に戻す</button>';
      $('detail-body').querySelectorAll('[data-room-state]').forEach((b) => b.addEventListener('click', () => {
        setRoomPreview(b.getAttribute('data-room-state'), roomPreview.tod, roomPreview.nap);
        draw();
      }));
      $('detail-body').querySelectorAll('[data-room-nap]').forEach((b) => b.addEventListener('click', () => {
        const nap = b.getAttribute('data-room-nap');
        setRoomPreview(roomPreview.key, roomPreview.tod, roomPreview.nap === nap ? null : nap);
        draw();
      }));
      $('detail-body').querySelectorAll('[data-room-event]').forEach((b) => b.addEventListener('click', () => {
        const name = b.getAttribute('data-room-event');
        closeDetailModal();
        setTimeout(() => loadRoomModule().then((R) => R.event(name)).catch(() => {}), 250);
      }));
      $('detail-body').querySelectorAll('[data-room-tod]').forEach((b) => b.addEventListener('click', () => {
        setRoomPreview(roomPreview.key, b.getAttribute('data-room-tod'), roomPreview.nap);
        draw();
      }));
      $('room-preview-reset').addEventListener('click', () => {
        setRoomPreview(null, null);
        closeDetailModal();
      });
    };
    draw();
    $('detail-modal').classList.remove('hidden');
  }

  function bindRoomButtons() {
    $('room-btn-main').addEventListener('click', () => { if (homeMainAction) homeMainAction(); });
    $('room-btn-pause').addEventListener('click', () => $('home-btn-pause').click());
    $('room-btn-plan').addEventListener('click', () => $('tab-timeline').click());
    $('room-btn-settings').addEventListener('click', openMenuModal);
    $('room-sound').addEventListener('click', toggleRoomSound);
    $('room-place').addEventListener('click', openPlaceModal);
    $('room-refresh').addEventListener('click', () => loadDay(false));
    bindRoomInfo();
    setInterval(updateRoomClock, 5000);
    bindRoomSettings();
  }

  function bindHomeButtons() {
    $('home-btn-main').addEventListener('click', () => { if (homeMainAction) homeMainAction(); });
    $('home-btn-pause').addEventListener('click', () => {
      if (isPausedNow()) doUnpauseDetection();
      else doPauseDetection();
    });
    $('home-btn-shift').addEventListener('click', () => {
      // 押し間違いに備えて確かめる（v24：さんぽ道の中に移した）
      if (!window.confirm('残りのブロックを、いまの時刻から並べ直しますか？（再配置）')) return;
      doShiftDay();
    });
    $('home-btn-settings').addEventListener('click', openMenuModal);
    $('home-place').addEventListener('click', openPlaceModal);
    $('home-refresh').addEventListener('click', () => loadDay(false));
    bindRoomButtons();
  }


  function renderHeldBannerHtml(model) {
    if (!model.isToday) return '';
    const heldBlocks = state.blocks.filter((b) => b.status === 'scheduled' && b.held_by_location);
    if (heldBlocks.length === 0) return '';
    const first = heldBlocks[0];
    return (
      '<div class="held-banner-card">' +
        '<div>' +
          '<span class="badge-tag hold">' + escHtml(holdReasonText(first)) + '</span>' +
          '<p class="dim-text-xs" style="margin-top:4px;">' +
            escHtml(heldBlocks.map((x) => x.title).join('・')) + ' は帰宅まで開始を待機中' +
          '</p>' +
        '</div>' +
        '<button type="button" id="btn-held-arrived-home" data-busy-lock class="btn btn-xs btn-primary">自宅に戻った</button>' +
      '</div>'
    );
  }

  function bindHeldBanner() {
    const btnHome = $('btn-held-arrived-home');
    if (btnHome) btnHome.addEventListener('click', () => doSetCurrentPlace('home'));
  }

  function renderUnsyncedTasksBannerHtml() {
    const unsynced = state.blocks.filter((b) => isFixedStartUnsyncedTask(b));
    if (unsynced.length === 0) return '';
    const rowsHtml = unsynced.map((b) =>
      '<div class="unsynced-banner-row">' +
        '<div>' +
          '<span class="badge-tag warn-sync">授業開始で自動終了（Tasks未完了）</span>' +
          '<p class="dim-text-xs" style="margin:4px 0 0;font-weight:700;color:var(--text);">' + escHtml(b.title) + '</p>' +
        '</div>' +
        '<button type="button" data-busy-lock data-sync-task-id="' + b.id + '" class="btn btn-xs btn-primary">Tasksを完了にする</button>' +
      '</div>'
    ).join('');
    return '<div class="unsynced-banner-card" aria-label="Tasks未完了の自動終了ブロック">' + rowsHtml + '</div>';
  }

  function bindUnsyncedTasksBanner(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('button[data-sync-task-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-sync-task-id'));
        const blk = state.blocks.find((x) => x.id === id);
        if (blk) doCompleteLinkedTask(blk);
      });
    });
  }

  /**
   * 共通の縦時間軸グリッド描画（ミニタイムライン & フルタイムライン両用）
   */
  function renderCalendarGrid(container, opts) {
    const startMin = opts.startMin;
    const endMin = opts.endMin;
    const pxPerMin = opts.pxPerMin;
    const isFull = Boolean(opts.isFull);
    const isEdit = Boolean(opts.isEdit);
    const totalHeight = Math.max(120, Math.round((endMin - startMin) * pxPerMin));

    container.style.height = totalHeight + 'px';

    // 1) 時間線・目盛り自動切替（zoom >= 1.5: 15分補助線 / >= 2.5: :30ラベル / >= 3.5: :15・:45ラベル）
    let gridHtml = '';
    const firstHour = Math.ceil(startMin / 60);
    const lastHour = Math.floor(endMin / 60);
    const curZoom = isFull ? (pxPerMin / FULL_PX_PER_MIN) : 1;
    const showQuarterLines = isFull && curZoom >= 1.5 - 1e-6;
    const showHalfLabels = isFull && curZoom >= 2.5 - 1e-6;
    const showQuarterLabels = isFull && curZoom >= 3.5 - 1e-6;
    for (let h = firstHour; h <= lastHour; h++) {
      const m = h * 60;
      const hh = pad2(h);
      const top = Math.round((m - startMin) * pxPerMin);
      gridHtml +=
        '<div class="cal-hour-row" style="top:' + top + 'px;">' +
          '<span class="cal-hour-label mono">' + hh + ':00</span>' +
        '</div>';
      if (showQuarterLines && m + 15 < endMin) {
        const q1Top = Math.round((m + 15 - startMin) * pxPerMin);
        gridHtml +=
          '<div class="cal-hour-row quarter" style="top:' + q1Top + 'px;">' +
            (showQuarterLabels ? '<span class="cal-hour-label cal-sub-label mono">' + hh + ':15</span>' : '') +
          '</div>';
      }
      if (m + 30 < endMin) {
        const halfTop = Math.round((m + 30 - startMin) * pxPerMin);
        gridHtml +=
          '<div class="cal-hour-row half" style="top:' + halfTop + 'px;">' +
            (showHalfLabels ? '<span class="cal-hour-label cal-sub-label mono">' + hh + ':30</span>' : '') +
          '</div>';
      }
      if (showQuarterLines && m + 45 < endMin) {
        const q3Top = Math.round((m + 45 - startMin) * pxPerMin);
        gridHtml +=
          '<div class="cal-hour-row quarter" style="top:' + q3Top + 'px;">' +
            (showQuarterLabels ? '<span class="cal-hour-label cal-sub-label mono">' + hh + ':45</span>' : '') +
          '</div>';
      }
    }

    // 2) 表示対象ブロックの抽出＆重複レイアウト計算
    const visibleBlocks = state.blocks.filter((b) => {
      const bEnd = blockEndMin(b);
      return bEnd > startMin && b.startMinutes < endMin;
    });
    const laidOut = computeOverlapLayout(visibleBlocks);

    let eventsHtml = '';
    for (let i = 0; i < laidOut.length; i++) {
      const item = laidOut[i];
      const b = item.block;
      const meta = MODE_META[b.mode] || MODE_META.focus;
      const clampedStart = Math.max(startMin, b.startMinutes);
      const rawEnd = blockEndMin(b);
      const actualMin = blockActualMinutes(b);
      const clampedEnd = Math.min(endMin, Math.max(b.startMinutes + 5, rawEnd));

      const topPx = Math.round((clampedStart - startMin) * pxPerMin);
      const heightPx = Math.max(26, Math.round((clampedEnd - clampedStart) * pxPerMin) - 2);
      const canDrag = isFull && isEdit && b.status === 'scheduled' && !b.fixed;

      const isHeld = Boolean(b.status === 'scheduled' && b.held_by_location);
      const isUnsyncedFixedStart = isFixedStartUnsyncedTask(b);
      const statusBadge = b.status === 'done'
        ? (UNCONFIRMED_LABEL[unconfirmedKind(b)] || '完了' + (actualMin != null ? ' ' + actualMin + '分' : ''))
        : (b.status === 'active'
          ? '実行中'
          : (isHeld ? 'ホールド中' : b.durationMinutes + '分'));

      let miniBtnsHtml = '';
      if (isFull && isEdit && heightPx >= 46) {
        miniBtnsHtml = '<div class="cal-event-mini-actions">';
        if (isUnsyncedFixedStart) {
          miniBtnsHtml += '<button type="button" class="cal-mini-btn accent" data-inline-act="sync_task" data-id="' + b.id + '">Tasksを完了にする</button>';
        }
        if (b.status === 'done') {
          miniBtnsHtml += '<button type="button" class="cal-mini-btn" data-inline-act="uncomplete" data-id="' + b.id + '">取り消し</button>';
        }
        if (!b.fixed && b.status === 'scheduled') {
          miniBtnsHtml += '<button type="button" class="cal-mini-btn" data-inline-act="split" data-id="' + b.id + '">分割</button>';
        }
        miniBtnsHtml += '<button type="button" class="cal-mini-btn" data-inline-act="edit" data-id="' + b.id + '">編集</button>';
        miniBtnsHtml += '<button type="button" class="cal-mini-btn danger" data-inline-act="delete" data-id="' + b.id + '">削除</button>';
        miniBtnsHtml += '</div>';
      } else if (isUnsyncedFixedStart && heightPx >= 46) {
        miniBtnsHtml =
          '<div class="cal-event-mini-actions">' +
            '<button type="button" class="cal-mini-btn accent" data-inline-act="sync_task" data-id="' + b.id + '">Tasksを完了にする</button>' +
          '</div>';
      }

      const tags =
        (b.fixed ? '<span class="badge-tag">固定</span>' : '') +
        (b.pinned ? '<span class="badge-tag pin">ピン</span>' : '') +
        (b.split_group_id ? '<span class="badge-tag split">分割#' + (b.split_index || 1) + '</span>' : '') +
        (b.taskId ? '<span class="badge-tag link">院試</span>' : '') +
        (b.end_reason === 'fixed_start' && b.tasks_synced ? '<span class="badge-tag synced-ok">Tasks完了済み</span>' : '') +
        (b.overlapped_during_run ? '<span class="badge-tag overlap">同時</span>' : '');

      const cls =
        'cal-event' +
        (b.status === 'active' ? ' is-active' : '') +
        (b.status === 'done' ? ' is-done' : '') +
        (b.pinned ? ' is-pinned' : '') +
        (isHeld ? ' is-held' : '') +
        (isUnsyncedFixedStart ? ' is-tasks-unsynced' : '');

      const headRightHtml = isUnsyncedFixedStart
        ? '<span class="badge-tag warn-sync" style="margin-left:auto;">授業開始で自動終了（Tasks未完了）</span>'
        : (isHeld
          ? '<span class="badge-tag hold" style="margin-left:auto;">' + escHtml(holdReasonText(b)) + '</span>'
          : '<span class="cal-event-time" style="margin-left:auto;">' + escHtml(statusBadge) + '</span>');

      eventsHtml +=
        '<div class="' + cls + '" data-block-id="' + b.id + '" ' +
          'style="top:' + topPx + 'px;height:' + heightPx + 'px;' +
          'left:' + item.leftPct.toFixed(2) + '%;width:calc(' + item.widthPct.toFixed(2) + '% - 2px);' +
          'z-index:' + item.zIndex + ';border-left-color:' + meta.color + ';">' +
          '<div class="cal-event-body">' +
            '<div class="cal-event-head">' +
              '<span class="cal-event-time mono">' + fmtMin(b.startMinutes) + '〜' + fmtMin(rawEnd) + '</span>' +
              headRightHtml +
            '</div>' +
            '<div class="cal-event-title">' + escHtml(b.title) + '</div>' +
            (heightPx >= 42 && tags ? '<div class="cal-event-sub">' + tags + '</div>' : '') +
            miniBtnsHtml +
          '</div>' +
          (canDrag
            ? '<div class="drag-handle" data-drag-id="' + b.id + '" aria-label="長押しでドラッグ移動" title="長押しで移動">≡</div>'
            : '') +
        '</div>';
    }

    // 3) 現在時刻ライン（今日表示時）
    let nowLineHtml = '';
    if (state.date === todayStr()) {
      const nowExact = exactMinutesOfDayNow();
      if (nowExact >= startMin && nowExact <= endMin) {
        const nowTop = Math.round((nowExact - startMin) * pxPerMin);
        nowLineHtml =
          '<div class="cal-now-line" data-now-line="1" style="top:' + nowTop + 'px;">' +
            '<span class="cal-now-tag mono">' + fmtMin(Math.floor(nowExact)) + '</span>' +
            '<span class="cal-now-dot"></span>' +
          '</div>';
      }
    }

    container.innerHTML =
      gridHtml +
      '<div class="cal-events-layer">' + eventsHtml + '</div>' +
      nowLineHtml;

    // イベントバインド：カードタップ（通常モード＝詳細シート、編集モード＝詳細または編集）
    container.querySelectorAll('.cal-event').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.drag-handle') || e.target.closest('button[data-inline-act]')) return;
        const id = Number(el.getAttribute('data-block-id'));
        const blk = state.blocks.find((x) => x.id === id);
        if (!blk) return;
        openDetailModal(blk);
      });
    });

    // インラインボタン（Tasks完了同期・編集・削除・取り消し）
    container.querySelectorAll('button[data-inline-act]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = Number(btn.getAttribute('data-id'));
        const act = btn.getAttribute('data-inline-act');
        const blk = state.blocks.find((x) => x.id === id);
        if (!blk) return;
        if (act === 'sync_task') doCompleteLinkedTask(blk);
        else if (act === 'split') openSplitModal(blk, 'scheduled');
        else if (act === 'edit') openEditorModal(blk);
        else if (act === 'delete') doDeleteBlock(blk);
        else if (act === 'uncomplete') doUncompleteBlock(blk);
      });
    });

    // 右端ハンドル（≡）長押しドラッグ設定
    if (isFull && isEdit) {
      container.querySelectorAll('.drag-handle').forEach((handle) => {
        handle.addEventListener('pointerdown', (e) => startDragWatch(e, handle, container, startMin, pxPerMin));
      });
    }
  }

  function renderFullTimeline() {
    const grid = $('full-timeline-grid');
    renderCalendarGrid(grid, {
      startMin: FULL_START_MIN,
      endMin: FULL_END_MIN,
      pxPerMin: getFullPxPerMin(),
      isFull: true,
      isEdit: state.editMode
    });
  }

  // ---------- v39：予定は星座（さんぽ道を置き換え。午前・午後・夜で星座を1つずつ、予定1つが星1つ） ----------
  // 予定の数と星の数が合う本物の星座（またはよく知られた星の並び）を使う。済んだ予定の星が灯り、全部灯ると星座ができあがる。
  // 予定を足したり消したりしたら、数の合う星座に入れ替える（灯るかどうかは予定が済んだかどうかなので、灯った星は灯ったまま）。
  // 星の位置は枠の中の割合（x 右へ・y 下へ）。並びは線をたどる順で、時刻の早い予定から順に当てる。
  const STAR_SKIES = {
    1: { name: '北極星', stars: [[0.5, 0.45]], lines: [] },
    2: { name: 'カストルとポルックス（ふたご座）', stars: [[0.4, 0.3], [0.58, 0.62]], lines: [[0, 1]] },
    3: { name: '夏の大三角', stars: [[0.68, 0.16], [0.24, 0.3], [0.5, 0.86]], lines: [[0, 1], [1, 2], [2, 0]] },
    4: { name: '南十字（みなみじゅうじ座）', stars: [[0.5, 0.1], [0.28, 0.46], [0.72, 0.38], [0.53, 0.9]], lines: [[0, 3], [1, 2]] },
    5: { name: 'カシオペヤ座', stars: [[0.08, 0.3], [0.3, 0.7], [0.5, 0.44], [0.72, 0.74], [0.92, 0.28]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    6: { name: '冬の大六角形', stars: [[0.46, 0.92], [0.2, 0.68], [0.14, 0.34], [0.42, 0.08], [0.78, 0.24], [0.84, 0.62]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
    7: { name: '北斗七星', stars: [[0.06, 0.3], [0.2, 0.2], [0.34, 0.27], [0.48, 0.36], [0.5, 0.66], [0.84, 0.7], [0.88, 0.36]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    8: { name: 'オリオン座', stars: [[0.48, 0.06], [0.26, 0.22], [0.72, 0.26], [0.6, 0.47], [0.5, 0.51], [0.4, 0.55], [0.3, 0.9], [0.76, 0.86]], lines: [[0, 1], [0, 2], [1, 5], [2, 3], [3, 4], [4, 5], [5, 6], [3, 7]] },
    9: { name: 'しし座', stars: [[0.92, 0.36], [0.84, 0.2], [0.72, 0.26], [0.64, 0.42], [0.62, 0.6], [0.62, 0.84], [0.32, 0.64], [0.07, 0.6], [0.32, 0.42]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 3], [8, 6]] },
    11: { name: 'さそり座', stars: [[0.88, 0.08], [0.86, 0.24], [0.84, 0.42], [0.7, 0.3], [0.6, 0.36], [0.53, 0.44], [0.48, 0.58], [0.45, 0.73], [0.37, 0.86], [0.2, 0.88], [0.12, 0.7]], lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]] }
  };
  // ちょうど合う星座がない数（10・12 以上）：星の数がいちばん近くて少ない星座に、足りない分の「はぐれ星」を周りに足す
  const STRAY_SPOTS = [[0.06, 0.92], [0.95, 0.9], [0.96, 0.06], [0.04, 0.06], [0.28, 0.96], [0.7, 0.97], [0.5, 0.03], [0.97, 0.5], [0.03, 0.5], [0.18, 0.06], [0.8, 0.04], [0.12, 0.82]];
  const STAR_PARTS = [
    { key: 'am', label: '午前', from: 0, to: 12 * 60 },
    { key: 'pm', label: '午後', from: 12 * 60, to: 18 * 60 },
    { key: 'night', label: '夜', from: 18 * 60, to: Infinity }
  ];
  const STAR_SEEN_KEY = 'fg_stars_seen_v1';   // 灯るところを見せた予定（日ごと）。済んだのにまだ見せていない星は、開いたときに下から昇って灯る
  const STAR_RISE_MS = 1600;                  // 昇って灯る動きの長さ。このあいだに描き直しても動きを消さない
  const starRising = new Map();               // 予定の id または '日付:午前' など → 動きを続ける時刻（ms）

  function skyFor(n) {
    if (STAR_SKIES[n]) return { name: STAR_SKIES[n].name, stars: STAR_SKIES[n].stars, lines: STAR_SKIES[n].lines, strays: 0 };
    const k = Object.keys(STAR_SKIES).map(Number).filter((c) => c < n).sort((a, b) => b - a)[0];
    const base = STAR_SKIES[k];
    const extra = n - k;
    const stars = base.stars.slice();
    for (let i = 0; i < extra; i++) {
      const s = STRAY_SPOTS[i % STRAY_SPOTS.length];
      const lap = Math.floor(i / STRAY_SPOTS.length);   // 12 を超えたら少しずらして重ねない
      stars.push([Math.min(0.97, s[0] + lap * 0.05), Math.min(0.97, s[1] + lap * 0.04)]);
    }
    return { name: base.name, stars: stars, lines: base.lines, strays: extra };
  }

  function starPartOf(b) {
    const m = Number(b.startMinutes) || 0;
    return STAR_PARTS.find((p) => m >= p.from && m < p.to) || STAR_PARTS[STAR_PARTS.length - 1];
  }

  function readStarSeen() {
    try {
      const o = JSON.parse(localStorage.getItem(STAR_SEEN_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) {
      return {};
    }
  }

  function writeStarSeen(o) {
    // 新しい日付の3日分だけ残す
    const keep = Object.keys(o).sort().slice(-3);
    const out = {};
    keep.forEach((k) => { out[k] = o[k]; });
    try { localStorage.setItem(STAR_SEEN_KEY, JSON.stringify(out)); } catch (e) { /* 入らなくても表示は続ける */ }
  }

  function renderWalkSign() {
    const prev = addDays(state.date, -1);
    const next = addDays(state.date, 1);
    $('walk-sign-text').textContent = dateLabel(state.date).replace(/（.*）/, '') + 'の星空';
    $('btn-prev-day').textContent = '‹' + dayOfMonth(prev);
    $('btn-next-day').textContent = dayOfMonth(next) + '›';
    $('btn-prev-day').setAttribute('aria-label', '前の日（' + dateLabel(prev) + '）');
    $('btn-next-day').setAttribute('aria-label', '次の日（' + dateLabel(next) + '）');
  }

  function dayOfMonth(dateStr) {
    return Number(String(dateStr).slice(8, 10)) || parseDateStr(dateStr).getDate();
  }

  const STAR_ICON = '<path d="M12 2.6l2.2 6.3 6.7.2-5.3 4.1 1.9 6.4L12 15.8 6.5 19.6l1.9-6.4-5.3-4.1 6.7-.2Z" fill="currentColor"/>';

  function renderStars(model) {
    const box = $('walk-path');
    if (!box) return;
    const blocks = state.blocks.slice().sort((a, b) => (a.startMinutes - b.startMinutes) || (a.id - b.id));
    if (blocks.length === 0) {
      box.innerHTML = '<p class="walk-empty">この日の予定はありません</p>';
      return;
    }
    const runIds = new Set(model.isToday ? model.runningBlocks.map((b) => b.id) : []);
    // いまここ（今日だけ）：進行中の予定。なければ次の予定
    let hereId = null;
    if (model.isToday) {
      const run = blocks.find((b) => runIds.has(b.id));
      const next = model.dayEnded ? null : blocks.find((b) => b.status !== 'done');
      hereId = run ? run.id : (next ? next.id : null);
    }
    const seenAll = readStarSeen();
    const seen = seenAll[state.date] || { ids: [], done: [] };
    const seenIds = new Set(seen.ids || []);
    const seenDone = new Set(seen.done || []);
    const nowSeen = { ids: [], done: [] };

    let html = '';
    STAR_PARTS.forEach((part) => {
      const list = blocks.filter((b) => starPartOf(b) === part);
      if (list.length === 0) {
        html += '<section class="sky sky-empty" data-sky="' + part.key + '"><header class="sky-head"><span class="sky-part">' + part.label + '</span>' +
          '<span class="sky-name">この時間の予定はありません</span></header></section>';
        return;
      }
      const sky = skyFor(list.length);
      const lit = list.map((b) => b.status === 'done' && !unconfirmedKind(b));   // v54：未確認・未実施の星は灯さない
      const complete = lit.every(Boolean);
      const ck = state.date + ':' + part.key;
      let completing = complete && !seenDone.has(part.key);
      if (completing) starRising.set(ck, Date.now() + STAR_RISE_MS + 1800);
      else if (complete && (starRising.get(ck) || 0) > Date.now()) completing = true;
      if (complete) nowSeen.done.push(part.key);
      // 線：両はしが灯ったら灯る
      let lines = '';
      sky.lines.forEach(([a, c]) => {
        const on = lit[a] && lit[c];
        lines += '<line class="sky-line' + (on ? ' is-on' : '') + '" x1="' + (sky.stars[a][0] * 100) + '" y1="' + (sky.stars[a][1] * 100) + '" x2="' + (sky.stars[c][0] * 100) + '" y2="' + (sky.stars[c][1] * 100) + '"/>';
      });
      let stars = '';
      list.forEach((b, i) => {
        const p = sky.stars[i];
        const done = lit[i];
        let arriving = done && !seenIds.has(b.id);
        if (arriving) starRising.set(b.id, Date.now() + STAR_RISE_MS);
        else if (done && (starRising.get(b.id) || 0) > Date.now()) arriving = true;
        if (done) nowSeen.ids.push(b.id);
        const here = b.id === hereId;
        const end = blockEndMin(b);
        const stateText = done ? '灯った' : unconfirmedKind(b) ? UNCONFIRMED_LABEL[unconfirmedKind(b)] : (runIds.has(b.id) ? 'いまここ' : 'これから');
        stars +=
          '<button type="button" class="sky-star' + (done ? ' is-lit' : '') + (arriving ? ' is-arriving' : '') + (here ? ' is-here' : '') + (i >= sky.stars.length - sky.strays ? ' is-stray' : '') + '"' +
            ' data-star-id="' + b.id + '" style="left:' + (p[0] * 100).toFixed(1) + '%;top:' + (p[1] * 100).toFixed(1) + '%;--rise:' + Math.round((1.08 - p[1]) * 190) + 'px;"' +
            ' aria-label="' + escHtml(fmtMin(b.startMinutes) + '〜' + fmtMin(end) + ' ' + b.title + '（' + stateText + '）') + '">' +
            '<span class="sky-star-core" aria-hidden="true"><svg viewBox="0 0 24 24">' + STAR_ICON + '</svg></span>' +
            (here ? '<span class="sky-here-tag" aria-hidden="true">' + (runIds.has(b.id) ? 'いまここ' : 'つぎ') + '</span>' : '') +
          '</button>';
      });
      // 下の一覧（星と同じ順。押すと今までどおり予定の詳しい画面）
      let rows = '';
      list.forEach((b, i) => {
        const done = lit[i];
        const now = runIds.has(b.id);
        rows +=
          '<li><button type="button" class="sky-row' + (done ? ' is-lit' : '') + (now ? ' is-now' : '') + '" data-star-id="' + b.id + '">' +
            '<span class="sky-row-mark" aria-hidden="true"><svg viewBox="0 0 24 24">' + STAR_ICON + '</svg></span>' +
            '<span class="sky-row-time mono">' + fmtMin(b.startMinutes) + '〜' + fmtMin(blockEndMin(b)) + '</span>' +
            '<span class="sky-row-title">' + escHtml(b.title) + '</span>' +
            (now ? '<span class="walk-now-tag">いまここ</span>' : '') +
            (unconfirmedKind(b) ? '<span class="sky-row-unsure">' + (unconfirmedKind(b) === 'auto' ? '未確認' : '未実施') + '</span>' : '') +
          '</button></li>';
      });
      html +=
        '<section class="sky' + (complete ? ' is-complete' : '') + (completing ? ' is-completing' : '') + '" data-sky="' + part.key + '" data-sky-name="' + escHtml(sky.name) + '" data-sky-count="' + list.length + '">' +
          '<header class="sky-head"><span class="sky-part">' + part.label + '</span>' +
            '<span class="sky-name">' + escHtml(sky.name) + (sky.strays ? '<span class="sky-stray-note">とはぐれ星</span>' : '') + '</span>' +
            (complete ? '<span class="sky-done">完成</span>' : '') +
          '</header>' +
          '<div class="sky-field">' +
            '<svg class="sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>' +
            stars +
          '</div>' +
          '<ul class="sky-list">' + rows + '</ul>' +
        '</section>';
    });
    box.style.height = '';
    box.innerHTML = html;
    box.querySelectorAll('[data-star-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const blk = state.blocks.find((x) => x.id === Number(btn.getAttribute('data-star-id')));
        if (blk) openDetailModal(blk);
      });
    });
    // 見せた分を覚える（昇って灯る動きは1回だけ）
    seenAll[state.date] = nowSeen;
    writeStarSeen(seenAll);
  }

  function scrollWalkToNow() {
    const el = document.querySelector('#walk-path .sky-star.is-here') || document.querySelector('#walk-path .sky-star:not(.is-lit)');
    if (!el) return;
    tlScrollTo(tlTopOf(el) - Math.max(tlViewH() * 0.4, tlHeadBottom() + 24), true);
  }

  // 確かめる用：いまの星座（名前・星の数・灯った数・はぐれ星）
  window.FGStars = {
    skyFor: skyFor,
    state: () => Array.from(document.querySelectorAll('#walk-path .sky')).map((s) => ({
      part: s.getAttribute('data-sky'), name: s.getAttribute('data-sky-name'), count: Number(s.getAttribute('data-sky-count') || 0),
      stars: s.querySelectorAll('.sky-star').length, lit: s.querySelectorAll('.sky-star.is-lit').length,
      ids: Array.from(s.querySelectorAll('.sky-star')).map((b) => Number(b.getAttribute('data-star-id'))),
      litIds: Array.from(s.querySelectorAll('.sky-star.is-lit')).map((b) => Number(b.getAttribute('data-star-id'))),
      arriving: s.querySelectorAll('.sky-star.is-arriving').length, complete: s.classList.contains('is-complete')
    }))
  };

  /**
   * v16 タイムライン倍率適用（1.0x〜4.5x / step 0.25）：
   * 切替前にスクロール領域中央の時刻（分）を算出し、再描画後に同じ時刻が中央に来るよう scrollTop / scrollY を補正する。
   * opts.persist === true（change / ワンタップリセット時）のみ localStorage へ保存する。
   */
  function applyTimelineZoom(nextZoom, opts) {
    const options = opts || {};
    const persist = options.persist !== false;
    const targetZoom = normalizeTimelineZoom(nextZoom);
    const oldZoom = normalizeTimelineZoom(state.timelineZoom);

    if (persist) {
      saveTimelineZoom(targetZoom);
    }
    if (targetZoom === oldZoom) {
      renderZoomControlsUI(targetZoom);
      return;
    }

    const oldPxPerMin = FULL_PX_PER_MIN * oldZoom;
    const grid = $('full-timeline-grid');
    const wrap = $('full-timeline-wrap');
    const wrapScrollable = Boolean(
      wrap &&
      typeof wrap.scrollHeight === 'number' &&
      typeof wrap.clientHeight === 'number' &&
      wrap.scrollHeight > wrap.clientHeight + 2 &&
      typeof wrap.scrollTop === 'number'
    );

    let centerMin = null;
    if (state.activeTab === 'timeline' && grid) {
      if (wrapScrollable) {
        centerMin = FULL_START_MIN + (wrap.scrollTop + wrap.clientHeight / 2) / oldPxPerMin;
      } else {
        const gridDocTop = tlTopOf(grid);
        const viewportCenterDocY = tlScroller().scrollTop + tlViewH() / 2;
        centerMin = FULL_START_MIN + (viewportCenterDocY - gridDocTop) / oldPxPerMin;
      }
      centerMin = Math.max(FULL_START_MIN, Math.min(FULL_END_MIN, centerMin));
    }

    state.timelineZoom = targetZoom;
    renderZoomControlsUI(targetZoom);
    if (state.activeTab === 'timeline') {
      renderFullTimeline();
      state.lastRenderSignature = buildRenderSignature(computeActiveModels());
      if (centerMin != null && grid) {
        const newPxPerMin = getFullPxPerMin();
        if (wrapScrollable) {
          wrap.scrollTop = Math.max(0, Math.round((centerMin - FULL_START_MIN) * newPxPerMin - wrap.clientHeight / 2));
        } else {
          const newGridDocTop = tlTopOf(grid);
          tlScrollTo(Math.round(newGridDocTop + (centerMin - FULL_START_MIN) * newPxPerMin - tlViewH() / 2), false);
        }
      }
    }
  }

  function scheduleTimelineZoomInput(nextZoom) {
    const normalized = normalizeTimelineZoom(nextZoom);
    state.pendingZoomValue = normalized;
    renderZoomControlsUI(normalized);
    if (state.zoomRafId != null) return;
    const run = () => {
      state.zoomRafId = null;
      if (state.pendingZoomValue != null) {
        const z = state.pendingZoomValue;
        state.pendingZoomValue = null;
        applyTimelineZoom(z, { persist: false });
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      state.zoomRafId = requestAnimationFrame(run);
    } else {
      state.zoomRafId = setTimeout(run, 16);
    }
  }

  function commitTimelineZoomChange(nextZoom) {
    if (state.zoomRafId != null) {
      if (typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(state.zoomRafId); } catch (e) {}
      } else {
        clearTimeout(state.zoomRafId);
      }
      state.zoomRafId = null;
    }
    state.pendingZoomValue = null;
    applyTimelineZoom(nextZoom, { persist: true });
  }

  // v43：上に残る日付の札・記録・ボタン列の下端（板の上からの距離）。スクロール先がその下に来るように
  // v45：予定は部屋の右の板（中でスクロールする）。縦持ちで画面を回しても、板の中の距離で測る
  function tlHeadBottom() {
    const head = document.querySelector('#panel-timeline .tl-head');
    return head ? head.offsetHeight : 0;
  }

  function tlScroller() {
    return $('panel-timeline');
  }

  function tlViewH() {
    return tlScroller().clientHeight || 600;
  }

  function tlScrollTo(top, smooth) {
    tlScroller().scrollTo({ top: Math.max(0, Math.round(top)), behavior: smooth ? 'smooth' : 'auto' });
  }

  // 要素の上の端が、板の中身のいちばん上から何 px か（スクロールの量を含む）
  function tlTopOf(el) {
    const box = tlScroller();
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return (rot.on ? b.right - r.right : r.top - b.top) + box.scrollTop;
  }

  function scrollFullTimelineToNow() {
    if (!state.editMode) {
      scrollWalkToNow();
      return;
    }
    const leadMin = Math.max(15, Math.round(90 / normalizeTimelineZoom(state.timelineZoom)));
    const targetMin = isActiveBusinessDay()
      ? Math.max(0, Math.min(1350, businessNowMinutesForDisplay() - leadMin))
      : (state.blocks[0] ? Math.max(0, state.blocks[0].startMinutes - Math.min(30, leadMin)) : 6 * 60);
    const grid = $('full-timeline-grid');
    if (!grid) return;
    const absTop = tlTopOf(grid) + Math.round(targetMin * getFullPxPerMin()) - Math.max(160, tlHeadBottom() + 24);
    tlScrollTo(absTop, true);
  }

  // ---------- Long-Press Vertical Drag on Handle (≡) ----------

  function startDragWatch(downEv, handle, gridEl, gridStartMin, pxPerMin) {
    if (state.drag) return;
    const blockId = Number(handle.getAttribute('data-drag-id'));
    const blk = state.blocks.find((b) => b.id === blockId);
    if (!blk || blk.fixed || blk.status !== 'scheduled') return;

    const cardEl = handle.closest('.cal-event');
    const eventsLayer = gridEl.querySelector('.cal-events-layer');
    if (!cardEl || !eventsLayer) return;

    // v45：縦持ちで画面を回しているときは、指の位置を回した画面の中の位置に直してから使う（fgLocal）
    const startPt = fgLocal(downEv.clientX, downEv.clientY);
    const startClientX = startPt.x;
    const startClientY = startPt.y;
    const startScrollY = tlScroller().scrollTop;
    const wrapEl = $('full-timeline-wrap');
    const startWrapScrollTop = (wrapEl && typeof wrapEl.scrollTop === 'number') ? wrapEl.scrollTop : 0;
    const pointerId = downEv.pointerId;
    const origStartMin = blk.startMinutes;
    const origTopPx = Math.round((origStartMin - gridStartMin) * pxPerMin);
    const isMouse = downEv.pointerType === 'mouse';

    let active = false;
    let currentSnappedMin = origStartMin;
    let ghostEl = null;

    const activateDrag = () => {
      if (active) return;
      active = true;
      state.drag = { blockId: blockId };
      try { handle.setPointerCapture(pointerId); } catch (e) {}
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }

      gridEl.classList.add('dragging-active');
      cardEl.classList.add('is-dragging');

      ghostEl = document.createElement('div');
      ghostEl.className = 'cal-drag-ghost';
      ghostEl.style.top = origTopPx + 'px';
      ghostEl.style.height = cardEl.style.height;
      eventsLayer.appendChild(ghostEl);

      updatePill(origStartMin);
    };

    const updatePill = (snappedMin) => {
      const pill = $('drag-floating-pill');
      const modeText = state.dragMode === 'overlap' ? '重なり' : '押し出し';
      pill.textContent = fmtMin(snappedMin) + '〜' + fmtMin(snappedMin + blk.durationMinutes) + '（' + modeText + '）';
      pill.classList.remove('hidden');
    };

    const timer = setTimeout(activateDrag, isMouse ? 90 : 210);

    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      const pt = fgLocal(ev.clientX, ev.clientY);
      const dx = pt.x - startClientX;
      const dy = pt.y - startClientY;

      if (!active) {
        if (isMouse && Math.abs(dy) > 4) {
          clearTimeout(timer);
          activateDrag();
        } else if (Math.hypot(dx, dy) > 10) {
          // 指が長押し前に大きく動いた → 通常スクロール優先でドラッグ解除
          cleanup(false);
          return;
        } else {
          return;
        }
      }

      ev.preventDefault();

      // 画面上下端付近での自動スクロール
      // v18: 下タブの高さぶん、下端の自動スクロール位置を上げる
      // v45：予定の板の中でスクロールする（板は画面の上の端から）
      const vh = tlViewH();
      if (pt.y < Math.max(130, tlHeadBottom() + 40)) tlScroller().scrollBy(0, -10);
      else if (pt.y > vh - 90) tlScroller().scrollBy(0, 10);

      const curWrapScrollTop = (wrapEl && typeof wrapEl.scrollTop === 'number') ? wrapEl.scrollTop : 0;
      const rawTopPx = origTopPx + (pt.y - startClientY) + (tlScroller().scrollTop - startScrollY) + (curWrapScrollTop - startWrapScrollTop);
      const rawMin = gridStartMin + (rawTopPx / pxPerMin);
      const maxStart = Math.max(0, 1440 - blk.durationMinutes);
      let snapped = Math.round(rawMin / 5) * 5;
      snapped = Math.max(0, Math.min(maxStart, snapped));
      currentSnappedMin = snapped;

      const snappedTopPx = Math.round((snapped - gridStartMin) * pxPerMin);
      cardEl.style.top = snappedTopPx + 'px';
      if (ghostEl) ghostEl.style.top = snappedTopPx + 'px';
      const timeEl = cardEl.querySelector('.cal-event-time');
      if (timeEl) timeEl.textContent = fmtMin(snapped) + '〜' + fmtMin(snapped + blk.durationMinutes);
      updatePill(snapped);
    };

    const cleanup = (shouldCommit) => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);

      if (active) {
        try { handle.releasePointerCapture(pointerId); } catch (e) {}
        gridEl.classList.remove('dragging-active');
        cardEl.classList.remove('is-dragging');
        if (ghostEl && ghostEl.parentNode) ghostEl.parentNode.removeChild(ghostEl);
        $('drag-floating-pill').classList.add('hidden');
        state.drag = null;

        if (shouldCommit && currentSnappedMin !== origStartMin) {
          commitDragMove(blockId, currentSnappedMin, state.dragMode);
        } else {
          renderAll();
        }
      }
    };

    const onUp = (ev) => {
      if (ev.pointerId !== pointerId) return;
      cleanup(true);
    };

    const onCancel = (ev) => {
      if (ev.pointerId !== pointerId) return;
      cleanup(false);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  // ---------- Stats Card ----------

  function renderStats() {
    const sec = $('stats-section');
    const ended = state.departures.filter((d) => d.returnedAt != null);
    const totalSec = ended.reduce((s, d) => s + (d.durationSec || 0), 0);
    const mistakes = ended.filter((d) => d.reason === 'mistake').length;
    const falseRate = ended.length > 0 ? Math.round((mistakes / ended.length) * 100) : 0;
    const unreasoned = ended.filter((d) => !d.reason);

    let unreasonedHtml = '';
    if (unreasoned.length > 0) {
      unreasonedHtml =
        '<div class="unreasoned-list">' +
          unreasoned.map((d) => {
            const dt = new Date(d.leftAt);
            const hm = isNaN(dt.getTime()) ? '--:--' : pad2(dt.getHours()) + ':' + pad2(dt.getMinutes());
            return (
              '<div class="unreasoned-row">' +
                '<span>' + hm + ' から ' + escHtml(fmtDurationSec(d.durationSec || 0)) + '</span>' +
                '<button type="button" class="btn btn-xs btn-primary" data-dep-id="' + d.id + '">理由入力</button>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    }

    const det = state.detectionStatus;
    let detHtml = '';
    if (!det) {
      detHtml = '<p class="dim-text detection-line">最終検知を確認中…</p>';
    } else if (!det.reachable) {
      detHtml = '<p class="dim-text detection-line">最終検知を取得できませんでした。</p>';
    } else {
      const modeName = det.mode && MODE_META[det.mode] ? MODE_META[det.mode].label : '待機（引き戻しOFF）';
      detHtml += '<p class="detection-line">現在のGAS判定モード：<strong>' + escHtml(modeName) + '</strong>' +
        (det.paused ? '（一時停止中）' : '') + '</p>';
      if (det.lastEventTs) {
        detHtml += '<p class="detection-line">最終検知：<strong>' + escHtml(fmtDateTime(det.lastEventTs)) + '</strong>' +
          (det.lastEventApp ? '（' + escHtml(det.lastEventApp) + '）' : '') + '</p>';
      } else {
        detHtml += '<p class="dim-text detection-line">検知はまだ届いていません。</p>';
      }
    }

    sec.innerHTML =
      '<h2 class="card-title-sm">ショートカット検知・離脱記録</h2>' +
      '<div class="stats-grid">' +
        '<div><p class="stat-value mono">' + ended.length + '</p><p class="stat-label">離脱回数</p></div>' +
        '<div><p class="stat-value mono">' + Math.floor(totalSec / 60) + '<span class="stat-unit">分</span></p><p class="stat-label">離脱合計</p></div>' +
        '<div><p class="stat-value mono">' + falseRate + '<span class="stat-unit">%</span></p><p class="stat-label">誤検知率</p></div>' +
      '</div>' +
      unreasonedHtml +
      '<div class="detection-block">' + detHtml + '</div>';

    sec.querySelectorAll('button[data-dep-id]').forEach((btn) => {
      btn.addEventListener('click', () => openReasonModal(Number(btn.getAttribute('data-dep-id'))));
    });
  }

  // ---------- Block Detail / Completion Sheet ----------

  function openDetailModal(b) {
    state.detailBlockId = b.id;
    const meta = MODE_META[b.mode] || MODE_META.focus;
    $('detail-title').textContent = b.title;

    const actualVal = blockActualMinutes(b);
    const dispDur = blockDisplayDurationMin(b);
    const dispEnd = blockEndMin(b);
    const isHeld = Boolean(b.status === 'scheduled' && b.held_by_location);
    const isUnsyncedFixedStart = isFixedStartUnsyncedTask(b);
    const statusLabel = b.status === 'done'
      ? (unconfirmedKind(b) === 'none' ? '未実施（実績0分）' : unconfirmedKind(b) === 'auto' ? UNCONFIRMED_LABEL.auto : '完了（実績 ' + (actualVal != null ? actualVal : '?') + '分）')
      : (b.status === 'active' ? '実行中' : (isHeld ? 'ホールド中' : '予定'));

    const tags =
      '<span class="mode-pill" style="background-color:' + meta.color + ';">' + escHtml(meta.label) + '</span>' +
      '<span class="badge-tag">' + escHtml(statusLabel) + '</span>' +
      (isUnsyncedFixedStart ? '<span class="badge-tag warn-sync">授業開始で自動終了（Tasks未完了）</span>' : '') +
      (b.end_reason === 'fixed_start' && b.tasks_synced ? '<span class="badge-tag synced-ok">Tasks完了済み</span>' : '') +
      (isHeld ? '<span class="badge-tag hold">' + escHtml(holdReasonText(b)) + '</span>' : '') +
      (b.fixed ? '<span class="badge-tag">固定枠</span>' : '') +
      (b.pinned ? '<span class="badge-tag pin">手動配置（ピン留め）</span>' : '') +
      (b.split_group_id ? '<span class="badge-tag split">分割 #' + (b.split_index || 1) + '</span>' : '') +
      (b.taskId ? '<span class="badge-tag link">院試 Google Tasks 連動</span>' : '') +
      (b.overlapped_during_run ? '<span class="badge-tag overlap">同時進行あり</span>' : '');

    let actionBtns = '<div class="form-stack">';
    const nowM = businessNowMinutesForDisplay();
    const canFinishInSheet =
      isActiveBusinessDay() &&
      b.status !== 'done' &&
      (b.fixed
        ? (b.status === 'active' || (b.startMinutes <= nowM && nowM < b.startMinutes + b.durationMinutes))
        : (b.status === 'active' || (!isHeld && b.startMinutes <= nowM)));
    if (canFinishInSheet) {
      actionBtns += '<button type="button" id="btn-detail-complete" data-busy-lock class="btn btn-lg btn-primary btn-full">この作業終わり</button>';
    }
    if (!b.fixed && b.status === 'scheduled') {
      actionBtns += '<button type="button" id="btn-detail-split" data-busy-lock class="btn btn-md btn-outline btn-full">分割</button>';
    } else if (isActiveBusinessDay() && !b.fixed && b.status === 'active') {
      actionBtns += '<button type="button" id="btn-detail-split" data-busy-lock class="btn btn-md btn-outline btn-full">ここで区切る</button>';
    }
    if (isUnsyncedFixedStart) {
      actionBtns += '<button type="button" id="btn-detail-sync-task" data-busy-lock class="btn btn-lg btn-primary btn-full">Tasksを完了にする</button>';
    }
    if (isHeld) {
      actionBtns += '<button type="button" id="btn-detail-arrived-home" data-busy-lock class="btn btn-md btn-primary btn-full">自宅に戻った（ホールド解除）</button>';
    }
    if (b.status === 'done') {
      actionBtns += '<button type="button" id="btn-detail-uncomplete" data-busy-lock class="btn btn-md btn-outline-accent btn-full">取り消し（未完了に戻す）</button>';
    }
    actionBtns +=
      '<div class="form-buttons">' +
        '<button type="button" id="btn-detail-edit" class="btn btn-md btn-outline" style="flex:1;">編集</button>' +
        '<button type="button" id="btn-detail-delete" data-busy-lock class="btn btn-md btn-danger-outline" style="flex:1;">削除</button>' +
      '</div>';
    actionBtns += '</div>';

    let correctionHtml = '';
    if (b.status === 'done' && actualVal != null) {
      const inputInit = actualVal > 0 ? actualVal : Math.max(1, b.durationMinutes || 30);
      correctionHtml =
        '<div class="divider-block">' +
          '<p class="dim-text-xs" style="margin-bottom:8px;">実績（現在 ' + actualVal + '分）を訂正できます（タイムラインの高さにも即反映）。</p>' +
          '<div class="correction-row">' +
            '<div>' +
              '<label for="detail-actual-input" class="field-label">実績（分）</label>' +
              '<input id="detail-actual-input" type="number" inputmode="numeric" min="1" max="1440" class="field-input" value="' + inputInit + '" />' +
            '</div>' +
            '<button type="button" id="btn-detail-correct" data-busy-lock class="btn btn-md btn-outline-accent">訂正</button>' +
          '</div>' +
        '</div>';
    }

    const timeBoxLabel = (b.status === 'done' && actualVal != null && actualVal > 0) ? '実績' : '予定';
    const plannedSub = (b.status === 'done' && b.plannedDurationMinutes && b.plannedDurationMinutes !== dispDur)
      ? '（元予定 ' + b.plannedDurationMinutes + '分）'
      : '';
    $('detail-body').innerHTML =
      '<div class="detail-meta-row">' + tags + '</div>' +
      '<div class="detail-time-box mono">' +
        timeBoxLabel + '：' + fmtMin(b.startMinutes) + ' 〜 ' + fmtMin(dispEnd) +
        '（' + dispDur + '分）' + plannedSub +
        (b.startedAt ? '<br />開始：' + escHtml(fmtDateTime(b.startedAt)) : '') +
      '</div>' +
      actionBtns +
      correctionHtml;

    const bComp = $('btn-detail-complete');
    if (bComp) bComp.addEventListener('click', () => doCompleteBlock(b));
    const bSplit = $('btn-detail-split');
    if (bSplit) {
      bSplit.addEventListener('click', () => {
        closeDetailModal();
        openSplitModal(b, b.status === 'active' ? 'active' : 'scheduled');
      });
    }
    const bSyncTask = $('btn-detail-sync-task');
    if (bSyncTask) bSyncTask.addEventListener('click', () => doCompleteLinkedTask(b));
    const bArrHome = $('btn-detail-arrived-home');
    if (bArrHome) bArrHome.addEventListener('click', () => { closeDetailModal(); doSetCurrentPlace('home'); });
    const bUndo = $('btn-detail-uncomplete');
    if (bUndo) bUndo.addEventListener('click', () => doUncompleteBlock(b));
    $('btn-detail-edit').addEventListener('click', () => {
      closeDetailModal();
      openEditorModal(b);
    });
    $('btn-detail-delete').addEventListener('click', () => doDeleteBlock(b));
    const bCorr = $('btn-detail-correct');
    if (bCorr) {
      bCorr.addEventListener('click', () => {
        const val = Number($('detail-actual-input').value);
        if (!isFinite(val) || val < 1 || val > 1440) {
          showToast('実績は1〜1440分で入力してください。', { isError: true });
          return;
        }
        doCorrectActual(b.id, Math.round(val));
      });
    }

    $('detail-modal').classList.remove('hidden');
  }

  function closeDetailModal() {
    state.detailBlockId = null;
    $('detail-modal').classList.add('hidden');
  }

  // ---------- Block Split Modal (v18: scheduled 分割 / active ここで区切る) ----------

  function closeSplitModal() {
    state.splitBlockId = null;
    const modal = $('split-modal');
    if (modal) modal.classList.add('hidden');
  }

  async function doSplitBlock(block, params, mode) {
    if (state.busy) return;
    const prevSnap = captureStateSnapshot();
    const reqId = newUuid();
    const payload = Object.assign({ blockId: block.id, date: state.date }, params || {});
    state.busy = true;
    state.writeGen++;
    renderBusyButtons();
    try {
      const res = await apiCall('splitBlock', payload, Object.assign({ request_id: reqId }, payload));
      closeSplitModal();
      if (res && res.day) {
        applyDayPayload(res.day, res);
      }
      renderAll();
      if (mode === 'active') {
        const secondPart = Array.isArray(res && res.parts)
          ? res.parts.find((p) => p.id === res.second_block_id)
          : null;
        const whenStr = secondPart ? fmtMin(secondPart.startMinutes) : '10分後';
        showToast('ここで区切りました（残りを ' + whenStr + ' に配置）');
      } else {
        const base = (res && res.split_base_title) || block.split_base_title || block.title;
        showToast('「' + base + '」を分割しました');
      }
    } catch (err) {
      if (!err.isAuthError) {
        restoreStateSnapshot(prevSnap);
        showToast(err.message || 'ブロックの分割に失敗しました。', { isError: true });
      }
    } finally {
      state.busy = false;
      state.writeGen++;
      renderBusyButtons();
    }
  }

  function openSplitModal(block, modeOpt) {
    if (!block || block.fixed || block.status === 'done') return;
    const mode = modeOpt || (block.status === 'active' ? 'active' : 'scheduled');
    state.splitBlockId = block.id;

    const baseTitle = String(block.split_base_title || block.title || '').trim();
    const curIndex = block.split_group_id ? Math.max(1, Math.floor(Number(block.split_index) || 1)) : 1;
    const origDur = Math.max(1, Math.round(Number(block.durationMinutes) || 30));

    const modalTitle = $('split-modal-title');
    if (modalTitle) {
      modalTitle.textContent = mode === 'active' ? 'ここで区切る（途中分割）' : 'ブロックを分割';
    }

    const bodyEl = $('split-modal-body');
    if (!bodyEl) return;

    if (mode === 'active') {
      const startMs = (block.startedAt && !isNaN(Date.parse(block.startedAt)))
        ? Date.parse(block.startedAt)
        : blockStartMs(state.date, block.startMinutes);
      const elapsed = Math.max(1, Math.round((Date.now() - startMs) / 60000));
      const defaultSecond = Math.max(5, origDur - elapsed);
      const nowMin = minutesOfDayNow();

      const buildActivePreviewHtml = (secMin) => {
        const safeSec = Math.max(5, Math.round(Number(secMin) || defaultSecond));
        const secStart = Math.min(1440 - safeSec, nowMin + 10);
        return (
          '<div class="split-preview-item">' +
            '<span class="split-preview-name">' + escHtml(baseTitle + '-' + curIndex) + '（完了）</span>' +
            '<span class="split-preview-time mono">' + elapsed + '分（実績）</span>' +
          '</div>' +
          '<div class="split-preview-item">' +
            '<span class="split-preview-name">' + escHtml(baseTitle + '-' + (curIndex + 1)) + '（予定）</span>' +
            '<span class="split-preview-time mono">' + fmtMin(secStart) + '〜' + fmtMin(secStart + safeSec) + '（' + safeSec + '分）</span>' +
          '</div>'
        );
      };

      bodyEl.innerHTML =
        '<form id="split-form" class="form-stack">' +
          '<p class="dim-text-xs">いままでの経過時間（<strong>' + elapsed + '分</strong>）を完了し、残りを10分後に予定配置します。Google Tasks 連動と実績平均は最終パーツ完了時に反映されます。</p>' +
          '<div id="split-preview" class="split-preview-box">' + buildActivePreviewHtml(defaultSecond) + '</div>' +
          '<div>' +
            '<label for="split-second-min" class="field-label">残りパーツの長さ（分・最小5分）</label>' +
            '<input id="split-second-min" type="number" inputmode="numeric" min="5" max="720" class="field-input" value="' + defaultSecond + '" />' +
          '</div>' +
          '<p id="split-form-error" class="form-error hidden" role="alert"></p>' +
          '<div class="form-buttons">' +
            '<button type="submit" id="btn-split-confirm" data-busy-lock class="btn btn-md btn-primary">ここで区切る</button>' +
            '<button type="button" id="btn-split-cancel" class="btn btn-md btn-outline">キャンセル</button>' +
          '</div>' +
        '</form>';

      const secInput = $('split-second-min');
      if (secInput) {
        secInput.addEventListener('input', () => {
          const prev = $('split-preview');
          if (prev) prev.innerHTML = buildActivePreviewHtml(secInput.value);
        });
      }
      const cancelBtn = $('btn-split-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', closeSplitModal);
      const form = $('split-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          const errEl = $('split-form-error');
          const secVal = Math.round(Number($('split-second-min').value));
          if (!isFinite(secVal) || secVal < 5 || secVal > 720) {
            if (errEl) {
              errEl.textContent = '残りパーツの長さは 5〜720 分で指定してください。';
              errEl.classList.remove('hidden');
            }
            return;
          }
          if (errEl) errEl.classList.add('hidden');
          doSplitBlock(block, { secondMinutes: secVal, nowMs: Date.now() }, 'active');
        });
      }
    } else {
      const defaultFirst = Math.max(5, Math.floor(origDur / 2));
      const defaultSecond = Math.max(5, origDur - defaultFirst);

      const buildScheduledPreviewHtml = (fMin, sMin) => {
        const f = Math.max(5, Math.round(Number(fMin) || defaultFirst));
        const s = Math.max(5, Math.round(Number(sMin) || defaultSecond));
        const p1Start = block.startMinutes;
        const p1End = p1Start + f;
        const p2End = p1End + s;
        return (
          '<div class="split-preview-item">' +
            '<span class="split-preview-name">' + escHtml(baseTitle + '-' + curIndex) + '</span>' +
            '<span class="split-preview-time mono">' + fmtMin(p1Start) + '〜' + fmtMin(p1End) + '（' + f + '分）</span>' +
          '</div>' +
          '<div class="split-preview-item">' +
            '<span class="split-preview-name">' + escHtml(baseTitle + '-' + (curIndex + 1)) + '</span>' +
            '<span class="split-preview-time mono">' + fmtMin(p1End) + '〜' + fmtMin(p2End) + '（' + s + '分）</span>' +
          '</div>'
        );
      };

      bodyEl.innerHTML =
        '<form id="split-form" class="form-stack">' +
          '<p class="dim-text-xs">分割後の後半ブロックは直後に配置されます（タイムライン編集でドラッグ移動できます）。</p>' +
          '<div id="split-preview" class="split-preview-box">' + buildScheduledPreviewHtml(defaultFirst, defaultSecond) + '</div>' +
          '<div class="field-row">' +
            '<div>' +
              '<label for="split-first-min" class="field-label">前半（分・最小5分）</label>' +
              '<input id="split-first-min" type="number" inputmode="numeric" min="5" max="720" class="field-input" value="' + defaultFirst + '" />' +
            '</div>' +
            '<div>' +
              '<label for="split-second-min" class="field-label">後半（分・最小5分）</label>' +
              '<input id="split-second-min" type="number" inputmode="numeric" min="5" max="720" class="field-input" value="' + defaultSecond + '" />' +
            '</div>' +
          '</div>' +
          '<p id="split-form-error" class="form-error hidden" role="alert"></p>' +
          '<div class="form-buttons">' +
            '<button type="submit" id="btn-split-confirm" data-busy-lock class="btn btn-md btn-primary">分割する</button>' +
            '<button type="button" id="btn-split-cancel" class="btn btn-md btn-outline">キャンセル</button>' +
          '</div>' +
        '</form>';

      const firstInput = $('split-first-min');
      const secInput = $('split-second-min');
      const syncPreview = () => {
        const prev = $('split-preview');
        if (prev && firstInput && secInput) {
          prev.innerHTML = buildScheduledPreviewHtml(firstInput.value, secInput.value);
        }
      };
      if (firstInput) firstInput.addEventListener('input', syncPreview);
      if (secInput) secInput.addEventListener('input', syncPreview);
      const cancelBtn = $('btn-split-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', closeSplitModal);
      const form = $('split-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          const errEl = $('split-form-error');
          const fVal = Math.round(Number($('split-first-min').value));
          const sVal = Math.round(Number($('split-second-min').value));
          if (!isFinite(fVal) || fVal < 5 || fVal > 720 || !isFinite(sVal) || sVal < 5 || sVal > 720) {
            if (errEl) {
              errEl.textContent = '前半・後半はそれぞれ 5〜720 分で指定してください。';
              errEl.classList.remove('hidden');
            }
            return;
          }
          if (errEl) errEl.classList.add('hidden');
          doSplitBlock(block, { firstMinutes: fVal, secondMinutes: sVal }, 'scheduled');
        });
      }
    }

    $('split-modal').classList.remove('hidden');
  }

  // ---------- Place / Location Manual Switch Modal (v13) ----------

  function openPlaceModal() {
    const loc = state.locationState || { current_place: 'unknown', current_place_label: '不明', places: [], location_log: [] };
    const curKey = loc.current_place || 'unknown';
    const curLabel = loc.current_place_label || placeDisplayLabel(curKey);
    const updatedStr = loc.current_place_updated_at ? fmtDateTime(loc.current_place_updated_at) : '未記録';

    const baseChoices = [
      { key: 'campus', label: '大学' },
      { key: 'library', label: '図書館' },
      { key: 'transit', label: '移動中' },
      { key: 'out', label: '外出中' },
      { key: 'unknown', label: '不明（ホールド無効）' }
    ];
    if (Array.isArray(loc.places)) {
      loc.places.forEach((p) => {
        if (p && p.kind === 'building' && p.place_key) {
          if (!baseChoices.some((x) => x.key === p.place_key)) {
            baseChoices.push({ key: p.place_key, label: p.label || p.place_key.replace(/^building:/, '') });
          }
        }
      });
    }

    const choicesHtml = baseChoices.map((c) =>
      '<button type="button" class="place-choice-btn' + (curKey === c.key ? ' is-current' : '') + '" data-place-key="' + escHtml(c.key) + '">' +
        escHtml(c.label) +
      '</button>'
    ).join('');

    const logs = Array.isArray(loc.location_log) ? loc.location_log.slice(-5).reverse() : [];
    const logsHtml = logs.length > 0
      ? '<div class="divider-block">' +
          '<p class="dim-text-xs">最近の位置イベント（直近' + logs.length + '件）</p>' +
          '<ul class="location-log-list">' +
            logs.map((l) =>
              '<li class="location-log-item mono">' +
                escHtml(fmtDateTime(l.at)) + ' [' + escHtml(l.place) + ':' + escHtml(l.event) + '] ' + escHtml(l.action_taken || '') +
              '</li>'
            ).join('') +
          '</ul>' +
        '</div>'
      : '';

    $('place-modal-body').innerHTML =
      '<div class="form-stack">' +
        '<div class="detail-time-box">' +
          '現在の判定：<strong>📍' + escHtml(curLabel) + '</strong>' +
          '<br /><span class="dim-text-xs">更新：' + escHtml(updatedStr) + '</span>' +
        '</div>' +
        '<button type="button" id="btn-place-home-quick" data-busy-lock class="btn btn-lg btn-primary btn-full">' +
          '自宅に戻った（自宅切替・ホールド解除）' +
        '</button>' +
        '<div>' +
          '<span class="field-label">その他の場所へ手動切替</span>' +
          '<div class="place-options-grid">' + choicesHtml + '</div>' +
        '</div>' +
      '</div>' +
      logsHtml;

    const btnHomeQuick = $('btn-place-home-quick');
    if (btnHomeQuick) btnHomeQuick.addEventListener('click', () => doSetCurrentPlace('home'));
    $('place-modal-body').querySelectorAll('button[data-place-key]').forEach((btn) => {
      btn.addEventListener('click', () => doSetCurrentPlace(btn.getAttribute('data-place-key')));
    });

    $('place-modal').classList.remove('hidden');
  }

  function closePlaceModal() {
    $('place-modal').classList.add('hidden');
  }

  // ---------- Add / Edit Modal (with Unplaced Candidates Picker) ----------

  function candidateCategoryClass(cat) {
    const c = String(cat || '');
    if (c.indexOf('院試') >= 0) return 'cat-grad';
    if (c.indexOf('対策') >= 0 || c.indexOf('テスト') >= 0) return 'cat-exam';
    if (c.indexOf('予習') >= 0) return 'cat-preview';
    if (c.indexOf('課題') >= 0) return 'cat-assign';
    return 'cat-other';
  }

  function buildCandidatesSectionHtml(candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return '';
    const selectedId = state.selectedCandidate ? String(state.selectedCandidate.id) : '';
    const listHtml = candidates.map((c) => {
      const cidStr = String(c.id || '');
      const selectedCls = (selectedId && cidStr === selectedId) ? ' is-selected' : '';
      return (
        '<div class="candidate-row" data-cand-row-id="' + escHtml(cidStr) + '">' +
          '<button type="button" class="candidate-card' + selectedCls + '" data-cand-id="' + escHtml(cidStr) + '">' +
            '<span class="cat-badge ' + candidateCategoryClass(c.category) + '">' + escHtml(c.category || '課題') + '</span>' +
            '<span class="cand-name">' + escHtml(c.title) + '</span>' +
            '<span class="cand-dur mono">' + Math.round(Number(c.duration_min || 30)) + '分</span>' +
          '</button>' +
          '<button type="button" class="candidate-dismiss-btn" data-dismiss-cand-id="' + escHtml(cidStr) + '" ' +
            'aria-label="候補を削除" title="今日の一覧から除外">×</button>' +
        '</div>'
      );
    }).join('');
    const bannerHidden = selectedId ? '' : ' hidden';
    const bannerLabel = state.selectedCandidate ? ('候補選択中：' + escHtml(state.selectedCandidate.title)) : '';
    return (
      '<div id="candidates-section" class="candidates-section">' +
        '<div class="candidates-head">' +
          '<p class="candidates-title">今日入れられなかった候補（' + candidates.length + '件）</p>' +
          '<span class="dim-text-xs">タップで自動入力 / ×で除外</span>' +
        '</div>' +
        '<div class="candidates-list">' + listHtml + '</div>' +
        '<div id="selected-cand-banner" class="selected-cand-banner' + bannerHidden + '">' +
          '<span id="selected-cand-text">' + bannerLabel + '</span>' +
          '<button type="button" id="btn-clear-candidate" class="btn btn-xs btn-outline">選択解除</button>' +
        '</div>' +
      '</div>'
    );
  }

  async function doDismissCandidate(cand, rerenderCandidatesFn, clearSelectionFn) {
    if (!cand || typeof cand !== 'object') return;
    const prevSnap = captureStateSnapshot();
    const prevSelected = state.selectedCandidate;
    const cid = String(cand.id || '').trim();
    const tid = extractBlockTaskId(cand);
    const rawTitle = String(cand.title || '').trim();
    const normTitle = normalizeCandidateTitle(rawTitle);

    // 楽観的更新：即座にローカル state から候補を除去し dismissed リストへ追加
    state.unplacedCandidates = (state.unplacedCandidates || []).filter((item) => {
      if (!item || typeof item !== 'object') return false;
      const itemCid = String(item.id || '').trim();
      const itemTid = extractBlockTaskId(item);
      const itemNorm = normalizeCandidateTitle(item.title);
      if (cid && itemCid === cid) return false;
      if (tid && itemTid && itemTid === tid) return false;
      if (normTitle && itemNorm && itemNorm === normTitle) return false;
      return true;
    });
    if (cid && !state.dismissedCandidateIds.includes(cid)) state.dismissedCandidateIds.push(cid);
    if (tid && !state.dismissedCandidateIds.includes(tid)) state.dismissedCandidateIds.push(tid);
    if (normTitle && !state.dismissedCandidateTitles.includes(normTitle)) state.dismissedCandidateTitles.push(normTitle);

    if (state.selectedCandidate && (
      (cid && String(state.selectedCandidate.id) === cid) ||
      (normTitle && normalizeCandidateTitle(state.selectedCandidate.title) === normTitle)
    )) {
      if (typeof clearSelectionFn === 'function') clearSelectionFn(true);
      else state.selectedCandidate = null;
    }

    updateAddButtonBadges();
    if (typeof rerenderCandidatesFn === 'function') rerenderCandidatesFn();

    const dismissParams = {
      date: state.date,
      candidateId: cid || undefined,
      taskId: tid || undefined,
      title: rawTitle || undefined
    };

    try {
      const res = await apiCall(
        'dismissCandidate',
        dismissParams,
        Object.assign({ request_id: newUuid() }, dismissParams)
      );
      if (res && res.day) {
        applyDayPayload(res.day, res);
      } else {
        updateAddButtonBadges();
      }
      const modal = $('editor-modal');
      if (modal && !modal.classList.contains('hidden') && typeof rerenderCandidatesFn === 'function') {
        rerenderCandidatesFn();
      }
      showToast('候補「' + (rawTitle || cid) + '」を今日の一覧から削除しました。');
    } catch (err) {
      if (!err.isAuthError) {
        restoreStateSnapshot(prevSnap);
        state.selectedCandidate = prevSelected;
        const modal = $('editor-modal');
        if (modal && !modal.classList.contains('hidden') && typeof rerenderCandidatesFn === 'function') {
          rerenderCandidatesFn();
        }
        showToast(err.message || '候補の削除に失敗しました。', { isError: true });
      }
    }
  }

  function openEditorModal(editingBlock) {
    const isEdit = Boolean(editingBlock);
    state.editorEditingId = isEdit ? editingBlock.id : null;
    state.selectedCandidate = null;
    state.formPlacementMode = 'push';
    $('editor-modal-title').textContent = isEdit ? 'ブロックを編集' : 'ブロックを追加';

    const isEditDone = isEdit && editingBlock.status === 'done';
    const initial = isEdit
      ? {
        title: editingBlock.title,
        startMinutes: editingBlock.startMinutes,
        durationMinutes: isEditDone ? blockDisplayDurationMin(editingBlock) : editingBlock.durationMinutes,
        mode: editingBlock.mode,
        fixed: editingBlock.fixed,
        pinned: Boolean(editingBlock.pinned)
      }
      : {
        title: '',
        startMinutes: Math.min(Math.floor(minutesOfDayNow() / 5) * 5 + 5, 1435),
        durationMinutes: 30,
        mode: 'focus',
        fixed: false,
        pinned: false
      };

    state.formMode = initial.mode;
    state.formDurationTouched = false;
    state.lastEstimateQuery = '';

    // 未配置候補セクション（ブロック追加時かつ表示日の blocks[] / dismissed に該当しない候補が1件以上あるときのみ表示・v17）
    const initialCandidates = !isEdit ? getAvailableUnplacedCandidates() : [];
    const candidatesSlotHtml = !isEdit
      ? '<div id="candidates-section-slot">' + buildCandidatesSectionHtml(initialCandidates) + '</div>'
      : '';

    const modeList = (isEdit && initial.mode === 'break') ? ALL_MODE_ORDER : CREATE_MODE_ORDER;
    const modePillsHtml = modeList.map((mo) => {
      const m = MODE_META[mo];
      const active = mo === initial.mode;
      return (
        '<button type="button" class="mode-choice" data-mode="' + mo + '" aria-pressed="' + active + '" ' +
          'style="border-color:' + m.color + ';background-color:' + (active ? m.color : 'var(--bg)') + ';color:' + (active ? '#fff' : 'var(--text)') + ';">' +
          escHtml(m.label) +
        '</button>'
      );
    }).join('');

    const placementHtml = !isEdit
      ? '<div>' +
          '<span class="field-label">配置モード</span>' +
          '<div class="mode-switch" role="radiogroup" aria-label="追加時の配置モード">' +
            '<button type="button" id="btn-place-push" role="radio" aria-checked="true" class="mode-switch-btn active">押し出し</button>' +
            '<button type="button" id="btn-place-overlap" role="radio" aria-checked="false" class="mode-switch-btn">重なり</button>' +
          '</div>' +
        '</div>'
      : '';

    $('editor-modal-body').innerHTML =
      candidatesSlotHtml +
      '<form id="block-form" class="form-stack">' +
        '<div>' +
          '<label for="block-title" class="field-label">タイトル</label>' +
          '<input id="block-title" type="text" maxlength="100" class="field-input" placeholder="例：線形代数の演習" value="' + escHtml(initial.title) + '" />' +
          '<p id="estimate-hint" class="estimate-hint hidden"></p>' +
        '</div>' +
        '<div class="field-row">' +
          '<div>' +
            '<label for="block-start" class="field-label">開始時刻</label>' +
            '<input id="block-start" type="time" class="field-input" value="' + fmtMin(Math.min(initial.startMinutes, 1439)) + '" />' +
          '</div>' +
          '<div>' +
            '<label for="block-duration" class="field-label">' + (isEditDone ? '実績（分）' : '長さ（分）') + '</label>' +
            '<input id="block-duration" type="number" inputmode="numeric" min="1" max="720" class="field-input" value="' + initial.durationMinutes + '" />' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<span class="field-label">モード</span>' +
          '<div id="mode-pills" class="mode-pills">' + modePillsHtml + '</div>' +
        '</div>' +
        placementHtml +
        '<label class="checkbox-row">' +
          '<input id="block-fixed" type="checkbox"' + (initial.fixed ? ' checked' : '') + ' />' +
          '<span>固定ブロック（授業・バイトなど、自動調整でも動かさない）</span>' +
        '</label>' +
        (isEdit
          ? '<label class="checkbox-row">' +
              '<input id="block-pinned" type="checkbox"' + (initial.pinned ? ' checked' : '') + ' />' +
              '<span>ピン留め（自動押し出し・前倒し・refreshから保護）</span>' +
            '</label>'
          : '') +
        '<p id="block-form-error" class="form-error hidden" role="alert"></p>' +
        '<div class="form-buttons">' +
          '<button type="submit" data-busy-lock class="btn btn-md btn-primary">' + (isEdit ? '保存する' : '追加する') + '</button>' +
          '<button type="button" id="btn-form-cancel" class="btn btn-md btn-outline">キャンセル</button>' +
        '</div>' +
      '</form>';

    const body = $('editor-modal-body');

    const applyModeSelection = (newMode) => {
      state.formMode = MODE_META[newMode] ? newMode : 'focus';
      body.querySelectorAll('#mode-pills .mode-choice').forEach((other) => {
        const mo = other.getAttribute('data-mode');
        const active = mo === state.formMode;
        other.setAttribute('aria-pressed', String(active));
        other.style.backgroundColor = active ? MODE_META[mo].color : 'var(--bg)';
        other.style.color = active ? '#fff' : 'var(--text)';
      });
    };

    body.querySelectorAll('#mode-pills .mode-choice').forEach((btn) => {
      btn.addEventListener('click', () => applyModeSelection(btn.getAttribute('data-mode')));
    });

    // 配置モード（押し出し / 重なり）切替
    if (!isEdit) {
      const btnPlacePush = $('btn-place-push');
      const btnPlaceOverlap = $('btn-place-overlap');
      const syncPlaceUi = () => {
        const isPush = state.formPlacementMode === 'push';
        if (btnPlacePush) {
          btnPlacePush.classList.toggle('active', isPush);
          btnPlacePush.setAttribute('aria-checked', String(isPush));
        }
        if (btnPlaceOverlap) {
          btnPlaceOverlap.classList.toggle('active', !isPush);
          btnPlaceOverlap.setAttribute('aria-checked', String(!isPush));
        }
      };
      if (btnPlacePush) btnPlacePush.addEventListener('click', () => { state.formPlacementMode = 'push'; syncPlaceUi(); });
      if (btnPlaceOverlap) btnPlaceOverlap.addEventListener('click', () => { state.formPlacementMode = 'overlap'; syncPlaceUi(); });
    }

    // 未配置候補タップ選択・選択解除・手動 × 削除（v17）
    const clearCandidateSelection = (resetFields) => {
      state.selectedCandidate = null;
      const scope = $('candidates-section-slot') || body;
      scope.querySelectorAll('.candidate-card').forEach((el) => el.classList.remove('is-selected'));
      const banner = $('selected-cand-banner');
      if (banner) banner.classList.add('hidden');
      if (resetFields) {
        const titleEl = $('block-title');
        const durEl = $('block-duration');
        if (titleEl) titleEl.value = '';
        if (durEl) durEl.value = '30';
        state.formDurationTouched = false;
        applyModeSelection('focus');
      }
    };

    const bindCandidateEvents = (container, currentCandidates) => {
      if (!container || !Array.isArray(currentCandidates) || currentCandidates.length === 0) return;
      container.querySelectorAll('.candidate-card').forEach((card) => {
        card.addEventListener('click', () => {
          const cid = card.getAttribute('data-cand-id');
          if (state.selectedCandidate && String(state.selectedCandidate.id) === String(cid)) {
            clearCandidateSelection(true);
            return;
          }
          const cand = currentCandidates.find((x) => String(x.id) === String(cid));
          if (!cand) return;
          state.selectedCandidate = cand;
          container.querySelectorAll('.candidate-card').forEach((el) => {
            el.classList.toggle('is-selected', el.getAttribute('data-cand-id') === String(cid));
          });
          $('block-title').value = cand.title;
          $('block-duration').value = String(Math.max(1, Math.round(Number(cand.duration_min || 30))));
          state.formDurationTouched = true;
          applyModeSelection(cand.mode || 'focus');
          const estHint = $('estimate-hint');
          if (estHint) estHint.classList.add('hidden');
          const banner = $('selected-cand-banner');
          const bannerText = $('selected-cand-text');
          if (banner && bannerText) {
            bannerText.textContent = '候補選択中：' + cand.title;
            banner.classList.remove('hidden');
          }
        });
      });
      container.querySelectorAll('.candidate-dismiss-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          const cid = btn.getAttribute('data-dismiss-cand-id');
          const cand = currentCandidates.find((x) => String(x.id) === String(cid));
          if (!cand) return;
          doDismissCandidate(cand, refreshCandidatesInModal, clearCandidateSelection);
        });
      });
      const clearBtn = $('btn-clear-candidate');
      if (clearBtn) clearBtn.addEventListener('click', () => clearCandidateSelection(true));
    };

    const refreshCandidatesInModal = () => {
      if (isEdit) return;
      const avail = getAvailableUnplacedCandidates();
      const slot = $('candidates-section-slot');
      if (slot) {
        slot.innerHTML = buildCandidatesSectionHtml(avail);
        bindCandidateEvents(slot, avail);
      }
    };

    if (!isEdit && initialCandidates.length > 0) {
      bindCandidateEvents(body, initialCandidates);
    }

    $('block-duration').addEventListener('input', () => { state.formDurationTouched = true; });

    if (!isEdit) {
      $('block-title').addEventListener('input', (e) => {
        const q = e.target.value.trim();
        // 手動でタイトルを大きく書き換えた場合は候補選択を解除して通常入力へ切り替え
        if (state.selectedCandidate && q !== state.selectedCandidate.title) {
          clearCandidateSelection(false);
        }
        if (state.estimateTimer) clearTimeout(state.estimateTimer);
        const hintEl = $('estimate-hint');
        if (!q) { hintEl.classList.add('hidden'); return; }
        state.estimateTimer = setTimeout(async () => {
          state.lastEstimateQuery = q;
          try {
            const est = await apiCall('getTaskEstimate', { title: q });
            if (state.lastEstimateQuery !== q) return;
            const el = $('estimate-hint');
            if (!el) return;
            if (est.found) {
              const rounded = Math.max(1, Math.round(est.averageMinutes));
              el.textContent = '過去の平均実績：約' + rounded + '分（' + est.count + '回）' +
                (est.count >= MIN_ESTIMATE_SAMPLES ? '（自動反映）' : '（5回以上で自動採用）');
              el.classList.remove('hidden');
              if (est.count >= MIN_ESTIMATE_SAMPLES && !state.formDurationTouched) {
                const durInput = $('block-duration');
                if (durInput) durInput.value = String(rounded);
              }
            } else {
              el.classList.add('hidden');
            }
          } catch (err) {}
        }, 450);
      });
    }

    $('btn-form-cancel').addEventListener('click', closeEditorModal);

    $('block-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const errEl = $('block-form-error');
      const title = $('block-title').value.trim();
      const startVal = $('block-start').value;
      const durVal = Number($('block-duration').value);
      const fixed = $('block-fixed').checked;
      const pinnedEl = $('block-pinned');

      if (!title) {
        errEl.textContent = 'タイトルを入力してください。';
        errEl.classList.remove('hidden');
        return;
      }
      const parts = startVal.split(':').map(Number);
      if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) {
        errEl.textContent = '開始時刻を入力してください。';
        errEl.classList.remove('hidden');
        return;
      }
      if (!isFinite(durVal) || durVal < 1 || durVal > 720) {
        errEl.textContent = '長さは1〜720分で入力してください。';
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');

      const values = {
        title: title,
        startMinutes: parts[0] * 60 + parts[1],
        durationMinutes: Math.round(durVal),
        mode: state.formMode,
        fixed: fixed
      };
      if (pinnedEl) values.pinned = pinnedEl.checked;
      if (isEditDone) {
        values.actualMinutes = Math.round(durVal);
      }
      if (!isEdit) {
        values.placement_mode = state.formPlacementMode;
        if (state.selectedCandidate) {
          values.candidate_id = state.selectedCandidate.id;
          values.source_candidate = state.selectedCandidate;
          values.meta = state.selectedCandidate.meta || {};
        }
      }
      if (isEdit) doUpdateBlock(editingBlock.id, values);
      else doAddBlock(values);
    });

    $('editor-modal').classList.remove('hidden');
    if (!isEdit && initialCandidates.length === 0) $('block-title').focus();
  }

  function closeEditorModal() {
    state.editorEditingId = null;
    state.selectedCandidate = null;
    $('editor-modal').classList.add('hidden');
  }

  // ---------- 1-Second Live Timer Tick ----------

  function tickTimer() {
    if (!state.sessionToken || state.loading || state.error || state.drag) return;
    const model = computeActiveModels();
    const sig = buildRenderSignature(model);
    if (sig !== state.lastRenderSignature) {
      renderAll();
      return;
    }

    renderTopStatus(model);
    renderPlaceBadge();

    // 進行中カード（単体・複数同時進行すべて）のタイマーを1秒更新
    document.querySelectorAll('[data-timer-id]').forEach((el) => {
      const id = Number(el.getAttribute('data-timer-id'));
      const blk = state.blocks.find((b) => b.id === id);
      if (!blk) return;
      const rem = remainingSecForBlock(blk, model.nowMs);
      el.textContent = fmtCountdown(rem);
      el.classList.toggle('overdue', rem < 0);
    });

    // ホームの左上のタイマー：経過時間（+mm:ss）
    document.querySelectorAll('[data-elapsed-id]').forEach((el) => {
      const id = Number(el.getAttribute('data-elapsed-id'));
      const blk = state.blocks.find((b) => b.id === id);
      if (!blk) return;
      el.textContent = fmtElapsed(blockElapsedSec(blk, model.nowMs));
      el.classList.toggle('overdue', remainingSecForBlock(blk, model.nowMs) < 0);
    });

    // v24：左上のタイマーの進み具合の輪
    document.querySelectorAll('[data-ring-id]').forEach((el) => {
      const id = Number(el.getAttribute('data-ring-id'));
      const blk = state.blocks.find((b) => b.id === id);
      if (!blk) return;
      const p = blockProgress(blk, model.nowMs);
      el.querySelector('.w-ring-fg').setAttribute('stroke-dasharray', p.pct + ' 100');
      el.classList.toggle('is-over', p.over);
    });

    // 一時停止カウントダウン
    const pauseEl = $('pause-countdown-text');
    const det = state.detectionStatus;
    if (pauseEl && det && det.pausedUntilMs) {
      const remSec = Math.round((det.pausedUntilMs - Date.now()) / 1000);
      if (remSec <= 0) {
        det.paused = false;
        det.pausedUntilMs = null;
        renderAll();
      } else {
        pauseEl.textContent = '一時停止中（残り ' + fmtDurationSec(remSec) + '）';
      }
    }

    // 現在時刻ラインの位置を滑らかに更新（現在の拡大倍率 pxPerMin に連動）
    if (model.isToday) {
      const nowExact = exactMinutesOfDayNow();
      const fullLine = $('full-timeline-grid') && $('full-timeline-grid').querySelector('[data-now-line]');
      if (fullLine) {
        fullLine.style.top = Math.round((nowExact - FULL_START_MIN) * getFullPxPerMin()) + 'px';
        const tag = fullLine.querySelector('.cal-now-tag');
        if (tag) tag.textContent = fmtMin(Math.floor(nowExact));
      }
    }
  }

  // ---------- Modals (Reason & Menu) ----------

  function openReasonModal(depId) {
    const dep = state.departures.find((d) => d.id === depId);
    if (!dep) return;
    state.pendingReasonId = depId;
    $('reason-modal-desc').textContent = fmtDurationSec(dep.durationSec || 0) + 'の離脱が記録されました。何をしていましたか？';
    const grid = $('reason-grid');
    grid.innerHTML = REASON_OPTIONS.map((r) =>
      '<button type="button" class="reason-choice" data-busy-lock data-reason="' + r.value + '">' + escHtml(r.label) + '</button>'
    ).join('');
    grid.querySelectorAll('button[data-reason]').forEach((btn) => {
      btn.addEventListener('click', () => doSetDepartureReason(depId, btn.getAttribute('data-reason')));
    });
    $('reason-modal').classList.remove('hidden');
  }

  function closeReasonModal() {
    state.pendingReasonId = null;
    $('reason-modal').classList.add('hidden');
  }

  function updateMenuModalFields() {
    const cfg = getActiveConfig();
    $('settings-email').textContent = state.email || '未ログイン';
    $('settings-expires').textContent = state.expiresAt ? fmtDateTime(state.expiresAt) : '—';
    $('settings-rev').textContent = 'schema v' + state.schemaVersion + ' / rev ' + state.rev;
    $('settings-gas-url').textContent = cfg.gasUrl || '未設定';
    $('settings-client-id').textContent = cfg.clientId || '未設定';
    $('input-gas-url').value = cfg.overrideGasUrl;
    $('input-client-id').value = cfg.overrideClientId;

    // 右上メニュー最下部のバージョン表記（「画面 vXX」）
    const verText = cfg.appVersion.startsWith('v') ? cfg.appVersion : ('v' + cfg.appVersion);
    $('menu-app-version').textContent = '画面 ' + verText;

    const loggedIn = Boolean(state.sessionToken);
    $('btn-sync-now').classList.toggle('hidden', !loggedIn);
    $('btn-logout').classList.toggle('hidden', !loggedIn);
  }

  // ---------- v46：声と気持ちの設定 ----------
  const VOICE_STATE_TEXT = {
    idle: 'まだ準備していません（最初に話すときに声のモデル 約3.1MB を取ります）',
    loading: '声の準備中…',
    ready: '話せます',
    offline: '電波がないので声のモデルを取れません（吹き出しだけ出します。電波が戻ったら取り直します）',
    error: '声の準備に失敗しました（吹き出しだけ出します）',
    unsupported: 'この端末では声を作れません（吹き出しだけ出します）'
  };
  const VOICE_REASON_TEXT = { nosimd: 'WebAssembly SIMD がありません', nowasm: 'WebAssembly がありません', noworker: 'Worker が使えません',
    insecure: '安全な接続（https）ではありません', noaudio: '音を鳴らせません', download: '声のモデルを取れませんでした', init: '声のモデルを読めませんでした', worker: '裏方が止まりました' };

  function currentBlockForKind() {
    const running = state.blocks.filter((b) => b.status === 'active');
    if (running.length) return { b: running[0], now: true };
    const nowMin = (Date.now() - blockStartMs(state.date, 0)) / 60000;
    const next = state.blocks.filter((b) => b.status === 'scheduled' && b.startMinutes >= nowMin - 1).sort((x, y) => x.startMinutes - y.startMinutes)[0];
    return next ? { b: next, now: false } : null;
  }

  function renderVoiceSettings() {
    const V = window.FGVoice;
    if (!V || !$('voice-on')) return;
    const st = V.settings();
    $('voice-on').checked = Boolean(st.on);
    const S = V.status();
    // 取り込んだ声（add-voice で足した声）の名前も選べるように、モデルの声の一覧で選択肢を作り直す
    const names = (S.voices && S.voices.length ? S.voices : ['yamato', 'mio']).slice();
    if (names.indexOf(st.voice) < 0) names.push(st.voice);
    const sel = $('voice-name');
    if (sel.getAttribute('data-names') !== names.join(',')) {
      sel.innerHTML = names.map((n) => '<option value="' + escHtml(n) + '">' + escHtml(n) + '</option>').join('');
      sel.setAttribute('data-names', names.join(','));
    }
    sel.value = st.voice;
    let t = VOICE_STATE_TEXT[S.state] || S.state;
    if (S.state === 'loading' && S.progress) t += '（' + Math.round(S.progress * 100) + '%）';
    if (S.reason && VOICE_REASON_TEXT[S.reason]) t += '：' + VOICE_REASON_TEXT[S.reason];
    if (S.state === 'ready') t += S.source === 'local' ? '（取り込んだ声）' : '（chibi-tts ' + (S.voices || []).join('・') + '）';
    if (S.synthMs) t += '。最後に作った時間 ' + S.synthMs + 'ms';
    t += '。取っておいた声 ' + S.items + '件・' + Math.round(S.bytes / 1024) + 'KB';
    if (!st.on) t = '声で話しません（吹き出しだけ）';
    $('voice-status').textContent = t;
    // いまのブロックの種類
    const cb = currentBlockForKind();
    const K = window.FGKind && cb ? window.FGKind.of(cb.b) : null;
    $('voice-kind').textContent = K ? (cb.now ? 'いまのブロック' : '次のブロック') + '「' + cb.b.title + '」の種類：' + K.label + '（' + K.how + 'で判定）' : 'いまのブロックはありません';
    // 気持ち（段階2で地図に替わる。FGMood があればそちらが描く）
    const E = window.FGEmotion;
    // v48：気持ちの地図は「気持ち」の画面へ移した（openMoodModal）。FGMood がないときだけ、ここで文字を出す
    if (window.FGMood && window.FGMood.renderSettings) { /* 気持ちの画面で描く */ }
    else if (E) {
      const e = E.now();
      const f = (v) => (v >= 0 ? '+' : '') + v.toFixed(2);
      $('voice-emotion').textContent = '気持ち：' + e.zoneLabel + '（快 ' + f(e.p) + '・覚醒 ' + f(e.a) + '・コントロール感 ' + f(e.c) + '）';
    }
    // 読み
    const Y = window.FGYomi;
    if (Y) {
      const miss = Y.misses();
      $('voice-yomi-miss').innerHTML = miss.length ? '<p class="dim-text-xs">読めなかった語（押すと下の欄に入ります）：</p>' + miss.map((w) => '<button type="button" class="chip voice-miss" data-w="' + escHtml(w) + '">' + escHtml(w) + '</button>').join('') : '<p class="dim-text-xs">読めなかった語はありません</p>';
      const u = Y.userDict();
      const ks = Object.keys(u);
      $('voice-yomi-user').innerHTML = ks.length ? '<p class="dim-text-xs">足した読み：</p>' + ks.map((w) => '<div class="voice-yomi-item"><span>' + escHtml(w) + ' → ' + escHtml(u[w]) + '</span> <button type="button" class="btn btn-xs btn-outline voice-yomi-del" data-w="' + escHtml(w) + '">消す</button></div>').join('') : '';
    }
    V.voiceFileInfo().then((info) => {
      $('voice-file-status').textContent = info ? '取り込んだ声：' + info.name + '（' + Math.round(info.size / 1024) + 'KB）' : '取り込んだ声はありません';
      $('btn-voice-file-remove').classList.toggle('hidden', !info);
    });
  }

  function bindVoiceSettings() {
    const V = window.FGVoice;
    if (!V || !$('voice-on')) return;
    $('voice-on').addEventListener('change', (e) => { V.set({ on: e.target.checked }); renderVoiceSettings(); });
    $('voice-name').addEventListener('change', (e) => { V.set({ voice: e.target.value }); renderVoiceSettings(); });
    $('btn-voice-test').addEventListener('click', () => {
      const text = 'こんにちは、今日もいっしょにがんばろうね';
      V.say({ text: text, reading: "コンニチワ_キョ'ーモ/イッショニ/ガンバロ'ーネ", kind: 'test', priority: 9 }).then((r) => {
        if (!r.spoken) showToast(r.reason === 'muted' ? '音がオフか、鳴らさない場所です' : r.reason === 'loading' ? '声の準備中です。もう一度押してください' : '話せませんでした（' + r.reason + '）', { isError: r.reason !== 'loading' });
        renderVoiceSettings();
      });
      if (roomOn()) showRoomBubble(text, 4000);
    });
    $('voice-yomi-miss').addEventListener('click', (e) => {
      const b = e.target.closest('.voice-miss');
      if (b) { $('voice-yomi-word').value = b.getAttribute('data-w'); $('voice-yomi-read').focus(); }
    });
    $('voice-yomi-user').addEventListener('click', (e) => {
      const b = e.target.closest('.voice-yomi-del');
      if (b && window.FGYomi) { window.FGYomi.setUser(b.getAttribute('data-w'), ''); renderVoiceSettings(); }
    });
    $('btn-voice-yomi-add').addEventListener('click', () => {
      const ok = window.FGYomi && window.FGYomi.setUser($('voice-yomi-word').value, $('voice-yomi-read').value);
      if (!ok) { showToast('読みはカタカナと \' / _ だけで書いてください', { isError: true }); return; }
      $('voice-yomi-word').value = ''; $('voice-yomi-read').value = '';
      renderVoiceSettings();
    });
    $('btn-voice-file').addEventListener('click', () => $('voice-file').click());
    $('voice-file').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      V.importVoiceFile(f).then(() => { showToast('声のファイルを取り込みました'); renderVoiceSettings(); }, (err) => showToast(err.message || String(err), { isError: true }));
    });
    $('btn-voice-file-remove').addEventListener('click', () => V.removeVoiceFile().then(() => { showToast('取り込んだ声を外しました'); renderVoiceSettings(); }));
    $('btn-voice-cache-clear').addEventListener('click', () => V.clearCache().then(() => { showToast('取っておいた声を消しました'); renderVoiceSettings(); }));
    V.on((ev) => { if ((ev.type === 'state' || ev.type === 'progress') && !$('menu-modal').classList.contains('hidden')) renderVoiceSettings(); });
    setInterval(() => { if (!$('menu-modal').classList.contains('hidden')) renderVoiceSettings(); }, 3000);
  }

  function openMenuModal() {
    updateMenuModalFields();
    refreshRoomSettings();
    refreshRoomSoundSettings();
    refreshWardrobe();
    renderVoiceSettings();
    $('menu-modal').classList.remove('hidden');
    if (window.FGRoom && window.FGRoom.boost) window.FGRoom.boost(600);   // v45：右から板が出るあいだは 60コマ
  }

  function closeMenuModal() {
    $('menu-modal').classList.add('hidden');
  }

  // v48：気持ちの画面（設定から独立。3D の地図は mood3d.js を開いたときに読む。読めなければ前の平らな地図のまま）
  const moodView = { mod: null };
  function renderMoodText() {
    if (window.FGMood && window.FGMood.renderSettings) window.FGMood.renderSettings($('voice-emotion'), $('voice-stage-extra'));
  }
  function openMoodModal() {
    renderMoodText();
    $('mood-modal').classList.remove('hidden');
    if (window.FGRoom && window.FGRoom.boost) window.FGRoom.boost(600);
    import('./mood3d.js?v=60').then((m) => {
      if ($('mood-modal').classList.contains('hidden')) return;
      moodView.mod = m;
      if (m.open($('mood-3d'))) $('mood-modal').classList.add('has-3d');
    }).catch((err) => { console.warn('[mood3d]', err); $('mood-modal').classList.remove('has-3d'); });
  }
  function closeMoodModal() {
    $('mood-modal').classList.add('hidden');
    if (moodView.mod) moodView.mod.close();
  }

  // ---------- Event Wiring & Boot ----------

  function bindGlobalEvents() {
    // Tabs
    $('tab-now').addEventListener('click', () => {
      state.activeTab = 'now';
      renderAll();
      window.scrollTo(0, 0);
    });
    $('tab-timeline').addEventListener('click', () => {
      state.activeTab = 'timeline';
      renderAll();
      if (!state.scrolledFullOnce) {
        state.scrolledFullOnce = true;
        setTimeout(scrollFullTimelineToNow, 40);
      }
    });
    // v26：予定（v39 星座）の左下の「家」のどんぐり
    $('btn-walk-home').addEventListener('click', () => $('tab-now').click());
    // v45：研究所は作り直すまで「準備中」（本人の決定）。開くのをやめ、知らせだけ出す。lab.js は残してある
    $('tab-lab').addEventListener('click', () => {
      showToast('研究所は準備中です');
    });

    bindHomeButtons();

    // Timeline toolbar
    $('btn-tl-add').addEventListener('click', () => openEditorModal(null));
    $('btn-tl-scroll-now').addEventListener('click', scrollFullTimelineToNow);
    const zoomSlider = $('timeline-zoom-slider');
    if (zoomSlider) {
      zoomSlider.addEventListener('input', (e) => {
        const val = (e && e.target && e.target.value != null) ? e.target.value : zoomSlider.value;
        scheduleTimelineZoomInput(val);
      });
      zoomSlider.addEventListener('change', (e) => {
        const val = (e && e.target && e.target.value != null) ? e.target.value : zoomSlider.value;
        commitTimelineZoomChange(val);
      });
    }
    const zoomResetBtn = $('btn-zoom-reset');
    if (zoomResetBtn) {
      zoomResetBtn.addEventListener('click', () => commitTimelineZoomChange(TIMELINE_ZOOM_MIN));
    }
    $('btn-toggle-edit').addEventListener('click', () => {
      state.editMode = !state.editMode;
      renderAll();
    });
    $('btn-drag-push').addEventListener('click', () => {
      state.dragMode = 'push';
      renderTabsUI();
    });
    $('btn-drag-overlap').addEventListener('click', () => {
      state.dragMode = 'overlap';
      renderTabsUI();
    });

    // Date navigation
    $('btn-prev-day').addEventListener('click', () => {
      state.date = addDays(state.date, -1);
      state.dateUserSelected = (state.date !== effectiveActiveDate());
      state.justEndedPrevMidnight = false;
      state.scrolledFullOnce = false;
      loadDay(true);
    });
    $('btn-next-day').addEventListener('click', () => {
      state.date = addDays(state.date, 1);
      state.dateUserSelected = (state.date !== effectiveActiveDate());
      state.justEndedPrevMidnight = false;
      state.scrolledFullOnce = false;
      loadDay(true);
    });
    const jumpToday = () => {
      state.date = effectiveActiveDate();
      state.dateUserSelected = false;
      state.scrolledFullOnce = false;
      loadDay(true, { useActiveDate: true });
    };
    $('btn-jump-today').addEventListener('click', jumpToday);
    $('btn-camp-today').addEventListener('click', jumpToday);

    // Top bar & notice
    $('btn-place-badge').addEventListener('click', openPlaceModal);
    $('btn-close-place').addEventListener('click', closePlaceModal);
    $('place-modal').addEventListener('click', (e) => { if (e.target === $('place-modal')) closePlaceModal(); });
    $('btn-refresh').addEventListener('click', () => loadDay(false));
    $('btn-close-notice').addEventListener('click', () => setNotice(null));

    // Toast
    $('btn-toast-undo').addEventListener('click', doUndoMove);
    $('btn-toast-close').addEventListener('click', hideToast);

    // Detail, Editor & Split modals
    $('btn-close-detail').addEventListener('click', closeDetailModal);
    $('detail-modal').addEventListener('click', (e) => { if (e.target === $('detail-modal')) closeDetailModal(); });
    $('btn-close-editor').addEventListener('click', closeEditorModal);
    $('editor-modal').addEventListener('click', (e) => { if (e.target === $('editor-modal')) closeEditorModal(); });
    $('btn-close-split').addEventListener('click', closeSplitModal);
    $('split-modal').addEventListener('click', (e) => { if (e.target === $('split-modal')) closeSplitModal(); });

    // Menu (≡) & Force Update
    $('btn-open-menu').addEventListener('click', openMenuModal);
    $('btn-auth-settings').addEventListener('click', openMenuModal);
    $('btn-close-menu').addEventListener('click', closeMenuModal);
    $('menu-modal').addEventListener('click', (e) => { if (e.target === $('menu-modal')) closeMenuModal(); });
    // v48：気持ちの画面
    $('room-mood').addEventListener('click', openMoodModal);
    $('btn-close-mood').addEventListener('click', closeMoodModal);
    $('mood-modal').addEventListener('click', (e) => {
      if (e.target === $('mood-modal')) { closeMoodModal(); return; }
      const v = e.target.closest && e.target.closest('[data-view]');
      if (v && moodView.mod) moodView.mod.view(v.getAttribute('data-view'));
    });
    setInterval(() => { if (!$('mood-modal').classList.contains('hidden')) renderMoodText(); }, 5000);

    $('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const gasUrl = $('input-gas-url').value.trim();
      const cid = $('input-client-id').value.trim();
      if (gasUrl) localStorage.setItem(STORAGE_KEYS.OVERRIDE_GAS_URL, gasUrl);
      else localStorage.removeItem(STORAGE_KEYS.OVERRIDE_GAS_URL);
      if (cid) localStorage.setItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID, cid);
      else localStorage.removeItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID);

      updateMenuModalFields();
      closeMenuModal();
      if (state.sessionToken) {
        showToast('接続設定を保存しました。');
        loadDay(false);
      } else {
        showAuthScreen('接続設定を保存しました。Googleアカウントでログインしてください。', false);
      }
    });

    $('btn-reset-settings').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.OVERRIDE_GAS_URL);
      localStorage.removeItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID);
      updateMenuModalFields();
      if (!state.sessionToken) renderGsiButton();
      showToast('config.js の既定設定に戻しました。');
    });

    // 素材の取り込み（画面の中身は開いたときに読み込む）
    $('btn-open-assets').addEventListener('click', () => {
      closeMenuModal();
      if (window.FGStage) window.FGStage.openImport();
    });

    $('btn-sync-now').addEventListener('click', doSyncServerNow);
    $('btn-logout').addEventListener('click', doLogout);
    $('btn-force-update').addEventListener('click', doForceUpdateApp);

    // Reason modal
    $('btn-close-reason').addEventListener('click', closeReasonModal);
    $('btn-reason-later').addEventListener('click', closeReasonModal);
    $('reason-modal').addEventListener('click', (e) => { if (e.target === $('reason-modal')) closeReasonModal(); });

    // v59：自動おはよう（開いた・前面に戻った・触った・キーを押した）。版の切り替えの読み直し（_v）は操作に数えない
    if (!new URL(window.location.href).searchParams.has('_v')) noteUserActive();
    document.addEventListener('visibilitychange', noteUserActive);
    ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, noteUserActive, { capture: true, passive: true }));

    // iPhone PWA 復帰時に最新状態を自動再読込（手動日付移動していなければ active_date に追従）
    // v49：再会。長く画面を見ていなかったあとに戻ったら、背すじをのばして小さくうなずく（motion3d.js の PSY.reunionMin）
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') { hiddenAt = Date.now(); return; }
      const P = window.FGRoom && window.FGRoom.PSY;
      if (hiddenAt && P && P.reunionMin && Date.now() - hiddenAt >= P.reunionMin * 60000) setTimeout(() => roomEvent('perk'), 1500);
      hiddenAt = 0;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.sessionToken && !state.drag) {
        loadDay(false, { useActiveDate: !state.dateUserSelected });
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      // v35：sw.js（と中で読むファイル）はブラウザのキャッシュを通さずに確かめる
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
    }
  }

  // 上のバーの高さを CSS に渡す（さんぽ道のツールバーを上のバーのすぐ下に貼りつけるため）
  function watchTopBarHeight() {
    const bar = document.querySelector('.top-bar');
    if (!bar) return;
    const apply = () => document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px');
    apply();
    if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(bar);
    else window.addEventListener('resize', apply);

    // v24：左上のタイマーの高さ（お知らせをそのすぐ下に置くため）
    const widget = document.querySelector('.home-widget');
    if (widget) {
      const applyWidget = () => { if (widget.offsetHeight) document.documentElement.style.setProperty('--widget-h', widget.offsetHeight + 'px'); };
      applyWidget();
      if (typeof ResizeObserver === 'function') new ResizeObserver(applyWidget).observe(widget);
      else window.addEventListener('resize', applyWidget);
    }
    // v21：お知らせの高さ（通知をその下に置く）
    const notes = document.getElementById('home-notes');
    if (notes && typeof ResizeObserver === 'function') {
      new ResizeObserver(() => document.documentElement.style.setProperty('--notes-h', (notes.offsetHeight ? notes.offsetHeight + 6 : 0) + 'px')).observe(notes);
    }
  }

  function boot() {
    // v45：縦持ちなら中身を回す（いちばん先に。部屋の大きさがこれで決まる）
    applyRotation();
    window.addEventListener('resize', applyRotation);
    window.addEventListener('orientationchange', () => setTimeout(applyRotation, 50));
    bindPortraitInput();
    bindVoiceSettings();
    // v19: 古いファイルが混ざっていたら、ここで1回だけ入れ直す（読み込み直すので以下は進めない）
    if (checkFileVersionsOnBoot() === 'reloading') return;
    state.timelineZoom = loadTimelineZoom();
    applyRoomMode();
    registerServiceWorker();
    buildNutRing();
    watchTopBarHeight();
    bindGlobalEvents();
    updateMenuModalFields();
    afterUpdateCheck();
    noteUpdateDiag('boot', { v: APP_BUILD, ms: Math.round(performance.now()) });   // v56：開いてから画面のファイルがそろうまで
    // v35：新しい版を自分で確かめる（開いたとき・前面に戻ったとき）
    $('update-bar').addEventListener('click', () => switchToVersion($('update-bar').dataset.target || ''));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      pokeServiceWorker();
      checkForNewVersion(false);
    });
    checkForNewVersion(true);
    // iPhone で押したときの見た目（:active）を出すため
    document.addEventListener('touchstart', () => {}, { passive: true });

    if (loadStoredSession()) {
      enterMainApp();
    } else {
      showAuthScreen('', false);
    }

    // 1秒タイマー更新
    setInterval(tickTimer, 1000);
    // 20秒ごとに自動開始／完了判定
    setInterval(() => {
      if (state.sessionToken) checkAndRunScheduleSync();
    }, 20000);
    // 60秒ごとにバックグラウンド再読込（手動日付移動していなければ active_date に追従）
    setInterval(() => {
      if (state.sessionToken && document.visibilityState === 'visible' && !state.busy && !state.drag) {
        loadDay(false, { useActiveDate: !state.dateUserSelected });
      }
    }, 60000);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
