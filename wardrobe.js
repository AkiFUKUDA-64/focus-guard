// wardrobe.js — 集中ガード v37：着替えの順番（普段着7着・寝間着3着）。画面に出すのは app.js、服の .vrm を読むのは room3d.js
// ・普段着（d1〜d7 ＝ 服01〜服07）：日曜に7着を並べ替え、その週は毎朝その順に1着（週の中で同じ服は出ない）。
//   並べ替えは「その週の日曜の日付」から決まる（同じ週なら何度開いても同じ順番。端末に何も残さない）
// ・寝間着（n1〜n3 ＝ 寝01〜寝03）：3着を並べ替えて1回ずつ使い、使い切ったら並べ替え直す（前の晩と同じ服にはしない）。
//   どの晩に何を着たかはこの端末に残す（fg_wardrobe_v1）
// ・設定の「着替え」で手で選んだ日は、その日だけその服。残りの順番は変えない（寝間着も使ったことにしない）
// ・一日の途中では着替えない（服が変わるのは、ベッドへ行くときと、朝起きたときだけ。room3d.js が決める）
// ・v40：服の名前と、入れるファイル名（服01_工房のベスト.vrm など）。まとめて取り込むときは、ファイル名の先頭（服01_〜服07_・寝01_〜寝03_）で枠を決める
'use strict';

(function () {
  const KEY = 'fg_wardrobe_v1';
  const DAY = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'];
  const NIGHT = ['n1', 'n2', 'n3'];
  const LABEL = { d1: '服01', d2: '服02', d3: '服03', d4: '服04', d5: '服05', d6: '服06', d7: '服07', n1: '寝01', n2: '寝02', n3: '寝03' };
  // v40：服の名前（入れるファイル名は「服01_工房のベスト.vrm」の形）
  const NAME = { d1: '工房のベスト', d2: '星読みのローブコート', d3: '航法士の短いジャケット', d4: '魔導研究所の白衣', d5: '星図のケープ',
    d6: 'ルーン編みの大きなニット', d7: '錬金術師のエプロン', n1: '月相のパジャマ', n2: '星糸のナイトシャツ', n3: 'キルトのフードつきルームウェア' };

  function fileName(id) {
    return LABEL[id] ? LABEL[id] + '_' + NAME[id] + '.vrm' : '';
  }

  // ファイル名の先頭（服01_〜服07_・寝01_〜寝03_）から枠を決める。合わなければ null
  function idFromFileName(name) {
    let n = String(name || '');
    try { n = n.normalize('NFC'); } catch (e) {}
    const m = /^(服|寝)(\d\d)_/.exec(n);
    if (!m) return null;
    const label = m[1] + m[2];
    const id = Object.keys(LABEL).find((k) => LABEL[k] === label);
    return id || null;
  }

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && typeof v === 'object') return { queue: Array.isArray(v.queue) ? v.queue : [], last: v.last || null, nights: v.nights || {}, manual: v.manual || {} };
    } catch (e) {}
    return { queue: [], last: null, nights: {}, manual: {} };
  }

  function save(s) {
    // 古い記録は14日分だけ残す
    const trim = (o) => {
      const keys = Object.keys(o).sort();
      while (keys.length > 14) delete o[keys.shift()];
    };
    trim(s.nights);
    trim(s.manual);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  function parse(dateStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  }

  function fmt(d) {
    const p = (n) => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function addDays(dateStr, n) {
    const d = parse(dateStr);
    d.setDate(d.getDate() + n);
    return fmt(d);
  }

  // その週の日曜（日曜はその日）
  function weekKey(dateStr) {
    const d = parse(dateStr);
    d.setDate(d.getDate() - d.getDay());
    return fmt(d);
  }

  // 決まった種から並べ替える（同じ種なら同じ順番）
  function seededShuffle(list, seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    const rnd = () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // その週の普段着の順番（日曜から土曜）
  function weekOrder(dateStr) {
    return seededShuffle(DAY, 'fg-week:' + weekKey(dateStr));
  }

  // その日の普段着（手で選んだ日はそれ）
  function dayOutfit(dateStr) {
    const m = load().manual[dateStr];
    if (m && m.day) return m.day;
    return autoDay(dateStr);
  }

  // 手で選ばなかったときの普段着
  function autoDay(dateStr) {
    return weekOrder(dateStr)[parse(dateStr).getDay()];
  }

  // 手で選ばなかったときの寝間着（見るだけ。順番は進めない）
  // 並べ替えがまだないときは、ここで並べて残す（見るたびに違う服にならないように）
  function autoNight(dateStr) {
    const s = load();
    if (s.nights[dateStr]) return s.nights[dateStr];
    if (!s.queue.length) {
      s.queue = nextQueue(s.last);
      save(s);
    }
    return s.queue[0];
  }

  // その晩の寝間着。use=true のときだけ順番を進める（ベッドへ行くとき）。手で選んだ晩は順番を進めない
  function nightOutfit(dateStr, use) {
    const s = load();
    const m = s.manual[dateStr];
    if (m && m.night) return m.night;
    if (s.nights[dateStr]) return s.nights[dateStr];
    if (!use) return autoNight(dateStr);
    if (!s.queue.length) s.queue = nextQueue(s.last);
    const id = s.queue.shift();
    s.nights[dateStr] = id;
    s.last = id;
    save(s);
    return id;
  }

  // 使い切ったときの並べ替え（最初の1着は前の晩と違う服）
  function nextQueue(last) {
    let q = shuffle(NIGHT);
    for (let i = 0; i < 6 && last && q[0] === last; i++) q = shuffle(NIGHT);
    if (last && q[0] === last) q.push(q.shift());
    return q;
  }

  // 朝（おはようの前）：前の晩に着た寝間着のまま
  function morningOutfit(dateStr) {
    const prev = addDays(dateStr, -1);
    const s = load();
    const m = s.manual[prev];
    if (m && m.night) return m.night;
    return s.nights[prev] || s.last || nightOutfit(prev, false);
  }

  // 手で選ぶ（その日だけ）。id が空なら自動に戻す
  function setManual(dateStr, kind, id) {
    const s = load();
    const cur = Object.assign({}, s.manual[dateStr] || {});
    if (id) cur[kind] = id;
    else delete cur[kind];
    if (cur.day || cur.night) s.manual[dateStr] = cur;
    else delete s.manual[dateStr];
    save(s);
  }

  function manual(dateStr) {
    return Object.assign({}, load().manual[dateStr] || {});
  }

  window.FGWardrobe = {
    DAY: DAY.slice(),
    NIGHT: NIGHT.slice(),
    LABEL: LABEL,
    NAME: NAME,
    label: (id) => LABEL[id] || id,
    fileName: fileName,
    idFromFileName: idFromFileName,
    weekKey: weekKey,
    weekOrder: weekOrder,
    dayOutfit: dayOutfit,
    autoDay: autoDay,
    autoNight: autoNight,
    nightOutfit: nightOutfit,
    morningOutfit: morningOutfit,
    setManual: setManual,
    manual: manual,
    addDays: addDays,
    // 確認用
    _state: load,
    _reset: () => { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();
