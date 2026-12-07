// app.js — 集中ガード 静的PWA（ビルド不要・GitHub Pages ＋ 既存GAS API）
'use strict';

(function () {
  // ---------- Constants ----------

  const STORAGE_KEYS = {
    TOKEN: 'fg_pwa_session_token',
    EMAIL: 'fg_pwa_session_email',
    EXPIRES: 'fg_pwa_session_expires',
    OVERRIDE_GAS_URL: 'fg_pwa_override_gas_url',
    OVERRIDE_CLIENT_ID: 'fg_pwa_override_client_id'
  };

  const MODE_META = {
    focus: { label: '集中', color: '#e5484d' },
    search: { label: '検索OK', color: '#f5a524' },
    paper: { label: '紙勉強', color: '#5b8def' },
    break: { label: '休憩・食事', color: '#3fb68b' },
    life: { label: '生活', color: '#8a8f98' }
  };
  const MODE_ORDER = ['focus', 'search', 'paper', 'break', 'life'];

  const REASON_OPTIONS = [
    { value: 'research', label: '調べ物' },
    { value: 'contact', label: '連絡' },
    { value: 'toilet', label: 'トイレ・水' },
    { value: 'entertainment', label: '娯楽を見た' },
    { value: 'mistake', label: '誤検知（ロック・通知など）' },
    { value: 'other', label: 'その他' }
  ];

  const MIN_ESTIMATE_SAMPLES = 5;

  // ---------- App State ----------

  const state = {
    sessionToken: null,
    email: null,
    expiresAt: null,

    date: todayStr(),
    loading: false,
    error: null,
    busy: false,

    blocks: [],
    departures: [],
    dayState: null,
    detectionStatus: null,

    notice: null,
    noticeIsError: false,

    showAddForm: false,
    editingId: null,
    pendingReasonId: null,

    // Form draft state (kept separate from timer ticks)
    formMode: 'focus',
    formDurationTouched: false,
    estimateTimer: null,
    lastEstimateQuery: '',

    syncInFlight: false,
    lastHeroSignature: ''
  };

  // ---------- DOM Cache ----------

  const $ = (id) => document.getElementById(id);

  // ---------- Config Helpers ----------

  function getDefaultConfig() {
    const cfg = window.FG_CONFIG || {};
    return {
      gasUrl: String(cfg.GAS_WEB_APP_URL || '').trim(),
      clientId: String(cfg.GOOGLE_CLIENT_ID || '').trim()
    };
  }

  function getActiveConfig() {
    const def = getDefaultConfig();
    const ovGas = String(localStorage.getItem(STORAGE_KEYS.OVERRIDE_GAS_URL) || '').trim();
    const ovCid = String(localStorage.getItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID) || '').trim();
    return {
      gasUrl: ovGas || def.gasUrl,
      clientId: ovCid || def.clientId,
      overrideGasUrl: ovGas,
      overrideClientId: ovCid
    };
  }

  function isPlaceholderClientId(cid) {
    return !cid || cid.indexOf('YOUR_GOOGLE_CLIENT_ID') >= 0;
  }

  // ---------- Date / Time / Formatting Helpers ----------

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

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  /**
   * GAS Web App への POST 通信。
   * Content-Type: text/plain で JSON 文字列を送り、CORS プリフライト（OPTIONS）を回避する。
   */
  async function postGas(payload) {
    const { gasUrl } = getActiveConfig();
    if (!gasUrl) {
      throw new Error('GAS Web App URL が設定されていません。右上の設定から確認してください。');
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

  async function apiCall(action, args) {
    if (!state.sessionToken) {
      handleUnauthorized('ログインが必要です。');
      const err = new Error('UNAUTHORIZED');
      err.isAuthError = true;
      throw err;
    }
    const data = await postGas({
      action: action,
      session_token: state.sessionToken,
      args: args || {}
    });
    if (!data || data.ok === false) {
      const msg = (data && (data.message || data.error)) || '操作に失敗しました。';
      const err = new Error(msg);
      err.data = data;
      throw err;
    }
    return data;
  }

  function handleUnauthorized(message) {
    clearStoredSession();
    showAuthScreen(message || '');
  }

  // ---------- Google Identity Services (GIS) ----------

  let gsiRetryTimer = null;

  function showAuthScreen(statusMsg, isError) {
    $('auth-screen').classList.remove('hidden');
    $('app-main').classList.add('hidden');
    $('btn-refresh').classList.add('hidden');
    $('top-status-chip').classList.add('hidden');
    updateSettingsModalFields();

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
      const data = await postGas({
        action: 'auth_google',
        id_token: response.credential
      });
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
    updateSettingsModalFields();
    loadDay(true);
  }

  // ---------- Data Loading & Sync ----------

  function applyDayPayload(dayObj) {
    if (!dayObj) return;
    if (Array.isArray(dayObj.blocks)) state.blocks = dayObj.blocks;
    if (Array.isArray(dayObj.departures)) state.departures = dayObj.departures;
    if (dayObj.dayState) state.dayState = dayObj.dayState;
    if (dayObj.detectionStatus) state.detectionStatus = dayObj.detectionStatus;
  }

  async function loadDay(showSpinner) {
    if (!state.sessionToken) return;
    if (showSpinner) {
      state.loading = true;
      state.error = null;
      renderAll();
    }
    setRefreshSpin(true);
    try {
      const data = await apiCall('getDay', { date: state.date });
      state.loading = false;
      state.error = null;
      applyDayPayload(data);
      renderAll();
      // 読み込み直後に自動開始／完了が必要かチェック
      checkAndRunScheduleSync();
    } catch (err) {
      if (err.isAuthError) return;
      state.loading = false;
      if (showSpinner) {
        state.error = err.message || '読み込みに失敗しました。再読み込みしてください。';
      } else {
        setNotice(err.message || '更新に失敗しました。', true);
      }
      renderAll();
    } finally {
      setRefreshSpin(false);
    }
  }

  function setRefreshSpin(on) {
    const icon = $('refresh-icon');
    if (icon) icon.classList.toggle('spin', Boolean(on));
  }

  function setNotice(msg, isError) {
    state.notice = msg || null;
    state.noticeIsError = Boolean(isError);
    renderNotice();
  }

  function isScheduleSyncNeeded() {
    if (!state.sessionToken || state.loading || state.syncInFlight) return false;
    const today = todayStr();
    if (state.date > today) return false;
    if (state.dayState && !state.dayState.dayStarted) return false;
    if (state.dayState && state.dayState.dayEnded && state.date === today) return false;

    const past = state.date < today;
    const nowMin = minutesOfDayNow();
    const list = state.blocks;
    if (past) {
      return list.some((b) => b.status !== 'done');
    }
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b || b.status === 'done') continue;
      if (b.status === 'scheduled') {
        return nowMin >= b.startMinutes;
      }
      if (!b.fixed) {
        const nextFixed = list.slice(i + 1).find((x) => x.fixed && x.status !== 'done');
        return nextFixed ? nowMin >= nextFixed.startMinutes : false;
      }
      return nowMin >= b.startMinutes + b.durationMinutes;
    }
    return false;
  }

  async function checkAndRunScheduleSync() {
    if (!isScheduleSyncNeeded()) return;
    state.syncInFlight = true;
    try {
      const today = todayStr();
      const res = await apiCall('syncDayBlocks', {
        date: state.date,
        nowMinutes: state.date < today ? 2880 : minutesOfDayNow(),
        nowMs: Date.now(),
        dayStartMs: blockStartMs(state.date, 0)
      });
      if (res.day && (res.started + res.completed > 0)) {
        applyDayPayload(res.day);
        renderAll();
      }
    } catch (err) {
      // バックグラウンド同期の失敗は次の20秒周期で再試行
    } finally {
      state.syncInFlight = false;
    }
  }

  // ---------- Computed View Models ----------

  function computeHeroView() {
    const isToday = state.date === todayStr();
    const dayStarted = state.dayState ? state.dayState.dayStarted : true;
    const dayEnded = state.dayState ? state.dayState.dayEnded : false;
    const nowMin = minutesOfDayNow();
    const nowMs = Date.now();

    const activeBlock = state.blocks.find((b) => b.status === 'active') || null;
    const windowBlock = state.blocks.find(
      (b) =>
        b.status === 'scheduled' &&
        b.startMinutes <= nowMin &&
        nowMin < b.startMinutes + b.durationMinutes
    ) || null;
    const currentBlock = isToday && dayStarted && !dayEnded ? (activeBlock || windowBlock) : null;

    const anchorFixedBlock =
      isToday && currentBlock && !currentBlock.fixed
        ? (state.blocks.find(
          (b) =>
            b.fixed &&
            b.status !== 'done' &&
            b.id !== currentBlock.id &&
            b.startMinutes > currentBlock.startMinutes
        ) || null)
        : null;

    const nextBlock = isToday && !dayEnded
      ? (anchorFixedBlock ||
        state.blocks.find(
          (b) =>
            b.status === 'scheduled' &&
            (!currentBlock || b.id !== currentBlock.id) &&
            b.startMinutes + b.durationMinutes > nowMin &&
            (currentBlock == null ||
              b.startMinutes >= currentBlock.startMinutes + currentBlock.durationMinutes)
        ) || null)
      : null;

    let heroRemainingSec = null;
    let heroMode = 'none';
    let heroBlock = null;
    if (currentBlock) {
      heroMode = 'current';
      heroBlock = currentBlock;
      const endMs =
        blockStartMs(state.date, currentBlock.startMinutes) +
        currentBlock.durationMinutes * 60000;
      heroRemainingSec = Math.round((endMs - nowMs) / 1000);
    } else if (nextBlock) {
      heroMode = 'next';
      heroBlock = nextBlock;
      heroRemainingSec = Math.round(
        (blockStartMs(state.date, nextBlock.startMinutes) - nowMs) / 1000
      );
    }

    return { isToday, dayStarted, dayEnded, nowMin, nowMs, currentBlock, nextBlock, heroBlock, heroMode, heroRemainingSec };
  }

  // ---------- Mutations ----------

  async function runBusyAction(fn, fallbackErr) {
    if (state.busy) return;
    state.busy = true;
    renderBusyButtons();
    try {
      await fn();
    } catch (err) {
      if (!err.isAuthError) {
        setNotice(err.message || fallbackErr, true);
      }
    } finally {
      state.busy = false;
      renderBusyButtons();
    }
  }

  function renderBusyButtons() {
    document.querySelectorAll('[data-busy-lock]').forEach((btn) => {
      btn.disabled = state.busy;
    });
  }

  async function doStartDay() {
    await runBusyAction(async () => {
      const r = await apiCall('startDay', {
        date: state.date,
        nowMs: Date.now(),
        dayStartMs: blockStartMs(state.date, 0)
      });
      if (r.alreadyStarted) {
        setNotice('今日はすでに開始しています。');
      } else if (r.deltaMinutes > 0) {
        setNotice(
          'おはようございます。予定より' + r.deltaMinutes + '分遅い開始です。最初のブロックを今から始め、後続の' + r.movedBlocks + '件を調整しました。'
        );
      } else if (r.deltaMinutes < 0) {
        setNotice(
          'おはようございます。予定より' + (-r.deltaMinutes) + '分早い開始です。最初のブロックを今から始め、後続の' + r.movedBlocks + '件を前倒ししました。'
        );
      } else {
        setNotice('おはようございます。今日を開始しました。');
      }
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '開始の記録に失敗しました。もう一度お試しください。');
  }

  async function doEndDay() {
    await runBusyAction(async () => {
      const r = await apiCall('endDay', {
        date: state.date,
        nowMs: Date.now()
      });
      setNotice('おやすみなさい。引き戻しを終了しました。');
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '終了の記録に失敗しました。もう一度お試しください。');
  }

  async function doCompleteBlock(block) {
    await runBusyAction(async () => {
      const r = await apiCall('completeBlock', {
        id: block.id,
        nowMs: Date.now(),
        fallbackStartMs: blockStartMs(block.date, block.startMinutes)
      });
      const shift =
        r.deltaMinutes > 0
          ? '予定より' + r.deltaMinutes + '分遅く終わったため、後続の' + r.movedBlocks + '件を後ろ倒ししました。'
          : r.deltaMinutes < 0
            ? '予定より' + (-r.deltaMinutes) + '分早く終わったため、後続の' + r.movedBlocks + '件を前倒ししました。'
            : '';
      const linkNote =
        r.taskLink === 'failed'
          ? '（Google Tasksへの完了連携は失敗しました）'
          : r.taskLink === 'ok'
            ? '（Google Tasksも完了にしました）'
            : '';
      setNotice(
        '実績 ' + r.actualMinutes + '分を記録しました。' + shift +
        'このタスクの平均は約' + Math.round(r.averageMinutes) + '分（' + r.count + '回）です。' + linkNote
      );
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '完了の記録に失敗しました。もう一度お試しください。');
  }

  async function doUncompleteBlock(block) {
    await runBusyAction(async () => {
      const r = await apiCall('uncompleteBlock', { id: block.id });
      const msg =
        r.taskLink === 'failed'
          ? 'ブロックを未完了に戻しました（Google Tasksへの取り消し連携は失敗しました）。'
          : r.taskLink === 'ok'
            ? 'ブロックを未完了に戻しました（Google Tasksも未完了に戻しました）。'
            : 'ブロックを未完了に戻しました。';
      setNotice(msg);
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '取り消しに失敗しました。もう一度お試しください。');
  }

  async function doShiftDay() {
    await runBusyAction(async () => {
      const r = await apiCall('shiftDay', {
        date: state.date,
        nowMinutes: minutesOfDayNow()
      });
      setNotice(
        r.moved > 0
          ? '残りのブロックを再配置しました（' + r.moved + '件移動）。'
          : '再配置の必要なブロックはありませんでした。'
      );
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '再配置に失敗しました。もう一度お試しください。');
  }

  async function doPauseDetection() {
    await runBusyAction(async () => {
      const data = await postGas({
        action: 'pauseDetection',
        session_token: state.sessionToken,
        args: { minutes: 30 }
      });
      if (data.detectionStatus) state.detectionStatus = data.detectionStatus;
      setNotice(data.message || (data.ok ? '一時停止しました（30分）。' : '一時停止できませんでした。'), !data.ok);
      renderAll();
    }, '一時停止の送信に失敗しました。もう一度お試しください。');
  }

  async function doUnpauseDetection() {
    await runBusyAction(async () => {
      const r = await apiCall('unpauseDetection', {});
      if (r.detectionStatus) state.detectionStatus = r.detectionStatus;
      setNotice(r.message || '一時停止を解除しました。');
      renderAll();
    }, '一時停止の解除に失敗しました。');
  }

  async function doAddBlock(values) {
    await runBusyAction(async () => {
      const r = await apiCall('addBlock', Object.assign({ date: state.date }, values));
      state.showAddForm = false;
      if (r.day) applyDayPayload(r.day);
      setNotice('ブロック「' + values.title + '」を追加しました。');
      renderAll();
    }, 'ブロックの追加に失敗しました。');
  }

  async function doUpdateBlock(id, values) {
    await runBusyAction(async () => {
      const r = await apiCall('updateBlock', Object.assign({ id: id }, values));
      state.editingId = null;
      if (r.day) applyDayPayload(r.day);
      setNotice('ブロックを更新しました。');
      renderAll();
    }, 'ブロックの更新に失敗しました。');
  }

  async function doDeleteBlock(block) {
    if (!window.confirm('「' + block.title + '」を削除しますか？')) return;
    await runBusyAction(async () => {
      const r = await apiCall('deleteBlock', { id: block.id });
      if (state.editingId === block.id) state.editingId = null;
      if (r.day) applyDayPayload(r.day);
      setNotice('ブロックを削除しました。');
      renderAll();
    }, 'ブロックの削除に失敗しました。');
  }

  async function doCorrectActual(id, minutes) {
    await runBusyAction(async () => {
      const r = await apiCall('correctActualMinutes', { id: id, actualMinutes: minutes });
      state.editingId = null;
      if (r.day) applyDayPayload(r.day);
      setNotice(
        '実績を' + minutes + '分に訂正しました。このタスクの平均は約' + Math.round(r.averageMinutes) + '分（' + r.count + '回）です。'
      );
      renderAll();
    }, '実績の訂正に失敗しました。');
  }

  async function doSetDepartureReason(id, reason) {
    await runBusyAction(async () => {
      const r = await apiCall('setDepartureReason', { id: id, reason: reason });
      state.pendingReasonId = null;
      closeReasonModal();
      if (r.day) applyDayPayload(r.day);
      renderAll();
    }, '理由の保存に失敗しました。');
  }

  async function doSyncServerNow() {
    await runBusyAction(async () => {
      const r = await apiCall('syncScheduleNow', {});
      closeSettingsModal();
      setNotice(
        'サーバー同期を実行しました（コマンド適用:' + (r.commandsApplied || 0) +
        '件 / 開始:' + (r.started || 0) + ' / 完了:' + (r.completed || 0) + '）。'
      );
      await loadDay(false);
    }, 'サーバー同期に失敗しました。');
  }

  async function doLogout() {
    try {
      if (state.sessionToken) {
        await postGas({ action: 'auth_logout', session_token: state.sessionToken });
      }
    } catch (e) {}
    clearStoredSession();
    closeSettingsModal();
    showAuthScreen('ログアウトしました。', false);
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

  function renderTopStatus(hero) {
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
    } else if (hero.currentBlock) {
      const m = hero.currentBlock.mode;
      if (m === 'focus' || m === 'search' || m === 'paper') dot.classList.add('active');
      else dot.classList.add('ok');
      text.textContent = MODE_META[m].label;
    } else if (state.dayState && state.dayState.awaitingSleep && !state.dayState.dayEnded) {
      if (minutesOfDayNow() >= 22 * 60) {
        dot.classList.add('active');
        text.textContent = 'おやすみ待ち(集中)';
      } else {
        dot.classList.add('ok');
        text.textContent = 'おやすみ待ち';
      }
    } else {
      text.textContent = '待機';
    }
  }

  function renderAll() {
    const isToday = state.date === todayStr();
    $('date-label').textContent = dateLabel(state.date);
    $('btn-jump-today').classList.toggle('hidden', isToday);

    renderNotice();

    $('state-loading').classList.toggle('hidden', !state.loading);
    const errEl = $('state-error');
    if (!state.loading && state.error) {
      errEl.textContent = state.error;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }

    const content = $('day-content');
    if (state.loading || state.error) {
      content.classList.add('hidden');
      return;
    }
    content.classList.remove('hidden');

    const hero = computeHeroView();
    state.lastHeroSignature = buildHeroSignature(hero);

    renderTopStatus(hero);
    renderLifecycle(hero);
    renderHero(hero);
    renderTimeline(hero);
    renderEditor();
    renderStats();
  }

  function buildHeroSignature(hero) {
    return [
      state.date,
      hero.isToday,
      hero.dayStarted,
      hero.dayEnded,
      hero.heroMode,
      hero.heroBlock ? hero.heroBlock.id + ':' + hero.heroBlock.status : 'none',
      hero.nextBlock ? hero.nextBlock.id : 'none',
      hero.nowMin >= 22 * 60 ? 'late' : 'early'
    ].join('|');
  }

  function renderLifecycle(hero) {
    const slot = $('lifecycle-slot');
    const ds = state.dayState;
    let html = '';

    if (hero.isToday && ds && !ds.dayStarted && state.blocks.length > 0) {
      html +=
        '<section aria-label="おはよう" class="card card-accent">' +
          '<p class="card-title">今日はまだ始まっていません</p>' +
          '<p class="dim-text" style="margin:6px 0 0;">「おはよう」を押すまで、ブロックは自動で開始・完了しません。押した時刻から最初のブロックを開始し、後続を前倒し／押し出しします（固定ブロックは動きません）。</p>' +
          '<button type="button" id="btn-start-day" data-busy-lock class="btn btn-lg btn-primary btn-full" style="margin-top:14px;">おはよう</button>' +
        '</section>';
    } else if (hero.isToday && ds && ds.dayEnded) {
      html +=
        '<section aria-label="就寝済み" class="card" style="text-align:center;">' +
          '<p style="margin:0;font-weight:800;">就寝：' + escHtml(ds.sleptAt ? fmtDateTime(ds.sleptAt) : '—') + '</p>' +
          (ds.autoEnded
            ? '<p class="dim-text" style="margin:6px 0 0;">「おやすみ」が押されなかったため、翌朝4:00に自動で終了しました（寝落ち／未押下）。</p>'
            : '') +
        '</section>';
    } else if (hero.isToday && ds && ds.awaitingSleep) {
      const past22 = hero.nowMin >= 22 * 60;
      html +=
        '<section aria-label="おやすみ" class="card card-accent">' +
          '<p class="card-title">おやすみ待ち</p>' +
          '<p class="dim-text" style="margin:6px 0 0;">' +
            (past22
              ? '22:00を過ぎています。「おやすみ」を押すまで引き戻しがON（集中モード）です。'
              : '今日の予定は終わりました。22:00までは生活モード、22:00を過ぎると「おやすみ」を押すまで引き戻しがONになります。') +
          '</p>' +
          '<button type="button" id="btn-end-day" data-busy-lock class="btn btn-lg btn-primary btn-full" style="margin-top:14px;">おやすみ</button>' +
        '</section>';
    }

    if (ds && ds.wokeAt && !ds.dayEnded) {
      html += '<p class="wake-sub">起床：' + escHtml(fmtDateTime(ds.wokeAt)) + '</p>';
    }

    slot.innerHTML = html;

    const btnStart = $('btn-start-day');
    if (btnStart) btnStart.addEventListener('click', doStartDay);
    const btnEnd = $('btn-end-day');
    if (btnEnd) btnEnd.addEventListener('click', doEndDay);
  }

  function buildHeroHintText(hero) {
    const b = hero.heroBlock;
    if (!b) return '';
    if (isClassBlock(b)) {
      return b.status === 'active'
        ? '授業ブロック：予定時刻に自動で終わります。早く終わったときは「この作業終わり」を押すと、その時刻で完了になります。'
        : '授業ブロック：予定時刻に自動で開始・終了します。';
    }
    if (hero.heroMode === 'current') {
      if (b.status === 'active') {
        if (hero.heroRemainingSec != null && hero.heroRemainingSec < 0) {
          return '予定を過ぎても計測中です。「終わり」を押した時刻までが実績になり、後ろの予定はその分ずれます。押さなければ次の固定ブロック（授業など）の開始時刻まで計測が続き、その時刻に自動で終わります（固定ブロックが無い日は、押すまで終わりません）。超過で実施できなかった勉強ブロックは、その日の残りの空き時間へ入れ直されます。';
        }
        return '自動で開始済みです。早く終わったら「この作業終わり」を押してください（後ろの予定が前倒しになります）。押さなければ次の固定ブロック（授業など）の開始時刻まで計測が続き、遅れた分も含めて実績に記録されます（固定ブロックが無い場合は、「終わり」を押すまで計測が続きます）。';
      }
      return '予定時刻に自動で開始されます。';
    }
    return '予定時刻に自動で開始されます。';
  }

  function renderHero(hero) {
    const sec = $('hero-section');
    const b = hero.heroBlock;

    if (!b) {
      const ds = state.dayState;
      const title = state.blocks.length === 0
        ? 'ブロックがまだありません'
        : '今日のブロックはすべて終了しました';
      const sub = state.blocks.length === 0
        ? '下の「ブロックを追加」から今日の予定を組み立ててください。'
        : (ds && ds.awaitingSleep && !ds.dayEnded)
          ? '上の「おやすみ」を押すと1日が終了します。'
          : 'お疲れさまでした。';

      sec.innerHTML =
        '<div class="hero-empty">' +
          '<h2>' + escHtml(title) + '</h2>' +
          '<p>' + escHtml(sub) + '</p>' +
        '</div>' +
        (hero.isToday ? renderPauseControlsHtml() : '');
      bindPauseControls();
      return;
    }

    const meta = MODE_META[b.mode] || MODE_META.focus;
    const statusLabel = hero.heroMode === 'current'
      ? (b.status === 'active' ? '実行中' : '今のブロック')
      : '次のブロック';
    const isOverdue = hero.heroMode === 'current' && hero.heroRemainingSec != null && hero.heroRemainingSec < 0;
    const timerLabel = hero.heroMode === 'current'
      ? (isOverdue ? '予定を超過しています' : '残り時間')
      : '開始まで';
    const nextText = hero.heroMode === 'current' && hero.nextBlock
      ? '　次：' + hero.nextBlock.title + '（' + fmtMin(hero.nextBlock.startMinutes) + '〜）'
      : '';

    let actionsHtml = '';
    if (hero.isToday) {
      actionsHtml += '<div class="hero-actions">';
      if (hero.heroMode === 'current' && b.status === 'active') {
        actionsHtml +=
          '<button type="button" id="btn-hero-complete" data-busy-lock class="btn btn-lg btn-primary btn-full">この作業終わり</button>';
      }
      actionsHtml += '<p id="hero-hint-text" class="hero-hint">' + escHtml(buildHeroHintText(hero)) + '</p>';
      actionsHtml +=
        '<button type="button" id="btn-shift-day" data-busy-lock class="btn btn-md btn-amber btn-full">崩れた（残りを再配置）</button>';
      actionsHtml += renderPauseControlsHtml();
      actionsHtml += '</div>';
    }

    sec.innerHTML =
      '<div class="hero-meta">' +
        '<span class="mode-pill" style="background-color:' + meta.color + ';">' + escHtml(meta.label) + '</span>' +
        '<span class="dim-text">' + escHtml(statusLabel) + '</span>' +
        '<span class="hero-range mono">' + fmtMin(b.startMinutes) + '〜' + fmtMin(b.startMinutes + b.durationMinutes) + '</span>' +
      '</div>' +
      '<h1 class="hero-title">' + escHtml(b.title) + '</h1>' +
      '<p id="hero-timer-text" class="hero-timer mono' + (isOverdue ? ' overdue' : '') + '">' +
        (hero.heroRemainingSec != null ? fmtCountdown(hero.heroRemainingSec) : '--:--:--') +
      '</p>' +
      '<p id="hero-timer-sub" class="hero-sub">' + escHtml(timerLabel + nextText) + '</p>' +
      actionsHtml;

    const btnComplete = $('btn-hero-complete');
    if (btnComplete) btnComplete.addEventListener('click', () => doCompleteBlock(b));
    const btnShift = $('btn-shift-day');
    if (btnShift) btnShift.addEventListener('click', doShiftDay);
    bindPauseControls();
  }

  function renderPauseControlsHtml() {
    const det = state.detectionStatus;
    const used = det ? (det.pauseCountToday || 0) : 0;
    const max = det ? (det.pauseMaxPerDay || 3) : 3;
    const pausedActive = det && det.pausedUntilMs && det.pausedUntilMs > Date.now();

    let html = '<div class="pause-box">';
    if (pausedActive) {
      const remSec = Math.max(0, Math.round((det.pausedUntilMs - Date.now()) / 1000));
      html +=
        '<div class="pause-active-banner">' +
          '<span id="pause-countdown-text">一時停止中（残り ' + escHtml(fmtDurationSec(remSec)) + '）</span>' +
          '<button type="button" id="btn-unpause" data-busy-lock class="btn btn-sm btn-outline">解除</button>' +
        '</div>';
    }
    html +=
      '<button type="button" id="btn-pause" data-busy-lock class="btn btn-md btn-outline btn-full"' +
        (used >= max ? ' disabled' : '') + '>' +
        '一時停止（30分）' + (det ? '　[' + used + '/' + max + '回]' : '') +
      '</button>' +
      '<p class="pause-hint">ショートカット検知を30分止めます。自己申告扱いになります（1日' + max + '回まで）</p>' +
    '</div>';
    return html;
  }

  function bindPauseControls() {
    const btnPause = $('btn-pause');
    if (btnPause) btnPause.addEventListener('click', doPauseDetection);
    const btnUnpause = $('btn-unpause');
    if (btnUnpause) btnUnpause.addEventListener('click', doUnpauseDetection);
  }

  function renderTimeline(hero) {
    const slot = $('timeline-slot');
    const countEl = $('timeline-count');
    countEl.textContent = state.blocks.length > 0 ? state.blocks.length + '件' : '';

    if (state.blocks.length === 0) {
      slot.innerHTML = '<p class="dim-text">この日のブロックはありません。</p>';
      return;
    }

    const itemsHtml = state.blocks.map((b) => {
      const meta = MODE_META[b.mode] || MODE_META.focus;
      const isCurrent = hero.currentBlock && hero.currentBlock.id === b.id;
      const autoLabel = isClassBlock(b)
        ? '授業・自動で開始／完了（早く終われば「終わり」）'
        : b.fixed
          ? '固定・自動で開始／完了'
          : '自動で開始';

      let statusText = b.durationMinutes + '分';
      if (b.status === 'done') {
        statusText = b.actualMinutes === 0
          ? '未実施'
          : '完了・実績' + (b.actualMinutes != null ? b.actualMinutes : '?') + '分';
      } else if (b.status === 'active') {
        statusText = '実行中';
      }

      let btns = '';
      if (hero.isToday && b.status === 'active') {
        btns += '<button type="button" class="btn btn-sm btn-primary" data-busy-lock data-act="complete" data-id="' + b.id + '">終わり</button>';
      }
      if (b.status === 'done') {
        btns += '<button type="button" class="btn btn-sm btn-outline" data-busy-lock data-act="uncomplete" data-id="' + b.id + '">取り消し（未完了に戻す）</button>';
      }
      btns += '<button type="button" class="btn btn-sm btn-outline" data-act="edit" data-id="' + b.id + '">編集</button>';
      btns += '<button type="button" class="btn btn-sm btn-danger-outline" data-busy-lock data-act="delete" data-id="' + b.id + '">削除</button>';

      return (
        '<li class="block-item' + (isCurrent ? ' is-current' : '') + (b.status === 'done' ? ' is-done' : '') + '"' +
          (isCurrent ? ' style="border-color:' + meta.color + ';"' : '') + '>' +
          '<div class="block-top">' +
            '<span class="block-time mono">' + fmtMin(b.startMinutes) + '〜' + fmtMin(b.startMinutes + b.durationMinutes) + '</span>' +
            '<span class="mode-pill mode-pill-sm" style="background-color:' + meta.color + ';">' + escHtml(meta.label) + '</span>' +
            (b.fixed ? '<span class="block-tag">固定</span>' : '') +
            (b.taskId ? '<span class="block-tag block-tag-link">院試連動</span>' : '') +
            (b.status !== 'done' ? '<span class="dim-text" style="font-size:12px;">' + escHtml(autoLabel) + '</span>' : '') +
            '<span class="block-status' + (b.status === 'active' ? ' active' : '') + '">' + escHtml(statusText) + '</span>' +
          '</div>' +
          '<p class="block-title">' + escHtml(b.title) + '</p>' +
          '<div class="block-actions">' + btns + '</div>' +
        '</li>'
      );
    }).join('');

    slot.innerHTML = '<ul class="timeline-list">' + itemsHtml + '</ul>';

    slot.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-id'));
        const act = btn.getAttribute('data-act');
        const target = state.blocks.find((x) => x.id === id);
        if (!target) return;
        if (act === 'complete') doCompleteBlock(target);
        else if (act === 'uncomplete') doUncompleteBlock(target);
        else if (act === 'edit') {
          state.editingId = id;
          state.showAddForm = false;
          renderEditor();
          $('editor-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else if (act === 'delete') doDeleteBlock(target);
      });
    });
  }

  function renderEditor() {
    const sec = $('editor-section');
    const editingBlock = state.editingId != null
      ? (state.blocks.find((b) => b.id === state.editingId) || null)
      : null;

    if (!editingBlock && !state.showAddForm) {
      sec.innerHTML = '<button type="button" id="btn-show-add" class="btn-dashed">＋ ブロックを追加</button>';
      $('btn-show-add').addEventListener('click', () => {
        state.showAddForm = true;
        state.editingId = null;
        renderEditor();
        const titleInput = $('block-title');
        if (titleInput) titleInput.focus();
      });
      return;
    }

    const isEdit = Boolean(editingBlock);
    const initial = isEdit
      ? {
        title: editingBlock.title,
        startMinutes: editingBlock.startMinutes,
        durationMinutes: editingBlock.durationMinutes,
        mode: editingBlock.mode,
        fixed: editingBlock.fixed
      }
      : {
        title: '',
        startMinutes: Math.min(minutesOfDayNow(), 1439),
        durationMinutes: 50,
        mode: 'focus',
        fixed: false
      };

    state.formMode = initial.mode;
    state.formDurationTouched = false;
    state.lastEstimateQuery = '';

    let extraHtml = '';
    if (isEdit && editingBlock.status === 'done' && editingBlock.actualMinutes === 0) {
      extraHtml =
        '<div class="divider-block">' +
          '<h3 style="margin:0;font-size:15px;font-weight:800;">未実施</h3>' +
          '<p class="dim-text" style="margin:6px 0 0;">このブロックは、前のブロックの超過や時間調整で実施できなかったため「未実施」として記録されています（実績0分で、タスクの平均には含まれていません）。</p>' +
        '</div>';
    } else if (isEdit && editingBlock.status === 'done' && editingBlock.actualMinutes != null) {
      extraHtml =
        '<div class="divider-block">' +
          '<h3 style="margin:0;font-size:15px;font-weight:800;">実績の訂正</h3>' +
          '<p class="dim-text" style="margin:6px 0 12px;">現在の実績は' + editingBlock.actualMinutes + '分です。「終わり」の押し忘れなどで実績がずれた場合は、実際の所要時間に直せます（タスクの平均にも反映されます）。</p>' +
          '<div class="correction-row">' +
            '<div>' +
              '<label for="actual-minutes-input" class="field-label">実績（分）</label>' +
              '<input id="actual-minutes-input" type="number" inputmode="numeric" min="1" max="1440" class="field-input" value="' + editingBlock.actualMinutes + '" />' +
            '</div>' +
            '<button type="button" id="btn-correct-actual" data-busy-lock class="btn btn-md btn-outline-accent">実績を訂正する</button>' +
          '</div>' +
          '<p id="actual-error" class="form-error hidden" style="margin-top:6px;"></p>' +
        '</div>';
    }

    const modePillsHtml = MODE_ORDER.map((mo) => {
      const m = MODE_META[mo];
      const active = mo === initial.mode;
      return (
        '<button type="button" class="mode-choice" data-mode="' + mo + '" aria-pressed="' + active + '" ' +
          'style="border-color:' + m.color + ';background-color:' + (active ? m.color : 'var(--bg)') + ';color:' + (active ? '#fff' : 'var(--text)') + ';">' +
          escHtml(m.label) +
        '</button>'
      );
    }).join('');

    sec.innerHTML =
      '<div class="card" style="margin-top:0;">' +
        '<h2 class="card-title" style="margin-bottom:12px;">' + (isEdit ? 'ブロックを編集' : 'ブロックを追加') + '</h2>' +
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
              '<label for="block-duration" class="field-label">長さ（分）</label>' +
              '<input id="block-duration" type="number" inputmode="numeric" min="1" max="720" class="field-input" value="' + initial.durationMinutes + '" />' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="field-label">モード</span>' +
            '<div id="mode-pills" class="mode-pills">' + modePillsHtml + '</div>' +
          '</div>' +
          '<label class="checkbox-row">' +
            '<input id="block-fixed" type="checkbox"' + (initial.fixed ? ' checked' : '') + ' />' +
            '<span>固定ブロック（授業・バイトなど、自動調整でも動かさない）</span>' +
          '</label>' +
          '<p id="block-form-error" class="form-error hidden" role="alert"></p>' +
          '<div class="form-buttons">' +
            '<button type="submit" data-busy-lock class="btn btn-md btn-primary">' + (isEdit ? '保存する' : '追加する') + '</button>' +
            '<button type="button" id="btn-form-cancel" class="btn btn-md btn-outline">キャンセル</button>' +
          '</div>' +
        '</form>' +
        extraHtml +
      '</div>';

    // Mode pill events
    sec.querySelectorAll('#mode-pills .mode-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.formMode = btn.getAttribute('data-mode');
        sec.querySelectorAll('#mode-pills .mode-choice').forEach((other) => {
          const mo = other.getAttribute('data-mode');
          const active = mo === state.formMode;
          other.setAttribute('aria-pressed', String(active));
          other.style.backgroundColor = active ? MODE_META[mo].color : 'var(--bg)';
          other.style.color = active ? '#fff' : 'var(--text)';
        });
      });
    });

    $('block-duration').addEventListener('input', () => {
      state.formDurationTouched = true;
    });

    // Debounced estimate lookup on Add form
    if (!isEdit) {
      $('block-title').addEventListener('input', (e) => {
        const q = e.target.value.trim();
        if (state.estimateTimer) clearTimeout(state.estimateTimer);
        const hintEl = $('estimate-hint');
        if (!q) {
          hintEl.classList.add('hidden');
          return;
        }
        state.estimateTimer = setTimeout(async () => {
          state.lastEstimateQuery = q;
          try {
            const est = await apiCall('getTaskEstimate', { title: q });
            if (state.lastEstimateQuery !== q) return;
            const el = $('estimate-hint');
            if (!el) return;
            if (est.found) {
              const rounded = Math.max(1, Math.round(est.averageMinutes));
              const adoptNote = est.count >= MIN_ESTIMATE_SAMPLES
                ? '（5回以上のため自動反映）'
                : '（5回以上で自動採用）';
              el.textContent = '過去の平均実績：約' + rounded + '分（' + est.count + '回）' + adoptNote;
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

    $('btn-form-cancel').addEventListener('click', () => {
      state.showAddForm = false;
      state.editingId = null;
      renderEditor();
    });

    $('block-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const errEl = $('block-form-error');
      const title = $('block-title').value.trim();
      const startVal = $('block-start').value;
      const durVal = Number($('block-duration').value);
      const fixed = $('block-fixed').checked;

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
      if (isEdit) doUpdateBlock(editingBlock.id, values);
      else doAddBlock(values);
    });

    const btnCorrect = $('btn-correct-actual');
    if (btnCorrect && editingBlock) {
      btnCorrect.addEventListener('click', () => {
        const val = Number($('actual-minutes-input').value);
        const errEl = $('actual-error');
        if (!isFinite(val) || val < 1 || val > 1440) {
          errEl.textContent = '実績は1〜1440分で入力してください。';
          errEl.classList.remove('hidden');
          return;
        }
        errEl.classList.add('hidden');
        doCorrectActual(editingBlock.id, Math.round(val));
      });
    }
  }

  function renderStats() {
    const sec = $('stats-section');
    const ended = state.departures.filter((d) => d.returnedAt != null);
    const totalSec = ended.reduce((s, d) => s + (d.durationSec || 0), 0);
    const mistakes = ended.filter((d) => d.reason === 'mistake').length;
    const falseRate = ended.length > 0 ? Math.round((mistakes / ended.length) * 100) : 0;
    const unreasoned = ended.filter((d) => !d.reason);

    let breakdownHtml = '';
    if (ended.length > 0) {
      const rows = REASON_OPTIONS.map((r) => {
        const c = ended.filter((d) => d.reason === r.value).length;
        if (c === 0) return '';
        return '<li><span>' + escHtml(r.label) + '</span><span class="mono">' + c + '件</span></li>';
      }).join('');
      const unRow = unreasoned.length > 0
        ? '<li style="color:var(--amber);"><span>理由未入力</span><span class="mono">' + unreasoned.length + '件</span></li>'
        : '';
      breakdownHtml = '<ul class="reason-list">' + rows + unRow + '</ul>';
    } else {
      breakdownHtml = '<p class="dim-text" style="margin:10px 0 0;">離脱はまだ記録されていません。違反の記録はショートカット検知に一本化されています（下の「ショートカット検知」を参照）。</p>';
    }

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
                '<button type="button" class="btn btn-sm btn-primary" data-dep-id="' + d.id + '">理由を入力</button>' +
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
      detHtml = '<p class="dim-text detection-line">最終検知を取得できませんでした（検知窓口に接続できません）。</p>';
    } else {
      const modeName = det.mode && MODE_META[det.mode] ? MODE_META[det.mode].label : '待機（引き戻しOFF）';
      detHtml += '<p class="detection-line">現在のGAS判定モード：<strong>' + escHtml(modeName) + '</strong>' +
        (det.paused ? '（一時停止中）' : '') + '</p>';
      if (det.lastEventTs) {
        detHtml +=
          '<p class="detection-line">最後に検知が届いた日時：<strong>' + escHtml(fmtDateTime(det.lastEventTs)) + '</strong>' +
          (det.lastEventApp ? '（' + escHtml(det.lastEventApp) + '）' : '') + '</p>';
      } else {
        detHtml += '<p class="dim-text detection-line">検知はまだ届いていません。</p>';
      }
    }

    sec.innerHTML =
      '<h2 class="card-title">離脱の記録（この日）</h2>' +
      '<div class="stats-grid">' +
        '<div><p class="stat-value mono">' + ended.length + '</p><p class="stat-label">離脱回数</p></div>' +
        '<div><p class="stat-value mono">' + Math.floor(totalSec / 60) + '<span class="stat-unit">分</span></p><p class="stat-label">離脱合計</p></div>' +
        '<div><p class="stat-value mono">' + falseRate + '<span class="stat-unit">%</span></p><p class="stat-label">誤検知率</p></div>' +
      '</div>' +
      breakdownHtml +
      unreasonedHtml +
      '<div class="detection-block">' +
        '<h3>ショートカット検知</h3>' +
        detHtml +
      '</div>' +
      '<p class="spec-memo">ペナルティ仕様メモ：離脱分のペナルティは休憩・娯楽枠のみ対象（1日上限30分・7日で帳消し・自己申告は半減）。睡眠・食事・生活枠からは絶対に差し引きません。</p>';

    sec.querySelectorAll('button[data-dep-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openReasonModal(Number(btn.getAttribute('data-dep-id')));
      });
    });
  }

  // ---------- 1-Second Live Timer Tick ----------

  function tickTimer() {
    if (!state.sessionToken || state.loading || state.error) return;
    const hero = computeHeroView();
    const sig = buildHeroSignature(hero);

    // ブロック切替や22:00境界を跨いだら再描画
    if (sig !== state.lastHeroSignature) {
      renderAll();
      return;
    }

    renderTopStatus(hero);

    const timerEl = $('hero-timer-text');
    if (timerEl && hero.heroBlock && hero.heroRemainingSec != null) {
      const isOverdue = hero.heroMode === 'current' && hero.heroRemainingSec < 0;
      timerEl.textContent = fmtCountdown(hero.heroRemainingSec);
      timerEl.classList.toggle('overdue', isOverdue);

      const subEl = $('hero-timer-sub');
      if (subEl) {
        const timerLabel = hero.heroMode === 'current'
          ? (isOverdue ? '予定を超過しています' : '残り時間')
          : '開始まで';
        const nextText = hero.heroMode === 'current' && hero.nextBlock
          ? '　次：' + hero.nextBlock.title + '（' + fmtMin(hero.nextBlock.startMinutes) + '〜）'
          : '';
        subEl.textContent = timerLabel + nextText;
      }

      const hintEl = $('hero-hint-text');
      if (hintEl) hintEl.textContent = buildHeroHintText(hero);
    }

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
  }

  // ---------- Modals (Departure Reason & Settings) ----------

  function openReasonModal(depId) {
    const dep = state.departures.find((d) => d.id === depId);
    if (!dep) return;
    state.pendingReasonId = depId;
    $('reason-modal-desc').textContent =
      fmtDurationSec(dep.durationSec || 0) + 'の離脱が記録されました。何をしていましたか？';
    const grid = $('reason-grid');
    grid.innerHTML = REASON_OPTIONS.map((r) =>
      '<button type="button" class="reason-choice" data-busy-lock data-reason="' + r.value + '">' +
        escHtml(r.label) +
      '</button>'
    ).join('');
    grid.querySelectorAll('button[data-reason]').forEach((btn) => {
      btn.addEventListener('click', () => {
        doSetDepartureReason(depId, btn.getAttribute('data-reason'));
      });
    });
    $('reason-modal').classList.remove('hidden');
  }

  function closeReasonModal() {
    state.pendingReasonId = null;
    $('reason-modal').classList.add('hidden');
  }

  function updateSettingsModalFields() {
    const cfg = getActiveConfig();
    $('settings-email').textContent = state.email || '未ログイン';
    $('settings-expires').textContent = state.expiresAt ? fmtDateTime(state.expiresAt) : '—';
    $('settings-gas-url').textContent = cfg.gasUrl || '未設定';
    $('settings-client-id').textContent = cfg.clientId || '未設定';
    $('input-gas-url').value = cfg.overrideGasUrl;
    $('input-client-id').value = cfg.overrideClientId;

    const loggedIn = Boolean(state.sessionToken);
    $('btn-sync-now').classList.toggle('hidden', !loggedIn);
    $('btn-logout').classList.toggle('hidden', !loggedIn);
  }

  function openSettingsModal() {
    updateSettingsModalFields();
    $('settings-modal').classList.remove('hidden');
  }

  function closeSettingsModal() {
    $('settings-modal').classList.add('hidden');
  }

  // ---------- Event Wiring & Boot ----------

  function bindGlobalEvents() {
    $('btn-prev-day').addEventListener('click', () => {
      state.date = addDays(state.date, -1);
      state.showAddForm = false;
      state.editingId = null;
      loadDay(true);
    });
    $('btn-next-day').addEventListener('click', () => {
      state.date = addDays(state.date, 1);
      state.showAddForm = false;
      state.editingId = null;
      loadDay(true);
    });
    $('btn-jump-today').addEventListener('click', () => {
      state.date = todayStr();
      state.showAddForm = false;
      state.editingId = null;
      loadDay(true);
    });

    $('btn-refresh').addEventListener('click', () => loadDay(false));
    $('btn-close-notice').addEventListener('click', () => setNotice(null));

    $('btn-open-settings').addEventListener('click', openSettingsModal);
    $('btn-auth-settings').addEventListener('click', openSettingsModal);
    $('btn-close-settings').addEventListener('click', closeSettingsModal);
    $('settings-modal').addEventListener('click', (e) => {
      if (e.target === $('settings-modal')) closeSettingsModal();
    });

    $('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const gasUrl = $('input-gas-url').value.trim();
      const cid = $('input-client-id').value.trim();
      if (gasUrl) localStorage.setItem(STORAGE_KEYS.OVERRIDE_GAS_URL, gasUrl);
      else localStorage.removeItem(STORAGE_KEYS.OVERRIDE_GAS_URL);
      if (cid) localStorage.setItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID, cid);
      else localStorage.removeItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID);

      updateSettingsModalFields();
      closeSettingsModal();
      if (state.sessionToken) {
        setNotice('接続設定を保存しました。');
        loadDay(false);
      } else {
        showAuthScreen('接続設定を保存しました。Googleアカウントでログインしてください。', false);
      }
    });

    $('btn-reset-settings').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.OVERRIDE_GAS_URL);
      localStorage.removeItem(STORAGE_KEYS.OVERRIDE_CLIENT_ID);
      updateSettingsModalFields();
      if (!state.sessionToken) renderGsiButton();
      setNotice('config.js の既定設定に戻しました。');
    });

    $('btn-sync-now').addEventListener('click', doSyncServerNow);
    $('btn-logout').addEventListener('click', doLogout);

    $('btn-close-reason').addEventListener('click', closeReasonModal);
    $('btn-reason-later').addEventListener('click', closeReasonModal);
    $('reason-modal').addEventListener('click', (e) => {
      if (e.target === $('reason-modal')) closeReasonModal();
    });

    // iPhone PWA 復帰時に最新状態を自動再読込
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.sessionToken) {
        loadDay(false);
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function boot() {
    registerServiceWorker();
    bindGlobalEvents();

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
    // 60秒ごとにバックグラウンド再読込（VMコマンド反映・毎分進行を自動反映）
    setInterval(() => {
      if (state.sessionToken && document.visibilityState === 'visible' && !state.busy) {
        loadDay(false);
      }
    }, 60000);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
