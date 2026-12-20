// asset-process.js — 集中ガード v26：素材の画像を縮める処理
// ・v45：2D の処理（キャラの白背景を透明に・時計盤の黒い背景を透明に）を消す。残るのは窓の外の絵だけ
// ・Web Worker で動かす（画面が固まらない）。Worker で絵が描けない端末では画面側で同じコードを使う
// ・窓の外の絵：長い辺を 2,500px までに縮めて高画質の JPEG（0.9）。元より大きくはしない
'use strict';

(function (g) {
  const BG_LONG_SIDE = 2500;   // 窓の外の絵の長い辺（px）
  const BG_QUALITY = 0.9;

  const inWorker = typeof document === 'undefined';

  function makeCanvas(w, h) {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function ctx2d(c) {
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) throw new Error('この端末では絵を処理できません');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    return x;
  }

  function toBlob(c, type, quality) {
    if (c.convertToBlob) return c.convertToBlob({ type: type, quality: quality });
    return new Promise((resolve, reject) => {
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('画像を保存できませんでした'))), type, quality);
    });
  }

  async function decode(blob) {
    if (typeof createImageBitmap === 'function') {
      try {
        return await createImageBitmap(blob);
      } catch (e) {
        if (inWorker) throw new Error('画像を読めませんでした');
      }
    }
    if (inWorker) throw new Error('画像を読めませんでした');
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('画像を読めませんでした')); };
      img.src = url;
    });
  }

  function srcSize(src) {
    return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
  }

  // 大きく縮めるときは半分ずつ縮めて、ぼやけ・ギザギザを防ぐ
  function drawResized(src, sx, sy, sw, sh, tw, th) {
    let cur = src;
    let cx = sx, cy = sy, cw = sw, ch = sh;
    while (cw / 2 >= tw && ch / 2 >= th) {
      const step = makeCanvas(cw / 2, ch / 2);
      ctx2d(step).drawImage(cur, cx, cy, cw, ch, 0, 0, step.width, step.height);
      cur = step;
      cx = 0; cy = 0; cw = step.width; ch = step.height;
    }
    const out = makeCanvas(tw, th);
    ctx2d(out).drawImage(cur, cx, cy, cw, ch, 0, 0, out.width, out.height);
    return out;
  }

  // 窓の外の絵は切り出さずに全体を使う
  async function processWindow(blob) {
    const src = await decode(blob);
    const s = srcSize(src);
    const k = Math.min(1, BG_LONG_SIDE / Math.max(s.w, s.h));
    const out = drawResized(src, 0, 0, s.w, s.h, s.w * k, s.h * k);
    if (src.close) try { src.close(); } catch (e) {}
    const outBlob = await toBlob(out, 'image/jpeg', BG_QUALITY);
    const note = s.w + '×' + s.h + ' → ' + out.width + '×' + out.height;
    return { blob: outBlob, w: out.width, h: out.height, note: note };
  }

  function process(kind, blob) {
    return processWindow(blob);
  }

  // Worker で絵が描けるか（OffscreenCanvas の 2D と createImageBitmap があるか）
  function canDrawHere() {
    try {
      if (typeof createImageBitmap !== 'function') return false;
      if (typeof OffscreenCanvas !== 'function') return !inWorker;
      const c = new OffscreenCanvas(2, 2);
      const x = c.getContext('2d');
      return Boolean(x && c.convertToBlob);
    } catch (e) {
      return false;
    }
  }

  if (inWorker) {
    g.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.cmd === 'probe') {
        g.postMessage({ id: m.id, ok: canDrawHere() });
        return;
      }
      if (m.cmd === 'process') {
        process(m.kind, m.blob)
          .then((r) => g.postMessage({ id: m.id, ok: true, result: r }))
          .catch((err) => g.postMessage({ id: m.id, ok: false, error: (err && err.message) || String(err) }));
      }
    };
  } else {
    g.FGAssetProcess = { process: process, BG_LONG_SIDE: BG_LONG_SIDE };
  }
})(typeof self !== 'undefined' ? self : window);
