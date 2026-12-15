// asset-import.js — 集中ガード v20：素材の取り込み画面（メニューから開いたときだけ読み込む）
// ・v20：ヒノアラシの絵ごとに「火の範囲」を指で囲んで保存できる（ホームではその範囲だけを揺らす）
// ・選んだファイルはこの端末の IndexedDB にだけ保存する。どこにも送らない
// ・ファイル名で行き先を決める（stage.js の SLOTS）。1つずつ選ぶこともできる
// ・画像の処理（縮める・白を透明に）は asset-process.js を Web Worker で動かす（画面が固まらない）
// ・音は、この端末で鳴らせるか確かめてから保存する（iPhone で鳴らない形式ははっきり知らせる）
// ・取り込み中は「取り込み中 3/11」、終わったら件数と失敗を出す
// ・保存するたびに素材セットの版番号を 1 つ上げる
'use strict';

(function () {
  const A = window.FGAssets;
  const BUILD = (window.FGStage && window.FGStage.version) || '';
  const VOICE_MAX_BYTES = 3 * 1024 * 1024;

  // iPhone のファイル選択は audio/* だけだと音のファイルを選べないことがあるので、拡張子と種類を並べる
  const AUDIO_ACCEPT = '.mp3,.m4a,.aac,.wav,.caf,.ogg,.oga,.opus,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg';
  const IMAGE_ACCEPT = 'image/*,.png,.jpg,.jpeg,.webp';
  const AUDIO_TYPES = {
    mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', caf: 'audio/x-caf',
    ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg; codecs=opus'
  };

  const KIND_TITLES = {
    bg: '背景（16:9・3枚。縦画面では中央を切り出します）',
    mini: 'ミニキャラ（正方形・白背景・8枚。白は透明にします）',
    hino: 'ヒノアラシ（絵。あとからで大丈夫です）',
    voice: 'ヒノアラシの鳴き声（mp3 か m4a。1種類以上）'
  };

  let root = null;
  let busy = false;
  let lastReport = [];
  let lastSummary = null;   // { total, ok, ng }
  let picking = false;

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

  function fmtSize(bytes) {
    if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + 'MB';
    return Math.max(1, Math.round(bytes / 1024)) + 'KB';
  }

  function extOf(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  // 画面を描き直す時間をあげる（進み具合の表示が出るように）
  function paint() {
    return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  }

  // ---------- 画像の処理（Worker 優先、だめなら画面側） ----------

  let procPromise = null;

  function loadMainProcessor() {
    if (window.FGAssetProcess) return Promise.resolve(window.FGAssetProcess);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './asset-process.js?v=' + encodeURIComponent(BUILD);
      s.onload = () => (window.FGAssetProcess ? resolve(window.FGAssetProcess) : reject(new Error('画像の処理を読み込めませんでした')));
      s.onerror = () => reject(new Error('画像の処理を読み込めませんでした（通信を確かめてください）'));
      document.head.appendChild(s);
    });
  }

  function makeWorkerProcessor() {
    return new Promise((resolve, reject) => {
      let worker;
      try {
        worker = new Worker('./asset-process.js?v=' + encodeURIComponent(BUILD));
      } catch (e) {
        reject(e);
        return;
      }
      let seq = 0;
      const waiting = new Map();
      worker.onmessage = (ev) => {
        const m = ev.data || {};
        const w = waiting.get(m.id);
        if (!w) return;
        waiting.delete(m.id);
        w(m);
      };
      worker.onerror = () => {
        waiting.forEach((w) => w({ ok: false, error: '画像の処理が止まりました' }));
        waiting.clear();
      };
      const call = (msg) => new Promise((res) => {
        const id = ++seq;
        waiting.set(id, res);
        worker.postMessage(Object.assign({ id: id }, msg));
      });
      const timer = setTimeout(() => reject(new Error('worker timeout')), 4000);
      call({ cmd: 'probe' }).then((m) => {
        clearTimeout(timer);
        if (!m.ok) {
          worker.terminate();
          reject(new Error('worker cannot draw'));
          return;
        }
        resolve({
          mode: 'worker',
          process: (kind, blob) => call({ cmd: 'process', kind: kind, blob: blob }).then((m2) => {
            if (!m2.ok) throw new Error(m2.error || '画像を処理できませんでした');
            return m2.result;
          })
        });
      });
    });
  }

  function getProcessor() {
    if (procPromise) return procPromise;
    procPromise = makeWorkerProcessor()
      .catch(() => loadMainProcessor().then((p) => ({ mode: 'main', process: p.process })))
      .catch((err) => {
        procPromise = null;
        throw err;
      });
    return procPromise;
  }

  // ---------- 音 ----------

  function audioTypeOf(file) {
    const ext = extOf(file.name);
    return AUDIO_TYPES[ext] || file.type || '';
  }

  // この端末で鳴らせるか：まず形式で判定し、読めるかも試す（読み込みが返ってこないときは保存して ▶ で確かめてもらう）
  function checkAudio(blob, type, name) {
    const probe = new Audio();
    const ext = extOf(name).toUpperCase() || '不明';
    if (type && probe.canPlayType(type) === '') {
      return Promise.resolve({ ok: false, reason: 'この端末では鳴らせない形式です（' + ext + '）。mp3 か m4a にしてください' });
    }
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      let done = false;
      const fin = (r) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        probe.removeAttribute('src');
        try { probe.load(); } catch (e) {}
        URL.revokeObjectURL(url);
        resolve(r);
      };
      const t = setTimeout(() => fin({ ok: true, note: '（鳴るかは ▶ 聞く で確かめてください）' }), 5000);
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => fin({ ok: true, note: (isFinite(probe.duration) && probe.duration > 0 ? '（' + probe.duration.toFixed(1) + '秒）' : '') });
      probe.onerror = () => fin({ ok: false, reason: 'このファイルは読めませんでした（' + ext + '）。壊れているか、名前と中身の形式が違うかもしれません。書き出し直した mp3 か m4a を選んでください' });
      probe.src = url;
      try { probe.load(); } catch (e) {}
    });
  }

  // ---------- 1件ずつ処理 ----------

  async function processFile(file, slot) {
    if (slot.kind === 'voice') {
      const type = audioTypeOf(file);
      const looksAudio = /^audio\//.test(type) || /^(mp3|m4a|aac|wav|caf|ogg|oga|opus)$/.test(extOf(file.name));
      if (!looksAudio) throw new Error('音のファイルではありません');
      if (file.size > VOICE_MAX_BYTES) throw new Error('大きすぎます（' + fmtSize(file.size) + '。3MB まで）');
      const blob = (file.type === type) ? file : new Blob([file], { type: type.split(';')[0] });
      const chk = await checkAudio(blob, type, file.name);
      if (!chk.ok) throw new Error(chk.reason);
      return { blob: blob, w: 0, h: 0, note: extOf(file.name).toUpperCase() + ' ' + fmtSize(file.size) + (chk.note || '') };
    }
    const isImage = /^image\//.test(file.type) || /^(png|jpe?g|webp|gif|heic)$/.test(extOf(file.name));
    if (!isImage) throw new Error('画像のファイルではありません');
    const proc = await getProcessor();
    const r = await proc.process(slot.kind === 'bg' ? 'bg' : 'char', file);
    r.note = (r.note || '') + '・' + fmtSize(file.size) + ' → ' + fmtSize(r.blob.size);
    return r;
  }

  // ---------- 保存 ----------

  // items: [{ file, slot, idx }]。全部終わってから版番号を 1 つ上げる
  async function saveItems(items, total, offset) {
    const meta = await A.getMeta();
    const nextVersion = (Number(meta.version) || 0) + 1;
    const report = [];
    let saved = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      setProgress(offset + i, total, it.file.name);
      await paint();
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
        report.push({ ok: false, name: it.file.name, text: (err && err.message) || String(err) });
      }
    }
    setProgress(offset + items.length, total, '');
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

  async function usedIndexes(slotKey) {
    const keys = await A.keys();
    return new Set(keys.filter((k) => String(k).indexOf(slotKey + ':') === 0).map((k) => Number(String(k).split(':')[1])));
  }

  async function onBulkFiles(fileList) {
    // 鳴らせる形式（mp3/m4a）を先に並べる：hino_鳴き声.mp3 と .ogg のように同じ名前なら mp3 が 1 番を取る
    const files = Array.from(fileList || []).sort((a, b) => audioRank(a) - audioRank(b));
    if (files.length === 0) return;
    const items = [];
    const unmatched = [];
    const voiceTaken = new Set();   // 同じ名前の鳴き声（hino_鳴き声.mp3 と .ogg など）は別の番号へ
    files.forEach((f) => {
      const m = A.matchFileName(f.name);
      if (!m) {
        unmatched.push({ ok: false, name: f.name, text: '名前が表のどれにも当てはまりません' });
        return;
      }
      let idx = m.idx;
      if (m.slot.kind === 'voice') {
        while (voiceTaken.has(idx) && idx < m.slot.frames) idx++;
        voiceTaken.add(idx);
      }
      items.push({ file: f, slot: m.slot, idx: idx });
    });

    await runSave(items, unmatched, files.length);
  }

  function audioRank(file) {
    const e = extOf(file.name);
    return /^(ogg|oga|opus|wav|caf)$/.test(e) ? 1 : 0;
  }

  async function onSingleFile(slot, fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    // 1つずつ選ぶとき：名前にコマ番号・鳴き声の番号があれば使い、なければ空いている番号へ
    const used = await usedIndexes(slot.key);
    const items = [];
    files.forEach((f) => {
      const m = A.matchFileName(f.name);
      let idx = (m && m.slot.key === slot.key && !(slot.kind === 'voice' && used.has(m.idx))) ? m.idx : null;
      if (idx == null) {
        if (slot.frames === 1 || (files.length === 1 && slot.kind !== 'voice')) idx = 1;
        else {
          idx = 1;
          while (used.has(idx) && idx < slot.frames) idx++;
        }
      }
      used.add(idx);
      items.push({ file: f, slot: slot, idx: Math.min(idx, slot.frames) });
    });
    await runSave(items, [], files.length);
  }

  async function runSave(items, extraReport, total) {
    if (busy) return;
    busy = true;
    picking = false;
    lastSummary = null;
    renderBusy();
    setProgress(0, total, '');
    await paint();
    let report = [];
    try {
      report = items.length ? await saveItems(items, total, 0) : [];
    } catch (err) {
      report = [{ ok: false, name: '', text: (err && err.message) || String(err) }];
    }
    lastReport = report.concat(extraReport || []);
    lastSummary = {
      total: total,
      ok: lastReport.filter((r) => r.ok).length,
      ng: lastReport.filter((r) => !r.ok).length
    };
    busy = false;
    await refresh();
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
    lastSummary = null;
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
    lastSummary = null;
    await refresh();
  }

  // ---------- 画面 ----------

  // 進み具合：「取り込み中 3/11」とバー
  function setProgress(done, total, name) {
    const box = root && root.querySelector('.assets-progress');
    if (!box) return;
    box.classList.remove('hidden', 'is-done', 'has-ng');
    const now = Math.min(total, done + 1);
    box.querySelector('.assets-progress-text').textContent =
      done >= total ? '保存しています…' : '取り込み中 ' + now + '/' + total;
    box.querySelector('.assets-progress-name').textContent = name || '';
    const bar = box.querySelector('.assets-progress-bar > span');
    bar.style.width = Math.round((done / Math.max(1, total)) * 100) + '%';
  }

  function showPicking() {
    const box = root && root.querySelector('.assets-progress');
    if (!box || busy) return;
    picking = true;
    box.classList.remove('hidden', 'is-done', 'has-ng');
    box.querySelector('.assets-progress-text').textContent = 'ファイルを選んでいます…';
    box.querySelector('.assets-progress-name').textContent = '選び終わってから取り込みが始まるまで、少しかかることがあります';
    box.querySelector('.assets-progress-bar > span').style.width = '0%';
  }

  function hidePickingIfIdle() {
    if (!picking || busy) return;
    picking = false;
    const box = root && root.querySelector('.assets-progress');
    if (box && !lastSummary) box.classList.add('hidden');
    else if (box) renderSummary(box);
  }

  function renderSummary(box) {
    if (!lastSummary) {
      box.classList.add('hidden');
      return;
    }
    const s = lastSummary;
    box.classList.remove('hidden');
    box.classList.add('is-done');
    box.classList.toggle('has-ng', s.ng > 0);
    box.querySelector('.assets-progress-text').textContent =
      s.ng === 0 ? s.ok + '件 取り込みました' : s.total + '件中 ' + s.ok + '件 取り込みました（' + s.ng + '件は失敗）';
    box.querySelector('.assets-progress-name').textContent = s.ng > 0 ? '失敗した理由は下の一覧にあります' : '';
    box.querySelector('.assets-progress-bar > span').style.width = '100%';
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
    if (accept) input.accept = accept;
    input.multiple = Boolean(multiple);
    input.className = 'assets-file-input';
    input.addEventListener('click', showPicking);
    input.addEventListener('cancel', hidePickingIfIdle);
    input.addEventListener('change', () => {
      const files = input.files;
      if (!files || files.length === 0) {
        hidePickingIfIdle();
        return;
      }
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

    // 進み具合（取り込み中・終わったときの件数）
    const prog = el('div', 'assets-progress hidden');
    prog.setAttribute('role', 'status');
    prog.setAttribute('aria-live', 'polite');
    prog.appendChild(el('p', 'assets-progress-text', ''));
    const bar = el('div', 'assets-progress-bar');
    bar.appendChild(el('span'));
    prog.appendChild(bar);
    prog.appendChild(el('p', 'assets-progress-name dim-text-xs', ''));
    root.appendChild(prog);
    renderSummary(prog);

    const bulk = el('div', 'assets-bulk');
    bulk.appendChild(filePicker('ファイルをまとめて選ぶ', IMAGE_ACCEPT + ',' + AUDIO_ACCEPT, true, onBulkFiles, 'btn btn-md btn-primary btn-full'));
    bulk.appendChild(el('p', 'dim-text-xs', 'assets-private フォルダの中身をまとめて選べます。ファイル名で行き先を決めます（例: bg_noon.png、pose3_手を振る.png、hino_鳴き声1.mp3）。コマを分けるときは末尾に _2, _3 … を付けます。'));
    const anyRow = el('div', 'assets-any-row');
    anyRow.appendChild(filePicker('選べないファイルがあるとき（種類を絞らずに選ぶ）', '', true, onBulkFiles, 'text-link-btn assets-any-pick'));
    bulk.appendChild(anyRow);
    root.appendChild(bulk);

    if (lastReport.length) {
      const rep = el('ul', 'assets-report');
      // 失敗を先に
      lastReport.slice().sort((a, b) => Number(a.ok) - Number(b.ok)).forEach((r) => {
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
        info.appendChild(el('p', 'assets-file mono', slot.file + (kind === 'voice' ? '1.mp3, ' + slot.file + '2.mp3 …' : '')));
        const st = have.length === 0 ? 'なし（' + (kind === 'voice' ? '鳴かずに動きます' : kind === 'bg' ? 'グラデーションを出します' : '影の形を出します') + '）'
          : kind === 'voice' ? have.length + '種類'
            : have.length > 1 ? have.length + 'コマ' : 'あり';
        info.appendChild(el('p', 'assets-state dim-text-xs', st));
        if (kind === 'voice' && have.length) {
          const plays = el('div', 'assets-plays');
          have.forEach((idx) => {
            const play = el('button', 'btn btn-xs btn-outline', '▶ 聞く' + (have.length > 1 ? idx : ''));
            play.type = 'button';
            play.addEventListener('click', () => {
              A.get(slot.key + ':' + idx).then((rec) => {
                if (!rec) return;
                const url = URL.createObjectURL(rec.blob);
                const a = new Audio(url);
                a.volume = 0.5;
                a.onended = () => URL.revokeObjectURL(url);
                a.play().then(() => {
                  play.textContent = '♪ 再生中';
                  setTimeout(() => { play.textContent = '▶ 聞く' + (have.length > 1 ? idx : ''); }, 1500);
                }).catch(() => {
                  play.textContent = '鳴らせません';
                });
              });
            });
            plays.appendChild(play);
          });
          info.appendChild(plays);
        }
        row.appendChild(info);

        const acts = el('div', 'assets-acts');
        const accept = kind === 'voice' ? AUDIO_ACCEPT : IMAGE_ACCEPT;
        acts.appendChild(filePicker('選ぶ', accept, slot.frames > 1, (files) => onSingleFile(slot, files)));
        if (have.length && kind === 'hino') {
          const fireBtn = el('button', 'btn btn-xs btn-outline', '火の範囲');
          fireBtn.type = 'button';
          fireBtn.addEventListener('click', () => openFireEditor(slot, have[0]));
          acts.appendChild(fireBtn);
        }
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

  // ---------- v20：火の範囲を囲む ----------

  const FIRE_MODES = [
    ['big', '大きく（応援・喜ぶ）'],
    ['normal', 'ふつう'],
    ['calm', '小さく（集中）'],
    ['fading', 'ほぼ消える（おやすみ）']
  ];

  function setFireVars(box, r) {
    box.classList.toggle('has-fire', Boolean(r));
    if (!r) return;
    const pct = (v) => (Math.round(v * 10000) / 100) + '%';
    box.style.setProperty('--fx', pct(r.cx));
    box.style.setProperty('--fy', pct(r.cy));
    box.style.setProperty('--frx', pct(r.rx));
    box.style.setProperty('--fry', pct(r.ry));
    box.style.setProperty('--fbase', pct(Math.min(1, r.cy + r.ry * 0.85)));
  }

  async function openFireEditor(slot, idx) {
    if (!root || busy) return;
    const rec = await A.get(slot.key + ':' + idx).catch(() => null);
    if (!rec || !rec.blob) return;
    const regions = await A.getFireRegions().catch(() => ({}));
    let region = regions[slot.key] || null;
    const url = URL.createObjectURL(rec.blob);

    root.innerHTML = '';
    const ed = el('section', 'fire-editor');
    ed.appendChild(el('h3', 'assets-group-title', '火の範囲：' + slot.label));
    ed.appendChild(el('p', 'dim-text-xs', '絵の中の火のところを、指でぐるっと一回囲んでください。囲んだところだけをホームでゆらゆら揺らします。' +
      (slot.key !== 'hino_idle' ? 'この絵の範囲を決めないときは「待機」の範囲を使います。' : '')));

    const pad = el('div', 'fire-pad');
    const img = el('img');
    img.alt = '';
    img.src = url;
    img.draggable = false;
    pad.appendChild(img);
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'fire-draw');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.setAttribute('preserveAspectRatio', 'none');
    const line = document.createElementNS(svgNS, 'polyline');
    line.setAttribute('class', 'fire-line');
    const ell = document.createElementNS(svgNS, 'ellipse');
    ell.setAttribute('class', 'fire-ellipse');
    svg.appendChild(line);
    svg.appendChild(ell);
    pad.appendChild(svg);
    ed.appendChild(pad);

    const status = el('p', 'fire-status dim-text-xs', '');
    ed.appendChild(status);

    const btns = el('div', 'fire-btns');
    const mk = (label, cls, fn) => {
      const b = el('button', 'btn btn-sm ' + cls, label);
      b.type = 'button';
      b.addEventListener('click', fn);
      btns.appendChild(b);
      return b;
    };
    const saveBtn = mk('保存', 'btn-primary', async () => {
      if (!region) return;
      try {
        await A.setFireRegion(slot.key, region);
        status.textContent = '保存しました。ホームの' + slot.label + 'に使います。';
      } catch (e) {
        status.textContent = '保存できませんでした：' + ((e && e.message) || e);
      }
    });
    mk('やり直す', 'btn-outline', () => {
      region = null;
      draw([]);
      status.textContent = 'もう一度、火のところを囲んでください。';
    });
    mk('範囲を消す', 'btn-danger-outline', async () => {
      if (!window.confirm(slot.label + ' の火の範囲を消しますか？')) return;
      await A.setFireRegion(slot.key, null);
      region = null;
      draw([]);
      status.textContent = '消しました。';
    });
    mk('戻る', 'btn-outline', () => {
      URL.revokeObjectURL(url);
      refresh();
    });
    ed.appendChild(btns);

    // 動きを見る（ホームと同じ見た目の小さなステージ）
    ed.appendChild(el('p', 'assets-group-title fire-preview-title', '動きを見る'));
    const prev = el('div', 'fire-preview');
    prev.setAttribute('data-fire', 'normal');
    const box = el('div', 'stage-char stage-hino');
    const pImg = el('img', 'stage-img');
    pImg.alt = '';
    pImg.src = url;
    const pFire = el('img', 'stage-fire');
    pFire.alt = '';
    pFire.src = url;
    box.appendChild(pImg);
    box.appendChild(pFire);
    prev.appendChild(box);
    ed.appendChild(prev);
    const modes = el('div', 'fire-modes');
    FIRE_MODES.forEach(([m, label]) => {
      const b = el('button', 'btn btn-xs btn-outline' + (m === 'normal' ? ' active' : ''), label);
      b.type = 'button';
      b.addEventListener('click', () => {
        prev.setAttribute('data-fire', m);
        modes.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      });
      modes.appendChild(b);
    });
    ed.appendChild(modes);
    root.appendChild(ed);

    function draw(points) {
      line.setAttribute('points', points.map((p) => (p[0] * 1000).toFixed(0) + ',' + (p[1] * 1000).toFixed(0)).join(' '));
      if (region) {
        ell.setAttribute('cx', region.cx * 1000);
        ell.setAttribute('cy', region.cy * 1000);
        ell.setAttribute('rx', region.rx * 1000);
        ell.setAttribute('ry', region.ry * 1000);
        ell.style.display = '';
      } else {
        ell.style.display = 'none';
      }
      setFireVars(box, region);
      saveBtn.disabled = !region;
    }
    draw([]);
    status.textContent = region ? '保存してある範囲です。変えるときは囲み直してください。' : 'まだ範囲がありません。';

    // 指（またはマウス）でなぞる → 囲んだ範囲にぴったりの楕円にする
    let pts = null;
    const toPt = (ev) => {
      const r = pad.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))];
    };
    pad.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      try { pad.setPointerCapture(ev.pointerId); } catch (e) {}
      pts = [toPt(ev)];
      draw(pts);
    });
    pad.addEventListener('pointermove', (ev) => {
      if (!pts) return;
      pts.push(toPt(ev));
      line.setAttribute('points', pts.map((p) => (p[0] * 1000).toFixed(0) + ',' + (p[1] * 1000).toFixed(0)).join(' '));
    });
    const finish = () => {
      if (!pts) return;
      const p = pts;
      pts = null;
      const xs = p.map((q) => q[0]);
      const ys = p.map((q) => q[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      if (p.length < 4 || maxX - minX < 0.04 || maxY - minY < 0.04) {
        draw([]);
        status.textContent = '小さすぎました。火のところをもう少し大きく囲んでください。';
        return;
      }
      region = {
        cx: Math.round(((minX + maxX) / 2) * 1000) / 1000,
        cy: Math.round(((minY + maxY) / 2) * 1000) / 1000,
        rx: Math.round(((maxX - minX) / 2) * 1000) / 1000,
        ry: Math.round(((maxY - minY) / 2) * 1000) / 1000
      };
      draw(p);
      status.textContent = 'この範囲でよければ「保存」を押してください。';
    };
    pad.addEventListener('pointerup', finish);
    pad.addEventListener('pointercancel', finish);
  }

  // 選択画面から戻ってきたのに何も選ばれなかったとき（cancel が来ない端末向け）
  window.addEventListener('focus', () => setTimeout(() => { if (picking && !busy) hidePickingIfIdle(); }, 8000));

  window.FGAssetImport = {
    render: (container) => {
      root = container;
      lastReport = [];
      lastSummary = null;
      return refresh();
    },
    // 確かめ用
    _processorMode: () => getProcessor().then((p) => p.mode)
  };
})();
