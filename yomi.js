// yomi.js — 集中ガード v46：声で読むための読み（カナ＋アクセント）
// ・chibi-yomi（読みを当てる学習モデル）は使わない。ここで読みを決めるので、読み間違いが起きない
// ・書き方：カタカナ、高い音から下がる拍のあとに '（平らな語には付けない）、語のくぎりに /、息つぎ（間）に _
//     例：「レポート」→ レポ'ート、「よし、レポートいこう」→ ヨ'シ_レポ'ート/イコ'ー
// ・辞書にない語：ひらがな・カタカナ・数字・英字だけならその場でカナにする（アクセントは平ら）。
//   漢字が残る語は読めないので、声は出さず吹き出しだけにする（読めなかった語は設定画面に出して、読みを足せる）
// ・自分で足した読みは、この端末にだけ保存する（fg_yomi_user_v1）
'use strict';

(function () {
  const USER_KEY = 'fg_yomi_user_v1';
  const MISS_KEY = 'fg_yomi_miss_v1';

  // 集中ガードでよく出る語（科目・課題・ブロックの名前・生活の語）。長い語を先に当てる
  const DICT = {
    // 学習
    '課題': "カダイ", '宿題': "シュクダイ", 'レポート': "レポ'ート", '院試': "インシ", '院試勉強': "インシ/ベンキョー",
    '大学院入試': "ダイガクイン/ニュ'ーシ", 'テスト対策': "テスト/タ'イサク", 'テスト': "テ'スト", '試験': "シケン", '試験勉強': "シケン/ベンキョー",
    '対策': "タ'イサク", '予習': "ヨシュー", '復習': "フクシュー", '授業': "ジュ'ギョー", '講義': "コ'ーギ", '演習': "エンシュー",
    '実験': "ジッケン", '実習': "ジッシュー", 'ゼミ': "ゼ'ミ", '研究': "ケンキュー", '卒論': "ソツロン", '論文': "ロンブン",
    '過去問': "カコ'モン", '小テスト': "ショーテ'スト", '勉強': "ベンキョー", '自習': "ジシュー", '読書': "ドクショ", '発表': "ハッピョー",
    '数学': "スーガク", '英語': "エーゴ", '国語': "コクゴ", '物理': "ブ'ツリ", '化学': "カ'ガク", '生物': "セーブツ", '地学': "チ'ガク",
    '統計': "トーケー", '線形代数': "センケー/ダ'イスー", '微分積分': "ビブン/セ'キブン", '解析': "カイセキ", '情報': "ジョーホー",
    'プログラミング': "プログラミング", '経済': "ケ'ーザイ", '法学': "ホ'ーガク", '心理学': "シンリ'ガク", '歴史': "レキシ", '英単語': "エータ'ンゴ",
    'バイト': "バ'イト", 'アルバイト': "アルバ'イト", '面接': "メンセツ", '就活': "シューカツ",
    // 生活
    '朝の支度': "ア'サノ/シタク", '支度': "シタク", '身支度': "ミ'ジタク", '朝ごはん': "アサ'ゴハン", '昼ごはん': "ヒル'ゴハン",
    '夜ごはん': "ヨル'ゴハン", '夕ごはん': "ユーゴ'ハン", '晩ごはん': "バンゴ'ハン", 'ごはん': "ゴハ'ン", '朝食': "チョ'ーショク", '昼食': "チューショク",
    '夕食': "ユーショク", '食事': "ショ'クジ", 'お昼': "オヒル", 'ランチ': "ラ'ンチ", 'おやつ': "オ'ヤツ",
    'お風呂': "オフロ'", '風呂': "フ'ロ", '入浴': "ニューヨク", 'シャワー': "シャ'ワー",
    '家事': "カ'ジ", '洗い物': "アライモノ", '皿洗い': "サラ'アライ", '洗濯': "センタク", '洗濯物': "センタクモノ", '洗濯物干し': "センタクモノ/ホ'シ",
    '洗濯物たたみ': "センタクモノ/タタミ", '掃除': "ソ'ージ", '片付け': "カタズケ", '料理': "リョ'ーリ", '調理': "チョ'ーリ", '自炊': "ジスイ",
    '買い物': "カイモノ", '買い出し': "カイダシ", 'ゴミ出し': "ゴミ'ダシ",
    '通学': "ツーガク", '移動': "イドー", '登校': "トーコー", '帰宅': "キタク", '散歩': "サンポ",
    '休憩': "キューケー", '睡眠': "スイミン", '昼寝': "ヒルネ", '仮眠': "カミン", '自由': "ジユー", '自由時間': "ジユージ'カン", 'その他': "ソノ'タ",
    '準備': "ジュ'ンビ", '確認': "カクニン", '提出': "テーシュツ", '計画': "ケーカク", '整理': "セ'ーリ", 'メール': "メール", '連絡': "レンラク",
    // つなぎ
    '学': "ガク", '論': "ロン", '史': "シ", '法': "ホー", '語': "ゴ", '科': "カ", '問題': "モンダイ", '基礎': "キ'ソ", '応用': "オーヨー", '入門': "ニューモン",
    '今日': "キョ'ー", '明日': "アシタ'", '次': "ツギ'", '時間': "ジカン", '分': "フン", '時': "ジ'"
  };

  // 英字は1字ずつ読む（略語など）
  const ALPHA = { A: 'エー', B: 'ビー', C: 'シー', D: 'ディー', E: 'イー', F: 'エフ', G: 'ジー', H: 'エイチ', I: 'アイ', J: 'ジェー', K: 'ケー', L: 'エル', M: 'エム',
    N: 'エヌ', O: 'オー', P: 'ピー', Q: 'キュー', R: 'アール', S: 'エス', T: 'ティー', U: 'ユー', V: 'ブイ', W: 'ダブリュー', X: 'エックス', Y: 'ワイ', Z: 'ゼット' };

  const kata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const isKana = (s) => /^[ぁ-ゖァ-ヺーー]+$/.test(s);

  function loadUser() {
    try { const o = JSON.parse(localStorage.getItem(USER_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function saveUser(o) {
    try { localStorage.setItem(USER_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function misses() {
    try { const a = JSON.parse(localStorage.getItem(MISS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function addMiss(word) {
    const a = misses().filter((w) => w !== word);
    a.unshift(word);
    try { localStorage.setItem(MISS_KEY, JSON.stringify(a.slice(0, 30))); } catch (e) {}
  }

  // ---------- 数 ----------
  const DIG = ['', 'イチ', 'ニ', 'サン', 'ヨン', 'ゴ', 'ロク', 'ナナ', 'ハチ', 'キュー'];
  function numKana(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'ゼロ';
    if (n >= 10000) return String(n).split('').map((d) => (d === '0' ? 'ゼロ' : DIG[+d])).join('');
    let out = '';
    const th = Math.floor(n / 1000), hu = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, on = n % 10;
    if (th) out += th === 1 ? 'セン' : th === 3 ? 'サンゼン' : th === 8 ? 'ハッセン' : DIG[th] + 'セン';
    if (hu) out += hu === 1 ? 'ヒャク' : hu === 3 ? 'サンビャク' : hu === 6 ? 'ロッピャク' : hu === 8 ? 'ハッピャク' : DIG[hu] + 'ヒャク';
    if (te) out += te === 1 ? 'ジュー' : DIG[te] + 'ジュー';
    if (on) out += DIG[on];
    return out;
  }
  // 〜分（ふん・ぷん）
  function minutesKana(n) {
    n = Math.max(0, Math.round(n));
    const on = n % 10;
    const head = numKana(n - on);
    if (on === 0) return n === 0 ? 'ゼロフン' : (n % 100 === 0 ? head + 'プン' : head.replace(/ジュー$/, 'ジッ') + 'プン');
    const tail = { 1: 'イッ' + 'プン', 2: 'ニフン', 3: 'サンプン', 4: 'ヨンプン', 5: 'ゴフン', 6: 'ロッ' + 'プン', 7: 'ナナフン', 8: 'ハッ' + 'プン', 9: 'キューフン' }[on];
    return (n - on ? head : '') + tail;
  }
  // 〜時（じ）
  function hourKana(h) {
    return { 4: 'ヨジ', 7: 'シチジ', 9: 'クジ' }[h % 24] || numKana(h % 24 === 0 ? 0 : h % 24) + 'ジ';
  }

  // ---------- 語 → 読み ----------
  // 辞書の長い語から順に当て、残りはカナ・数字・英字なら読む。漢字などが残ったら null
  function wordReading(text) {
    const src = String(text || '').normalize('NFKC').replace(/[\s　・／/（）()［］\[\]「」『』【】:：,，、。.!！?？~〜_]+$/g, '').trim();
    if (!src) return null;
    const user = loadUser();
    if (user[src]) return user[src];
    if (DICT[src]) return DICT[src];
    const keys = Object.keys(user).concat(Object.keys(DICT)).sort((a, b) => b.length - a.length);
    const parts = [];
    let i = 0, kanaRun = '';
    const flush = () => { if (kanaRun) { parts.push(kata(kanaRun)); kanaRun = ''; } };
    while (i < src.length) {
      const rest = src.slice(i);
      const k = keys.find((w) => rest.startsWith(w));
      if (k) { flush(); parts.push(user[k] || DICT[k]); i += k.length; continue; }
      const c = src[i];
      if (/[0-9]/.test(c)) {
        flush();
        const m = rest.match(/^[0-9]+/)[0];
        const after = rest.slice(m.length);
        if (after[0] === '分') { parts.push(minutesKana(+m)); i += m.length + 1; continue; }
        if (after[0] === '時') { parts.push(hourKana(+m)); i += m.length + 1; continue; }
        parts.push(numKana(+m)); i += m.length; continue;
      }
      if (/[A-Za-z]/.test(c)) { flush(); parts.push(ALPHA[c.toUpperCase()]); i += 1; continue; }
      if (isKana(c)) {
        // 「の」「と」などの短い助詞は前の語につなげる（語のくぎり / を入れない）
        const pm = rest.match(/^(の|と|を|に|へ|で|や)(?![\u3041-\u3096])/);
        if (pm && !kanaRun && parts.length) { parts[parts.length - 1] += kata(pm[1]); i += 1; continue; }
        kanaRun += c; i += 1; continue;
      }
      if (/[\s　・／/（）()\-_、,]/.test(c)) { flush(); i += 1; continue; }
      return null;   // 読めない字（辞書にない漢字など）
    }
    flush();
    const out = parts.filter(Boolean).join('/');
    return out || null;
  }

  // セリフの読みの型（{block} {next} {min} {hour} などに読みを入れる）。読めない差し込みがあれば null
  function fill(tpl, vars) {
    if (!tpl) return null;
    let ok = true;
    const r = tpl.replace(/\{(\w+)\}/g, (m, k) => {
      const v = vars ? vars[k] : null;
      if (v == null || v === '') { ok = false; return ''; }
      if (k === 'min') return minutesKana(+v);
      if (k === 'hour') return hourKana(+v);
      const y = wordReading(v);
      if (!y) { ok = false; addMiss(String(v).slice(0, 40)); return ''; }
      return y;
    });
    return ok ? r : null;
  }

  // 読みとして正しい形か（カナ・ー・' / _ だけ）
  function valid(reading) {
    return typeof reading === 'string' && /^[ァ-ヺー'\/_?？!！]+$/.test(kata(reading)) && /[ァ-ヺ]/.test(kata(reading));
  }

  window.FGYomi = {
    word: wordReading,
    fill: fill,
    valid: valid,
    numKana: numKana,
    minutesKana: minutesKana,
    hourKana: hourKana,
    // 自分の読み（設定画面）
    userDict: loadUser,
    setUser: (word, reading) => {
      const o = loadUser();
      const w = String(word || '').normalize('NFKC').trim();
      if (!w) return false;
      if (!reading) delete o[w];
      else { const r = kata(String(reading).trim()); if (!valid(r)) return false; o[w] = r; }
      saveUser(o);
      try { localStorage.setItem(MISS_KEY, JSON.stringify(misses().filter((x) => x !== w))); } catch (e) {}
      return true;
    },
    misses: misses,
    builtin: () => Object.assign({}, DICT)
  };
})();
