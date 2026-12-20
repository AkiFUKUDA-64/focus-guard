// kind.js — 集中ガード v46：ブロックの種類（kind）。引き戻しのモード（集中・検索OK・紙・休憩食事・生活）とは別に、
// キャラのふるまい（気持ち・疲れ・セリフ・動き）のために分ける
// ・学習：課題・院試勉強・テスト対策・予習・授業・バイト（重さ load を持つ。疲れのたまり方）
// ・生活：食事・朝の支度・入浴・家事・通学と移動（机で作業しない。食事・入浴は疲れが回復する側）
// ・自由・その他
// 決め方（上から順。タイトルの言葉だけに頼らない）
//   1) ブロックやその元の候補に種類の印があれば使う（kind・category・source。今の GAS には無い。足されたら効く）
//   2) 課題の印（taskId・候補の task_id）があれば 課題
//   3) 固定枠：集中のモードなら 授業、生活なら生活の中の種類
//   4) モード：生活 → 生活の中の種類（タイトルで食事・支度・入浴・家事・移動を分け、わからなければ 家事）、休憩・食事 → 食事 か 自由
//   5) 集中・検索OK・紙で、上のどれでもないもの → タイトルで院試・テスト対策・予習・バイトを見分け、わからなければ 課題
// 保存はしない（読むたびに決める）。古いブロックもそのまま種類が出る
'use strict';

(function () {
  const KINDS = {
    assignment: { label: '課題', group: 'study', load: 1.0 },
    grad: { label: '院試勉強', group: 'study', load: 1.3 },
    test: { label: 'テスト対策', group: 'study', load: 1.3 },
    prep: { label: '予習', group: 'study', load: 0.8 },
    class: { label: '授業', group: 'study', load: 0.6 },
    job: { label: 'バイト', group: 'study', load: 0.7 },
    meal: { label: '食事', group: 'life', load: -0.6 },
    morning: { label: '朝の支度', group: 'life', load: 0.05 },
    bath: { label: '入浴', group: 'life', load: -0.8 },
    chores: { label: '家事', group: 'life', load: 0.15 },
    commute: { label: '通学・移動', group: 'life', load: 0.1 },
    free: { label: '自由・その他', group: 'free', load: -0.2 }
  };
  // 印の言葉 → 種類（GAS や候補に将来 kind などが入ったとき用）
  const FLAG = {
    assignment: 'assignment', task: 'assignment', homework: 'assignment', '課題': 'assignment',
    grad: 'grad', grad_exam: 'grad', entrance: 'grad', '院試': 'grad',
    test: 'test', exam: 'test', test_prep: 'test', 'テスト対策': 'test',
    prep: 'prep', preview: 'prep', '予習': 'prep',
    class: 'class', lecture: 'class', '授業': 'class',
    job: 'job', work: 'job', parttime: 'job', 'バイト': 'job',
    meal: 'meal', '食事': 'meal', morning: 'morning', '朝の支度': 'morning', bath: 'bath', '入浴': 'bath',
    chores: 'chores', housework: 'chores', '家事': 'chores', commute: 'commute', move: 'commute', '移動': 'commute', '通学': 'commute',
    free: 'free', '自由': 'free'
  };
  const LIFE_WORDS = [
    ['meal', /食|ごはん|ご飯|ランチ|朝飯|昼飯|夕飯|晩飯|おやつ|ブランチ/],
    ['morning', /支度|身支度|着替|朝の準備|洗顔|歯磨|身だしなみ/],
    ['bath', /風呂|入浴|シャワー/],
    ['commute', /通学|移動|登校|下校|帰宅|電車|バス|徒歩|自転車|通勤/],
    ['chores', /家事|洗い物|皿洗|洗濯|掃除|片付|料理|調理|自炊|買い物|買い出し|ゴミ/]
  ];
  const STUDY_WORDS = [
    ['grad', /院試|大学院|入試/],
    ['test', /テスト|試験|期末|中間|小テ|過去問/],
    ['prep', /予習/],
    ['job', /バイト|アルバイト|勤務|シフト/],
    ['class', /授業|講義|ゼミ|演習|実験|実習/],
    ['assignment', /課題|レポート|宿題|提出/]
  ];

  const pick = (list, title) => { const t = String(title || ''); const hit = list.find((x) => x[1].test(t)); return hit ? hit[0] : null; };

  function flagOf(b) {
    const sc = b.source_candidate && typeof b.source_candidate === 'object' ? b.source_candidate : {};
    const metas = [b, b.meta || {}, sc, sc.meta || {}];
    for (const m of metas) {
      for (const k of ['kind', 'category', 'source', 'type']) {
        const v = m && m[k];
        if (typeof v === 'string' && FLAG[v.toLowerCase ? v.toLowerCase() : v]) return FLAG[v.toLowerCase()];
        if (typeof v === 'string' && FLAG[v]) return FLAG[v];
      }
    }
    return null;
  }
  function hasTask(b) {
    const sc = b.source_candidate && typeof b.source_candidate === 'object' ? b.source_candidate : {};
    const m = b.meta || {}, sm = sc.meta || {};
    return Boolean(b.taskId || b.task_id || m.taskId || m.task_id || sm.taskId || sm.task_id);
  }

  function of(b) {
    if (!b) return null;
    let kind = null, how = '';
    const f = flagOf(b);
    if (f) { kind = f; how = '印'; }
    else if (hasTask(b)) {
      kind = pick(STUDY_WORDS.slice(0, 2), b.title) || 'assignment';   // 課題の中でも院試・テストと書いてあればそちら
      how = '課題の印';
    } else if (b.fixed && (b.mode === 'focus' || b.mode === 'search' || b.mode === 'paper')) {
      kind = pick([['job', STUDY_WORDS[3][1]]], b.title) || 'class'; how = '固定枠';
    } else if (b.mode === 'life') {
      kind = pick(LIFE_WORDS, b.title) || 'chores'; how = b.fixed ? '固定枠（生活）' : '生活のモード';
    } else if (b.mode === 'break') {
      kind = pick(LIFE_WORDS.slice(0, 1), b.title) ? 'meal' : (pick(LIFE_WORDS, b.title) || 'free'); how = '休憩・食事のモード';
    } else {
      const life = pick(LIFE_WORDS, b.title);
      if (life) { kind = life; how = 'タイトル'; }
      else { kind = pick(STUDY_WORDS, b.title); how = kind ? 'タイトル' : '既定'; kind = kind || 'assignment'; }
    }
    const K = KINDS[kind] || KINDS.free;
    return { kind: kind, label: K.label, group: K.group, load: K.load, how: how };
  }

  window.FGKind = { of: of, KINDS: KINDS };
})();
