// asset-process.js — 集中ガード v26：素材の画像を縮める・白背景を透明にする処理（v26：時計盤の黒い背景を透明にする）
// ・Web Worker で動かす（画面が固まらない）。Worker で絵が描けない端末では画面側で同じコードを使う
// ・背景：長い辺を 2,500px までに縮めて高画質の JPEG（0.9）
// ・キャラ：白背景を外側からたどって透明にし、余白を切って高さ 640px の PNG（表示の約2倍）
// ・元より大きくはしない
'use strict';

(function (g) {
  const CHAR_HEIGHT = 640;     // キャラの高さ（px）。スマホ・iPad の表示の約2倍
  const CHAR_WORK_MAX = 1600;  // 白抜きの処理をする前にこの大きさまで縮める（速さのため）
  const BG_LONG_SIDE = 2500;   // 背景の長い辺（px）
  const BG_QUALITY = 0.9;
  const CLOCK_SIDE = 720;      // v26：時計盤（正方形）の一辺（px）。表示の約2〜4倍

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

  function isNearWhite(d, i) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, gg, b);
    const mn = Math.min(r, gg, b);
    return mn >= 228 && mx - mn <= 26;
  }

  // 四隅がほぼ白なら「白背景」とみなす
  function hasWhiteBackground(data, w, h) {
    const pts = [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]];
    let white = 0;
    pts.forEach(([x, y]) => {
      const i = (Math.max(0, y) * w + Math.max(0, x)) * 4;
      if (data[i + 3] > 200 && isNearWhite(data, i)) white++;
    });
    return white >= 3;
  }

  // 外周から白をたどって透明にする（キャラの中の白目や服の白は残る）。境目は少しぼかす
  function removeWhiteBackground(imgData) {
    const w = imgData.width;
    const h = imgData.height;
    const d = imgData.data;
    const bg = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let sp = 0;
    const pushIf = (x, y) => {
      const p = y * w + x;
      if (bg[p]) return;
      const i = p * 4;
      if (d[i + 3] < 16 || isNearWhite(d, i)) {
        bg[p] = 1;
        stack[sp++] = p;
      }
    };
    for (let x = 0; x < w; x++) { pushIf(x, 0); pushIf(x, h - 1); }
    for (let y = 0; y < h; y++) { pushIf(0, y); pushIf(w - 1, y); }
    while (sp > 0) {
      const p = stack[--sp];
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIf(x - 1, y);
      if (x < w - 1) pushIf(x + 1, y);
      if (y > 0) pushIf(x, y - 1);
      if (y < h - 1) pushIf(x, y + 1);
    }
    for (let p = 0; p < w * h; p++) {
      if (bg[p]) {
        d[p * 4 + 3] = 0;
        continue;
      }
      const x = p % w;
      const y = (p - x) / w;
      const touches = (x > 0 && bg[p - 1]) || (x < w - 1 && bg[p + 1]) || (y > 0 && bg[p - w]) || (y < h - 1 && bg[p + w]);
      if (!touches) continue;
      const i = p * 4;
      const mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mn > 170) d[i + 3] = Math.round(d[i + 3] * Math.max(0.15, (255 - mn) / 85));
    }
    return imgData;
  }

  function opaqueBounds(imgData) {
    const w = imgData.width;
    const h = imgData.height;
    const d = imgData.data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (d[row + x * 4 + 3] > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  async function processChar(blob) {
    const src = await decode(blob);
    const s = srcSize(src);
    const k = Math.min(1, CHAR_WORK_MAX / Math.max(s.w, s.h));
    const work = drawResized(src, 0, 0, s.w, s.h, s.w * k, s.h * k);
    if (src.close) try { src.close(); } catch (e) {}
    const wctx = ctx2d(work);
    const imgData = wctx.getImageData(0, 0, work.width, work.height);
    let note = '';
    if (hasWhiteBackground(imgData.data, work.width, work.height)) {
      removeWhiteBackground(imgData);
      wctx.putImageData(imgData, 0, 0);
      note = '白を透明に・';
    }
    const box = opaqueBounds(imgData);
    if (!box) throw new Error('絵が見つかりませんでした（全部が白か透明です）');
    // 元より大きくはしない（キャラが 640px より小さいときはそのまま）
    const th = Math.min(CHAR_HEIGHT, box.h);
    const tw = box.w * (th / box.h);
    const out = drawResized(work, box.x, box.y, box.w, box.h, tw, th);
    const outBlob = await toBlob(out, 'image/png');
    return {
      blob: outBlob, w: out.width, h: out.height,
      note: note + '余白を切って ' + s.w + '×' + s.h + ' → ' + out.width + '×' + out.height
    };
  }

  // v27：研究所の部屋（keepWhole）は切り出さずに全体を使うので、16:9 のお知らせを出さない
  async function processBackground(blob, keepWhole) {
    const src = await decode(blob);
    const s = srcSize(src);
    const k = Math.min(1, BG_LONG_SIDE / Math.max(s.w, s.h));
    const out = drawResized(src, 0, 0, s.w, s.h, s.w * k, s.h * k);
    if (src.close) try { src.close(); } catch (e) {}
    const outBlob = await toBlob(out, 'image/jpeg', BG_QUALITY);
    const ratio = s.w / s.h;
    let note = s.w + '×' + s.h + ' → ' + out.width + '×' + out.height;
    if (!keepWhole && Math.abs(ratio - 16 / 9) > 0.08) note += '（16:9 ではないので中央を切り出して使います）';
    return { blob: outBlob, w: out.width, h: out.height, note: note };
  }

  // v26：時計盤。正方形に切り（中心は絵の中心のまま＝針の軸）、外側からつながる黒を透明にする
  //   黒い背景は、外周から「ほぼ黒」をたどって消す。文字盤の中の暗いところ（外とつながっていない）は残る
  function isNearBlack(d, i) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    return Math.max(r, gg, b) <= 34 && Math.max(r, gg, b) - Math.min(r, gg, b) <= 22;
  }

  function removeBlackBackground(imgData) {
    const w = imgData.width;
    const h = imgData.height;
    const d = imgData.data;
    const bg = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let sp = 0;
    const pushIf = (x, y) => {
      const p = y * w + x;
      if (bg[p]) return;
      const i = p * 4;
      if (d[i + 3] < 16 || isNearBlack(d, i)) {
        bg[p] = 1;
        stack[sp++] = p;
      }
    };
    for (let x = 0; x < w; x++) { pushIf(x, 0); pushIf(x, h - 1); }
    for (let y = 0; y < h; y++) { pushIf(0, y); pushIf(w - 1, y); }
    while (sp > 0) {
      const p = stack[--sp];
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIf(x - 1, y);
      if (x < w - 1) pushIf(x + 1, y);
      if (y > 0) pushIf(x, y - 1);
      if (y < h - 1) pushIf(x, y + 1);
    }
    let cleared = 0;
    for (let p = 0; p < w * h; p++) {
      if (bg[p]) {
        d[p * 4 + 3] = 0;
        cleared++;
        continue;
      }
      // 境目の暗いふちは少し透かす（黒いにじみを残さない）
      const x = p % w;
      const y = (p - x) / w;
      const touches = (x > 0 && bg[p - 1]) || (x < w - 1 && bg[p + 1]) || (y > 0 && bg[p - w]) || (y < h - 1 && bg[p + w]);
      if (!touches) continue;
      const i = p * 4;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]);
      if (mx < 90) d[i + 3] = Math.round(d[i + 3] * Math.max(0.2, mx / 90));
    }
    return cleared / (w * h);
  }

  function hasDarkCorners(data, w, h) {
    const pts = [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]];
    let dark = 0;
    pts.forEach(([x, y]) => {
      const i = (Math.max(0, y) * w + Math.max(0, x)) * 4;
      if (data[i + 3] < 16 || isNearBlack(data, i)) dark++;
    });
    return dark >= 3;
  }

  async function processClock(blob) {
    const src = await decode(blob);
    const s = srcSize(src);
    const side = Math.min(s.w, s.h);
    const sx = (s.w - side) / 2;
    const sy = (s.h - side) / 2;
    const t = Math.min(CLOCK_SIDE, side);
    const out = drawResized(src, sx, sy, side, side, t, t);
    if (src.close) try { src.close(); } catch (e) {}
    const octx = ctx2d(out);
    const imgData = octx.getImageData(0, 0, out.width, out.height);
    let note = '';
    if (hasDarkCorners(imgData.data, out.width, out.height)) {
      const frac = removeBlackBackground(imgData);
      octx.putImageData(imgData, 0, 0);
      note = '黒い背景を透明に（' + Math.round(frac * 100) + '%）・';
    }
    const outBlob = await toBlob(out, 'image/png');
    if (Math.abs(s.w - s.h) > Math.max(s.w, s.h) * 0.02) note += '正方形ではないので中央を切り出し・';
    return { blob: outBlob, w: out.width, h: out.height, note: note + s.w + '×' + s.h + ' → ' + out.width + '×' + out.height };
  }

  function process(kind, blob) {
    if (kind === 'clock') return processClock(blob);
    if (kind === 'lab') return processBackground(blob, true);
    return kind === 'bg' ? processBackground(blob) : processChar(blob);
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
    g.FGAssetProcess = { process: process, CHAR_HEIGHT: CHAR_HEIGHT, BG_LONG_SIDE: BG_LONG_SIDE };
  }
})(typeof self !== 'undefined' ? self : window);
