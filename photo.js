// photo.js — 集中ガード v30：音の出ない写真（ホームの青緑の「写真」どんぐりと、研究所のカメラ台の「写真」どんぐりから開く。押したときだけ読み込む）
// ・授業中などにシャッター音を出さずに撮るためのもの。ダッシュボードの js/camera.js と同じ作り：
//   カメラの映像（getUserMedia・音なし）の一コマを canvas に写して JPEG にする。シャッター音は出ない
// ・開いたらすぐ撮影画面（ズームや演出はなし）。撮ったらその場に「共有」→ 共有シート（画像ファイル。コピーや写真に保存はそこから）
// ・写真の画面を開いている間は、アプリの音（ヒノアラシの鳴き声）を一切鳴らさない（FGStage.setQuiet）
// ・写真はどこにも送らない・保存しない（共有シートで本人が選んだ先だけ）
'use strict';

(function () {
  const MAX_SIDE = 2048;     // 長い辺（px）。解説を頼むときに文字が読める大きさ
  const QUALITY = 0.88;

  const ph = { root: null, stream: null, file: null, url: null, opened: false, resume: false, onClose: null };

  function $(id) { return document.getElementById(id); }

  function build() {
    if (ph.root) return;
    const root = document.createElement('div');
    root.id = 'fg-photo';
    root.className = 'fg-photo hidden';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '写真（音なし）');
    root.innerHTML =
      '<div class="ph-stage">' +
        '<video id="ph-video" class="ph-media" autoplay playsinline muted></video>' +
        '<img id="ph-shot" class="ph-media hidden" alt="撮った写真">' +
        '<p id="ph-msg" class="ph-msg hidden"></p>' +
      '</div>' +
      '<button type="button" id="ph-close" class="ph-close" aria-label="とじる">×</button>' +
      '<div class="ph-bar">' +
        '<p id="ph-status" class="ph-status" role="status" aria-live="polite"></p>' +
        '<div id="ph-live" class="ph-row"><button type="button" id="ph-shoot" class="ph-shoot" aria-label="撮る（音は出ません）"></button></div>' +
        '<div id="ph-after" class="ph-row hidden">' +
          '<button type="button" id="ph-retake" class="ph-btn ph-btn-sub">もう一枚</button>' +
          '<button type="button" id="ph-share" class="ph-btn ph-btn-main">共有</button>' +
        '</div>' +
        '<div id="ph-idle" class="ph-row hidden"><button type="button" id="ph-again" class="ph-btn ph-btn-main">カメラを開く</button></div>' +
      '</div>';
    document.body.appendChild(root);
    ph.root = root;

    $('ph-close').addEventListener('click', close);
    $('ph-shoot').addEventListener('click', shoot);
    $('ph-retake').addEventListener('click', () => { clearShot(); startCamera(); });
    $('ph-again').addEventListener('click', startCamera);
    $('ph-share').addEventListener('click', share);
    document.addEventListener('keydown', (ev) => { if (ph.opened && ev.key === 'Escape') close(); });
    // 別のアプリへ移ったらカメラを止め、撮影中だったときだけ戻ったら再開（ダッシュボードと同じ）
    document.addEventListener('visibilitychange', () => {
      if (!ph.opened) return;
      if (document.hidden) {
        if (ph.stream) { ph.resume = !$('ph-live').classList.contains('hidden'); stopCamera(); }
      } else if (ph.resume) {
        ph.resume = false;
        startCamera();
      }
    });
  }

  function show(state) {
    $('ph-live').classList.toggle('hidden', state !== 'live');
    $('ph-after').classList.toggle('hidden', state !== 'shot');
    $('ph-idle').classList.toggle('hidden', state !== 'idle');
    $('ph-video').classList.toggle('hidden', state !== 'live');
    $('ph-shot').classList.toggle('hidden', state !== 'shot');
    $('ph-msg').classList.toggle('hidden', state !== 'idle');
  }

  function status(text, isError) {
    const s = $('ph-status');
    s.textContent = text || '';
    s.classList.toggle('is-error', Boolean(isError));
  }

  function stopCamera() {
    if (ph.stream) { ph.stream.getTracks().forEach((t) => t.stop()); ph.stream = null; }
    $('ph-video').srcObject = null;
  }

  function startCamera() {
    status('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('ph-msg').textContent = 'このブラウザではカメラを使えません';
      show('idle');
      return;
    }
    show('live');
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } },
      audio: false
    }).then((s) => {
      if (!ph.opened) { s.getTracks().forEach((t) => t.stop()); return; }
      ph.stream = s;
      const v = $('ph-video');
      v.srcObject = s;
      show('live');
      // 2回目（もう一枚・戻ってきたとき）は autoplay だけでは動き出さないことがあるので、自分で再生する（音なしの映像）
      try { const pl = v.play(); if (pl && pl.catch) pl.catch(() => {}); } catch (e) {}
    }).catch((e) => {
      $('ph-msg').textContent = 'カメラを開けませんでした（' + (e && e.name) + '）。設定でカメラを許可してください';
      show('idle');
    });
  }

  function clearShot() {
    if (ph.url) { try { URL.revokeObjectURL(ph.url); } catch (e) {} }
    ph.url = null;
    ph.file = null;
    $('ph-shot').removeAttribute('src');
  }

  // 撮る：映像の一コマを切り取る（シャッター音なし）
  function shoot() {
    const v = $('ph-video');
    if (!ph.stream || !v.videoWidth) { status('映像の準備ができていません', true); return; }
    const w = v.videoWidth, h = v.videoHeight, k = Math.min(1, MAX_SIDE / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    stopCamera();
    $('ph-share').disabled = true;
    show('shot');
    status('');
    c.toBlob((blob) => {
      if (!blob) { status('写真にできませんでした。もう一枚どうぞ', true); return; }
      clearShot();
      const d = new Date();
      const p = (x) => ('0' + x).slice(-2);
      ph.file = new File([blob], 'photo_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.jpg', { type: 'image/jpeg' });
      ph.url = URL.createObjectURL(blob);
      $('ph-shot').src = ph.url;
      const ok = Boolean(navigator.canShare && navigator.canShare({ files: [ph.file] }));
      $('ph-share').disabled = !ok;
      if (!ok) status('この端末では共有できません。写真を長押しして保存・コピーしてください');
    }, 'image/jpeg', QUALITY);
  }

  // 共有シート（画像ファイルとして）。押したその場で呼ぶ（iPhone は押したときでないと開けない）
  function share() {
    if (!ph.file) return;
    navigator.share({ files: [ph.file] }).then(
      () => status('共有しました'),
      (e) => { if (!e || e.name !== 'AbortError') status('共有できませんでした：' + ((e && e.message) || e), true); }
    );
  }

  function quiet(on) {
    try { if (window.FGStage && window.FGStage.setQuiet) window.FGStage.setQuiet('photo', on); } catch (e) {}
  }

  function open(opts) {
    build();
    ph.onClose = (opts && opts.onClose) || null;
    if (ph.opened) return;
    ph.opened = true;
    quiet(true);
    clearShot();
    ph.root.classList.remove('hidden');
    document.body.classList.add('photo-open');
    startCamera();
  }

  function close() {
    if (!ph.opened) return;
    ph.opened = false;
    ph.resume = false;
    stopCamera();
    clearShot();
    ph.root.classList.add('hidden');
    document.body.classList.remove('photo-open');
    quiet(false);
    const cb = ph.onClose;
    ph.onClose = null;
    if (cb) try { cb(); } catch (e) {}
  }

  window.FGPhoto = { open: open, close: close, isOpen: () => ph.opened };
})();
