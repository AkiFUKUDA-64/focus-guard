// asset-import.js — 集中ガード v18：素材の取り込み画面（メニューから開いたときだけ読み込む）
// ・選んだファイルはこの端末の IndexedDB にだけ保存する。どこにも送らない
// ・ファイル名で行き先を決める（stage.js の SLOTS）。1つずつ選ぶこともできる
// ・キャラの絵：白い背景を外側からたどって透明にし、余白を切って高さをそろえる
// ・背景：横 1920px までに縮めて JPEG で保存
// ・保存するたびに素材セットの版番号を 1 つ上げる
'use strict';

(function () {
  const A = window.FGAssets;
  const CHAR_HEIGHT = 640;      // キャラの絵をそろえる高さ（px）
  const CHAR_MAX_SRC = 1400;    // 処理の前にこの大きさまで縮める（速さのため）
  const BG_MAX_W = 1920;
  const VOICE_MAX_BYTES = 3 * 1024 * 1024;

  const KIND_TITLES = {
    bg: '背景（16:9・3枚。縦画面では中央を切り出します）',
    mini: 'ミニキャラ（正方形・白背景・8枚。白は透明にします）',
    hino: 'ヒノアラシ（絵。あとからで大丈夫です）',
    voice: 'ヒノアラシの鳴き声（1種類以上）'
  };

  let root = null;
  let busy = false;
  let lastReport = [];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function fmtDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // ---------- 画像の処理 ----------

  function decodeImage(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).catch(() => decodeViaImg(file));
    }
    return decodeViaImg(file);
  }

  function decodeViaImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('画像を読めませんでした')); };
      img.src = url;
    });
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('画像を保存できませんでした'))), type, quality);
    });
  }

  function drawScaled(src, maxW, maxH) {
    const w = src.width;
    const h = src.height;
    const s = Math.min(1, maxW / w, maxH / h);
    const c = makeCanvas(w * s, h * s);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  function isNearWhite(d, i) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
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
      // 背景に接する明るい画素（白とのにじみ）は明るさに応じて半透明に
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
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 12) {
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

  async function processCharImage(file) {
    const src = await decodeImage(file);
    const c = drawScaled(src, CHAR_MAX_SRC, CHAR_MAX_SRC);
    if (src.close) try { src.close(); } catch (e) {}
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let imgData = ctx.getImageData(0, 0, c.width, c.height);
    let note = '';
    if (hasWhiteBackground(imgData.data, c.width, c.height)) {
      removeWhiteBackground(imgData);
      ctx.putImageData(imgData, 0, 0);
      note = '白を透明に';
    }
    const box = opaqueBounds(imgData);
    if (!box) throw new Error('絵が見つかりませんでした（全部が白か透明です）');
    const scale = CHAR_HEIGHT / box.h;
    const out = makeCanvas(box.w * scale, CHAR_HEIGHT);
    const octx = out.getContext('2d');
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, out.width, out.height);
    const blob = await canvasToBlob(out, 'image/png');
    return { blob: blob, w: out.width, h: out.height, note: (note ? note + '・' : '') + '余白を切って高さをそろえました' };
  }

  async function processBackground(file) {
    const src = await decodeImage(file);
    const c = drawScaled(src, BG_MAX_W, BG_MAX_W);
    const ratio = src.width / src.height;
    if (src.close) try { src.close(); } catch (e) {}
    const blob = await canvasToBlob(c, 'image/jpeg', 0.86);
    const note = Math.abs(ratio - 16 / 9) > 0.08 ? '16:9 ではありません（中央を切り出して使います）' : '';
    return { blob: blob, w: c.width, h: c.height, note: note };
  }

  async function processFile(file, slot) {
    if (slot.kind === 'voice') {
      if (!/^audio\//.test(file.type) && !/\.(m4a|mp3|wav|aac|ogg|caf)$/i.test(file.name)) {
        throw new Error('音のファイルではありません');
      }
      if (file.size > VOICE_MAX_BYTES) throw new Error('大きすぎます（3MB まで）');
      return { blob: file, w: 0, h: 0, note: '' };
    }
    if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|heic)$/i.test(file.name)) {
      throw new Error('画像のファイルではありません');
    }
    return slot.kind === 'bg' ? processBackground(file) : processCharImage(file);
  }

  // ---------- 保存 ----------

  // items: [{ file, slot, idx }]。全部終わってから版番号を 1 つ上げる
  async function saveItems(items) {
    const meta = await A.getMeta();
    const nextVersion = (Number(meta.version) || 0) + 1;
    const report = [];
    let saved = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      setStatus('処理中… ' + (i + 1) + ' / ' + items.length + '（' + it.file.name + '）');
      try {
        const r = await processFile(it.file, it.slot);
        await A.put({
          id: it.slot.key + ':' + it.idx,
          slot: it.slot.key,
          idx: it.idx,
          blob: r.blob,
          type: r.blob.type || it.file.type || '',
          w: r.w,
          h: r.h,
          srcName: it.file.name,
          setVersion: nextVersion,
          savedAt: Date.now()
        });
        saved++;
        report.push({ ok: true, name: it.file.name, text: slotLabel(it.slot) + (it.idx > 1 || it.slot.kind === 'voice' ? '（' + it.idx + '）' : '') + (r.note ? '：' + r.note : '') });
      } catch (err) {
        report.push({ ok: false, name: it.file.name, text: err.message || String(err) });
      }
    }
    if (saved > 0) {
      await A.setMeta({ version: nextVersion, savedAt: Date.now(), manifest: A.MANIFEST_VERSION });
      try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
      await A.changed();
    }
    return report;
  }

  function slotLabel(slot) {
    const kindName = { bg: '背景', mini: 'ミニキャラ', hino: 'ヒノアラシ', voice: 'ヒノアラシ' }[slot.kind] || '';
    return kindName + '・' + slot.label;
  }

  async function onBulkFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    const items = [];
    const unmatched = [];
    files.forEach((f) => {
      const m = A.matchFileName(f.name);
      if (m) items.push({ file: f, slot: m.slot, idx: m.idx });
      else unmatched.push({ ok: false, name: f.name, text: '名前が表のどれにも当てはまりません' });
    });
    await runSave(items, unmatched);
  }

  async function onSingleFile(slot, fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    // 1つずつ選ぶとき：名前にコマ番号・鳴き声の番号があれば使い、なければ空いている番号へ
    const keys = await A.keys();
    const used = new Set(keys.filter((k) => String(k).indexOf(slot.key + ':') === 0).map((k) => Number(String(k).split(':')[1])));
    const items = [];
    files.forEach((f, n) => {
      const m = A.matchFileName(f.name);
      let idx = (m && m.slot.key === slot.key) ? m.idx : null;
      if (idx == null) {
        if (slot.frames === 1 || (files.length === 1 && slot.kind !== 'voice')) idx = 1;
        else {
          idx = 1;
          while (used.has(idx) && idx < slot.frames) idx++;
        }
      }
      used.add(idx);
      items.push({ file: f, slot: slot, idx: Math.min(idx, slot.frames) });
      return n;
    });
    await runSave(items, []);
  }

  async function runSave(items, extraReport) {
    if (busy) return;
    busy = true;
    renderBusy();
    try {
      const report = items.length ? await saveItems(items) : [];
      lastReport = report.concat(extraReport || []);
    } catch (err) {
      lastReport = [{ ok: false, name: '', text: err.message || String(err) }];
    } finally {
      busy = false;
      setStatus('');
      await refresh();
    }
  }

  async function removeSlot(slot) {
    if (busy) return;
    if (!window.confirm(slotLabel(slot) + ' の素材をこの端末から消しますか？')) return;
    const keys = await A.keys();
    for (const k of keys) {
      if (String(k).indexOf(slot.key + ':') === 0) await A.remove(k);
    }
    const meta = await A.getMeta();
    await A.setMeta({ version: (Number(meta.version) || 0) + 1, savedAt: Date.now(), manifest: A.MANIFEST_VERSION });
    await A.changed();
    lastReport = [{ ok: true, name: '', text: slotLabel(slot) + ' を消しました' }];
    await refresh();
  }

  async function removeAll() {
    if (busy) return;
    if (!window.confirm('取り込んだ素材をすべてこの端末から消しますか？（元のファイルは消えません）')) return;
    await A.clearAll();
    const meta = await A.getMeta();
    await A.setMeta({ version: (Number(meta.version) || 0) + 1, savedAt: Date.now(), manifest: A.MANIFEST_VERSION });
    await A.changed();
    lastReport = [{ ok: true, name: '', text: 'すべて消しました' }];
    await refresh();
  }

  // ---------- 画面 ----------

  function setStatus(text) {
    const s = root && root.querySelector('.assets-status');
    if (s) s.textContent = text || '';
  }

  function renderBusy() {
    if (!root) return;
    root.querySelectorAll('button, input[type="file"]').forEach((b) => { b.disabled = busy; });
    root.querySelectorAll('.assets-pick').forEach((l) => l.classList.toggle('is-disabled', busy));
  }

  function filePicker(label, accept, multiple, onFiles, cls) {
    const wrap = el('label', 'assets-pick ' + (cls || 'btn btn-sm btn-outline'));
    wrap.appendChild(document.createTextNode(label));
    const input = el('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = Boolean(multiple);
    input.className = 'assets-file-input';
    input.addEventListener('change', () => {
      const files = input.files;
      onFiles(files).finally(() => { input.value = ''; });
    });
    wrap.appendChild(input);
    return wrap;
  }

  async function refresh() {
    if (!root) return;
    let keys = [];
    let meta = { version: 0, savedAt: null, manifest: A.MANIFEST_VERSION };
    let err = '';
    try {
      keys = await A.keys();
      meta = await A.getMeta();
    } catch (e) {
      err = e.message || String(e);
    }
    const bySlot = new Map();
    keys.forEach((k) => {
      const [slotKey, idx] = String(k).split(':');
      if (!bySlot.has(slotKey)) bySlot.set(slotKey, []);
      bySlot.get(slotKey).push(Number(idx));
    });

    root.innerHTML = '';

    const head = el('div', 'assets-head');
    head.appendChild(el('p', 'assets-version', '素材セット 版' + (meta.version || 0) + (meta.savedAt ? '（' + fmtDate(meta.savedAt) + ' に保存）' : '（まだ何もありません）')));
    head.appendChild(el('p', 'dim-text-xs', '名前の表 v' + A.MANIFEST_VERSION + '。選んだファイルはこの端末の中だけに保存され、どこにも送られません。'));
    root.appendChild(head);
    if (err) root.appendChild(el('p', 'form-error', err));

    const bulk = el('div', 'assets-bulk');
    bulk.appendChild(filePicker('ファイルをまとめて選ぶ', 'image/*,audio/*', true, onBulkFiles, 'btn btn-md btn-primary btn-full'));
    bulk.appendChild(el('p', 'dim-text-xs', 'assets-private フォルダの中身をまとめて選べます。ファイル名で行き先を決めます（例: bg_noon.png、pose3_手を振る.png、hino_鳴き声1.m4a）。コマを分けるときは末尾に _2, _3 … を付けます。'));
    bulk.appendChild(el('p', 'assets-status dim-text-xs', ''));
    root.appendChild(bulk);

    if (lastReport.length) {
      const rep = el('ul', 'assets-report');
      lastReport.forEach((r) => {
        const li = el('li', r.ok ? 'ok' : 'ng');
        li.textContent = (r.ok ? '✓ ' : '✕ ') + (r.name ? r.name + '：' : '') + r.text;
        rep.appendChild(li);
      });
      root.appendChild(rep);
    }

    ['bg', 'mini', 'hino', 'voice'].forEach((kind) => {
      const sec = el('section', 'assets-group');
      sec.appendChild(el('h3', 'assets-group-title', KIND_TITLES[kind]));
      A.SLOTS.filter((s) => s.kind === kind).forEach((slot) => {
        const have = (bySlot.get(slot.key) || []).sort((a, b) => a - b);
        const row = el('div', 'assets-row' + (have.length ? ' is-have' : ''));
        const thumb = el('div', 'assets-thumb assets-thumb-' + kind);
        if (have.length && kind !== 'voice') {
          A.get(slot.key + ':' + have[0]).then((rec) => {
            if (!rec || !rec.blob) return;
            const url = URL.createObjectURL(rec.blob);
            const img = el('img');
            img.alt = '';
            img.onload = () => setTimeout(() => URL.revokeObjectURL(url), 2000);
            img.src = url;
            thumb.appendChild(img);
          }).catch(() => {});
        } else {
          thumb.textContent = kind === 'voice' ? (have.length ? '♪' : '—') : '影';
        }
        row.appendChild(thumb);

        const info = el('div', 'assets-info');
        info.appendChild(el('p', 'assets-label', slot.label));
        info.appendChild(el('p', 'assets-file mono', slot.file + (kind === 'voice' ? '1, ' + slot.file + '2 …' : '')));
        let st = have.length === 0 ? 'なし（' + (kind === 'voice' ? '鳴かずに動きます' : kind === 'bg' ? 'グラデーションを出します' : '影の形を出します') + '）'
          : kind === 'voice' ? have.length + '種類'
            : have.length > 1 ? have.length + 'コマ' : 'あり';
        info.appendChild(el('p', 'assets-state dim-text-xs', st));
        if (kind === 'voice' && have.length) {
          const play = el('button', 'btn btn-xs btn-outline', '▶ 聞く');
          play.type = 'button';
          play.addEventListener('click', () => {
            A.get(slot.key + ':' + have[0]).then((rec) => {
              if (!rec) return;
              const url = URL.createObjectURL(rec.blob);
              const a = new Audio(url);
              a.volume = 0.5;
              a.onended = () => URL.revokeObjectURL(url);
              a.play().catch(() => {});
            });
          });
          info.appendChild(play);
        }
        row.appendChild(info);

        const acts = el('div', 'assets-acts');
        const accept = kind === 'voice' ? 'audio/*' : 'image/*';
        acts.appendChild(filePicker('選ぶ', accept, slot.frames > 1, (files) => onSingleFile(slot, files)));
        if (have.length) {
          const del = el('button', 'btn btn-xs btn-danger-outline', '消す');
          del.type = 'button';
          del.addEventListener('click', () => removeSlot(slot));
          acts.appendChild(del);
        }
        row.appendChild(acts);
        sec.appendChild(row);
      });
      root.appendChild(sec);
    });

    const foot = el('div', 'assets-foot');
    const delAll = el('button', 'btn btn-sm btn-danger-outline', '取り込んだ素材をすべて消す');
    delAll.type = 'button';
    delAll.addEventListener('click', removeAll);
    foot.appendChild(delAll);
    root.appendChild(foot);

    renderBusy();
  }

  window.FGAssetImport = {
    render: (container) => {
      root = container;
      lastReport = [];
      return refresh();
    },
    // 確かめ用（画面を出さずに処理だけ試す）
    _processCharImage: processCharImage
  };
})();
