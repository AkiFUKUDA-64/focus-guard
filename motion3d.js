// motion3d.js — 集中ガード v33（v34 でキーボードを手の高さへ・v36 で左利き：書く・キーボードの先の手・パズルは左手、腕時計とホログラムは右手首・v37 でベッドの形：本を読む・眠る・起きて伸び）：机とベッドの場面の「動き」（第9版 段階2・3）
// room3d.js から読む ES module。キャラの体は VRM の人型の骨の名前（hips・spine・chest・neck・head・
// leftUpperArm・leftLowerArm・leftHand など）で動かす。仮のキャラも同じ名前・同じ向きの骨で作ってあるので、
// 本人の .vrm に差し替えても同じ動きになる。
// 向き：キャラから見て +X が左、+Y が上、+Z が前（VRM の正規化された骨と同じ。立って両腕を横に広げた形が基準）。
// 姿勢は「腕をどちらへ向けるか（方向）」で決めるので、腕の長さや背丈が違うキャラでも同じ形になる。

// ---------- 作業の分け方（本人の指示：PC か書く作業かはランダムでよい） ----------
// 作業ごとに「パソコンの作業」（ホログラムの画面とキーボード）か「書く作業」（羊皮紙と羽根ペン）を半々で選ぶ。
// 決め手は作業の札（日付＋予定の番号）。同じ作業のあいだは変わらず、読み直しても同じになる。作業が変わると選び直し。
export function workKind(key) {
  const s = String(key == null ? '' : key);
  let h = 2166136261;   // FNV-1a（文字列から決まった乱数を作る）
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) % 2 === 0 ? 'pc' : 'write';
}

// v54：ホログラムを目立たせすぎない（本人「朝の部屋で一番目立つ存在にしない」）。画面の大きさ・画面とキーボードと机の光の濃さ・画面を描き直す間（秒）
const HOLO = { size: 0.8, screen: 0.62, side: 0.5, keys: 0.5, pool: 0.4, redraw: 1.5 };   // v54：足し算の重ね方もやめた（明るい部屋で手の上に白く重なった）
// v54：PC の作業中に机に出しておくノート・ペン・参考書（キャラから見た位置 [左+, 前+]・向き。実寸 m）
const STUDY = { note: { at: [-0.07, 0.62], yaw: 0.14, w: 0.148, h: 0.21 }, book: { at: [0.2, 0.64], yaw: -0.22, w: 0.15, h: 0.21, t: 0.024 } };

// ---------- v34：PC の作業のホログラムのキーボード（仮の値。メートル・ラジアン） ----------
export const KEYBOARD = {
  // v52：本人「キーボードと手の位置関係がおかしい」。手（机の上 7cm）よりキー（9cm 以上）が高く、手がキーの下にもぐっていた。手 11cm・キー 6cm にする
  handAboveDesk: 0.11,  // v47：肘の高さの近くへ下げる（座った肩 約 0.97 m・上腕 0.27 m で肘 約 0.73 m。机 0.74 m の上 7 cm は前腕がほぼ水平）。v45.4：キーボードを少し浮かせる（本人「キーボードは少し浮かして」。前は 0.075）。v45.3：0.05 だとキーが机に当たって手と合わなかった。v45.2：Chill with you のように、机の上に近い高さで打つ（前は 0.13）。 打つ手（手のひらの真ん中）の机からの高さ。キーの面はこれより below だけ下
  palmAhead: 0.06,     // 手首から指の方へ、手のひらの真ん中まで
  below: 0.04,         // v45.3：前は 0.035。 手のひらの真ん中から、キーの面まで下へ（指先が乗る高さ）
  minAboveDesk: 0.055, // v52：キーの面は机からこれより下げない（浮いて見える高さ）
  ahead: 0.04,         // 手のひらより奥へ（指先がキーのまん中に来る。前は 0.02）
  handRoll: 0.45,      // v52：手のひらを下（キーの方）へ向ける
  keyLift: 0.055,      // v54：キーの面（真ん中）の机からの高さ。面は動かさず、指先がここに触れるように腕の高さを合わせる（前は手のひらに合わせていて、指先が面の下へ最大 2.7 cm 突き抜けていた）
  tip: 0.002,          // いちばん下がった指先と、キーの面のすき間（m）
  tapLead: 0.03, tapFollow: 0.024,   // v54：打つ手の上下（前は 0.08・0.06 で、指先が 3.5 cm も動いていた）
  tilt: 0.14,          // v54：0.3 → 0.14（奥の角が上がりすぎて、手の甲の前に三角に重なって見えた。キャラの方への傾きは残す）。 v45.4.1：キャラの方へもっと傾ける（本人「キーボードキャラ側に傾けて欲しい」。前は 0.08）。v45.2：ほぼ机に寝かせる（前は 0.3）。 奥を上げて手前（キャラの方）へ傾ける
  fallbackLift: 0.12,  // 手の位置がまだ分からないときの、机からの高さ
  screenBehind: 0.25,  // v45.2：画面はずっと奥へ（画面の端にほんの少しだけ映る。前は 0.12）。 ホロ画面をキーボードの何メートル奥に立てるか
  screenMaxZ: 1.1      // v45.2：前は 0.56。 ただし体からこれより遠くには出さない（横画面の左下で切れないように）
};

// ---------- できごとの動きの長さ（秒）。完了とエラーの動きは仮決め（下の poseDone・poseError を直せば変わる） ----------
export const ACTIONS = {
  start: 3.6,     // 腕の計器時計をたたく → 光の輪 → 机のタイマー装置へはじく
  done: 3.8,      // 背もたれにもたれて小さくガッツポーズ・手首から星が上がる（仮）
  error: 3.4,     // 首をかしげて頭をかく（仮）
  glance: 2.8,    // こちらを見る（v43：見る長さ・首のかしげ方は毎回少し変わる。glanceKinds。v47：1.6 → 2.8 秒＝目が合う 約2秒）
  nod: 1.9,       // v43：開始の光の輪を飛ばしたあと、こちらを見て小さくうなずく
  stretch: 4.8,   // 伸び
  window: 8,      // 窓の外を見る
  puzzle: 16,     // 宙に浮く結晶のパズル
  wake: 3.4,     // v37：ベッドで体を起こして伸び（おはよう）
  // v45：空き時間の小さな動き（この順にくり返す。あいだに 伸び・窓・パズル も入る）
  chin: 9,        // 頬杖（左手）
  penspin: 6,     // ペン回し（左手）
  pet: 7,         // ドラゴンをなでる（右手）
  goggles: 7,     // ゴーグルをいじる（右手）
  // v46 段階2：気持ちの変わり目の動き（mood.js が FGRoom.soft で出す）
  yawn: 3.4,      // あくび（眠そうへ入ったとき。左手で口をおおう）
  doubletake: 2.8, // 二度見してから上を見る（作業から離れて戻ってきたとき）
  // v46 段階4：まれな動き（疲れ・眠さで出やすい。finish.js が FGRoom.soft で出す）
  rubeyes: 3.2,   // 目をこする（両手）
  neckroll: 3.8,  // 首を回す
  // v47：気持ちのゾーンが変わったときの一発の動き（mood.js が FGRoom.soft で出す）と、姿勢を直す動き
  breath: 3.6,    // 深呼吸（集中・ゆったりへ入ったとき）。吸う 1.3 秒・吐く 2.3 秒
  perk: 2.4,      // 背すじがのびて小さくうなずく（うれしいへ入ったとき）
  sigh: 3.2,      // 肩を落として小さくため息（心配へ入ったとき）
  straighten: 2.6, // 姿勢を直す（疲れて背中が丸まったあと。悪い姿勢のままにしない）
  // v58：学習の種類ごとの動き
  papers: 7,      // 課題：奥の資料の束を手に取って見て、戻す（書かない手）
  pageturn: 3.2,  // 院試：厚い専門書のページをめくる（書かない手）
  watch: 2.8      // バイト：腕の計器時計を見る（時計の手）
};

// ---------- v47：体の理屈の定数表（人。ドラゴンは room3d.js の DRAGON_BIO） ----------
// 数字は「自然に見える」ための目安。リアルにしすぎず、デフォルメは残す。出典・理由は各行のコメント
export const BIO = {
  // 呼吸：成人の安静時は 毎分 12〜20 回（教科書的な正常範囲）。吸う：吐く ≒ 1：1.5〜2（安静時の呼気は受動的で長い）
  breathPerMin: [12, 17],       // 眠い・疲れ（覚醒 -1）〜 起きて集中（覚醒 +1）
  breathIE: 1.7,                // 吐く長さ ÷ 吸う長さ
  breathChest: 0.028,           // 胸の前後の傾き（rad。約 1.6°。v46 は 0.012 で画面では見えなかった）
  breathDeep: 0.6,              // 眠い・疲れているときの深さの増え方（ゆっくり深く）
  // まばたき：安静時 毎分 15〜20 回、読む・集中で 3〜8 回に減る（Bentivoglio 1997 ほか）。閉じる 約 70ms・開く 約 200ms（開ける方が遅い）
  blinkPerMin: { focus: 5, rest: 15, tired: 20 },
  blinkClose: 0.07, blinkOpen: 0.2, blinkTiredHold: 0.35,   // 疲れると閉じている時間が 0.3〜0.5 秒にのびる
  blinkWithSaccade: 0.35,       // 大きく目を動かしたとき、まばたきがいっしょに起きる割合（視線移動に伴うまばたき）
  // 目の動き：サッカード（跳ぶように動く）は 30〜80ms。頭は目より 0.1〜0.2 秒遅れて追う（目→頭の順）
  microSaccadeDeg: [0.2, 0.5],  // 固視微動の大きさ（度）
  microSaccadeGap: [0.5, 1.4],  // その間隔（秒）
  readStep: [0.22, 0.4],        // 読む・書くときの細かい跳び（秒。1 回の注視 200〜400ms）
  farEveryMin: 20, farSec: 8,   // 20-20-20 の目安（20分ごとに遠くを見る）。20秒は画面で長すぎるので 8 秒
  // 姿勢：疲れで頭が前に出る・背中が丸まる。悪い姿勢は固定しない（ときどき直す）
  moodGain: 2.0,                // v46 の気持ち→姿勢の振れ幅を何倍にするか（本人「目に見えて変わらない」）
  straightenGap: [150, 300],    // 疲れているとき、姿勢を直す間隔（秒）
  // 打つ姿勢：肘は約 90〜100°、前腕はほぼ水平、上腕はほぼ下へ（前へ 20〜30°まで）。キーボードは肘の高さか少し下（人間工学の作業姿勢）
  typeUpper: [0.2, -0.86, 0.47] // 上腕の向き（前へ約 28°）。v45.2 は前へ約 50°（[0.2,-0.62,0.76]）で肩がすくんで見えた
};
// v46 段階2：生活のブロックの動き（作業中の形の代わり。kind.js の種類から app.js が d.life に入れる）
//   tea 食事（お茶を飲む）・ready 朝の支度（窓を見る・ときどき伸び）・relax 入浴（もたれてくつろぐ）・fold 家事（たたむ）・view 移動・自由（景色を見る）
export const LIFE_POSES = ['tea', 'ready', 'relax', 'fold', 'view'];
export const IDLE_CYCLE = ['chin', 'penspin', 'pet', 'goggles'];
// v56：ペン回し（本人「手の中で縦回転している」）。手の甲に垂直な軸で、ペンのまん中を親指の先にのせて1回転→指で受けて止まる、をくり返す。
//   位置は持つ手の骨から見た値（指の向き・手の甲の上・親指の向き。メートル）。mid は羽根ペンの原点からまん中まで
const PENSPIN = { cycle: 1.1, turn: 0.35, pivot: [0.075, 0.012, 0.03], mid: 0.055, rest: 0.35 };
const FREE_ACTS = ['stretch', 'window', 'puzzle'].concat(IDLE_CYCLE);
// 空き時間：この分数以下なら「伸び・窓」だけ。長いときは「伸び・窓・パズル」（パズルは選ばれやすく、長め）
export const FREE_SHORT_MIN = 10;
const FREE_GAP = [6, 12];   // 空き時間の動きと動きの間（秒）

// ---------- v43：一緒に作業している感じ ----------
export const LONG_WORK_MIN = 45;      // 集中がこの分数続いたら、穏やかな顔で伸びをする
const TIRED_CHIN = { f: 0.5, first: 40, gap: [240, 480] };   // v52：頬杖をつく疲れ（f）・最初まで・間隔（秒）
export const EYE_GAP = [150, 360];    // ときどき目が合う間隔（秒。毎回この間でばらつく）
// 目が合うときの見方（長さ・首の向きの深さ・かしげ・うなずき・笑顔の強さ）
const GLANCE_KINDS = {
  peek: { dur: 1.2, depth: 0.7, tilt: 0, nod: 0, smile: 0.1 },
  look: { dur: 2.8, depth: 1, tilt: 0, nod: 0, smile: 0.3 },    // v47：目が合っている長さを 2〜3 秒に（人が心地よい視線は平均 約3.3秒。入り0.25秒・戻り0.5秒を除いて 約2秒）
  tilt: { dur: 3.0, depth: 1, tilt: 0.16, nod: 0, smile: 0.45 },
  nod: { dur: 2.6, depth: 1, tilt: 0, nod: 1, smile: 0.35 }
};
// ---------- v47 段階E：心理の定数表（根拠の強さは報告の表） ----------
export const PSY = {
  // 完了の喜び方は、終えた作業の長さ（分）で変える。短い＝うなずき・ふつう＝小さなガッツポーズ・長い＝両腕を上へ伸ばしてからガッツポーズ。
  // 毎回同じだと慣れて効かなくなる（馴化）ので、ふつうの完了は2つの形を交互に・同じ形を続けない
  doneMin: [15, 45],
  doneDur: { small: 2.6, mid: 3.8, big: 5.0 },
  // v54：完了のとき、こちらを見る時間（秒。[見始め, 見終わり]。2〜3 秒まで）。そのあとは起きたドラゴンの方を見る
  doneLook: { small: [0.2, 2.1], mid: [0.2, 2.8], big: [1.8, 4.3] },
  workGaze: 75,         // v54：作業中に手元から目を離す間（秒。＋0〜25。前は 45）
  doneHappy: { small: 0.45, mid: 0.7, big: 0.85 },
  // 作業に入って deepMin 分を過ぎたら、目が合う・視線が逸れる間隔を deepGain 倍に広げる（集中＝フローの最中は邪魔をしない）
  deepMin: 10, deepGain: 1.8,
  // 見送り（予定を流した）のあとは、ため息ではなく小さくうなずく（責めない）。この秒のあいだ
  skipKind: 120,
  // v49：習慣の手がかり（Wood & Neal 2007：同じ場所・同じ時刻・同じ前の行動が、行動を自動で引き出す）。
  // 同じ時刻（時）・同じ種類の作業を始めるときは、いつも同じ小さな儀式（深呼吸・伸び・座り直す）をする。選ぶのは app.js（種類と時刻から決まる）
  rituals: ['breath', 'stretch', 'straighten'],
  ritualDelay: 2.2,   // 開始のうなずきのあと（秒）
  // v49：認知負荷（Sweller）。重い作業（kind.js の load。院試・テスト 1.3）ほど、目が合う間隔を広げて邪魔をしない。load 1 で 1 倍、+0.1 ごとに 1 割
  loadGain: 1.0,
  // v49：再会（長く開いていなかった後）。愛着の理論では、離れていた相手に戻ると近づく・笑う。ただし大げさにしない＝背すじをのばして小さくうなずくだけ
  reunionMin: 180     // この分より長く画面を見ていなかったら（app.js）
};
// PC の作業のホログラム画面を手で動かす身ぶり（左手）。長さ（秒）
export const GESTURES = { swipe: 1.5, pull: 3.4, swap: 2.2 };
const GESTURE_GAP = [8, 16];   // 身ぶりと身ぶりの間（秒）
// v45.2：画面を奥へ離して端にほんの少し映るだけにしたので、左手で画面を動かす身ぶりは自分からはしない（d.gesture で決めたときだけ）
const AUTO_GESTURES = false;
// v44：ピアスを付ける所（頭の骨から見た左の耳たぶ。キャラの左が +X・前が +Z。メートル。目安）
const EAR = [0.076, 0.018, 0.0];
// v44：ベッドで読む本。開いたときの片側の傾き（ラジアン。0 で平ら）と、ページを顔とカメラのどちらへ向けるか（0 顔・1 カメラ）
const BOOK_V = 0.32;
const BOOK_TO_CAM = 0.55;
// v51：ベッドで本をしっかり持つ（本人「本をしっかり持って」。v50 までは左手の前に本が浮き、手は開いていた）。
//   両手で本の外側のふちを持ち、親指はページの上。本は毎コマ「両手のひらのまん中」に置き、左右のふちを手のひらへ合わせる。
//   at：本のまん中を頭から見てどこに（体の座標。+X 左・+Y 頭の方・+Z 体の前。m）。目から約 30 cm（読書の距離）・胸の方へ少し下げる
//   wrist：手首の狙いを本のまん中から（X は外へ。手首は本のふちの外・少し下）。curl：指の曲げ（ふちを包む）。palm：手首から手のひらのまん中まで
//   lift：本のまん中を手のひらより上へ（手は本の横の下の方を持つ）
const BOOK_HOLD = { at: [0, -0.13, 0.3], wrist: [0.135, -0.06, -0.02], curl: 0.7, palm: 0.06, lift: 0.03, flex: 0.6, pole: [1, -1, -0.4] };
const BOOK_SIZE = { w: 0.1, h: 0.16 };

// ---------- 利き手（本人と同じ左利き。v36） ----------
// 書く・キーボードで先に動く・パズルを触るのは左手。計器の腕時計は右手首（開始・完了の光の輪と星も右手首から）。
// 下の姿勢の関数は右利きの形で書いてあり、LEFT_HANDED のときは左右を入れ替えて使う（mirrorPose）。
export const LEFT_HANDED = true;

// ---------- ここから中身 ----------
let T = null;

const V = (x, y, z) => [x, y, z];

// いつもの形（机に手を置く）
function poseRest() {
  return {
    spine: [0.06, 0, 0], chest: [0.04, 0, 0], neck: [0.06, 0, 0], head: [0.1, 0, 0],
    L: { up: V(0.22, -0.82, 0.42), low: V(-0.28, -0.08, 1), hand: [0, 0, 0] },
    R: { up: V(-0.22, -0.82, 0.42), low: V(0.28, -0.08, 1), hand: [0, 0, 0] },
    curlL: 0.25, curlR: 0.25
  };
}

function clonePose(p) {
  return JSON.parse(JSON.stringify(p));
}

// 左右を入れ替える（体の真ん中の面で鏡に映す：向きの x を逆に、ひねり・かしげ（y・z の回転）を逆に）
function mirrorPose(p) {
  const mv = (v) => [-v[0], v[1], v[2]];
  const me = (e) => [e[0], -e[1], -e[2]];
  const o = clonePose(p);
  ['spine', 'chest', 'neck', 'head'].forEach((k) => { o[k] = me(p[k]); });
  o.L = { up: mv(p.R.up), low: mv(p.R.low), hand: me(p.R.hand) };
  o.R = { up: mv(p.L.up), low: mv(p.L.low), hand: me(p.L.hand) };
  o.curlL = p.curlR;
  o.curlR = p.curlL;
  return o;
}

// 右利きの形の関数に渡す前に、場所の手がかり（タイマー装置・パズルの方向）も鏡に映しておく
function mirrorCtx(ctx) {
  const c = Object.assign({}, ctx);
  ['timerDir', 'puzzleAim'].forEach((k) => { if (Array.isArray(ctx[k])) c[k] = [-ctx[k][0], ctx[k][1], ctx[k][2]]; });
  ['timerYaw', 'windowYaw', 'camYaw', 'puzzleYaw'].forEach((k) => { if (typeof ctx[k] === 'number') c[k] = -ctx[k]; });
  return c;
}

function handedPose(p) {
  return LEFT_HANDED ? mirrorPose(p) : p;
}

function handedCtx(ctx) {
  return LEFT_HANDED ? mirrorCtx(ctx) : ctx;
}

function handed(r) {
  return (r && LEFT_HANDED) ? { pose: mirrorPose(r.pose), w: r.w } : r;
}

function lerpArr(a, b, w) {
  return a.map((v, i) => v + (b[i] - v) * w);
}

function blendPose(a, b, w) {
  if (w <= 0) return a;
  const o = clonePose(a);
  ['spine', 'chest', 'neck', 'head'].forEach((k) => { o[k] = lerpArr(a[k], b[k], w); });
  ['L', 'R'].forEach((s) => ['up', 'low', 'hand'].forEach((k) => { o[s][k] = lerpArr(a[s][k], b[s][k], w); }));
  o.curlL = a.curlL + (b.curlL - a.curlL) * w;
  o.curlR = a.curlR + (b.curlR - a.curlR) * w;
  return o;
}

// 0→1→0 の重み（入り in 秒・出 out 秒）
function envelope(u, dur, inS, outS) {
  if (u < 0 || u > dur) return 0;
  const a = Math.min(1, u / inS);
  const b = Math.min(1, (dur - u) / outS);
  const e = Math.min(a, b);
  return e * e * (3 - 2 * e);
}

function smooth01(x) {
  const e = Math.max(0, Math.min(1, x));
  return e * e * (3 - 2 * e);
}

// v47：息の形（0→1→0。吸うのは短く、吐くのは長く。BIO.breathIE）
function breathWave(ph) {
  const r = 1 / (1 + BIO.breathIE);
  return ph < r ? minJerk(ph / r) : 1 - minJerk((ph - r) / (1 - r));
}

// v47：最小ジャーク（5次式）。人の手の動きは始まりと終わりの加速度も 0 に近い（Flash & Hogan 1985）。0→1
function minJerk(x) {
  const e = Math.max(0, Math.min(1, x));
  return e * e * e * (10 - 15 * e + 6 * e * e);
}

// ---------- 集中中の形 ----------
// lift：前腕を上げる量（v34：手が浮いたキーボードの高さに来るよう、毎コマ少しずつ合わせる。typeLift）
function poseTyping(t, lift) {
  lift = lift || 0;
  const p = poseRest();
  p.head = [0.16, 0, 0];
  p.spine = [0.08, 0, 0];
  // 左右の手を交互に小さく上下（キーをたたく）
  // 利き手（左利きなら左）が先に、少し大きく動く
  const lead = Math.max(0, Math.sin(t * 11.0)) * KEYBOARD.tapLead;
  const follow = Math.max(0, Math.sin(t * 11.0 + 2.1)) * KEYBOARD.tapFollow;
  const tapL = LEFT_HANDED ? lead : follow;
  const tapR = LEFT_HANDED ? follow : lead;
  // v45.2：腕を前へのばして、体から離れた机の上のキーボードを打つ（Chill with you くらい。本人）
  // v47：上腕は下ろし気味に（BIO.typeUpper）。前腕の高さは fitTypingHands がキーボードの高さへ合わせる
  p.L.up = V(BIO.typeUpper[0], BIO.typeUpper[1], BIO.typeUpper[2]);
  p.R.up = V(-BIO.typeUpper[0], BIO.typeUpper[1], BIO.typeUpper[2]);
  p.L.low = V(-0.2, -0.3 + lift + tapL, 1);
  p.R.low = V(0.2, -0.3 + lift + tapR, 1);
  p.L.hand = [KEYBOARD.handRoll, 0, 0]; p.R.hand = [KEYBOARD.handRoll, 0, 0];
  p.curlL = 0.45; p.curlR = 0.45;
  return p;
}

// ---------- v48：背もたれに体を預ける（人間工学） ----------
// 背もたれを後ろへ倒して寄りかかると、腰の椎間板の圧は まっすぐ座るより下がる（背もたれ 110〜120° で最も低い：Andersson ほか 1974）。
// 太ももと胴の角度が 約110° になるよう、背骨を 約17° 後ろへ。目線は水平に近く保つ（首と頭で起こす）。手は太ももの上。
// 作業中も、ときどき短く寄りかかる（小休止：10分前後ごとに 30秒ほど。体の負担と疲れが減る：Henning ほか 1997）。書く・打つ最中は前かがみのまま
// v49：座っているときの胸の反りの上限（ラジアン。マイナスが反る）。これより反る分は 1/4 に弱める
const CHEST_EXT_MAX = -0.05;
export const RELAX = {
  // v49：胸は反らさない。寄りかかるときは腰から後ろへ倒れ、胸（背中の上）は背もたれに沿って少し丸くなる（反ると「胸を張りすぎ」に見えた）
  spine: -0.26, chest: 0.06, neck: 0.12, head: 0.1,  // ラジアン（マイナスが後ろ）。目線を戻すのは首と頭
  armUp: [0.2, -0.94, 0.18], armLow: [-0.22, -0.5, 0.84],   // 左腕（右は鏡）。前腕を太ももの上へ
  curl: 0.35,
  settle: 1.4,        // 寄りかかる・起きる時間（秒・なめらかに）
  freeGap: [12, 24],  // 空き時間の小さな動きの間（秒）。前は 6〜12 秒で、休む間がなかった
  microEvery: [8, 13], microSec: [25, 40]   // 小休止の間（分）と長さ（秒）
};

// v48：書く作業の置き場所（キャラの枠：+X が左・+Z が前。m）。机の手前の端は 約0.33m、奥の端は 約0.76m
// v43・v51：羊皮紙の字の行（絵は 256 × 336。行の高さ・書き出し・行の長さ）。上の行から下へ、左から右へ書く
const INK = { rows: 14, top: 26, gap: 21, left: 22 };
function inkRowY(i) { return INK.top + i * INK.gap; }
function inkRowEnd(i, f, w) { return INK.left + (w - 52) * (0.55 + ((i * 37) % 10) / 22) * f; }
const WRITE = {
  paper: [0.05, 0.53],     // 紙の真ん中（利き手の側へ 5cm）。紙の奥行き 0.34m → 手前の端 0.36m（机の端より 3cm 内側）
  tip: [0.02, 0.1],        // ペン先：紙の真ん中から 利き手の側へ・手前へ（紙の手前寄りに書く。肘が 90°より少し開く所）
  wrist: [0.035, 0.055, -0.06],   // 手首はペン先から 外へ・上へ・手前へ（羽根ペンを持つ手の形）
  scrib: [0.012, 0.008],   // 書く手の小さな動き（横・前後の振れ m）
  hold: [-0.1, 0.035, -0.02],     // 反対の手は紙の反対の端を押さえる（横・上・前）
  poleOut: 0.45            // 肘は体の横・下へ
};

function poseWriting(t) {
  const p = poseRest();
  p.spine = [0.12, 0, 0];
  p.chest = [0.06, -0.05, 0];
  p.head = [0.38, -0.12, 0];
  // 右手で羽根ペン（小さく円を描くように）。左手は紙を押さえる
  p.R.up = V(-0.16, -0.85, 0.46);
  p.R.low = V(0.36 + Math.sin(t * 4.6) * 0.05, -0.3 + Math.sin(t * 9.2) * 0.035, 1);
  p.L.up = V(0.24, -0.82, 0.4);
  p.L.low = V(-0.5, -0.18, 1);
  p.curlR = 0.75; p.curlL = 0.2;
  return p;
}

// ---------- v37：ベッドの形（体ごと寝かせるのは room3d.js。ここは体から見た腕と首の向き） ----------
// あおむけ：体の前（+Z）が上を向く。本は左手（利き手）で胸の上に持って読む
function poseReading(t, ctx) {
  const p = poseRest();
  p.spine = [0.05, 0, 0];
  p.chest = [0.04, 0, 0];
  p.neck = [0.18, 0, 0];
  p.head = [0.32, 0, 0];
  // 左のひじは体の横に置き、前腕を起こして本を胸の上（顔の前）に
  p.L.up = V(0.25, -0.92, 0.3);
  p.L.low = V(-0.25, 0.42, 0.87 + Math.sin(t * 0.5) * 0.02);
  p.L.hand = [0, 0, 0];
  // 右手はおなかの上
  p.R.up = V(-0.22, -0.95, 0.22);
  p.R.low = V(0.85, 0.12, 0.35);
  p.curlL = 0.55; p.curlR = 0.35;
  // v51：両手で本のふちを持つ（IK。体の座標で。頭の位置から本の置き場所を決める）
  const H = ctx && ctx.headBody;
  if (H && ctx.ikBody) {
    const B = BOOK_HOLD;
    const c = [H[0] + B.at[0], H[1] + B.at[1] + Math.sin(t * 0.5) * 0.008, H[2] + B.at[2]];
    [['left', 'L', 1], ['right', 'R', -1]].forEach(([side, k, sx]) => {
      const r = ctx.ikBody(side, [c[0] + sx * B.wrist[0], c[1] + B.wrist[1], c[2] + B.wrist[2]], [sx * B.pole[0], B.pole[1], B.pole[2]]);
      if (!r) return;
      p[k].up = r.up;
      p[k].low = r.low;
      p[k].hand = [0, 0, -sx * B.flex];   // 手首を手のひらの方へ曲げて、指を本の裏表紙へ回す
    });
    p.curlL = B.curl; p.curlR = B.curl;
  }
  return p;
}

// 眠る：腕はおなかの上。首は枕に少し預ける
function poseBedSleep(t) {
  const p = poseRest();
  p.spine = [0, 0, 0];
  p.chest = [0.02 + Math.sin(t * 0.9) * 0.015, 0, 0];
  p.neck = [0.05, 0, 0];
  p.head = [0.06, 0, 0.18];
  p.L.up = V(0.22, -0.95, 0.22);
  p.L.low = V(-0.85, 0.1, 0.35);
  p.R.up = V(-0.22, -0.95, 0.22);
  p.R.low = V(0.85, 0.05, 0.35);
  p.curlL = 0.4; p.curlR = 0.4;
  return p;
}

// v45：伸びの形（頭の上で指を組んで、手のひらを上へ。頭は少し前・目を閉じて笑う。表情は update の closed・happy）
// 机の伸びも、おはようの伸び（ベッド）も同じ形。左右は同じなので利き手で入れ替えない
export const STRETCH = {
  up: V(0.15, 0.98, 0.06),    // 上腕：肩からほぼまっすぐ上へ
  low: V(-0.62, 0.78, 0.04),  // 前腕：頭の上で両手が出会うよう内へ
  hand: [0, 0, 0.8],          // 手首を返す（左手の形。右は鏡）
  curl: 0.85,                 // 指を組む
  head: [0.14, 0, 0]          // 頭は少し前へ
};
function stretchArms(p) {
  p.head = STRETCH.head.slice();
  p.neck = [0.04, 0, 0];
  p.L.up = STRETCH.up.slice();
  p.L.low = STRETCH.low.slice();
  p.L.hand = STRETCH.hand.slice();
  p.R.up = [-STRETCH.up[0], STRETCH.up[1], STRETCH.up[2]];
  p.R.low = [-STRETCH.low[0], STRETCH.low[1], STRETCH.low[2]];
  p.R.hand = [STRETCH.hand[0], -STRETCH.hand[1], -STRETCH.hand[2]];
  p.curlL = STRETCH.curl; p.curlR = STRETCH.curl;
  return p;
}

// 起きて伸び（体を起こすのは room3d.js）。v45：机の伸びと同じ形
function poseWake(u) {
  const p = stretchArms(poseRest());
  p.spine = [-0.06, 0, Math.sin(u * 1.6) * 0.04];
  return { pose: p, w: envelope(u, ACTIONS.wake, 0.9, 0.9) };
}


// ---------- できごとの形（u：始まってからの秒） ----------
const FLICK = { out: [-0.35, 1.15], lift: [-0.15, 0.55], upDrop: 0.55, bend: 0.35 };   // 的の向きの範囲（ラジアン。外へ・上へ）・上腕は的より下へ・肘は前へ少し曲げたまま
// 右利きの形（右＝-X）で、的の方向から上腕と前腕の向きを決める
function flickAim(dir) {
  const h = Math.hypot(dir[0], dir[2]) || 1e-6;
  const out = Math.max(FLICK.out[0], Math.min(FLICK.out[1], Math.atan2(-dir[0], dir[2])));
  const lift = Math.max(FLICK.lift[0], Math.min(FLICK.lift[1], Math.atan2(dir[1], h)));
  const at = (o, l) => V(-Math.sin(o) * Math.cos(l), Math.sin(l), Math.cos(o) * Math.cos(l));
  return { up: at(out * 0.8, lift - FLICK.upDrop), low: at(out - FLICK.bend * Math.max(0, out), lift) };
}
function poseStart(u, ctx) {
  const p = poseRest();
  // 左の前腕を胸の前に（腕の計器時計を見る）
  p.L.up = V(0.38, -0.62, 0.36);
  p.L.low = V(-0.86, 0.22, 0.45);
  p.head = [0.34, -0.22, 0];
  // 右手の指で時計をたたく（0.5〜1.0秒）→ はじく（1.3〜1.7秒：机のタイマー装置の方へ）
  const tap = u > 0.5 && u < 1.0 ? Math.max(0, Math.sin((u - 0.5) * 18)) * 0.12 : 0;
  p.R.up = V(-0.08, -0.6, 0.55);
  p.R.low = V(0.72, 0.3 + tap, 0.62);
  if (u > 1.2) {
    const f = smooth01((u - 1.2) / 0.4);
    // v53：本人「リングを飛ばす時にあり得ない方向に腕が曲がる」。上腕は前のまま、前腕だけを真横・後ろの的へ向けていた
    //   （肩の外へのひねりは 約90°まで）。手の甲で払うように、上腕ごと的の方へ開き、向きは肩の動く範囲に収める
    const aim = flickAim(ctx.timerDir);
    p.R.up = lerpArr(p.R.up, aim.up, f);
    p.R.low = lerpArr(p.R.low, aim.low, f);
    p.head = lerpArr(p.head, [0.3, ctx.timerYaw * 0.6, 0], f);
  }
  p.curlR = 0.5;
  return { pose: p, w: envelope(u, ACTIONS.start, 0.45, 0.9) };
}

// 完了（仮）：背もたれにもたれて、右手で小さくガッツポーズ
// v43：カメラの方へ顔と体を少し向けて（ctx.camYaw）、目を合わせてガッツポーズ
export function poseDone(u, ctx, opt) {
  const size = opt && opt.size ? opt.size : 'mid', dur = PSY.doneDur[size] || ACTIONS.done;
  const p = poseRest();
  const yaw = ctx && typeof ctx.camYaw === 'number' ? Math.max(-1.2, Math.min(1.2, ctx.camYaw)) : 0.3;
  const lk = PSY.doneLook[size] || PSY.doneLook.mid;
  const turn = smooth01((u - lk[0]) / 0.6) * (1 - smooth01((u - lk[1]) / 0.6));   // v54：見終わったら体の向きも戻す
  p.spine = [-0.16, yaw * 0.12 * turn, 0];
  p.chest = [-0.06, yaw * 0.18 * turn, 0];
  p.neck = [0, yaw * 0.22 * turn, 0];
  p.head = [-0.06, 0.18 + (yaw * 0.45 - 0.18) * turn, 0];
  // v47：拳は胸の高さで小さく（前は顔の前まで上がり、目を閉じた笑顔と重なって泣いているように見えた）。肘は体の横
  const pump = u > 0.7 && u < 2.0 ? Math.max(0, Math.sin((u - 0.7) * 8)) * 0.1 : 0;
  p.R.up = V(-0.28, -0.88, 0.32);
  p.R.low = V(0.22, 0.62 + pump, 0.75 - pump * 0.5);
  p.R.hand = [0, 0, 0.25];
  p.L.up = V(0.2, -0.9, 0.25);
  p.L.low = V(-0.15, -0.45, 0.9);
  p.curlR = 1.0;
  // v47 段階E：短い作業は、こちらを見て小さくうなずくだけ（拳は出さない）
  if (size === 'small') {
    const nod = u > 0.6 && u < 1.6 ? Math.max(0, Math.sin((u - 0.6) * 2 * Math.PI / 0.5)) * 0.12 : 0;
    p.head[0] += nod;
    p.R.up = V(-0.22, -0.82, 0.42); p.R.low = V(0.28, -0.08, 1); p.curlR = 0.35;
    p.spine[0] = -0.08;
  } else if (opt && opt.variant === 'nod') p.head[0] += u > 2.0 && u < 2.6 ? Math.sin((u - 2.0) * Math.PI / 0.6) * 0.12 : 0;   // ふつう：ガッツポーズのあと うなずく
  // 長い作業：まず両腕を上へ伸ばす（長く座ったあとの伸び）→ ガッツポーズ
  if (size === 'big' && u < 2.0) {
    const s = Math.sin(Math.min(1, u / 2.0) * Math.PI);
    p.R.up = lerpArr(p.R.up, V(-0.2, 0.95, 0.1), s); p.R.low = lerpArr(p.R.low, V(-0.1, 1, 0.05), s);
    p.L.up = lerpArr(p.L.up, V(0.2, 0.95, 0.1), s); p.L.low = lerpArr(p.L.low, V(0.1, 1, 0.05), s);
    p.curlR = 1 - 0.6 * s; p.curlL = 0.25;
    p.spine[0] -= 0.08 * s; p.head[0] -= 0.15 * s;
  }
  return { pose: p, w: envelope(u, dur, 0.6, 1.0) };
}

// エラー（仮）：首をかしげて、右手で頭をかく
export function poseError(u) {
  const p = poseRest();
  p.head = [0.04, 0.15, 0.34];
  p.neck = [0.02, 0, 0.12];
  const scratch = Math.sin(u * 15) * 0.07;
  p.R.up = V(-0.62, 0.55, 0.12);
  p.R.low = V(0.62 + scratch, 0.72, -0.28);
  p.curlR = 0.6;
  return { pose: p, w: envelope(u, ACTIONS.error, 0.5, 0.8) };
}

function poseStretch(u) {
  const p = stretchArms(poseRest());
  // 背すじをのばして、ゆっくり左右へ
  p.spine = [-0.1, 0, Math.sin(u * 1.4) * 0.05];
  p.chest = [-0.06, 0, 0];
  return { pose: p, w: envelope(u, ACTIONS.stretch, 1.1, 1.2) };
}

function poseWindow(u, ctx) {
  const p = poseRest();
  // 体ごと少しひねって、窓の外を見る（首をまわせる範囲で）
  const yaw = Math.max(-1.35, Math.min(1.35, ctx.windowYaw));
  p.chest = [0.02, yaw * 0.3, 0];
  p.neck = [0, yaw * 0.3, 0];
  p.head = [-0.06 + Math.sin(u * 0.7) * 0.03, yaw * 0.4, 0];
  p.L.low = V(-0.2, -0.1, 1);
  p.R.low = V(0.32, -0.06, 1);
  return { pose: p, w: envelope(u, ACTIONS.window, 1.2, 1.4) };
}

// ---------- v45：空き時間の小さな動き（左利きの形で書く。鏡にしない） ----------
// 頬杖：左のひじを机について、手のひらにあごをのせる。頭は少し左へかしげる
function poseChin(u) {
  const p = poseRest();
  const drift = Math.sin(u * 0.8) * 0.03;
  p.spine = [0.1, 0, 0];
  p.chest = [0.04, 0, 0];
  p.L.up = V(0.15, -0.92, 0.3);
  p.L.low = V(-0.32, 0.95, 0.02);
  p.L.hand = [0.2, 0, -0.2];
  p.curlL = 0.6;
  p.head = [0.1 + drift, 0.12, 0.16];
  return { pose: p, w: envelope(u, ACTIONS.chin, 1.2, 1.2) };
}

// ペン回し：左手を胸の前に出して、指の上でペンを回す（ペンを回すのは update）。目は手もと
function posePenspin(u) {
  const p = poseRest();
  p.L.up = V(0.22, -0.7, 0.6);
  p.L.low = V(-0.3, 0.32, 1);
  p.L.hand = [0, 0, -0.3];
  p.curlL = 0.35;
  p.head = [0.26, 0.18, 0];
  return { pose: p, w: envelope(u, ACTIONS.penspin, 0.8, 0.9) };
}

// 右手を何かへのばす（ドラゴン・ゴーグル）。at は room3d.js の motionCtx（右肩から見た向き・頭から見た向き）
function reachRight(p, at, k) {
  if (!at) return p;
  const d = at.dir;
  const n = Math.hypot(d[0], d[1], d[2]) || 1;
  const dir = [d[0] / n, d[1] / n, d[2] / n];
  // 上腕も前腕も届く向きへ（腕をのばす）
  p.R.up = lerpArr(p.R.up, lerpArr(V(-0.25, -0.75, 0.45), dir, 0.85), k);
  p.R.low = lerpArr(p.R.low, dir, k);
  // 顔はカメラから見えるよう、向く量を控えめに（右うしろのものを見ると後ろ頭になるため）
  p.head = lerpArr(p.head, [Math.max(-0.2, Math.min(0.5, at.pitch)) * 0.8, Math.max(-0.45, Math.min(0.45, at.yaw * 0.35)), 0], k);
  p.chest = lerpArr(p.chest, [0.08, Math.max(-0.35, Math.min(0.35, at.yaw * 0.2)), 0], k);
  return p;
}

// ドラゴンをなでる（右手）。v47：手首の位置を先に決めて IK で腕を決める（前は向きだけで、手がクッションの手前で止まった）。
// 届かないときは、先に体をドラゴンの方へ傾けてひねる（予備動作）。手のひらを背中に当ててから、頭から背中へゆっくりなでる
export const PET = {
  reachIn: 1.0,      // 手をのばす秒（体を寄せるのは先に 0.6 秒）
  strokeHz: 0.45,    // なでる往復の速さ（回/秒。猫が落ち着くゆっくりした撫で方は 1 往復 2 秒くらい）
  stroke: 0.05,      // なでる長さの半分（m。体長 約 25 cm の背中の 4 割）
  palm: 0.075,       // 手首から手のひらの真ん中まで（m）
  above: 0.012,      // 手のひらの真ん中から頭・背中の面まで（手のひらの厚みの半分）
  leanMax: 0.5,      // 体を寄せる最大（rad。約 29°。座ったまま上体を倒せる範囲。股関節の屈曲の余り）
  twistMax: 0.4      // 体をひねる最大（rad）
};
function posePet(u, ctx) {
  const p = poseRest();
  const at = ctx.dragonAt;
  if (!at || !at.top || !ctx.ik || !ctx.body) return { pose: p, w: 0 };
  const lean = minJerk(u / 0.6) * minJerk((ACTIONS.pet - u) / 0.7);
  const reach = minJerk((u - 0.35) / PET.reachIn) * minJerk((ACTIONS.pet - u - 0.1) / 0.9);
  // 届かない分だけ体を寄せる（右肩のいつもの位置から測る）
  const sh = ctx.body.shoulderRestR, top = at.top;
  const dx = top[0] - sh[0], dz = top[2] - sh[2], dy = top[1] + PET.above - sh[1];
  const need = Math.hypot(dx, dy, dz) - ctx.body.armR * 0.92;
  const leanA = Math.max(0, Math.min(PET.leanMax, need / 0.3));   // 上体の長さ 約 0.3 m（腰から肩の前への動き）
  const twist = Math.max(-PET.twistMax, Math.min(PET.twistMax, Math.atan2(dx, dz) * 0.45));   // 右（-X）にあれば右へひねる
  p.spine = [0.06 + leanA * 0.6 * lean, twist * 0.45 * lean, 0];
  p.chest = [0.04 + leanA * 0.4 * lean, twist * 0.55 * lean, 0];
  // なでる：背中の上を、体の向き（at.axis）に沿って往復
  const st = u > 0.35 + PET.reachIn ? Math.sin((u - 0.35 - PET.reachIn) * PET.strokeHz * 2 * Math.PI) : 0;
  const ax = at.axis || [1, 0, 0];
  const palmC = [top[0] + ax[0] * PET.stroke * st, top[1] + PET.above + Math.abs(st) * 0.006, top[2] + ax[2] * PET.stroke * st];
  // 手首は手のひらの真ん中から、肩の方へ PET.palm 戻った所
  const shNow = ctx.body.shoulderR;
  const toSh = [shNow[0] - palmC[0], 0, shNow[2] - palmC[2]];
  const n = Math.hypot(toSh[0], toSh[2]) || 1;
  const wrist = [palmC[0] + toSh[0] / n * PET.palm, palmC[1] + 0.02, palmC[2] + toSh[2] / n * PET.palm];
  const R = ctx.ik('right', wrist, [-1, -0.6, 0]);
  const w = Math.max(lean, reach);
  const ka = w > 0 ? reach / w : 0;   // 腕は reach の分だけ（体が先に寄り、手は後から）
  if (R) { p.R.up = lerpArr(p.R.up, R.up, ka); p.R.low = lerpArr(p.R.low, R.low, ka); }
  p.R.hand = [0.15 * ka, 0, 0.25 * ka];   // 手首を少し下へ折って、手のひらを背中に沿わせる
  p.curlR = 0.12;
  // 目線はドラゴンへ（顔はカメラから見える範囲で）
  p.head = [Math.max(-0.2, Math.min(0.5, at.pitch)) * 0.8, Math.max(-0.45, Math.min(0.45, at.yaw * 0.35)), 0];
  // 体を寄せるのは先（lean）、手は後（reach）。手の重みは reach、体は lean で重ねる
  return { pose: p, w: w, k: reach };
}

// ゴーグルをいじる（右手）：手をのばして、指でつまんだりはなしたり
function poseGoggles(u, ctx) {
  const p = poseRest();
  const at = ctx.gogglesAt;
  reachRight(p, at, 1);
  const fid = Math.sin(u * 5.2) * 0.5 + 0.5;
  p.R.hand = [0.2, Math.sin(u * 2.1) * 0.35, 0.3];
  p.curlR = 0.3 + fid * 0.5;
  return { pose: p, w: at ? envelope(u, ACTIONS.goggles, 0.9, 0.9) : 0 };
}

function posePuzzle(u, ctx) {
  const p = poseRest();
  // 右手の指で、宙に浮く結晶のかけらを動かす
  const aim = ctx.puzzleAim || V(0.2, 0.1, 1);
  p.R.up = V(-0.1, -0.55, 0.65);
  p.R.low = lerpArr(V(0.3, 0.25, 1), aim, 0.7);
  p.L.up = V(0.25, -0.8, 0.4);
  p.L.low = V(-0.25, -0.05, 1);
  p.head = [0.18, (ctx.puzzleYaw || 0) * 0.5, 0];   // v44：かけらが見える前（始めの 0.6 秒）は向きがまだない
  p.curlR = 0.55;
  return { pose: p, w: envelope(u, ACTIONS.puzzle, 1.0, 1.4) };
}

// ---------- v46 段階2：気持ちの変わり目の動き（左利きの形で書く。鏡にしない） ----------
// あくび：左手を口の前へ、頭を少し後ろへ（目を閉じて口を開けるのは update の表情）
function poseYawn(u) {
  const p = poseRest();
  const e = smooth01((u - 0.3) / 0.8) * (1 - smooth01((u - 2.3) / 0.8));
  p.head = [0.1 - 0.3 * e, 0.06 * e, 0.05 * e];
  p.neck = [0.06 - 0.1 * e, 0, 0];
  p.chest = [0.04 - 0.07 * e, 0, 0];
  p.spine = [0.06 - 0.05 * e, 0, 0];
  // 頬杖（poseChin）の腕の形をもとに、ひじを少し上げて手を口の前へ
  p.L.up = lerpArr(p.L.up, V(0.13, -0.8, 0.45), e);
  p.L.low = lerpArr(p.L.low, V(-0.34, 0.94, 0.06), e);
  p.L.hand = [0, 0, -0.35 * e];
  p.curlL = 0.25 + 0.2 * e;
  return { pose: p, w: envelope(u, ACTIONS.yawn, 0.5, 0.8) };
}

// 二度見：ちらっと見て戻り、もう一度しっかりこちらを見て、ほっとして上を見る
function poseDoubletake(u, ctx) {
  const p = poseRest();
  const yaw = Math.max(-1.2, Math.min(1.2, ctx && typeof ctx.camYaw === 'number' ? ctx.camYaw : 0.3));
  let k;
  if (u < 0.35) k = smooth01(u / 0.15) * 0.6;
  else if (u < 0.7) k = 0.6 * (1 - smooth01((u - 0.35) / 0.25));
  else if (u < 1.7) k = smooth01((u - 0.8) / 0.2);
  else k = 1 - smooth01((u - 1.7) / 0.4);
  const up = smooth01((u - 1.7) / 0.4) * (1 - smooth01((u - 2.4) / 0.4));
  p.head = [0.1 - 0.38 * up, yaw * 0.55 * k, 0];
  p.neck = [0.06 - 0.06 * up, yaw * 0.25 * k, 0];
  p.spine = [0.06 - 0.06 * k, 0, 0];
  return { pose: p, w: envelope(u, ACTIONS.doubletake, 0.12, 0.4) };
}

// ---------- v46 段階4：まれな動き（左利きの形で書く。鏡にしない） ----------
// 目をこする：両手を目もとへ（頬杖の腕の形をもとに）、指の背で小さく回す。頭は少し下へ
function poseRubeyes(u) {
  const p = poseRest();
  const e = smooth01((u - 0.2) / 0.7) * (1 - smooth01((u - 2.3) / 0.7));
  const rub = Math.sin(u * 9) * 0.05 * e;
  p.head = [0.1 + 0.14 * e, 0, 0];
  p.neck = [0.06 + 0.04 * e, 0, 0];
  p.L.up = lerpArr(p.L.up, V(0.15, -0.6, 0.62), e);
  p.L.low = lerpArr(p.L.low, V(-0.3 + rub, 0.95, 0.08), e);
  p.R.up = lerpArr(p.R.up, V(-0.15, -0.6, 0.62), e);
  p.R.low = lerpArr(p.R.low, V(0.3 - rub, 0.95, 0.08), e);
  p.L.hand = [0, 0, -0.4 * e]; p.R.hand = [0, 0, 0.4 * e];
  p.curlL = 0.25 + 0.4 * e; p.curlR = 0.25 + 0.4 * e;
  return { pose: p, w: envelope(u, ACTIONS.rubeyes, 0.5, 0.7) };
}
// 首を回す：頭をゆっくり一周（前→右→後ろ→左）。肩は少し落とす
function poseNeckroll(u) {
  const p = poseRest();
  const e = envelope(u, ACTIONS.neckroll, 0.6, 0.6);
  const ang = smooth01((u - 0.4) / 3.0) * Math.PI * 2;
  p.head = [0.1 + 0.26 * Math.cos(ang) * e, 0, 0.3 * Math.sin(ang) * e];
  p.neck = [0.06 + 0.08 * Math.cos(ang) * e, 0, 0.1 * Math.sin(ang) * e];
  p.chest = [0.04 - 0.02 * e, 0, 0];
  return { pose: p, w: e };
}

// ---------- v47：ゾーンの変わり目の一発の動き・姿勢を直す ----------
// 深呼吸：胸を開いて肩を上げ（吸う）、ゆっくり下ろす（吐く）。頭は少し上を向く
function poseBreath(u) {
  const p = poseRest();
  const inh = minJerk((u - 0.2) / 1.3), exh = minJerk((u - 1.7) / 2.0);
  const b = inh * (1 - exh);
  p.spine = [0.06 - 0.12 * b, 0, 0];
  p.chest = [0.04 - 0.1 * b, 0, 0];
  p.head = [0.1 - 0.16 * b, 0, 0];
  p.L.up = lerpArr(p.L.up, V(0.3, -0.75, 0.42), b);
  p.R.up = lerpArr(p.R.up, V(-0.3, -0.75, 0.42), b);
  return { pose: p, w: envelope(u, ACTIONS.breath, 0.4, 0.8) };
}
// 背すじがのびて小さくうなずく（うれしい）
function posePerk(u) {
  const p = poseRest();
  const up = minJerk(u / 0.5);
  const nod = u > 0.7 && u < 1.5 ? Math.sin((u - 0.7) / 0.8 * Math.PI) * 0.16 : 0;
  p.spine = [0.06 - 0.1 * up, 0, 0];
  p.chest = [0.04 - 0.06 * up, 0, 0];
  p.head = [0.02 + nod, 0, 0.06 * up];
  return { pose: p, w: envelope(u, ACTIONS.perk, 0.3, 0.7) };
}
// 肩を落として小さくため息（心配）。吸ってから、吐きながら頭と肩が下がる
function poseSigh(u) {
  const p = poseRest();
  const inh = minJerk((u - 0.1) / 0.7), exh = minJerk((u - 0.9) / 1.4);
  p.chest = [0.04 - 0.06 * inh * (1 - exh) + 0.06 * exh, 0, 0];
  p.spine = [0.06 + 0.05 * exh, 0, 0];
  p.head = [0.1 + 0.14 * exh, 0, 0.04 * exh];
  p.L.up = lerpArr(p.L.up, V(0.15, -0.95, 0.3), exh);
  p.R.up = lerpArr(p.R.up, V(-0.15, -0.95, 0.3), exh);
  return { pose: p, w: envelope(u, ACTIONS.sigh, 0.3, 0.9) };
}
// 姿勢を直す：丸まった背中をのばして座り直す（少し行き過ぎて戻る）
function poseStraighten(u) {
  const p = poseRest();
  const k = minJerk(u / 0.7);
  const over = Math.sin(Math.min(1, u / 1.4) * Math.PI) * 0.03;
  p.spine = [0.0 - over, 0, 0];
  p.chest = [-0.02 - over, 0, 0];
  p.neck = [0.02, 0, 0];
  p.head = [0.08, 0, 0];
  return { pose: p, w: envelope(u, ACTIONS.straighten, 0.6, 1.0) * (0.6 + 0.4 * k) };
}

// ---------- v46 段階2：生活のブロックの形（毎コマの基本の形。左利きの形で書く） ----------
// 食事（v47 で作り直し）：両手でカップを包んで持ち、ときどき口へ（TEA.cycle 秒ごと）。
// 前は片手の手のひらでカップのふたをするような形で、反対の手が宙に浮いていた（本人の写真1）。
// 手首の位置を先に決めて、腕は IK（ctx.ik）で決める。カップは両手の手のひらのあいだに、いつもまっすぐ立てる（update）
export const TEA = {
  cycle: 9,            // 秒。ひと口の間隔（くつろいで飲むときは 5〜15 秒に1口くらい。間をとって 9）
  lift: 0.9,           // 口へ運ぶ秒（腕を上げる動き。最小ジャーク）
  sip: 1.3,            // 口に当てている秒
  lower: 1.0,          // 下ろす秒（重い物を下ろすので上げるより少しゆっくり）
  rest: [0, -0.2, 0.27],   // 持っているときのカップの中心（両肩の真ん中から見て。m。胸の前・机のふちの上）
  mouth: [0, -0.06, 0.075], // 飲むときのカップの中心（口から見て。縁 約 0.05 m 上が下唇に当たる・少し前）
  grip: 0.055,         // カップの中心から手首まで（横。カップの半径 0.039 m ＋ 手のひらの厚み）
  sink: 0.012,         // 重さで手首が沈む分（m。陶器のカップ＋お茶 約 0.35 kg）
  tilt: 0.55           // 飲むときにカップを傾ける角度（rad。約 30°。縁が口に当たる）
};
// v50：飲みかけのカップを置く所（キャラの枠：+X が左・+Z が前。m）。右手の側の、紙とクッションのあいだ。取っ手は右へ
const CUP_LEFT = { at: [-0.2, 0.42], yaw: Math.PI + 0.5, min: 40 };   // v52：取っ手は右手で持つ向き（キャラの右・少し手前）
// v52：右手で取っ手を持つ。side：持っているときにカップを右へ寄せる分（m）・wrist：カップのまん中から手首まで（右へ・上へ・前へ）・
//   handle：手のひらのまん中からカップのまん中まで（取っ手の長さ＋カップの半径。カップは scale 倍）・roll：手のひらを内へ・bend：手首の曲げ・curl：指
const MUG_HOLD = { side: -0.08, wrist: [0.11, -0.006, -0.04], handle: 0.06, fwd: 0.02, roll: 1.35, bend: 0.0, curl: 1.3, scale: 1.12 };
const M_TEA = { s: 0, center: null };
// v52：本人「飲み物を口に運んでいる時に横向くのは現実であり得ない」。カップを持ち上げているあいだ（s）は、ちらっと見る・視線の逸れを始めず、始まっていても消す
function sipW() { return Math.max(0, Math.min(1, (M_TEA.s - 0.05) / 0.25)); }
function sipping() { return M_TEA.s > 0.05; }
const MOUTH_FROM_HEAD = [0, 0, 0.08];   // 頭の骨から口へ（前へ m）。下へは bodyNow の 0.035
function teaPhase(t) {
  const c = t % TEA.cycle;
  const up = minJerk(c / TEA.lift);
  const down = minJerk((c - TEA.lift - TEA.sip) / TEA.lower);
  return up * (1 - down);
}
// v48：書く手は紙の上のペン先へ、反対の手は紙の端へ（腕の長さから肘の角度を決める ctx.ik）。骨の位置が分からないときは前の形のまま
function writeOnPaper(p, t, ctx) {
  if (!ctx || !ctx.ik || !ctx.body || typeof ctx.deskTop !== 'number') return p;
  const sd = LEFT_HANDED ? 1 : -1, W = WRITE, desk = ctx.deskTop;
  const cx = W.paper[0] * sd, cz = W.paper[1];
  // v51：ペン先は、いま書いている行の終わりへ（上の行から下へ、行の中は左から右へ進む）。分からないときは紙の手前寄り
  const at = ctx.inkTip;
  const tip = at ? [at.x + Math.sin(t * 4.6) * W.scrib[0] * 0.5, desk, at.z + Math.sin(t * 9.2) * W.scrib[1] * 0.5]
    : [cx + W.tip[0] * sd + Math.sin(t * 4.6) * W.scrib[0], desk, cz - W.tip[1] + Math.sin(t * 9.2) * W.scrib[1]];
  const wrist = [tip[0] + W.wrist[0] * sd, desk + W.wrist[1], tip[2] + W.wrist[2]];
  const hold = [cx + W.hold[0] * sd, desk + W.hold[1], cz + W.hold[2]];
  const pen = ctx.ik(LEFT_HANDED ? 'left' : 'right', wrist, [sd * W.poleOut, -1, -0.1]);
  const other = ctx.ik(LEFT_HANDED ? 'right' : 'left', hold, [-sd * W.poleOut, -1, -0.1]);
  const o = clonePose(p);
  const P = LEFT_HANDED ? o.L : o.R, Q = LEFT_HANDED ? o.R : o.L;
  if (pen) { P.up = pen.up; P.low = pen.low; }
  if (other) { Q.up = other.up; Q.low = other.low; }
  return o;
}

// v52：マグの釉薬の絵（細かい斑点と縁の少し濃い帯）。色を掛け合わせるので白に近い色で描く
function mugGlaze() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64);
  let r = 7;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < 150; i++) {
    const v = 150 + Math.floor(rnd() * 70);
    g.fillStyle = 'rgba(' + v + ',' + (v - 12) + ',' + (v - 28) + ',' + (0.2 + rnd() * 0.25) + ')';
    g.beginPath(); g.arc(rnd() * 128, rnd() * 64, 0.4 + rnd() * 0.9, 0, Math.PI * 2); g.fill();
  }
  const band = g.createLinearGradient(0, 0, 0, 10);
  band.addColorStop(0, 'rgba(150,120,90,0.55)'); band.addColorStop(1, 'rgba(150,120,90,0)');
  g.fillStyle = band; g.fillRect(0, 0, 128, 10);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function poseTea(t, ctx) {
  const p = poseRest();
  const s = teaPhase(t);
  M_TEA.s = s;
  const B = ctx && ctx.body;
  if (!B || !ctx.ik) {
    // 骨の位置がまだ分からないときの形（両手を胸の前に）
    p.L.up = V(0.15, -0.85, 0.5); p.L.low = V(-0.6, 0.3, 0.75);
    p.R.up = V(-0.15, -0.85, 0.5); p.R.low = V(0.6, 0.3, 0.75);
    p.curlL = 0.55; p.curlR = 0.55;
    M_TEA.center = null;
    return p;
  }
  const mid = B.shoulderMid;
  const rest = [mid[0] + TEA.rest[0], mid[1] + TEA.rest[1] - TEA.sink, mid[2] + TEA.rest[2]];
  const mouth = [B.mouth[0] + TEA.mouth[0], B.mouth[1] + TEA.mouth[1], B.mouth[2] + TEA.mouth[2]];
  const c = lerpArr(rest, mouth, s);
  c[0] += MUG_HOLD.side * (1 - s);   // 持っているあいだは右手の側に。口へ運ぶと まん中へ
  M_TEA.center = c;
  // v52：本人「コップの持ち方がおかしい」。両手で包んで取っ手をつまむ形をやめ、右手（書かない方）の指を取っ手に通して持つ。
  //   取っ手は右（キャラの右＝-X）を向く。手首は取っ手の外・少し下。左手は机の上に置いたまま
  const rw = [c[0] - MUG_HOLD.wrist[0], c[1] + MUG_HOLD.wrist[1], c[2] + MUG_HOLD.wrist[2]];
  const R = ctx.ik('right', rw, [-0.45, -1, -0.1]);
  if (R) { p.R.up = R.up; p.R.low = R.low; }
  // 手のひらを内（カップの方）へ向け、指を取っ手に通して曲げる。親指は取っ手の上
  p.R.hand = [MUG_HOLD.roll, 0, MUG_HOLD.bend];
  p.curlR = MUG_HOLD.curl;
  // 左手は机の上にふせて置く（浮かせない）
  const L = ctx.ik('left', [0.2, ctx.deskTop + WRITE.hold[1], 0.38], [0.45, -1, -0.1]);
  if (L) { p.L.up = L.up; p.L.low = L.low; }
  p.L.hand = [0.9, 0, 0];
  p.curlL = 0.3;
  // 飲むときは、頭を少しうしろへ（あごを上げて）。目線はカップ
  p.head = [0.16 - 0.26 * s, 0.0, 0];
  p.neck = [0.06 - 0.06 * s, 0, 0];
  p.spine = [0.08, 0, 0];
  return p;
}
// 入浴（湯上がり）：背もたれに寄りかかって、手はひざの上
// v58：前は腕の向きを決め打ちしていて、手が机の手前で浮いていた。寄りかかる形は RELAX（空き時間と同じ）、手は IK で太ももの上へ。
//   首にタオル（M.props.towel）。ときどき書かない方の手でタオルの端を持って、横の髪を拭く（BATH.wipeEvery 秒ごと・BATH.wipeSec 秒）
const BATH = { wipeEvery: 22, wipeSec: 6, wipeAt: 9, rub: 2.4 };
function poseRelax(t, ctx) {
  const p = poseRest();
  p.spine = [RELAX.spine, 0, Math.sin(t * 0.4) * 0.015];
  p.chest = [RELAX.chest, 0, 0];
  p.neck = [RELAX.neck, 0, 0];
  p.head = [RELAX.head - 0.06 + Math.sin(t * 0.3) * 0.03, 0.06, 0.03];
  const mv = (v) => [-v[0], v[1], v[2]];
  p.L.up = RELAX.armUp.slice(); p.L.low = RELAX.armLow.slice();
  p.R.up = mv(RELAX.armUp); p.R.low = mv(RELAX.armLow);
  p.curlL = RELAX.curl; p.curlR = RELAX.curl;
  // 髪を拭く（書かない方の手）
  const u = (t - BATH.wipeAt) % BATH.wipeEvery;
  const w = t > BATH.wipeAt ? envelope(u, BATH.wipeSec, 1.0, 1.0) : 0;
  thighHands(p, ctx, true, true, w > 0 ? (LEFT_HANDED ? 'right' : 'left') : null);
  const B = ctx && ctx.body;
  if (w > 0 && B && B.head && ctx.ik) {
    const side = LEFT_HANDED ? 'right' : 'left', sx = side === 'left' ? 1 : -1;
    const a = t * BATH.rub * Math.PI * 2 / 2;
    const h = B.head;
    const tgt = [h[0] + sx * (0.11 + Math.sin(a) * 0.012), h[1] + 0.02 + Math.cos(a) * 0.025, h[2] + 0.02];
    const r = ctx.ik(side, tgt, [sx * 1, -0.3, -0.2]);
    if (r) {
      const q = blendPose(p, Object.assign(clonePose(p), side === 'left' ? { L: { up: r.up, low: r.low, hand: [0, 0, sx * 0.4] } } : { R: { up: r.up, low: r.low, hand: [0, 0, sx * 0.4] } }), w);
      q.head = lerpArr(p.head, [p.head[0], -sx * 0.12, -sx * 0.1], w);   // 頭は拭く手の方へ少し傾ける
      if (side === 'left') q.curlL += (0.7 - q.curlL) * w; else q.curlR += (0.7 - q.curlR) * w;
      M_BATH.wipe = w;
      return q;
    }
  }
  M_BATH.wipe = 0;
  return p;
}
const M_BATH = { wipe: 0 };
// タオルの形（胸の骨から見た位置 m。+X がキャラの左・+Z が前）。w：左右の幅の半分、low/mid/top：前の端・胸・肩の高さ、back：首のうしろ、r：太さ、flat：前後のつぶし
const TOWEL = { bone: 'upperChest', at: [0, 0, 0], w: 0.07, low: -0.1, mid: 0.04, top: 0.13, f: 0.13, back: -0.07, r: 0.022, flat: 0.8 };
// 家事：机の上で布をたたむ（両手を寄せる・広げる。6秒ごと）
// v50：家事（たたむ）。両手で布の手前の角を持ち、半分に折る（手が寄る）→ 少し持ち上げて置く。手首は IK で布の角へ
// （前は腕の向きを決め打ちしていて、手が交差したり宙で垂れたりした。布も机の手前の端から半分はみ出していた）
const FOLD = { cloth: [0, 0.55], w: 0.34, d: 0.24, lift: 0.06, cycle: 6, poleOut: 0.5 };   // 布は書く紙と同じくらいの奥（手前すぎると肘が曲がりきらず手が浮いた）
function poseFold(t, ctx) {
  const p = poseRest();
  const c = (t % FOLD.cycle) / FOLD.cycle;
  const fold = Math.sin(c * Math.PI);
  p.spine = [0.12, 0, 0];
  p.head = [0.3, 0, 0];
  if (ctx && ctx.ik && typeof ctx.deskTop === 'number') { p.spine = [0.24, 0, 0]; p.chest = [0.08, 0, 0]; p.head = [0.18, 0, 0]; }   // v50：机の上でたたむときは股関節から前へ（腕が届く所まで肩を出す）
  if (ctx && ctx.ik && typeof ctx.deskTop === 'number') {
    const half = FOLD.w / 2 * (1 - 0.45 * fold) - 0.02;   // 布の端（たたむと寄る）。手は角の 2 cm 内側
    const y = ctx.deskTop + 0.03 + FOLD.lift * fold;        // 手首は机の 3 cm 上（指で布をつまむ）
    const z = FOLD.cloth[1] - FOLD.d / 2 + 0.01;              // 手首は布の手前の端（指が布の上にかかる）
    const I = ctx.ikFix || ctx.ik;
    const L = I('left', [FOLD.cloth[0] + half, y, z], [FOLD.poleOut, -1, -0.1]);
    const R = I('right', [FOLD.cloth[0] - half, y, z], [-FOLD.poleOut, -1, -0.1]);
    if (L && R) {
      p.L.up = L.up; p.L.low = L.low; p.R.up = R.up; p.R.low = R.low;
      p.L.hand = [0.25, 0, 0]; p.R.hand = [0.25, 0, 0];   // 手首を少し下へ（指先が布に向く）
      p.curlL = 0.55; p.curlR = 0.55;
      return p;
    }
  }
  p.L.up = V(0.25, -0.75, 0.6); p.L.low = lerpArr(V(-0.1, -0.15, 1), V(-0.55, 0.05, 0.85), fold);
  p.R.up = V(-0.25, -0.75, 0.6); p.R.low = lerpArr(V(0.1, -0.15, 1), V(0.55, 0.05, 0.85), fold);
  p.curlL = 0.5; p.curlR = 0.5;
  return p;
}
// v58：手を置く所（IK）。机の上に伏せる・太ももの上に置く。前は腕の向きを決め打ちしていて、手が机の手前で浮いていた
//   位置はキャラの枠の座標（+X がキャラの左・+Z が机の方・y は床から）。手首の高さは手の厚みの分だけ上
const REST_HANDS = { desk: [0.17, 0.035, 0.37], thigh: [0.1, 0.1, 0.2], deskPole: 0.45, thighPole: 0.5 };
function deskHand(p, ctx, side) {
  if (!ctx || !ctx.ik || typeof ctx.deskTop !== 'number') return false;
  const sx = side === 'left' ? 1 : -1, D = REST_HANDS.desk;
  const r = (ctx.ikFix || ctx.ik)(side, [sx * D[0], ctx.deskTop + D[1], D[2]], [sx * REST_HANDS.deskPole, -1, -0.1]);
  if (!r) return false;
  const a = side === 'left' ? p.L : p.R;
  a.up = r.up; a.low = r.low; a.hand = [0.9, 0, 0];   // 手のひらを下へ（伏せる）
  if (side === 'left') p.curlL = 0.3; else p.curlR = 0.3;
  return true;
}
function thighHands(p, ctx, left, right, plain) {
  if (!ctx || !ctx.ik) return;
  const T0 = REST_HANDS.thigh, y = (typeof ctx.seatHip === 'number' ? ctx.seatHip : 0.56) + T0[1];
  [['left', left], ['right', right]].forEach(([side, on]) => {
    if (!on) return;
    const sx = side === 'left' ? 1 : -1;
    const r = (plain === side ? ctx.ik : (ctx.ikFix || ctx.ik))(side, [sx * T0[0], y, T0[2]], [sx * REST_HANDS.thighPole, -0.4, -1]);   // plain：同じコマでほかの的にも使う手は、合わせ直し（ikFix）を混ぜない
    if (!r) return;
    const a = side === 'left' ? p.L : p.R;
    a.up = r.up; a.low = r.low; a.hand = [0.6, 0, 0];
    if (side === 'left') p.curlL = 0.35; else p.curlR = 0.35;
  });
}
// 移動・自由：窓に近い方のひじを机について頬杖、窓の外を見る。反対の手は机に伏せる（v58。前は首を回すだけで手が浮いていた）
const VIEW_CHIN = { lean: 0.3, chest: 0.06, cheek: [0.045, -0.075, -0.01], pole: [0.25, -1, 0.7], roll: 0.12 };
function poseView(t, ctx) {
  const p = poseRest();
  const yaw = Math.max(-1.2, Math.min(1.2, ctx && typeof ctx.windowYaw === 'number' ? ctx.windowYaw : 0.6));
  const side = yaw >= 0 ? 'left' : 'right', sx = side === 'left' ? 1 : -1;   // 窓の側の手（+X がキャラの左）
  const drift = Math.sin(t * 0.25) * 0.5 + 0.5;
  p.spine = [VIEW_CHIN.lean, 0, 0];
  p.chest = [VIEW_CHIN.chest, yaw * 0.12, 0];
  p.neck = [0, yaw * 0.22, 0];
  p.head = [-0.02 + Math.sin(t * 0.5) * 0.02, yaw * (0.25 + 0.08 * drift), sx * VIEW_CHIN.roll];
  const B = ctx && ctx.body;
  if (B && B.head && ctx.ik) {
    const h = B.head, C = VIEW_CHIN.cheek;
    const r = (ctx.ikFix || ctx.ik)(side, [h[0] + sx * C[0], h[1] + C[1], h[2] + C[2] + 0.06], [sx * VIEW_CHIN.pole[0], VIEW_CHIN.pole[1], VIEW_CHIN.pole[2]]);
    if (r) {
      const a = side === 'left' ? p.L : p.R;
      a.up = r.up; a.low = r.low; a.hand = [0.3, 0, -sx * 0.3];
      if (side === 'left') p.curlL = 0.55; else p.curlR = 0.55;
    }
    deskHand(p, ctx, side === 'left' ? 'right' : 'left');
  } else {
    // 骨の位置がまだ分からないときは、前の頬杖の形（左）
    const c = poseChin(2).pose;
    return side === 'left' ? c : mirrorPose(c);
  }
  return p;
}
// 朝の支度：A 手ぐしで髪を整える（書かない方の手）と、B 襟を整えて いちばん上のボタンを留める（両手）を交互に（v58）
//   READY.cycle 秒で A→B。A は READY.stroke 秒で前→後ろへ1回すく。B は前半で襟、後半でボタン
const READY = { cycle: 26, aSec: 12, stroke: 4, front: [0.1, 0.13, 0.03], back: [0.1, 0.13, -0.09], wristOut: 0, stretchGap: [90, 150], collar: [0.06, 0.04, 0.12], button: [0.02, 0.01, 0.13] };
function poseReady(t, ctx) {
  const p = poseRest();
  p.spine = [0.14, 0, 0];   // 机に手を伏せる所まで、腰から少し前へ
  const B = ctx && ctx.body;
  if (!B || !B.head || !ctx.ik) return p;
  const I = ctx.ikFix || ctx.ik;
  const c = t % READY.cycle;
  const wA = envelope(c, READY.aSec, 1.2, 1.2), wB = envelope(c - READY.aSec, READY.cycle - READY.aSec, 1.2, 1.2);
  const side = LEFT_HANDED ? 'right' : 'left', sx = side === 'left' ? 1 : -1, other = side === 'left' ? 'right' : 'left';
  const rest = clonePose(p);
  deskHand(rest, ctx, 'left'); deskHand(rest, ctx, 'right');
  let out = rest;
  if (wA > 0) {
    const a = clonePose(rest);
    const s = (c % READY.stroke) / READY.stroke;
    // 0〜0.6：前→後ろへすく（髪に触れる）／0.6〜1：髪から少し離して前へ戻す
    const h = B.head, F = READY.front, Bk = READY.back;
    let q, off;
    if (s < 0.6) { q = minJerk(s / 0.6); off = 0; } else { q = 1 - minJerk((s - 0.6) / 0.4); off = 0.03; }
    const pt = [sx * (F[0] + (Bk[0] - F[0]) * q + READY.wristOut + off), h[1] + F[1] + (Bk[1] - F[1]) * q + off, h[2] + F[2] + (Bk[2] - F[2]) * q];
    pt[0] += h[0];
    const r = ctx.ik(side, pt, [sx * 1, 0.3, 0.6]);   // ひじは横・前・上へ（指が前腕の続きで、こめかみから後ろへ通る）
    if (r) {
      const arm = side === 'left' ? a.L : a.R;
      arm.up = r.up; arm.low = r.low; arm.hand = [0, 0, 0];   // 指は前腕の向きのまま（髪の中を後ろへ）
      if (side === 'left') a.curlL = 0.45; else a.curlR = 0.45;
    }
    a.head = [0.04, -sx * 0.05, sx * 0.1];   // 頭は手の方へ少し傾ける
    out = blendPose(out, a, wA);
  }
  if (wB > 0) {
    const b = clonePose(rest);
    const u = (c - READY.aSec) / (READY.cycle - READY.aSec);
    const m = B.shoulderMid;
    const k = smooth01((u - 0.4) / 0.2);   // 前半は襟、後半はボタン
    ['left', 'right'].forEach((sd) => {
      const s2 = sd === 'left' ? 1 : -1;
      const C = READY.collar, Bt = READY.button;
      const wig = Math.sin(t * 5) * 0.006 * (1 - k);   // 襟をつまんで整える小さな動き
      const pt = [m[0] + s2 * (C[0] + (Bt[0] - C[0]) * k), m[1] + C[1] + (Bt[1] - C[1]) * k + wig, m[2] + C[2] + (Bt[2] - C[2]) * k];
      const r = I(sd, pt, [s2 * 1, -1, -0.3]);
      if (r) {
        const arm = sd === 'left' ? b.L : b.R;
        arm.up = r.up; arm.low = r.low; arm.hand = [-0.9, 0, -s2 * 0.3];   // 指先を上へ（襟をつまむ）
      }
    });
    b.curlL = 0.6 + 0.2 * k; b.curlR = 0.6 + 0.2 * k;
    b.head = [0.3, 0, 0]; b.neck = [0.12, 0, 0];   // 胸元を見る
    out = blendPose(out, b, wB);
  }
  return out;
}

// ---------- v58：学習の種類ごとの動き（kind.js の種類から app.js が d.study に入れる。予習 prep は前のまま＝PC か書くかをランダム） ----------
//   課題＝PC＋ときどき資料の束を見る／院試＝書く＋厚い専門書（見る・ページをめくる）／テスト対策＝単語カード
//   授業＝書く＋講義のホロ画面（見る・うなずく）／バイト＝台帳に書く＋ときどき計器時計を見る
//   置き場所の x は左利きのとき（書かない手＝右の側が −）。右利きなら左右を入れ替える
export const STUDY_KIND = { assignment: 'pc', grad: 'write', class: 'write', job: 'write', test: 'cards' };
const STUDY_GAP = { papers: [120, 240], pageturn: [50, 110], watch: [90, 150], first: [25, 45] };   // 動きの間隔（秒）・作業が始まってから最初まで
const GRAD_BOOK = { at: [-0.235, 0.5], w: 0.15, h: 0.22, t: 0.045, face: 0.7, look: [7, 13], lookSec: [2.5, 4], headYaw: 0.28 };   // 開いた厚い本（片側の幅・高さ・厚み m）。face：キャラの方へ向ける割合
const LECTURE = { at: [-0.12, 0.55], faceTo: [0.38, 0.36], y: 0.34, w: 0.36, h: 0.22, look: [5, 9], lookSec: [3, 5], nodEvery: 22, headUp: 0.2 };   // 講義のホロ画面（机の上の高さ y）
const PAPERS = { at: [-0.3, 0.45], w: 0.21, h: 0.297, n: 6 };   // 資料の束（A4）
const CARDS = { hold: [0.035, -0.13, 0.25], flip: 4.2, recall: 30, recallSec: 3.4, w: 0.072, h: 0.03, bone: [0.06, -0.025, 0.035] };   // 単語カード：持つ所（頭から 手の側・下・前）・めくる・思い出す間隔
const M_CARDS = { recall: 0, flip: 0 };
const M_PAPERS = { held: false };
const nonWriting = () => (LEFT_HANDED ? 'right' : 'left');
const armOf = (p, side) => (side === 'left' ? p.L : p.R);
function setCurl(p, side, c) { if (side === 'left') p.curlL = c; else p.curlR = c; }
// テスト対策：書かない方の手で単語カードを顔の前に持ち、親指でめくる。ときどき目を閉じて少し上を向いて思い出す → 小さくうなずく
function poseCards(t, ctx) {
  const p = poseRest();
  p.spine = [0.1, 0, 0];
  p.head = [0.16, 0, 0];
  const side = nonWriting(), sx = side === 'left' ? 1 : -1;
  const B = ctx && ctx.body;
  M_CARDS.recall = 0;
  if (!B || !B.head || !ctx.ik) return p;
  const h = B.head, C = CARDS.hold;
  const f = (t % CARDS.flip) / CARDS.flip;
  const flick = f > 0.8 ? Math.sin((f - 0.8) / 0.2 * Math.PI) : 0;   // めくるときの手首の小さなひねり
  const r = ctx.ik(side, [h[0] + sx * C[0], h[1] + C[1], h[2] + C[2]], [sx * 0.8, -1, -0.3]);
  if (r) { const a = armOf(p, side); a.up = r.up; a.low = r.low; a.hand = [-0.5 + flick * 0.15, 0, sx * 0.2]; }
  setCurl(p, side, 0.7);
  deskHand(p, ctx, side === 'left' ? 'right' : 'left');
  const u = t % CARDS.recall;
  const w = envelope(u, CARDS.recallSec, 0.5, 0.6);
  if (w > 0) {
    const k = CARDS.recallSec * 0.7;
    const nod = u > k ? Math.sin((u - k) / (CARDS.recallSec - k) * Math.PI * 2) * 0.08 : 0;
    p.head = lerpArr(p.head, [-0.12 + nod, -sx * 0.12, 0], w);
    M_CARDS.recall = u < k ? w : 0;
  }
  M_CARDS.flip = f;
  return p;
}
// 課題：奥の資料の束を書かない手で取り、顔の前で見て、戻す
function posePapers(u, ctx) {
  const p = poseRest();
  const side = nonWriting(), sx = side === 'left' ? 1 : -1;
  const B = ctx && ctx.body;
  M_PAPERS.held = false;
  if (!B || !B.head || !ctx.ik) return { pose: p, w: 0 };
  const h = B.head;
  const desk = [PAPERS.at[0] * (LEFT_HANDED ? 1 : -1), ctx.deskTop + 0.035, PAPERS.at[1]];
  const read = [h[0] + sx * 0.06, h[1] - 0.2, h[2] + 0.27];
  let k;   // 0＝机の上・1＝読む所
  if (u < 1.2) k = 0; else if (u < 2.3) k = minJerk((u - 1.2) / 1.1); else if (u < 5.4) k = 1; else if (u < 6.4) k = 1 - minJerk((u - 5.4) / 1.0); else k = 0;
  const r = ctx.ik(side, lerpArr(desk, read, k), [sx * 0.7, -1, -0.2]);
  if (r) { const a = armOf(p, side); a.up = r.up; a.low = r.low; a.hand = [0.9 - 1.3 * k, 0, 0]; }
  setCurl(p, side, 0.6);
  p.head = [0.12 + 0.1 * k, -sx * 0.1 * k, 0];
  M_PAPERS.held = u >= 1.1 && u < 6.5;
  return { pose: p, w: envelope(u, ACTIONS.papers, 1.0, 0.8), keep: side === 'left' ? 'R' : 'L' };
}
// 院試：書かない手で、厚い本の外側のページの端をつまんで、のどの向こうへめくる
function posePageturn(u, ctx) {
  const p = poseRest();
  const side = nonWriting(), sx = side === 'left' ? 1 : -1;
  if (!ctx || !ctx.ik || typeof ctx.deskTop !== 'number') return { pose: p, w: 0 };
  const G = GRAD_BOOK, cx = G.at[0] * (LEFT_HANDED ? 1 : -1), z = G.at[1] - 0.02, top = ctx.deskTop + G.t + 0.03;
  const outer = cx + sx * G.w * 0.7, inner = cx - sx * G.w * 0.4;
  const k = u < 0.8 ? 0 : u < 2.2 ? minJerk((u - 0.8) / 1.4) : 1;
  const r = ctx.ik(side, [outer + (inner - outer) * k, top + Math.sin(k * Math.PI) * 0.08, z], [sx * 0.6, -1, -0.2]);
  if (r) { const a = armOf(p, side); a.up = r.up; a.low = r.low; a.hand = [0.7, 0, 0]; }
  setCurl(p, side, 0.55);
  p.spine = [0.16, 0, 0];
  p.head = [0.3, sx * 0.25, 0];
  return { pose: p, w: envelope(u, ACTIONS.pageturn, 0.7, 0.8), keep: side === 'left' ? 'R' : 'L' };
}
// バイト：時計の手（書かない手）の手首を胸の前へ上げて、計器時計を見る
function poseWatch(u, ctx) {
  const p = poseRest();
  const side = nonWriting(), sx = side === 'left' ? 1 : -1;
  const B = ctx && ctx.body;
  if (!B || !ctx.ik) return { pose: p, w: 0 };
  const m = B.shoulderMid;
  const r = ctx.ik(side, [m[0] + sx * 0.02, m[1] - 0.2, m[2] + 0.3], [sx * 0.9, -1, 0]);
  if (r) { const a = armOf(p, side); a.up = r.up; a.low = r.low; a.hand = [0, 0, 0]; }
  setCurl(p, side, 0.4);
  p.head = [0.32, sx * 0.15, 0];
  return { pose: p, w: envelope(u, ACTIONS.watch, 0.6, 0.7), keep: side === 'left' ? 'R' : 'L' };
}

// v46 段階2：気持ちを姿勢へ（毎コマ。値はゆっくり追う）
//   快 p：胸を開く・肩・少し前のめり　コントロール感 c：背すじ・頭の高さ　疲れ f：猫背・頭が下がる
function postureFrom(base, md, sm, dt) {
  const k = Math.min(1, dt * 1.5);
  ['p', 'c', 'f', 'a'].forEach((n) => { sm[n] += ((md[n] || 0) - sm[n]) * k; });
  const p = sm.p, c = sm.c, f = sm.f * (sm.fix != null ? sm.fix : 1), g = BIO.moodGain;
  // v47：振れ幅を BIO.moodGain 倍に（前は最大 約 5°で画面で分からなかった）。疲れは「頭が前に出る」（首は前へ・頭は起こす）
  base.spine[0] += g * (-0.03 * c + 0.07 * f + 0.02 * p);
  // v49：快の「胸を開く」は肩を開く程度に弱く（-0.04→-0.015）。胸を反らす向きは CHEST_EXT_MAX まで
  base.chest[0] += g * (-0.015 * p - 0.01 * c + 0.05 * f);
  base.neck[0] += g * (0.05 * f - 0.02 * c);
  base.head[0] += g * (-0.04 * c + 0.04 * f - 0.02 * p);
  // おどおど（c が低い）と頭が少しかしぐ
  base.head[2] += g * Math.max(0, -c) * 0.05;
}

// ---------- 仮のキャラ（人型の骨で組んだマネキン） ----------
export function buildPlaceholderRig(env) {
  T = env.T;
  const { mesh, std, brassMat, COLORS, LAYOUT } = env;
  const root = new T.Group();
  const bones = {};
  const node = (name, parent, x, y, z) => {
    const g = new T.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bones[name] = g;
    return g;
  };
  const coat = std(COLORS.coat, { roughness: 0.75 });
  const skin = std(COLORS.skin, { roughness: 0.65 });
  const hair = std(COLORS.hair, { roughness: 0.5 });
  const hips = node('hips', root, 0, LAYOUT.seatHip, 0);
  const spine = node('spine', hips, 0, 0.08, 0);
  const chest = node('chest', spine, 0, 0.2, 0);
  const neck = node('neck', chest, 0, 0.3, 0);
  const head = node('head', neck, 0, 0.08, 0);

  const torso = mesh(new T.CapsuleGeometry(0.15, 0.3, 6, 16), coat, 0, 0.08, 0);
  torso.scale.set(1.15, 1, 0.78);
  chest.add(torso);
  // チャイナ襟と白いインナー、真鍮のボタン
  chest.add(mesh(new T.CylinderGeometry(0.06, 0.07, 0.05, 16), coat, 0, 0.3, 0));
  chest.add(mesh(new T.BoxGeometry(0.06, 0.18, 0.02), std(COLORS.inner), 0, 0.16, 0.112));
  for (let i = 0; i < 3; i++) chest.add(mesh(new T.SphereGeometry(0.009, 8, 6), brassMat(), 0.05, 0.2 - i * 0.07, 0.11));

  head.add(mesh(new T.CylinderGeometry(0.04, 0.045, 0.08, 12), skin, 0, 0.02, 0));
  const face = mesh(new T.SphereGeometry(0.105, 24, 18), skin, 0, 0.15, 0);
  face.scale.set(0.92, 1.08, 0.98);
  head.add(face);
  // 髪：頭の後ろと上をおおう半球＋後ろのお団子＋両サイドの長い前髪（毛先だけミント）
  const cap = mesh(new T.SphereGeometry(0.113, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 0.16, -0.012);
  cap.rotation.x = -0.55;
  head.add(cap);
  head.add(mesh(new T.SphereGeometry(0.05, 14, 10), hair, 0, 0.23, -0.1));
  [-1, 1].forEach((sx) => {
    const lock = mesh(new T.BoxGeometry(0.028, 0.15, 0.03), hair, sx * 0.088, 0.1, 0.04);
    lock.rotation.z = sx * 0.08;
    head.add(lock);
    head.add(mesh(new T.BoxGeometry(0.026, 0.04, 0.028), std(COLORS.hairTip, { roughness: 0.5 }), sx * 0.092, 0.01, 0.04));
    head.add(mesh(new T.SphereGeometry(0.012, 10, 8), std(COLORS.eye, { roughness: 0.2 }), sx * 0.036, 0.16, 0.095));
  });
  // 左目の下のほくろと、紫に光る小さな石のピアス
  head.add(mesh(new T.SphereGeometry(0.003, 6, 4), std(0x3a2418), 0.04, 0.125, 0.098));
  head.add(mesh(new T.SphereGeometry(0.008, 8, 6), new T.MeshBasicMaterial({ color: 0xb08aff }), 0.098, 0.11, 0.0));

  // 腕（両腕を横に広げた形が基準。左は +X、右は -X へ伸びる）
  [['left', 1], ['right', -1]].forEach(([side, sx]) => {
    const up = node(side + 'UpperArm', chest, sx * 0.17, 0.27, 0);
    const upMesh = mesh(new T.CapsuleGeometry(0.045, 0.2, 4, 10), coat, sx * 0.135, 0, 0);
    upMesh.rotation.z = Math.PI / 2;
    up.add(upMesh);
    const low = node(side + 'LowerArm', up, sx * 0.27, 0, 0);
    const lowMesh = mesh(new T.CapsuleGeometry(0.038, 0.18, 4, 10), coat, sx * 0.12, 0, 0);
    lowMesh.rotation.z = Math.PI / 2;
    low.add(lowMesh);
    // 袖口（歯車の刺繍の代わりに真鍮の細い輪）
    const cuff = mesh(new T.TorusGeometry(0.04, 0.006, 6, 16), brassMat(), sx * 0.2, 0, 0);
    cuff.rotation.y = Math.PI / 2;
    low.add(cuff);
    const hand = node(side + 'Hand', low, sx * 0.24, 0, 0);
    const handMesh = mesh(new T.SphereGeometry(0.04, 12, 10), skin, sx * 0.035, 0, 0);
    handMesh.scale.set(1.25, 0.7, 1);
    hand.add(handMesh);
  });
  return {
    root: root,
    bone: (name) => bones[name] || null,
    isVrm: false,
    fit: { eye: LAYOUT.seatHip + 0.08 + 0.2 + 0.3 + 0.08 + 0.16, headTop: LAYOUT.seatHip + 0.08 + 0.2 + 0.3 + 0.08 + 0.29 }
  };
}

// VRM のための入れ物（正規化された骨を名前で引く）
export function vrmRig(vrm) {
  const h = vrm.humanoid;
  return { root: vrm.scene, bone: (name) => h.getNormalizedBoneNode(name), isVrm: true, vrm: vrm };
}

// ---------- 動き本体 ----------
export function createMotion(env) {
  T = env.T;
  const { scene, mesh, std, brassMat, COLORS, LAYOUT } = env;
  const M = {
    rig: null, act: null, overlay: null, freeNext: 0, lastFree: '', t: 0,
    kind: 'write', phase: 'free', props: {}, pcShow: 0, particles: null, starList: [],
    ring: null, timerFlash: 0, timerReady: true, puzzle: null, wasPc: false, wasWrite: false,
    // v43：集中が続いた秒・次に目が合う時刻・手の身ぶり・表情（happy・relaxed の重み）・進み具合
    workRun: 0, eyeNext: -1, gest: null, gestNext: -1, expr: { happy: 0, relaxed: 0, closed: 0 }, progress: null,
    // v46：気持ち（emotion.js の座標と疲れ）。a 覚醒・p 快・c コントロール感・f 疲れ・speed 動きの速さ。息（breathPh）と息つぎ（breathKick）
    mood: { a: 0, p: 0, c: 0, f: 0, speed: 1 }, breathPh: 0, breathKick: 0,
    moodSm: { a: 0, p: 0, c: 0, f: 0 }
  };
  const tmpQ = new T.Quaternion();
  const tmpQ2 = new T.Quaternion();
  const tmpV = new T.Vector3();
  const tmpV2 = new T.Vector3();
  const euler = new T.Euler();

  // キャラの位置・向きの枠（机の上の物はキャラから見た位置で置く）
  const frame = new T.Group();
  frame.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
  frame.rotation.y = LAYOUT.charYaw;
  scene.add(frame);
  M.frame = frame;

  // ---- パソコンの作業：紫の魔法陣・水色のホログラムの画面とキーボード ----
  const additive = (color, opacity) => new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.userData = { canvas: c };
    return tex;
  };
  const circleTex = canvasTex(256, 256, (g) => {
    g.strokeStyle = 'rgba(180,140,255,0.95)';
    g.lineWidth = 4;
    g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(128, 128, 40, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3;
        const x = 128 + Math.cos(a) * 96, y = 128 + Math.sin(a) * 96;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(210,180,255,0.9)';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.save(); g.translate(128 + Math.cos(a) * 107, 128 + Math.sin(a) * 107); g.rotate(a);
      g.fillRect(-4, -2, 8, 4); g.fillRect(-1, -5, 2, 10);
      g.restore();
    }
  });
  const pc = new T.Group();
  const circle = mesh(new T.PlaneGeometry(0.46, 0.46), new T.MeshBasicMaterial({ map: circleTex, color: 0xb48cff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }), 0, LAYOUT.deskTop + 0.004, 0.42);
  circle.rotation.x = -Math.PI / 2;
  // v45.3：キーボードの下の魔法陣は出さない（本人「消していい」）。形は残して部屋には置かない
  // pc.add(circle);
  // 画面（キャラの方を向く。カメラからは裏が見えるので、字を左右反対に描いて読めるようにする）
  const screenTex = canvasTex(256, 160, () => {});
  const screen = mesh(new T.PlaneGeometry(0.36, 0.225), new T.MeshBasicMaterial({ map: screenTex, transparent: true, opacity: HOLO.screen, depthWrite: false, side: T.DoubleSide }), 0, LAYOUT.deskTop + 0.28, 0.52);
  screen.rotation.y = Math.PI;
  screen.rotation.x = 0.22;
  pc.add(screen);
  const frameLine = mesh(new T.PlaneGeometry(0.37, 0.235), additive(COLORS.cyan, 0.03), 0, 0, -0.001);
  screen.add(frameLine);
  const keysTex = canvasTex(256, 96, (g, w, h) => {
    // v34：浮かせたので、うすい板の色を足してキーを少し太く（机から離れても見えるように）
    g.fillStyle = 'rgba(70,200,255,0.16)';
    g.fillRect(3, 3, w - 6, h - 6);
    g.strokeStyle = 'rgba(130,238,255,1)';
    g.lineWidth = 3;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) {
      g.fillStyle = 'rgba(110,232,255,0.22)';
      g.fillRect(10 + c * 20, 10 + r * 20, 15, 14);
      g.strokeRect(10 + c * 20, 10 + r * 20, 15, 14);
    }
  });
  // v34：キーボードは机に寝かせず、手で打てる高さに浮かせて手前（キャラの方）へ少し傾ける。
  // 置く場所は毎コマ、打っている手の位置から決める（placeKeyboard。ほかの VRM でも手の下に来る）
  const keyboard = mesh(new T.PlaneGeometry(0.32, 0.12), new T.MeshBasicMaterial({ map: keysTex, transparent: true, opacity: HOLO.keys, depthWrite: false, side: T.DoubleSide }), 0, LAYOUT.deskTop + KEYBOARD.fallbackLift, 0.34);
  keyboard.rotation.x = -Math.PI / 2 - KEYBOARD.tilt;
  pc.add(keyboard);
  // v45.4：キーボードを浮かせたので、真下の机にうすい光を落とす（浮いているのが分かるように。模様はつけない）
  const poolTex = canvasTex(128, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(110,225,255,0.55)');
    gr.addColorStop(0.6, 'rgba(110,225,255,0.18)');
    gr.addColorStop(1, 'rgba(110,225,255,0)');
    g.fillStyle = gr;
    g.save(); g.scale(1, h / w); g.translate(0, (w - h) / 2); g.fillRect(0, 0, w, w); g.restore();
  });
  const kbPool = mesh(new T.PlaneGeometry(0.4, 0.17), new T.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: HOLO.pool, blending: T.AdditiveBlending, depthWrite: false }), 0, LAYOUT.deskTop + 0.003, 0.34);
  kbPool.rotation.x = -Math.PI / 2;
  pc.add(kbPool);
  keyboard.userData.pool = kbPool;
  // v43：横に浮かぶ小さめの画面（2〜3枚目。グラフと一覧の絵。左手でつまんで並べ替える）
  const sideScreen = (kind) => {
    const tex = canvasTex(192, 128, (g, w, h) => {
      g.translate(w, 0); g.scale(-1, 1);
      g.fillStyle = 'rgba(40,170,210,0.16)';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,236,255,0.9)';
      g.lineWidth = 3;
      g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = 'rgba(150,240,255,0.9)';
      if (kind === 'graph') {
        for (let i = 0; i < 7; i++) { const bh = 18 + ((i * 53) % 61); g.fillRect(16 + i * 24, h - 14 - bh, 14, bh); }
      } else {
        for (let i = 0; i < 5; i++) { g.fillRect(14, 16 + i * 21, 14, 12); g.fillRect(36, 19 + i * 21, (w - 60) * (0.45 + ((i * 29) % 10) / 20), 6); }
      }
    });
    const m = mesh(new T.PlaneGeometry(0.25, 0.165), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: HOLO.side, depthWrite: false, side: T.DoubleSide }), 0, LAYOUT.deskTop + 0.28, 0.5);
    m.add(mesh(new T.PlaneGeometry(0.26, 0.175), additive(COLORS.cyan, 0.025), 0, 0, -0.001));
    m.visible = false;
    pc.add(m);
    return m;
  };
  const screens = [screen, sideScreen('graph'), sideScreen('list')];
  screen.name = 'screen'; screens[1].name = 'screen2'; screens[2].name = 'screen3'; keyboard.name = 'keyboard';
  pc.visible = false;
  frame.add(pc);
  M.props.pc = { group: pc, circle, screen, keyboard, screenTex, lines: [], lastLine: 0, screens: screens, order: [0, 1, 2], n: 1, baseZ: 0.52, screenY: LAYOUT.deskTop + 0.28, grab: null };

  // v54：ノート（開いて置く。字は止まった絵）・ペン・参考書（付箋つき）。PC の作業中に、画面の下の机へ
  const study = new T.Group();
  const paperMat = std(0xf0e6d0, { roughness: 0.95 });
  {
    const N = STUDY.note, g = new T.Group();
    g.add(mesh(new T.BoxGeometry(N.w * 2 + 0.008, 0.003, N.h + 0.008), std(0x3a4f63, { roughness: 0.8 }), 0, 0.0015, 0));
    const noteTex = canvasTex(256, 182, (c, w, h) => {
      c.fillStyle = '#f0e6d0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(90,120,150,0.35)'; c.lineWidth = 1;
      for (let y = 22; y < h - 8; y += 13) { c.beginPath(); c.moveTo(8, y); c.lineTo(w / 2 - 8, y); c.moveTo(w / 2 + 8, y); c.lineTo(w - 8, y); c.stroke(); }
      c.strokeStyle = 'rgba(30,30,44,0.85)'; c.lineWidth = 1.3;
      for (let i = 0; i < 17; i++) {   // 左のページは埋まり、右のページは途中まで
        const right = i > 11, r = right ? i - 12 : i, x0 = right ? w / 2 + 12 : 12, end = x0 + 60 + (i * 37) % 38, y = 19 + r * 13;
        c.beginPath(); c.moveTo(x0, y);
        for (let x = x0; x < end; x += 2) { if ((x + i * 5) % 26 < 4) c.moveTo(x + 2, y); else c.lineTo(x, y + Math.sin(x * 0.9 + i) * 2.4); }
        c.stroke();
      }
      const sh = c.createLinearGradient(w / 2 - 16, 0, w / 2 + 16, 0);   // のどの影
      sh.addColorStop(0, 'rgba(60,40,20,0)'); sh.addColorStop(0.5, 'rgba(60,40,20,0.4)'); sh.addColorStop(1, 'rgba(60,40,20,0)');
      c.fillStyle = sh; c.fillRect(w / 2 - 16, 0, 32, h);
    });
    g.add(mesh(new T.BoxGeometry(N.w * 2, 0.007, N.h), paperMat, 0, 0.0065, 0));
    const face = mesh(new T.PlaneGeometry(N.w * 2, N.h), std(0xffffff, { roughness: 0.95, map: noteTex }), 0, 0.0104, 0);
    face.rotation.set(-Math.PI / 2, 0, Math.PI);   // 書く人の方から読める向き
    g.add(face);
    const pen = new T.Group();
    pen.add(mesh(new T.CylinderGeometry(0.0042, 0.0042, 0.115, 10), std(0x22303f, { roughness: 0.35 }), 0, 0, 0));
    pen.add(mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.012, 10), brassMat(), 0, 0.02, 0));
    pen.add(mesh(new T.ConeGeometry(0.0042, 0.016, 10), brassMat(), 0, 0.0655, 0));
    pen.rotation.set(Math.PI / 2, 0, 0.75);
    pen.position.set(-0.075, 0.0152, -0.02);
    g.add(pen);
    g.position.set(N.at[0], LAYOUT.deskTop + 0.0005, N.at[1]);
    g.rotation.y = N.yaw;
    study.add(g);
    study.userData.note = g;
  }
  {
    const B = STUDY.book, g = new T.Group(), cover = std(0x8a4a34, { roughness: 0.6 });
    g.add(mesh(new T.BoxGeometry(B.w, 0.003, B.h), cover, 0, 0.0015, 0));
    g.add(mesh(new T.BoxGeometry(B.w, 0.003, B.h), cover, 0, B.t - 0.0015, 0));
    g.add(mesh(new T.BoxGeometry(0.005, B.t, B.h), cover, -B.w / 2 + 0.0025, B.t / 2, 0));
    g.add(mesh(new T.BoxGeometry(B.w - 0.009, B.t - 0.006, B.h - 0.007), paperMat, 0, B.t / 2, 0));
    g.add(mesh(new T.BoxGeometry(B.w * 0.62, 0.0006, 0.05), std(0xe8d5a8, { roughness: 0.9 }), 0.004, B.t + 0.0003, 0.045));   // 題の札
    [[0xe8c15a, 0.06], [0x7fb0a0, 0.015], [0xd98a78, -0.04]].forEach(([col, z], i) => g.add(mesh(new T.BoxGeometry(0.02, 0.0008, 0.011), std(col, { roughness: 0.9 }), B.w / 2 + 0.003, B.t * (0.35 + i * 0.15), z)));   // 付箋
    g.position.set(B.at[0], LAYOUT.deskTop, B.at[1]);
    g.rotation.y = B.yaw;
    study.add(g);
    study.userData.book = g;
  }
  study.visible = false;
  frame.add(study);
  M.props.study = study;
  // ---------- v58：学習の種類ごとの小物 ----------
  const hs = LEFT_HANDED ? 1 : -1;
  const turnToChar = (g, x, z, k) => { g.rotation.y = Math.atan2(x, z) * k; };   // 手前の辺をキャラの方へ向ける（k は割合）
  // 院試：開いた厚い専門書（革の表紙・しおりのひも）。めくるページ（leaf）つき
  const gradBook = new T.Group();
  {
    const G = GRAD_BOOK, leather = std(0x5a2626, { roughness: 0.55 }), pg = std(0xf1e6cf, { roughness: 0.9 });
    [1, -1].forEach((s) => {
      gradBook.add(mesh(new T.BoxGeometry(G.w, 0.004, G.h + 0.012), leather, s * G.w / 2, 0.002, 0));
      gradBook.add(mesh(new T.BoxGeometry(G.w - 0.008, G.t / 2, G.h - 0.004), pg, s * (G.w / 2 - 0.002), 0.004 + G.t / 4, 0));
    });
    const tex = canvasTex(256, 192, (g) => {
      g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, 256, 192);
      g.strokeStyle = 'rgba(40,30,24,0.55)'; g.lineWidth = 1;
      for (let y = 16; y < 180; y += 9) { if (y > 56 && y < 100) continue; g.beginPath(); g.moveTo(12, y); g.lineTo(116, y); g.moveTo(140, y); g.lineTo(244, y); g.stroke(); }
      g.strokeStyle = 'rgba(60,80,110,0.6)'; g.strokeRect(150, 60, 80, 36);   // 図
      g.beginPath(); g.moveTo(156, 90); g.lineTo(176, 72); g.lineTo(196, 82); g.lineTo(224, 64); g.stroke();
      g.fillStyle = 'rgba(40,30,24,0.55)'; g.font = '14px serif'; g.fillText('∫ f(x) dx = F(b) − F(a)', 18, 82);
      const sh = g.createLinearGradient(112, 0, 144, 0); sh.addColorStop(0, 'rgba(60,40,20,0)'); sh.addColorStop(0.5, 'rgba(60,40,20,0.35)'); sh.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = sh; g.fillRect(112, 0, 32, 192);
    });
    const face = mesh(new T.PlaneGeometry(G.w * 2 - 0.012, G.h - 0.008), std(0xffffff, { roughness: 0.9, map: tex }), 0, 0.004 + G.t / 2 + 0.0012, 0);
    face.rotation.set(-Math.PI / 2, 0, Math.PI);   // 読む人の方から読める向き
    gradBook.add(face);
    gradBook.add(mesh(new T.BoxGeometry(0.006, 0.001, 0.09), std(0xb8862e, { roughness: 0.6 }), 0, 0.004 + G.t / 2 + 0.002, -G.h / 2 - 0.035));   // しおりのひも（手前へ垂れる）
    const leafSide = LEFT_HANDED ? -1 : 1;   // めくるのは書かない手の側のページ
    const pivot = new T.Group();
    pivot.position.set(0, 0.004 + G.t / 2 + 0.0025, 0);
    const leaf = mesh(new T.PlaneGeometry(G.w - 0.012, G.h - 0.012), std(0xf4ead6, { roughness: 0.9, side: T.DoubleSide }), leafSide * (G.w / 2), 0, 0);
    leaf.rotation.x = -Math.PI / 2;
    pivot.add(leaf);
    pivot.visible = false;
    gradBook.add(pivot);
    gradBook.userData.leaf = pivot; gradBook.userData.side = leafSide;
  }
  gradBook.position.set(GRAD_BOOK.at[0] * hs, LAYOUT.deskTop, GRAD_BOOK.at[1]);
  turnToChar(gradBook, GRAD_BOOK.at[0] * hs, GRAD_BOOK.at[1], GRAD_BOOK.face);
  gradBook.visible = false;
  frame.add(gradBook);
  M.props.gradBook = gradBook;
  // 授業：講義のホロ画面（先生の影・板書・再生バー）。水色のホロ（光らせすぎない。HOLO.screen）
  const lecTex = canvasTex(352, 216, () => {});
  let lecKey = '';
  function drawLecture(progress) {
    const q = progress == null ? 0.3 : Math.round(progress * 60) / 60;
    if (String(q) === lecKey) return;
    lecKey = String(q);
    const c = lecTex.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,70,86,0.55)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,235,250,0.9)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = 'rgba(16,40,48,0.6)'; g.fillRect(16, 16, 214, 150);   // 板書
    g.strokeStyle = 'rgba(200,245,255,0.85)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(28, 36 + i * 22); g.lineTo(28 + 120 + (i * 37) % 60, 36 + i * 22); g.stroke(); }
    g.fillStyle = 'rgba(150,235,250,0.9)';   // 先生の影
    g.beginPath(); g.arc(290, 70, 22, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(252, 166); g.quadraticCurveTo(254, 98, 290, 98); g.quadraticCurveTo(326, 98, 328, 166); g.fill();
    g.fillStyle = 'rgba(150,235,250,0.35)'; g.fillRect(16, 186, w - 32, 6);   // 再生バー
    g.fillStyle = 'rgba(190,245,255,0.95)'; g.fillRect(16, 186, (w - 32) * q, 6);
    g.beginPath(); g.arc(16 + (w - 32) * q, 189, 6, 0, Math.PI * 2); g.fill();
    lecTex.needsUpdate = true;
  }
  const lecture = new T.Group();
  const lecPlane = mesh(new T.PlaneGeometry(LECTURE.w, LECTURE.h), new T.MeshBasicMaterial({ map: lecTex, transparent: true, opacity: HOLO.screen, depthWrite: false, side: T.DoubleSide }), 0, 0, 0);
  lecture.add(lecPlane);
  lecture.position.set(LECTURE.at[0] * hs, LAYOUT.deskTop + LECTURE.y, LECTURE.at[1]);
  lecture.rotation.y = Math.atan2((LECTURE.faceTo[0] - LECTURE.at[0]) * hs, LECTURE.faceTo[1] - LECTURE.at[1]);   // 画面の表を、キャラとカメラのあいだへ（キャラへ真っ直ぐ向けると、カメラから横向きの線に見えた）
  lecture.visible = false;
  frame.add(lecture);
  M.props.lecture = lecture;
  M.drawLecture = drawLecture;
  // 課題：資料の束（クリップ留め）と、手に持った1束
  const sheetMat = std(0xf4f1ea, { roughness: 0.9 }), lineTex = canvasTex(128, 180, (g) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 180); g.fillStyle = 'rgba(40,40,52,0.7)'; g.fillRect(14, 14, 70, 6);
    g.fillStyle = 'rgba(40,40,52,0.4)'; for (let y = 32; y < 168; y += 8) g.fillRect(14, y, 60 + (y * 7) % 40, 2);
  });
  const makePapers = (n) => {
    const g = new T.Group();
    for (let i = 0; i < n; i++) { const m = mesh(new T.BoxGeometry(PAPERS.w, 0.0012, PAPERS.h), sheetMat, (i % 3 - 1) * 0.003, 0.0006 + i * 0.0013, (i % 2) * 0.003); m.rotation.y = (i % 3 - 1) * 0.02; g.add(m); }
    const top = mesh(new T.PlaneGeometry(PAPERS.w - 0.01, PAPERS.h - 0.01), std(0xffffff, { roughness: 0.9, map: lineTex }), 0, 0.0014 + n * 0.0013, 0);
    top.rotation.set(-Math.PI / 2, 0, Math.PI);
    g.add(top);
    g.add(mesh(new T.BoxGeometry(0.03, 0.006, 0.012), brassMat(), 0, 0.003 + n * 0.0013, PAPERS.h / 2 - 0.01));   // クリップ（奥の端）
    return g;
  };
  const papers = makePapers(PAPERS.n);
  papers.position.set(PAPERS.at[0] * hs, LAYOUT.deskTop, PAPERS.at[1]);
  turnToChar(papers, PAPERS.at[0] * hs, PAPERS.at[1], 0.6);
  papers.visible = false;
  frame.add(papers);
  M.props.papers = papers;
  const papersHeld = new T.Group();
  const ph = makePapers(2);
  ph.rotation.set(-Math.PI / 2 + 0.25, 0, 0);   // 手の骨の中で、紙の面を顔へ（setRig で骨に付ける）
  papersHeld.add(ph);
  papersHeld.visible = false;
  M.props.papersHeld = papersHeld;
  // バイト：台帳（茶色の表紙。羊皮紙の下に敷く）
  const ledger = mesh(new T.BoxGeometry(0.3, 0.0022, 0.38), std(0x6e4a2a, { roughness: 0.6 }), WRITE.paper[0] * hs, LAYOUT.deskTop + 0.0011, WRITE.paper[1]);
  ledger.rotation.y = LEFT_HANDED ? -0.12 : 0.12;   // 紙と同じ傾き
  ledger.visible = false;
  M.props.ledger = ledger;
  // テスト対策：リングの単語カード（書かない手の骨に付ける）
  const cards = new T.Group();
  {
    const C = CARDS, cardMat = std(0xfffdf4, { roughness: 0.85 });
    cards.add(mesh(new T.BoxGeometry(C.w, 0.012, C.h), cardMat, 0, 0, 0));
    [0xf2c6c0, 0xbfe0d0, 0xf4e3a8].forEach((col, i) => cards.add(mesh(new T.BoxGeometry(C.w, 0.0012, C.h), std(col, { roughness: 0.85 }), 0, -0.004 + i * 0.004, 0)));   // 色つきのカードを はさむ
    const ring = mesh(new T.TorusGeometry(0.008, 0.0012, 6, 14), brassMat(), -C.w / 2 + 0.006, 0, 0);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.y = Math.PI / 2;
    cards.add(ring);
    const wordTex = canvasTex(144, 60, (g) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, 144, 60); g.fillStyle = 'rgba(30,30,44,0.85)'; g.font = 'bold 22px sans-serif'; g.fillText('entropy', 22, 38); });
    const face = mesh(new T.PlaneGeometry(C.w - 0.004, C.h - 0.004), std(0xffffff, { roughness: 0.85, map: wordTex }), 0, 0.0062, 0);
    face.rotation.x = -Math.PI / 2;
    cards.add(face);
    const leaf = new T.Group();   // めくる1枚（リングを軸に回る）
    leaf.position.set(-C.w / 2 + 0.006, 0.0065, 0);
    const lm = mesh(new T.PlaneGeometry(C.w - 0.006, C.h - 0.002), std(0xfffdf4, { roughness: 0.85, side: T.DoubleSide }), C.w / 2 - 0.006, 0, 0);
    lm.rotation.x = -Math.PI / 2;
    leaf.add(lm);
    cards.add(leaf);
    cards.userData.leaf = leaf;
  }
  cards.visible = false;
  M.props.cards = cards;

  // v43：進み具合（0〜1。作業の残り時間から。分からないときは null）
  function progressOf(d) {
    if (typeof d.progress === 'number') return Math.max(0, Math.min(1, d.progress));
    if (typeof d.remainSec === 'number' && d.totalSec > 0) return Math.max(0, Math.min(1, 1 - d.remainSec / d.totalSec));   // 確認用の画面
    if (d.endMs && d.totalSec > 0) return Math.max(0, Math.min(1, 1 - (d.endMs - Date.now()) / (d.totalSec * 1000)));
    return null;
  }
  // 行の長さ（決まった並び。読み直しても同じ）
  const rowLen = (i) => 0.35 + (((i * 37 + 11) % 17) / 17) * 0.55;

  function drawScreen(t) {
    const P = M.props.pc;
    if (t - P.lastLine < HOLO.redraw) return;   // v54：0.45 → 1.5 秒（視界の端でちらつかない）
    P.lastLine = t;
    const ROWS = 8;
    let rows;   // [長さ] 上から
    let cursorRow = -1;
    if (M.progress != null) {
      // v43：進むほど行が増える（最後の行は打っている途中）。最初の1行は短く出しておく
      const filled = 0.4 + M.progress * (ROWS - 0.4);
      const full = Math.min(ROWS, Math.floor(filled));
      rows = [];
      for (let i = 0; i < full; i++) rows.push(rowLen(i));
      if (full < ROWS) { rows.push(rowLen(full) * Math.max(0.08, filled - full)); cursorRow = full; }
      else cursorRow = ROWS - 1;
    } else {
      if (P.lines.length > 7) P.lines.shift();
      P.lines.push(0.25 + Math.random() * 0.65);
      rows = P.lines;
      cursorRow = rows.length - 1;
    }
    const c = P.screenTex.userData.canvas;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.translate(c.width, 0); g.scale(-1, 1);   // 裏から見るので左右反対に
    g.fillStyle = 'rgba(40,170,210,0.18)';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = 'rgba(120,236,255,0.9)';
    g.lineWidth = 3;
    g.strokeRect(2, 2, c.width - 4, c.height - 4);
    g.fillStyle = 'rgba(150,240,255,0.95)';
    rows.forEach((len, i) => g.fillRect(16 + (i % 3 === 1 ? 14 : 0), 18 + i * 17, (c.width - 40) * len, 7));
    // 打っている所の四角（v54：点滅はやめた）
    if (cursorRow >= 0) g.fillRect(16 + (cursorRow % 3 === 1 ? 14 : 0) + (c.width - 40) * rows[cursorRow] + 4, 18 + cursorRow * 17, 8, 8);
    g.restore();
    P.screenTex.needsUpdate = true;
  }

  // ---- 書く作業：羊皮紙・真鍮のインク壺（インクは黒）・羽根ペン（右手に持つ） ----
  const write = new T.Group();
  // v48：紙が机の手前の端（キャラの前 約0.33m）から 10cm はみ出していた（本人の写真）。机の上に収める（WRITE.paper）
  const paper = mesh(new T.PlaneGeometry(0.26, 0.34), std(0xe8d9b5, { roughness: 0.95, side: T.DoubleSide }), WRITE.paper[0] * (LEFT_HANDED ? 1 : -1), LAYOUT.deskTop + 0.003, WRITE.paper[1]);
  paper.rotation.x = -Math.PI / 2;
  paper.rotation.z = LEFT_HANDED ? -0.12 : 0.12;   // 紙は利き手の側へ少し傾ける
  write.add(paper);
  // 紙の文字（黒いインクの線）
  // v43：進むほど文字の行が増える（drawInk。進み具合が分からないときは全部）
  // v49：前は太さ 3px（約 6 mm）の帯で、書き始めは紙に太い縦線が2本あるように見えた。字の線（約 0.5 mm）に近い細い波線を、語ごとに区切って書く
  const inkTex = canvasTex(256, 336, () => {});
  let inkKey = '';
  function drawInk(progress) {
    const q = progress == null ? 1 : Math.round(progress * 90) / 90;
    const key = String(q);
    if (key === inkKey) return;
    inkKey = key;
    const c = inkTex.userData.canvas, g = c.getContext('2d'), w = c.width;
    g.clearRect(0, 0, c.width, c.height);
    g.strokeStyle = 'rgba(28,20,16,0.8)';
    g.lineWidth = 1.1;
    g.lineCap = 'round';
    const rows = INK.rows, filled = q * rows;
    for (let i = 0; i < rows; i++) {
      const f = Math.max(0, Math.min(1, filled - i));
      if (f <= 0) break;
      const y0 = inkRowY(i), end = inkRowEnd(i, f, w);
      let x = 22, word = 0;
      g.beginPath();
      g.moveTo(x, y0);
      while (x < end) {
        x += 1.6;
        g.lineTo(x, y0 + Math.sin(x * 0.75 + i * 1.7) * 2.6 + Math.sin(x * 0.23) * 0.8);
        word += 1.6;
        if (word > 14 + ((i * 7 + (x | 0)) % 22)) { x += 7; word = 0; g.moveTo(x, y0); }   // 語の間
      }
      g.stroke();
    }
    inkTex.needsUpdate = true;
  }
  drawInk(null);
  const ink = mesh(new T.PlaneGeometry(0.24, 0.32), new T.MeshBasicMaterial({ map: inkTex, transparent: true, depthWrite: false }), 0, 0, 0.001);
  // v51：本人「文字書く時上から下だろ」。紙を横に寝かせたとき、絵の上（1行目）が書く人の手前・行の書き出しが右に来ていて、
  //   書く人から見て下の行から上へ・右から左へ増えていた。紙の中で半回転して、1行目を奥（書く人から見て上）・書き出しを左にする
  ink.rotation.z = Math.PI;
  paper.add(ink);
  // v51：いま書いている所（いちばん新しい字の終わり）を、キャラの枠の座標で。羽根ペンの先をそこへ運ぶ（writeOnPaper）
  M.inkTip = (progress) => {
    if (progress == null || !write.visible) return null;
    const rows = INK.rows, filled = Math.max(0, Math.min(rows - 0.001, progress * rows));
    const i = Math.floor(filled), px = inkRowEnd(i, Math.max(0.05, filled - i), 256), py = inkRowY(i);
    const v = new T.Vector3((px / 256 - 0.5) * 0.24, (0.5 - py / 336) * 0.32, 0);
    ink.updateWorldMatrix(true, false);
    return frame.worldToLocal(ink.localToWorld(v));
  };
  const well = new T.Group();
  // インク壺は利き手の側。v45：(±0.2, 0.3) ではカメラと手のあいだに来て手が隠れた。紙の向こう側（体から遠い方）へ
  well.position.set(LEFT_HANDED ? 0.24 : -0.24, LAYOUT.deskTop, 0.62);
  well.add(mesh(new T.CylinderGeometry(0.032, 0.038, 0.045, 20), brassMat(), 0, 0.0225, 0));
  well.add(mesh(new T.CylinderGeometry(0.016, 0.02, 0.012, 16), brassMat(), 0, 0.05, 0));
  const inkTop = mesh(new T.CircleGeometry(0.014, 16), std(0x050505, { roughness: 0.1 }), 0, 0.0565, 0);
  inkTop.rotation.x = -Math.PI / 2;
  well.add(inkTop);
  write.add(well);
  write.visible = false;
  frame.add(write);
  // 羽根ペン（利き手の骨に付ける。持つ所が手、ペン先が下・前）
  const quill = new T.Group();
  const shaft = mesh(new T.CylinderGeometry(0.0025, 0.0015, 0.17, 6), std(0xd8cfc0, { roughness: 0.6 }), 0, 0.06, 0);
  quill.add(shaft);
  quill.add(mesh(new T.ConeGeometry(0.003, 0.02, 6), std(0x1a1a1a), 0, -0.035, 0).rotateX(Math.PI));
  const feather = mesh(new T.PlaneGeometry(0.035, 0.12), std(0xf4f0e6, { roughness: 0.8, side: T.DoubleSide }), 0.012, 0.1, 0);
  feather.rotation.z = -0.15;
  quill.add(feather);
  quill.visible = false;
  M.props.write = { group: write, quill: quill };
  // v46：生活の道具。カップ（利き手の骨に付ける）と、机の上の布（家事でたたむ）
  const mug = new T.Group();
  // v52：本人の指示「マグの無彩色グレーに質感」。色はそのまま、釉薬の細かい斑点と、縁の焼け（少し濃い帯）を絵で付ける。つやを少し上げる
  const glaze = mugGlaze();
  mug.add(mesh(new T.CylinderGeometry(0.03, 0.026, 0.075, 20), std(0xf2ece0, { roughness: 0.32, map: glaze }), 0, 0, 0));
  const tea = mesh(new T.CircleGeometry(0.027, 18), std(0x8a5a2b, { roughness: 0.2 }), 0, 0.033, 0);
  tea.rotation.x = -Math.PI / 2;
  mug.add(tea);
  const handle = mesh(new T.TorusGeometry(0.018, 0.005, 8, 16, Math.PI), std(0xf2ece0, { roughness: 0.45 }), 0.03, 0, 0);
  handle.rotation.z = -Math.PI / 2;
  mug.add(handle);
  mug.visible = false;
  M.props.mug = mug;
  // v50：飲みかけのカップ（使用痕跡。指示文 8節 物語・環境ストーリーテリング）。お茶のあと CUP_LEFT.min 分、机に置いたまま。お茶は半分
  const cupLeft = mug.clone(true);
  cupLeft.children[1].position.y = 0.0;   // お茶の面を下げる（半分飲んだ）
  cupLeft.scale.setScalar(MUG_HOLD.scale);
  cupLeft.position.set(CUP_LEFT.at[0] * (LEFT_HANDED ? 1 : -1), LAYOUT.deskTop + 0.0375 * MUG_HOLD.scale, CUP_LEFT.at[1]);
  cupLeft.rotation.y = CUP_LEFT.yaw;
  cupLeft.visible = false;
  frame.add(cupLeft);
  M.props.cupLeft = cupLeft;
  // v54：湯気（飲んでいるカップと、置いてすぐのカップ。うすい3つの丸が昇って消える）
  const steamTex = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  M.steam = [0, 1, 2].map((i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false; s.userData.ph = i / 3;
    frame.add(s);
    return s;
  });
  const cloth = mesh(new T.PlaneGeometry(FOLD.w, FOLD.d), std(0x9fb8d6, { roughness: 0.95, side: T.DoubleSide }), FOLD.cloth[0], LAYOUT.deskTop + 0.006, FOLD.cloth[1]);   // v50：机の上へ（前は手前の端から半分はみ出していた）
  cloth.rotation.x = -Math.PI / 2;
  cloth.visible = false;
  frame.add(cloth);
  M.props.cloth = cloth;
  // v58：入浴（湯上がり）の首のタオル。胸の骨に付ける（体と一緒に動く）。うしろは首の付け根を回り、前は両胸へ垂らす。生成りの白・つやなし
  const towel = new T.Group();
  const TW = TOWEL;
  const path = new T.CatmullRomCurve3([
    new T.Vector3(TW.w, TW.low, TW.f), new T.Vector3(TW.w + 0.01, TW.mid, TW.f - 0.01), new T.Vector3(TW.w * 0.95, TW.top, -0.02),
    new T.Vector3(0, TW.top + 0.01, TW.back),
    new T.Vector3(-TW.w * 0.95, TW.top, -0.02), new T.Vector3(-TW.w - 0.01, TW.mid, TW.f - 0.01), new T.Vector3(-TW.w, TW.low, TW.f)
  ]);
  const towelMat = std(0xfbf6ec, { roughness: 0.95 });
  const tube = mesh(new T.TubeGeometry(path, 48, TW.r, 10, false), towelMat, 0, 0, 0);
  tube.scale.set(1, 1, TW.flat);
  towel.add(tube);
  [1, -1].forEach((sx) => { const cap = mesh(new T.SphereGeometry(TW.r, 10, 8), towelMat, sx * TW.w, TW.low, TW.f * TW.flat); cap.scale.set(1, 0.6, TW.flat); towel.add(cap); });   // 端を丸く閉じる
  towel.visible = false;
  M.props.towel = towel;

  // ---- 腕の計器時計（左の手首。段階5で本番の形に差し替え） ----
  const watch = new T.Group();
  watch.add(mesh(new T.CylinderGeometry(0.022, 0.022, 0.009, 20), brassMat()));
  const watchFace = mesh(new T.CircleGeometry(0.017, 20), new T.MeshBasicMaterial({ color: 0x18223a }), 0, 0.0047, 0);
  watchFace.rotation.x = -Math.PI / 2;
  watch.add(watchFace);
  const needle = mesh(new T.BoxGeometry(0.002, 0.001, 0.014), new T.MeshBasicMaterial({ color: 0xffc070 }), 0, 0.0052, 0.004);
  watch.add(needle);
  M.props.watch = { group: watch, face: watchFace, needle: needle };
  M.props.write.paper = paper;
  M.props.write.ink = ink;
  M.props.write.well = well;

  // ---- v37：本（ベッドで読む。左手で持つ。背表紙を軸に開く） ----
  const book = new T.Group();
  const coverMat = std(0x5a2a2a, { roughness: 0.7 });
  const pageMat = std(0xf1e6cf, { roughness: 0.9 });
  const half = (sx) => {
    const g = new T.Group();
    // v51：文庫より少し大きい本に（片側 10 × 16 cm。v50 までは 7.5 × 11 cm で、手に比べて小さすぎた）
    g.add(mesh(new T.BoxGeometry(BOOK_SIZE.w, 0.004, BOOK_SIZE.h), coverMat, sx * BOOK_SIZE.w / 2, 0, 0));
    g.add(mesh(new T.BoxGeometry(BOOK_SIZE.w - 0.005, 0.01, BOOK_SIZE.h - 0.006), pageMat, sx * (BOOK_SIZE.w / 2 - 0.0015), 0.007, 0));
    return g;
  };
  const bookL = half(1);
  const bookR = half(-1);
  book.add(bookL);
  book.add(bookR);
  book.add(mesh(new T.CylinderGeometry(0.006, 0.006, BOOK_SIZE.h, 8), coverMat, 0, 0.002, 0).rotateX(Math.PI / 2));
  book.visible = false;
  M.props.book = { group: book, left: bookL, right: bookR };
  M.bookOpen = 0;

  // ---- 光の輪（開始）・星（完了）・光の粒（ホログラムが消える） ----
  const ring = mesh(new T.TorusGeometry(0.035, 0.004, 8, 32), additive(COLORS.cyan, 0.95));
  ring.visible = false;
  scene.add(ring);
  M.ring = { mesh: ring, from: new T.Vector3(), to: new T.Vector3() };

  const starTex = canvasTex(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,240,1)');
    grad.addColorStop(0.4, 'rgba(255,230,150,0.7)');
    grad.addColorStop(1, 'rgba(255,200,100,0)');
    g.fillStyle = grad;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 12 : 30;
      g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    g.fill();
  });
  M.starMat = new T.SpriteMaterial({ map: starTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false });

  const N = 140;
  const pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ color: COLORS.cyan, size: 0.012, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
  pts.visible = false;
  pts.frustumCulled = false;
  scene.add(pts);
  M.particles = { pts, vel: new Float32Array(N * 3), t0: -1, N };

  // ---- 結晶のパズル（空き時間。宙に浮くかけらを指で組み替え、そろうと光る。仮の形） ----
  const puz = new T.Group();
  puz.position.set(0.02, LAYOUT.deskTop + 0.24, 0.42);
  const shardMat = () => new T.MeshStandardMaterial({ color: 0xd9ccff, emissive: COLORS.purple, emissiveIntensity: 0.15, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const shards = [];
  for (let i = 0; i < 6; i++) {
    const m = mesh(new T.TetrahedronGeometry(0.022, 0), shardMat());
    const a = (i / 6) * Math.PI * 2;
    m.userData.slot = new T.Vector3(Math.cos(a) * 0.035, (i % 2 ? 0.012 : -0.012), Math.sin(a) * 0.035);
    m.userData.slotRot = new T.Euler(0.6, a, 0.3);
    m.userData.scatter = new T.Vector3(Math.cos(a * 1.7 + 1) * 0.09, Math.sin(a * 2.3) * 0.05, Math.sin(a * 1.3 + 2) * 0.07);
    shards.push(m);
    puz.add(m);
  }
  const glow = new T.PointLight(0xb48cff, 0, 0.8, 2);
  puz.add(glow);
  puz.visible = false;
  frame.add(puz);
  M.puzzle = { group: puz, shards, glow };

  // ---------- 骨を動かす ----------
  const REST_DIR = { left: new T.Vector3(1, 0, 0), right: new T.Vector3(-1, 0, 0) };
  const targets = {};

  function qEuler(e) {
    euler.set(e[0], e[1], e[2], 'XYZ');
    return new T.Quaternion().setFromEuler(euler);
  }

  function setTargets(p) {
    const rig = M.rig;
    let spineQ = qEuler(p.spine);
    let chestQ = qEuler(p.chest);
    if (!rig.bone('chest')) { spineQ = spineQ.multiply(chestQ); chestQ = new T.Quaternion(); }
    targets.spine = spineQ;
    targets.chest = chestQ;
    targets.neck = qEuler(p.neck);
    targets.head = qEuler(p.head);
    const chain = spineQ.clone().multiply(chestQ);
    [['left', p.L], ['right', p.R]].forEach(([side, a]) => {
      const rest = REST_DIR[side];
      const up = tmpV.set(a.up[0], a.up[1], a.up[2]).normalize().applyQuaternion(tmpQ.copy(chain).invert());
      const upQ = new T.Quaternion().setFromUnitVectors(rest, up);
      const low = tmpV2.set(a.low[0], a.low[1], a.low[2]).normalize().applyQuaternion(tmpQ2.copy(chain).multiply(upQ).invert());
      targets[side + 'UpperArm'] = upQ;
      targets[side + 'LowerArm'] = new T.Quaternion().setFromUnitVectors(rest, low);
      targets[side + 'Hand'] = qEuler(a.hand);
    });
    M.curl = { left: p.curlL, right: p.curlR };
  }

  function applyTargets(dt) {
    const k = 1 - Math.exp(-dt * 11);
    Object.keys(targets).forEach((name) => {
      const b = M.rig.bone(name);
      const q = targets[name];
      // v44：数でない向き（NaN）は使わない。一度骨に入ると戻らず、頭や腕が消えたままになる
      if (b && q && isFinite(q.x) && isFinite(q.y) && isFinite(q.z) && isFinite(q.w)) b.quaternion.slerp(q, k);
    });
    // 指を軽く曲げる（.vrm だけ。仮のキャラには指がない）
    if (M.rig.isVrm) {
      ['left', 'right'].forEach((side) => {
        const c = M.curl[side] || 0;
        const sgn = side === 'left' ? -1 : 1;
        ['Index', 'Middle', 'Ring', 'Little'].forEach((f) => ['Proximal', 'Intermediate', 'Distal'].forEach((j) => {
          const b = M.rig.bone(side + f + j);
          if (b) { b.rotation.set(0, 0, 0); b.rotation.z = sgn * c * 0.9; }
        }));
        const th = M.rig.bone(side + 'ThumbProximal') || M.rig.bone(side + 'ThumbMetacarpal');
        if (th) th.rotation.set(0, sgn * -c * 0.4, 0);
      });
    }
  }

  // v47：カップを両手のあいだへ（手首から指の方へ 0.06 の点を、左右の手の真ん中に）
  function placeMug() {
    const mug = M.props.mug;
    if (mug.parent !== frame) frame.add(mug);
    // v52：右の手のひらから左へ（取っ手の長さ）カップのまん中。取っ手は右の手のひらの方（-X）を向く
    const pr = palmLocal('right', new T.Vector3());
    if (pr) mug.position.copy(pr).add(tmpV.set(MUG_HOLD.handle, -0.005, MUG_HOLD.fwd));
    else if (M_TEA.center) mug.position.set(M_TEA.center[0], M_TEA.center[1], M_TEA.center[2]);
    mug.rotation.set(-TEA.tilt * M_TEA.s, Math.PI, 0);   // 口の方（キャラの後ろ＝-Z 側の縁が上がる）へ傾ける。取っ手は右へ
    mug.scale.setScalar(MUG_HOLD.scale);
  }

  // キャラから見た向き・位置（ワールド → キャラの枠）
  function toLocal(world) {
    return frame.worldToLocal(world.clone());
  }

  function bonePos(name, out) {
    const b = M.rig && M.rig.bone(name);
    if (!b) return null;
    return b.getWorldPosition(out || new T.Vector3());
  }

  // v34：キーボードを打っている手の下へ。手首から指の方へ少し出た所（手のひら）の少し下に、指先が乗る高さで置く
  const kbL = new T.Vector3(), kbR = new T.Vector3(), kbA = new T.Vector3(), kbTarget = new T.Vector3();
  function palmLocal(side, out) {
    const hand = bonePos(side + 'Hand', out);
    const arm = bonePos(side + 'LowerArm', kbA);
    if (!hand || !arm) return null;
    hand.addScaledVector(tmpV2.copy(hand).sub(arm).normalize(), KEYBOARD.palmAhead);
    return frame.worldToLocal(hand);
  }
  // 打つ手の高さを机から KEYBOARD.handAboveDesk に合わせる（背丈・腕の長さが違う VRM でも同じ高さで打つ）
  function fitTypingHands(dt) {
    const l = palmLocal('left', kbL), r = palmLocal('right', kbR);
    if (!l || !r) return;
    let err = LAYOUT.deskTop + KEYBOARD.handAboveDesk - (l.y + r.y) / 2;
    // v54：指の骨があれば指先で合わせる。打つ上下にはつられないよう、少し前までのいちばん低い所を使う
    const tp = tipPlane();
    if (tp) {
      // 打つ上下（約 1 cm）より大きくずれていたら、古い値なので今の高さから（残すと腕が上がり続ける）
      M.tipLow = M.tipLow == null || tp.y - M.tipLow > 0.02 ? tp.y : Math.min(tp.y, M.tipLow + dt * 0.03);
      err = LAYOUT.deskTop + KEYBOARD.keyLift + KEYBOARD.tip - M.tipLow;
    }
    // ゆっくり合わせる（コマが少ない端末でも行き過ぎないよう、1コマで動かす量に上限）
    const step = Math.max(-0.02, Math.min(0.02, err * 2.5 * dt));
    M.typeLift = Math.max(-0.3, Math.min(0.9, (M.typeLift || 0) + step));
  }

  // v54：指先（8本）の場所（キャラの枠）。指の骨がない形では null
  const TIPS = [];
  ['left', 'right'].forEach((s) => ['Index', 'Middle', 'Ring', 'Little'].forEach((f) => TIPS.push([s + f + 'Intermediate', s + f + 'Distal'])));
  const tipA = new T.Vector3(), tipB = new T.Vector3();
  // いちばん下がった指先に面が触れる高さと、指先の奥行きの真ん中
  function tipPlane() {
    const pts = [];
    for (const [a, b] of TIPS) {
      if (!bonePos(a, tipA) || !bonePos(b, tipB)) return null;
      tipB.addScaledVector(tmpV2.copy(tipB).sub(tipA), 0.9);
      const l = frame.worldToLocal(tipB);
      pts.push([l.y, l.z]);
    }
    const z = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    return { z: z, y: Math.min(...pts.map((q) => q[0] - (q[1] - z) * Math.tan(KEYBOARD.tilt))) };
  }
  function placeKeyboard(dt, snap) {
    const kb = M.props.pc.keyboard;
    const l = palmLocal('left', kbL), r = palmLocal('right', kbR);
    if (!l || !r) return;
    kbTarget.set((l.x + r.x) / 2, Math.min(l.y, r.y) - KEYBOARD.below, (l.z + r.z) / 2 + KEYBOARD.ahead);
    // v54：高さは決まった所（腕の方を合わせる）・奥行きは指先の真ん中
    const tp = tipPlane();
    if (tp) { kbTarget.y = LAYOUT.deskTop + KEYBOARD.keyLift; kbTarget.z = tp.z; }
    // 机にめり込ませない
    kbTarget.y = Math.max(LAYOUT.deskTop + KEYBOARD.minAboveDesk, kbTarget.y);   // v45.4：机から少し浮かせる（前は +0.012）。v45.3：机のすぐ上まで下ろせる（前は +0.03。手のひらとキーが同じ高さになっていた）
    if (snap) kb.position.copy(kbTarget);
    else kb.position.lerp(kbTarget, 1 - Math.exp(-dt * 4));
    const pool = kb.userData.pool;
    if (pool) { pool.position.x = kb.position.x; pool.position.z = kb.position.z; }
    // 画面はキーボードの少し奥に（手が画面に刺さらないように。v43：横の画面もこれに合わせて並べる）
    M.props.pc.baseZ = Math.min(KEYBOARD.screenMaxZ, kb.position.z + KEYBOARD.screenBehind);
  }

  // 確認用：キーボードと手のひらの離れ具合（下へ・横へ。メートル）と傾き
  function kbInfo() {
    const kb = M.props.pc.keyboard;
    const l = palmLocal('left', new T.Vector3()), r = palmLocal('right', new T.Vector3());
    if (!l || !r) return null;
    const mid = l.clone().add(r).multiplyScalar(0.5);
    const r3 = (x) => +x.toFixed(3);
    return { y: r3(kb.position.y), aboveDesk: r3(kb.position.y - LAYOUT.deskTop), down: r3(Math.min(l.y, r.y) - kb.position.y), side: r3(Math.hypot(mid.x - kb.position.x, mid.z - kb.position.z)), tilt: r3(-kb.rotation.x - Math.PI / 2), z: r3(kb.position.z), palmZ: r3(mid.z), screenZ: r3(M.props.pc.screen.position.z) };
  }

  // ---------- できごと ----------
  function play(name, opt) {
    if (GESTURES[name]) { startGesture(name); return; }
    if (!ACTIONS[name]) return;
    // v43：目が合う（見方は opt.look か、ばらばらに選ぶ）・うなずく
    if (name === 'glance' || name === 'nod') {
      const keys = Object.keys(GLANCE_KINDS);
      const look = name === 'nod' ? 'nod' : (opt && GLANCE_KINDS[opt.look] ? opt.look : (opt && opt.random ? keys[Math.floor(Math.random() * keys.length)] : 'look'));
      const k = GLANCE_KINDS[look];
      M.overlay = { name: name, look: look, u: 0, dur: name === 'nod' ? ACTIONS.nod : (opt && opt.random ? k.dur : ACTIONS.glance), k: k };
      return;
    }
    // 開始・完了・エラーは、空き時間の動きより優先
    M.act = { name, u: 0, opt: opt || {}, fired: {} };
    if (name === 'start') { M.timerReady = false; }
    if (name === 'done') {
      hidePc(true); M.wasWrite = false;
      // v47 段階E：喜び方の大きさ（opt.size。app.js が作業の長さから決める）。ふつうは前と違う形にする
      const size = PSY.doneDur[M.act.opt.size] ? M.act.opt.size : 'mid';
      M.act.opt.size = size;
      M.act.dur = PSY.doneDur[size];
      if (size === 'mid') { M.act.opt.variant = M.lastDone === 'fist' ? 'nod' : 'fist'; M.lastDone = M.act.opt.variant; }
    }
  }

  function hidePc(burst) {
    const P = M.props.pc;
    if (burst && P.group.visible && M.pcShow > 0.3) burstFrom([P.keyboard].concat(P.screens.filter((o) => o.visible)));
    P.group.visible = false;
    M.pcShow = 0;
    M.gest = null;
  }

  // ---------- v43：ホログラムの画面を並べる・左手で動かす ----------
  // 置き場所（キャラから見て。0 が正面、1 が正面の上、2 が正面の右奥。yk：キャラの方へ向ける割合）
  // キャラの左（+X）はカメラの側なので、そこに置くと体に重なる。縦画面は左右が狭いので、2 を上へ（portrait）
  const SLOTS = [
    { x: 0, dy: 0, dz: 0, s: 1, yk: 1 },
    { x: 0.02, dy: 0.21, dz: -0.02, s: 0.95, yk: 1 },
    { x: -0.22, dy: 0.1, dz: 0.04, s: 0.95, yk: 0.4, portrait: { x: 0.12, dy: 0.3, dz: -0.05, yk: 1 } }
  ];
  const slotOf = (i) => { const S = SLOTS[i]; return M.portrait && S.portrait ? Object.assign({}, S, S.portrait) : S; };
  const slotPos = (i, out) => {
    const P = M.props.pc, S = slotOf(i);
    return out.set(S.x, P.screenY + S.dy, P.baseZ + S.dz);
  };
  // 画面がキャラの方を向くように（裏がカメラ側）
  const faceChar = (o, yk) => { o.rotation.set(-0.22, Math.PI + (Math.atan2(-o.position.x, -o.position.z) - Math.PI * Math.sign(-o.position.x || 1)) * yk, 0, 'YXZ'); };
  function screenCount(d) {
    if (d.holoCount) return Math.max(1, Math.min(3, d.holoCount));
    const s = String(d.taskKey != null ? d.taskKey : d.title || '');
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return 2 + (h % 2);
  }
  function startGesture(type) {
    const P = M.props.pc;
    if (!P.group.visible || P.n < 2 || M.act) return false;
    // 動かす画面：横の画面（左手の側を先に）
    const sideSlot = P.n >= 3 && Math.random() < 0.4 ? 2 : 1;
    M.gest = { type: type, u: 0, dur: GESTURES[type], slot: sideSlot, swapped: false, from: new T.Vector3(), hand: new T.Vector3() };
    if (type === 'swipe') M.gest.slot = 0;
    return true;
  }
  const lsh = new T.Vector3(), gp = new T.Vector3(), gq = new T.Vector3();
  // 身ぶり：画面を動かして、左手の向かう所（キャラの枠の座標）を返す
  function stepGesture(dt) {
    const P = M.props.pc, G = M.gest;
    G.u += dt;
    const u = G.u;
    const scr = P.screens[P.order[G.slot]];
    let reach = 0;
    if (G.type === 'pull') {
      // 横の画面に手をのばしてつまみ（0.4〜0.9秒）、手前の真ん中へ引き寄せて眺め、元へ戻す
      reach = smooth01((u - 0.2) / 0.6) * (1 - smooth01((u - 2.7) / 0.5));
      const pull = smooth01((u - 0.9) / 0.6) * (1 - smooth01((u - 2.2) / 0.6));
      slotPos(G.slot, gp);
      gq.set(gp.x * 0.35, P.screenY - 0.02, P.baseZ - 0.12);
      scr.position.copy(gp).lerp(gq, pull);
      scr.userData.big = 1 + pull * 0.25;
      G.hand.copy(scr.position).add(tmpV.set(scr.position.x > 0 ? 0.1 : -0.06, -0.06, -0.03));
    } else if (G.type === 'swap') {
      // 横の画面をつまんで正面へ。正面の画面は空いた横へ流れる
      reach = smooth01((u - 0.2) / 0.5) * (1 - smooth01((u - 1.7) / 0.45));
      if (!G.swapped && u >= 0.75) {
        G.swapped = true;
        const a = P.order[G.slot];
        P.order[G.slot] = P.order[0];
        P.order[0] = a;
        P.grab = a;
        G.from.copy(P.screens[a].position);
      }
      if (G.swapped) {
        const f = smooth01((u - 0.75) / 0.8);
        const g = P.screens[P.order[0]];
        slotPos(0, gp);
        g.position.copy(G.from).lerp(gp, f);
        g.position.y += Math.sin(f * Math.PI) * 0.04;
        G.hand.copy(g.position).add(tmpV.set(0.08 * (1 - f) + 0.04, -0.06, -0.03));
        if (f >= 1) P.grab = null;
      } else {
        G.hand.copy(scr.position).add(tmpV.set(0.08, -0.06, -0.03));
      }
    } else {
      // swipe：正面の画面の前を左手でなでて、横の画面を順に回す（並べ替え）
      reach = smooth01((u - 0.1) / 0.4) * (1 - smooth01((u - 1.1) / 0.4));
      const f = smooth01((u - 0.35) / 0.6);
      slotPos(0, gp);
      G.hand.copy(gp).add(tmpV.set(0.16 - f * 0.26, -0.05, -0.08));
      if (!G.swapped && u >= 0.65) {
        G.swapped = true;
        if (P.n >= 3) { const a = P.order[1]; P.order[1] = P.order[2]; P.order[2] = a; }
        else { const a = P.order[1]; P.order[1] = P.order[0]; P.order[0] = a; }
      }
    }
    if (u >= G.dur) { M.gest = null; P.grab = null; P.screens.forEach((o) => { o.userData.big = 1; }); }
    return reach;
  }
  // 左腕を、手の向かう所へ（肩からの向き）
  function reachPose(pose, reach, handLocal) {
    if (reach <= 0 || !M.rig) return pose;
    const sh = bonePos('leftUpperArm', lsh);
    if (!sh) return pose;
    const dir = handLocal.clone().sub(toLocal(sh)).normalize();
    const p = clonePose(pose);
    const up = lerpArr([0.35, -0.5, 0.55], [dir.x, dir.y, dir.z], 0.55);
    p.L.up = lerpArr(p.L.up, up, reach);
    p.L.low = lerpArr(p.L.low, [dir.x, dir.y + 0.05, dir.z], reach);
    p.L.hand = lerpArr(p.L.hand, [0, 0, -0.3], reach);
    p.curlL = p.curlL + (0.45 - p.curlL) * reach;
    // 動かしている画面を目で追う
    p.head = lerpArr(p.head, [0.22, Math.atan2(dir.x, dir.z) * 0.35, 0], reach * 0.6);
    return p;
  }
  // 画面を置き場所へ（つまんでいる画面は身ぶりが動かす）
  function layoutHolo(dt, s) {
    const P = M.props.pc;
    const k = 1 - Math.exp(-dt * 5);
    P.screens.forEach((o, idx) => {
      const slot = P.order.indexOf(idx);
      const on = slot < P.n;
      o.visible = on;
      if (!on) return;
      const S = slotOf(slot);
      const big = o.userData.big || 1;
      const sc = Math.max(0.001, s * S.s * big * HOLO.size);
      o.scale.set(sc, sc, 1);
      const dragging = M.gest && ((M.gest.type === 'pull' && slot === M.gest.slot) || (M.gest.type === 'swap' && P.grab === idx));
      if (!dragging) {
        slotPos(slot, gp);
        if (o.userData.placed) o.position.lerp(gp, k); else { o.position.copy(gp); o.userData.placed = true; }
      }
      faceChar(o, S.yk == null ? 1 : S.yk);
    });
  }

  // 光の粒：画面とキーボードの上の点から、上へふわっと消える
  function burstFrom(objs) {
    const Pa = M.particles;
    const pos = Pa.pts.geometry.attributes.position.array;
    for (let i = 0; i < Pa.N; i++) {
      const o = objs[i % objs.length];
      o.updateMatrixWorld(true);
      const w = o.geometry.parameters.width, h = o.geometry.parameters.height;
      tmpV.set((Math.random() - 0.5) * w, (Math.random() - 0.5) * h, 0).applyMatrix4(o.matrixWorld);
      pos[i * 3] = tmpV.x; pos[i * 3 + 1] = tmpV.y; pos[i * 3 + 2] = tmpV.z;
      Pa.vel[i * 3] = (Math.random() - 0.5) * 0.08;
      Pa.vel[i * 3 + 1] = 0.08 + Math.random() * 0.14;
      Pa.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    }
    Pa.pts.geometry.attributes.position.needsUpdate = true;
    Pa.t0 = M.t;
    Pa.pts.visible = true;
  }

  function spawnStar(from) {
    const s = new T.Sprite(M.starMat.clone());
    s.position.copy(from);
    s.scale.setScalar(0.03);
    s.userData = { t0: M.t, from: from.clone() };
    scene.add(s);
    M.starList.push(s);
  }

  // ---------- 毎コマ ----------
  // ---------- v47：腕の IK（手首を決めた位置へ。キャラの枠の座標・m） ----------
  // 2本の骨（上腕・前腕）の長さは .vrm から測る。肘の向きは pole（体の外・下へ）。届かないときは届く所まで（short に足りない長さ）
  const armLen = {};
  function armLens(side) {
    if (armLen[side]) return armLen[side];
    const s = bonePos(side + 'UpperArm'), e = bonePos(side + 'LowerArm'), h = bonePos(side + 'Hand');
    if (!s || !e || !h) return null;
    armLen[side] = { a: s.distanceTo(e), b: e.distanceTo(h) };
    return armLen[side];
  }
  function ik(side, target, pole, loc) {
    const L = armLens(side);
    const sw = bonePos(side + 'UpperArm');
    if (!L || !sw) return null;
    const s = (loc || toLocal)(sw);
    const d = new T.Vector3(target[0], target[1], target[2]).sub(s);
    let dist = d.length();
    const max = (L.a + L.b) * 0.995;
    const short = Math.max(0, dist - max);
    dist = Math.max(0.05, Math.min(dist, max));
    d.normalize();
    const cosA = Math.max(-1, Math.min(1, (L.a * L.a + dist * dist - L.b * L.b) / (2 * L.a * dist)));
    const A = Math.acos(cosA);
    const n = new T.Vector3(pole[0], pole[1], pole[2]);
    n.addScaledVector(d, -n.dot(d));
    if (n.lengthSq() < 1e-6) n.set(0, -1, 0);
    n.normalize();
    const up = d.clone().multiplyScalar(Math.cos(A)).addScaledVector(n, Math.sin(A));
    const elbow = s.clone().addScaledVector(up, L.a);
    const low = s.clone().addScaledVector(d, dist).sub(elbow).normalize();
    return { up: [up.x, up.y, up.z], low: [low.x, low.y, low.z], short: short };
  }
  // v50：手首の着く所を見ながら合わせる IK。上の ik は今の肩から計算するが、その後の体の傾き・重ね合わせで
  // 手首が狙いから ずれる（たたむ動きで 前へ約 6 cm 足りず・上へ約 4 cm 浮いた）。前のコマで実際に着いた所との差を、少しずつ狙いに足す
  const IKFIX = { left: { c: [0, 0, 0], last: null, t: -1 }, right: { c: [0, 0, 0], last: null, t: -1 } };
  function ikFix(side, target, pole, loc) {
    const F = IKFIX[side];
    if (M.upd - F.t > 2) { F.c = [0, 0, 0]; F.last = null; }   // 前のコマで使っていなければ やり直し（コマの数で数える）
    const hp = bonePos(side + 'Hand');
    if (F.last && hp) {
      const a = (loc || toLocal)(hp);
      [a.x, a.y, a.z].forEach((v, i) => { F.c[i] = Math.max(-0.15, Math.min(0.15, F.c[i] + (F.last[i] - v) * 0.4)); });
    }
    F.t = M.upd;
    F.last = target.slice();
    return ik(side, [target[0] + F.c[0], target[1] + F.c[1], target[2] + F.c[2]], pole, loc);
  }
  // v51：本を持つ両手のひら（手首から指の方へ BOOK_HOLD.palm）。c：まん中・x：右→左の向き（ワールド）
  function bookGrip() {
    const pm = (side) => {
      const h = bonePos(side + 'Hand');
      const k = bonePos(side + 'MiddleProximal');   // 中指の付け根（.vrm）。手首を曲げても手のひらの向きで測れる
      if (h && k) return h.clone().addScaledVector(k.sub(h).normalize(), BOOK_HOLD.palm);
      const a = bonePos(side + 'LowerArm');
      return h && a ? h.clone().addScaledVector(h.clone().sub(a).normalize(), BOOK_HOLD.palm) : null;
    };
    const l = pm('left'), r = pm('right');
    if (!l || !r) return null;
    const x = l.clone().sub(r);
    if (x.lengthSq() < 1e-6) return null;
    return { c: l.clone().add(r).multiplyScalar(0.5), x: x.normalize(), w: l.distanceTo(r) };
  }
  // v51：体の座標（腰の骨から見た向き・m）。ベッドでは体ごと寝かせるので、キャラの枠（机の向き）ではなくこちらで IK する
  function hipsLocal(w) {
    const hb = M.rig && M.rig.bone('hips');
    if (!hb) return w.clone();
    return w.clone().sub(hb.getWorldPosition(new T.Vector3())).applyQuaternion(hb.getWorldQuaternion(new T.Quaternion()).invert());
  }
  function ikBody(side, target, pole) { return ikFix(side, target, pole, hipsLocal); }
  function headBody() {
    const h = bonePos('head');
    if (!h) return null;
    const v = hipsLocal(h);
    return [v.x, v.y, v.z];
  }
  // 体の目印（キャラの枠の座標）。肩のいつもの位置は、できごとの動きをしていないときに覚えておく
  const bodyInfo = { shoulderRestR: null, shoulderRestL: null };
  function bodyNow() {
    const ls = bonePos('leftUpperArm'), rs = bonePos('rightUpperArm'), hd = bonePos('head');
    if (!ls || !rs || !hd) return null;
    const l = toLocal(ls), r = toLocal(rs), h = toLocal(hd);
    if (!M.act || !bodyInfo.shoulderRestR) { bodyInfo.shoulderRestR = [r.x, r.y, r.z]; bodyInfo.shoulderRestL = [l.x, l.y, l.z]; }
    const lens = armLens('right');
    return {
      shoulderL: [l.x, l.y, l.z], shoulderR: [r.x, r.y, r.z],
      shoulderMid: [(l.x + r.x) / 2, (l.y + r.y) / 2, (l.z + r.z) / 2],
      shoulderRestR: bodyInfo.shoulderRestR, shoulderRestL: bodyInfo.shoulderRestL,
      head: [h.x, h.y, h.z],   // v58：頭の骨（手ぐし・頬杖・髪を拭く）
      // 口：頭の骨（耳の高さ・首の付け根の上）から前へ 0.08・下へ 0.035（VRoid の頭の大きさの目安）
      mouth: [h.x, h.y - 0.035 + MOUTH_FROM_HEAD[1], h.z + MOUTH_FROM_HEAD[2]],
      armR: lens ? lens.a + lens.b : 0.5
    };
  }

  // ---------- v47：目（黒目）の向き。見る物を決め、目は跳ぶように（サッカード）、頭はあとから追う（頭は姿勢の方でゆっくり） ----------
  // 返すのはワールドの点（room3d.js が .vrm の lookAt の的にする）。null なら正面
  const eye = { key: '', at: new T.Vector3(), jit: new T.Vector3(), jitNext: 0, readNext: 0, read: 0, shifts: 0 };
  function wp(o, out) { return o ? o.getWorldPosition(out || new T.Vector3()) : null; }
  function eyeTick(t, dt, ctx, phase, kind, life) {
    let key = 'ahead', p = null;
    const A = M.act, O = M.overlay, G = M.gaze;
    const W = ctx.worldPts || {};
    if (O && W.cam) { key = 'cam'; p = W.cam.clone(); }
    else if (A && A.name === 'pet' && W.dragon) { key = 'dragon'; p = W.dragon.clone(); }
    else if (A && A.name === 'goggles' && W.goggles) { key = 'goggles'; p = W.goggles.clone(); }
    else if (A && A.name === 'puzzle' && M.puzzle.group.visible) { key = 'puzzle'; p = wp(M.puzzle.group); }
    else if (A && A.name === 'done') {
      const lk = PSY.doneLook[A.opt.size] || PSY.doneLook.mid;
      if (A.u >= lk[0] && A.u < lk[1] && W.cam) { key = 'cam'; p = W.cam.clone(); }
      else if (A.u >= lk[1] && W.dragon) { key = 'dragon'; p = W.dragon.clone(); }
    } else if (A && (A.name === 'doubletake' || A.name === 'perk') && W.cam) { key = 'cam'; p = W.cam.clone(); }
    else if (A && A.name === 'start' && A.u < 1.4) { key = 'watch'; p = wp(M.props.watch.group); }
    else if (A && A.name === 'start' && ctx.timerPos) { key = 'timer'; p = ctx.timerPos.clone(); }
    else if (A && (A.name === 'window' || A.name === 'stretch') && W.window) { key = 'window'; p = W.window.clone(); }
    else if (G && G.name === 'cam' && W.cam) { key = 'cam'; p = W.cam.clone(); }
    else if (G && (G.name === 'window' || G.name === 'far') && W.window) { key = 'window'; p = W.window.clone(); }
    else if (G && G.name === 'dragon' && W.dragon) { key = 'dragon'; p = W.dragon.clone(); }
    else if (G && G.name === 'timer' && ctx.timerPos) { key = 'timer'; p = ctx.timerPos.clone(); }
    else if (A && A.name === 'watch') { key = 'watch'; p = wp(M.props.watch.group); }   // v58
    else if (A && A.name === 'papers' && M.props.papersHeld.visible) { key = 'papers'; p = wp(M.props.papersHeld); }
    else if (A && A.name === 'pageturn') { key = 'book'; p = wp(M.props.gradBook); }
    else if (phase === 'work' && !life && kind === 'cards' && M.props.cards.visible) { key = 'cards'; p = wp(M.props.cards); }
    else if (phase === 'work' && !life && M.study === 'grad' && M.look && M.look.on) { key = 'book'; p = wp(M.props.gradBook).add(tmpV.set(0, GRAD_BOOK.t, 0)); }
    else if (phase === 'work' && !life && M.study === 'class' && M.look && M.look.on) { key = 'lecture'; p = wp(M.props.lecture); }
    else if (life === 'tea' && M.props.mug.visible) { key = 'mug'; p = wp(M.props.mug); }
    else if (phase === 'work' && !life && kind === 'pc' && M.props.pc.group.visible) { key = 'screen'; p = wp(M.props.pc.keyboard).add(tmpV.set(0, 0.12, 0)); }
    else if (phase === 'work' && !life && kind === 'write') { key = 'paper'; p = wp(M.props.write.paper || M.props.write.group); }
    if (!p) { M.eyeW = null; eye.key = key; return; }
    // 読む・書く：1 回 0.2〜0.4 秒見て、横へ少し跳ぶ（行を追う）。行の端で戻る
    if (key === 'screen' || key === 'paper' || key === 'book') {
      if (t >= eye.readNext) {
        eye.read = eye.read > 0.05 ? -0.05 : eye.read + 0.02 + Math.random() * 0.012;
        eye.readNext = t + BIO.readStep[0] + Math.random() * (BIO.readStep[1] - BIO.readStep[0]);
      }
      p.add(tmpV.set(1, 0, 0).applyQuaternion(frame.quaternion).multiplyScalar(eye.read));
    }
    // 固視微動（ほんの少しのゆれ。0.2〜0.5°）
    if (t >= eye.jitNext) {
      const d = p.distanceTo(wp(M.rig.bone('head'), tmpV2) || p);
      const r = Math.tan((BIO.microSaccadeDeg[0] + Math.random() * (BIO.microSaccadeDeg[1] - BIO.microSaccadeDeg[0])) * Math.PI / 180) * Math.max(0.3, d);
      const a = Math.random() * Math.PI * 2;
      eye.jit.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      eye.jitNext = t + BIO.microSaccadeGap[0] + Math.random() * (BIO.microSaccadeGap[1] - BIO.microSaccadeGap[0]);
    }
    if (key !== eye.key) { eye.shifts++; eye.key = key; }   // 見る物が変わった（大きく跳んだ）→ まばたきが起きやすい（room3d.js）
    eye.at.copy(p).add(eye.jit);
    M.eyeW = eye.at;
  }

  function update(t, dt, d, ctx) {
    M.t = t;
    M.upd = (M.upd || 0) + 1;   // v50：コマの数（ikFix）
    // v56：開始の光の輪は、開始の動きの途中（はじいて右上に着くまで）だけ出す。
    //   途中で完了・エラー・次の開始に入れ替わると、消す所（u 2.2）を通らず右上に残っていた（本人の写真。再起動まで消えない）
    if (!(M.act && M.act.name === 'start' && M.act.u >= 1.0 && M.act.u < 2.2)) M.ring.mesh.visible = false;
    if (!M.rig) return;
    ctx = Object.assign({}, ctx, { ik: ik, ikFix: ikFix, body: bodyNow(), deskTop: LAYOUT.deskTop, seatHip: LAYOUT.seatHip });   // v58 seatHip（太ももに手を置く）   // v47・v50 ikFix
    if (d.phase === 'bedtime') { ctx.ikBody = ikBody; ctx.headBody = headBody(); }   // v51：ベッドで本を両手で持つ
    ctx.inkTip = M.inkTip ? M.inkTip(M.progress) : null;   // v51：羽根ペンの先を、いま書いている所へ
    const phase = d.phase || 'free';
    const kind = d.kind || STUDY_KIND[d.study] || workKind(d.taskKey != null ? d.taskKey : d.title);   // v58：学習の種類で決まるもの（予習などは前のままランダム）
    M.phase = phase;
    M.kind = kind;
    M.progress = phase === 'work' ? progressOf(d) : null;
    M.portrait = Boolean(ctx.portrait);
    const atDesk = phase === 'work' || phase === 'free';
    // v54：作業から休憩に入ったとき、一度だけこちらを見る（完了の動きをしたばかりなら、もう見たので しない）
    if (M.act && M.act.name === 'done') M.doneAt = t;
    if (M.phaseWas === 'work' && phase === 'free') M.restAt = t + 0.8;
    if (phase !== 'free') M.restAt = null;
    M.phaseWas = phase;
    if (M.restAt != null && t >= M.restAt && !M.act) {
      M.restAt = null;
      if (!M.overlay && (M.doneAt == null || t - M.doneAt > 8)) play('glance', { look: 'look' });
    }

    // v43：集中が長く続いたら、穏やかな顔で伸びをする（作業が変わる・空き時間になると数え直し）
    if (phase === 'work' && d.life === 'ready') {
      // v46：朝の支度は、ときどき伸び
      if (!M.act && (M.readyNext == null || t >= M.readyNext)) { if (M.readyNext != null) play('stretch', { calm: true, forced: true }); M.readyNext = t + READY.stretchGap[0] + Math.random() * (READY.stretchGap[1] - READY.stretchGap[0]); }   // v58：手ぐし・襟の動きができたので、伸びは まれに
    } else if (phase === 'work') {
      if (!M.act) M.workRun += dt;
      const limit = (d.longWorkMin || LONG_WORK_MIN) * 60;
      if (M.workRun >= limit && !M.act && !M.gest) { play('stretch', { forced: true, calm: true }); M.workRun = 0; }
      M.deepT = (M.deepT || 0) + dt;
    } else { M.workRun = 0; M.deepT = 0; }
    // v58：学習の種類ごとの動き（資料を見る・ページをめくる・時計を見る）と、目線の行き来（本・講義の画面）
    const study = phase === 'work' && !d.life && STUDY_KIND[d.study] && kind === STUDY_KIND[d.study] ? d.study : null;
    if (study !== M.study) { M.study = study; M.studyNext = t + STUDY_GAP.first[0] + Math.random() * (STUDY_GAP.first[1] - STUDY_GAP.first[0]); M.look = null; }
    const sAct = study === 'assignment' ? 'papers' : study === 'grad' ? 'pageturn' : study === 'job' ? 'watch' : null;
    if (sAct && t >= M.studyNext && !M.act && !M.gest && !M.overlay) { play(sAct, { calm: true }); const g = STUDY_GAP[sAct]; M.studyNext = t + g[0] + Math.random() * (g[1] - g[0]); }
    if (study === 'grad' || study === 'class') {
      const L = study === 'grad' ? GRAD_BOOK : LECTURE;
      if (!M.look) M.look = { on: false, until: t + L.look[0] + Math.random() * (L.look[1] - L.look[0]) };
      if (t >= M.look.until) { M.look.on = !M.look.on; const r = M.look.on ? L.lookSec : L.look; M.look.until = t + r[0] + Math.random() * (r[1] - r[0]); }
    }
    M.lookW = (M.lookW || 0) + (((M.look && M.look.on && !M.act) ? 1 : 0) - (M.lookW || 0)) * Math.min(1, dt * 3);
    let deep = phase === 'work' && M.deepT > PSY.deepMin * 60 ? PSY.deepGain : 1;   // v47 段階E：集中の最中は間隔を広げる
    if (phase === 'work' && d.load > 1) deep *= 1 + (d.load - 1) * PSY.loadGain;   // v49：重い作業ほど広げる
    // v49：開始の儀式（開始の動きとうなずきが終わってから）
    if (M.ritualAt != null && t >= M.ritualAt && !M.act && !M.overlay) { const r = M.ritual; M.ritualAt = null; M.ritual = null; if (atDesk && ACTIONS[r]) play(r, { forced: true, calm: true }); }
    // v43：ときどき目が合う（間隔も見方も毎回ちがう）
    // v46 段階3：なじみ（att）が育つと、目が合う間隔が少し短くなる（最大 3割）
    const att = Math.max(0, Math.min(1, M.mood.att || 0));
    const gap = (d.eyeGap || (att > 0 ? [EYE_GAP[0] * (1 - 0.35 * att), EYE_GAP[1] * (1 - 0.35 * att)] : EYE_GAP)).map((x) => x * deep);
    if (M.eyeNext < 0) M.eyeNext = t + gap[0] + Math.random() * (gap[1] - gap[0]);
    if (phase === 'work') M.eyeNext = Math.max(M.eyeNext, t + 20);   // v52：作業中は自分からこちらを見ない（視線は手元・窓・ドラゴンへ）
    if (atDesk && t >= M.eyeNext) {
      if (!M.act && !M.overlay && !M.gest && !sipping()) play('glance', { random: true });
      M.eyeNext = t + gap[0] + Math.random() * (gap[1] - gap[0]);
    }

    // 空き時間の動き（できごとの動きがないときだけ選ぶ）
    if (phase === 'free') {
      if (!M.act && t >= M.freeNext) {
        const longFree = !(d.freeMin != null && d.freeMin <= FREE_SHORT_MIN);
        const pool = longFree ? ['stretch', 'window', 'puzzle', 'puzzle'] : ['stretch', 'window'];
        const choices = pool.filter((x) => x !== M.lastFree);
        // v45：小さな動き（頬杖・ペン回し・ドラゴン・ゴーグル）を順にくり返し、2回に1回は 伸び・窓・パズル から選ぶ
        M.freeCount = (M.freeCount || 0) + 1;
        let pick = d.freeAct;
        if (!pick && M.freeCount % 2 === 1) {
          M.idleIdx = ((M.idleIdx == null ? -1 : M.idleIdx) + 1) % IDLE_CYCLE.length;
          pick = IDLE_CYCLE[M.idleIdx];
        }
        if (!pick) pick = choices[Math.floor(Math.random() * choices.length)];
        M.lastFree = pick;
        play(pick);
        M.freeNext = Infinity;
      }
    } else if (M.act && FREE_ACTS.indexOf(M.act.name) >= 0 && !M.act.opt.forced) {
      M.act = null;   // 作業が始まったら空き時間の動きはやめる
    }

    // 基本の形
    let base;
    const life = phase === 'work' && LIFE_POSES.indexOf(d.life) >= 0 ? d.life : null;   // v46 段階2
    M.life = life;
    if (life === 'tea') base = poseTea(t, ctx);
    else if (life === 'relax') base = poseRelax(t, ctx);
    else if (life === 'fold') base = poseFold(t, ctx);
    else if (life === 'ready') base = poseReady(t, ctx);   // v58：朝の支度は手ぐしと襟・ボタン
    else if (life === 'view') base = poseView(t, ctx);
    else if (phase === 'work' && kind === 'cards') base = poseCards(t, ctx);   // v58：テスト対策は単語カード
    else if (phase === 'work') base = kind === 'pc' ? poseTyping(t, M.typeLift) : writeOnPaper(handedPose(poseWriting(t)), t, ctx);
    else if (phase === 'bedtime') base = poseReading(t, ctx);
    else if (phase === 'sleep' || phase === 'before') base = poseBedSleep(t);
    else base = poseRest();
    // v58：院試は本へ、授業は講義の画面へ、ときどき顔を向ける（書く手はそのまま）。授業は見ているあいだ ときどき うなずく
    if (M.study && (M.lookW || 0) > 0.01) {
      base = clonePose(base);
      const w = M.lookW, hs = LEFT_HANDED ? -1 : 1;
      if (M.study === 'grad') { base.head[1] += hs * GRAD_BOOK.headYaw * w; base.head[0] += 0.04 * w; }
      if (M.study === 'class') { const u = t % LECTURE.nodEvery; const nod = u < 1.4 ? Math.sin(u / 1.4 * Math.PI * 2) * 0.09 : 0; base.head[0] -= (LECTURE.headUp - nod) * w; base.head[1] += hs * 0.1 * w; }
    }
    // 息（胸がほんの少し動く）。v46：覚醒が高いほど速く、眠い・疲れているとゆっくり深く。喋る前に小さく吸う（breathKick）
    const md = M.mood;
    // v47：吸う 1：吐く BIO.breathIE。回数は覚醒で BIO.breathPerMin の間。眠い・疲れていると深く
    const bpm = BIO.breathPerMin[0] + (BIO.breathPerMin[1] - BIO.breathPerMin[0]) * (Math.max(-1, Math.min(1, md.a || 0)) + 1) / 2;
    M.breathPh = (M.breathPh + dt * bpm / 60) % 1;
    M.bpm = bpm;   // v51：ドラゴンが寄り添うとき、息を合わせる（room3d.js）
    const bAmp = BIO.breathChest * (1 + Math.max(0, -(md.a || 0)) * BIO.breathDeep + (md.f || 0) * BIO.breathDeep * 0.5);
    const bv = breathWave(M.breathPh) - 0.5;
    base.chest[0] -= bv * bAmp + M.breathKick * 0.035;   // 吸うと胸が起きる（後ろへ）
    base.neck[0] += bv * bAmp * 0.6;                      // 頭は動かさない（首で打ち消す）
    base.head[0] -= M.breathKick * 0.03;
    M.breathKick = Math.max(0, M.breathKick - dt * 2.2);
    // v48：背もたれに体を預ける（空き時間の動きのあいだ・作業中の小休止）。生活の形（お茶など）と、できごとの動きの最中はしない
    if (phase === 'work' && !life) {
      if (M.microNext == null) M.microNext = t + 60 * (RELAX.microEvery[0] + Math.random() * (RELAX.microEvery[1] - RELAX.microEvery[0]));
      if (t >= M.microNext && !M.act && !M.gest) { M.microUntil = t + RELAX.microSec[0] + Math.random() * (RELAX.microSec[1] - RELAX.microSec[0]); M.microNext = M.microUntil + 60 * (RELAX.microEvery[0] + Math.random() * (RELAX.microEvery[1] - RELAX.microEvery[0])); }
    } else M.microUntil = 0;
    const relaxOn = atDesk && !M.act && !M.gest && !life && (phase === 'free' || t < (M.microUntil || 0));
    M.relaxW = (M.relaxW || 0) + ((relaxOn ? 1 : 0) - (M.relaxW || 0)) * Math.min(1, dt / RELAX.settle * 2);
    if (M.relaxW > 0.002) {
      const w = minJerk(M.relaxW);
      base = clonePose(base);
      base.spine[0] += (RELAX.spine - base.spine[0]) * w;
      base.chest[0] += (RELAX.chest - base.chest[0]) * w;
      base.neck[0] += (RELAX.neck - base.neck[0]) * w;
      base.head[0] += (RELAX.head - base.head[0]) * w;
      const mv = (v) => [-v[0], v[1], v[2]];
      base.L.up = lerpArr(base.L.up, RELAX.armUp, w); base.L.low = lerpArr(base.L.low, RELAX.armLow, w);
      base.R.up = lerpArr(base.R.up, mv(RELAX.armUp), w); base.R.low = lerpArr(base.R.low, mv(RELAX.armLow), w);
      base.curlL += (RELAX.curl - base.curlL) * w; base.curlR += (RELAX.curl - base.curlR) * w;
    }
    // v47：姿勢を直したあとは、疲れの丸まりをいったん浅くして、ゆっくり戻す（悪い姿勢を固定しない）
    M.moodSm.fix = Math.min(1, (M.moodSm.fix == null ? 1 : M.moodSm.fix) + dt / 90);
    if (md.on) postureFrom(base, md, M.moodSm, dt);   // v46 段階2：姿勢（背筋・頭・傾き）
    // v49：胸（背中の上の方）の反りは小さく（胸椎の伸展は可動域が小さく、座って反ると胸を張りすぎに見える）。深呼吸・伸びなどの動き（act・gest）は除く
    if (!M.act && !M.gest && base.chest[0] < CHEST_EXT_MAX) base.chest[0] = CHEST_EXT_MAX + (base.chest[0] - CHEST_EXT_MAX) * 0.25;
    if (atDesk && (md.f || 0) > 0.35 && !M.act && !M.gest) {
      if (M.fixNext == null) M.fixNext = t + BIO.straightenGap[0] + Math.random() * (BIO.straightenGap[1] - BIO.straightenGap[0]);
      if (t >= M.fixNext) { play('straighten'); M.moodSm.fix = 0.3; M.breathKick = 1; M.fixNext = t + BIO.straightenGap[0] + Math.random() * (BIO.straightenGap[1] - BIO.straightenGap[0]); }
    }
    // v52：疲れているときは、ときどき机に肘をついて頬杖（姿勢で気持ちを見せる。ドラゴンは寄り添って丸まる＝DRAGON_BIO.tiredF）
    if (atDesk && phase === 'work' && !life && (md.f || 0) > TIRED_CHIN.f) {
      if (M.chinNext == null) M.chinNext = t + TIRED_CHIN.first;
      if (t >= M.chinNext && !M.act && !M.gest && !M.overlay && !M.gaze) { play('chin', { forced: true, calm: true }); M.chinNext = t + TIRED_CHIN.gap[0] + Math.random() * (TIRED_CHIN.gap[1] - TIRED_CHIN.gap[0]); }
    } else M.chinNext = null;
    // v47：20分ごとに遠く（窓の外）を見る（20-20-20 の目安。作業中だけ）
    if (phase === 'work') {
      if (M.farNext == null) M.farNext = t + BIO.farEveryMin * 60;
      if (t >= M.farNext && !M.act && !M.gaze && !M.overlay && !M.gest && typeof ctx.windowYaw === 'number') {
        M.gaze = { name: 'far', yaw: Math.max(-0.9, Math.min(0.9, ctx.windowYaw)), pitch: -0.05, u: 0, dur: BIO.farSec };
        M.farNext = t + BIO.farEveryMin * 60;
      }
    } else M.farNext = null;
    if (M.posture) M.posture(base, md, t, dt);

    // できごとの形を重ねる
    let pose = base;
    const a = M.act;
    if (a) {
      a.u += dt * (M.mood.speed || 1);
      const dur = a.dur || ACTIONS[a.name];
      let r = null;
      // 利き手を使う動きは左右を入れ替える（handed）。場所の手がかりも鏡に映して渡す（handedCtx）
      if (a.name === 'start') r = handed(poseStart(a.u, handedCtx(ctx)));
      else if (a.name === 'done') r = handed(poseDone(a.u, handedCtx(ctx), a.opt));
      else if (a.name === 'error') r = handed(poseError(a.u));
      else if (a.name === 'stretch') r = poseStretch(a.u);
      else if (a.name === 'wake') r = poseWake(a.u);
      else if (a.name === 'window') r = poseWindow(a.u, ctx);
      else if (a.name === 'puzzle') r = handed(posePuzzle(a.u, handedCtx(Object.assign({}, ctx, puzzleAim(a.u)))));
      else if (a.name === 'chin') r = poseChin(a.u);
      else if (a.name === 'penspin') r = posePenspin(a.u);
      else if (a.name === 'pet') r = posePet(a.u, ctx);
      else if (a.name === 'goggles') r = poseGoggles(a.u, ctx);
      else if (a.name === 'yawn') r = poseYawn(a.u);
      else if (a.name === 'doubletake') r = poseDoubletake(a.u, ctx);
      else if (a.name === 'rubeyes') r = poseRubeyes(a.u);
      else if (a.name === 'neckroll') r = poseNeckroll(a.u);
      else if (a.name === 'breath') r = poseBreath(a.u);
      else if (a.name === 'perk') r = posePerk(a.u);
      else if (a.name === 'sigh') r = poseSigh(a.u);
      else if (a.name === 'straighten') r = poseStraighten(a.u);
      else if (a.name === 'papers') r = posePapers(a.u, ctx);
      else if (a.name === 'pageturn') r = posePageturn(a.u, ctx);
      else if (a.name === 'watch') r = poseWatch(a.u, ctx);
      if (r && r.keep) { const b = clonePose(base); r.pose[r.keep] = b[r.keep]; r.pose['curl' + r.keep] = base['curl' + r.keep]; }   // v58：片手の動きは、もう片方の手（書く・打つ手）をそのまま
      // v58：生活の動き（頬杖・太ももの手など）の最中に窓を見るときは、腕はそのまま（顔と体だけ窓へ）。前は腕が決め打ちの形に戻り、手が浮いた
      if (r && a.name === 'window' && life) { r.pose.L = clonePose(base).L; r.pose.R = clonePose(base).R; r.pose.curlL = base.curlL; r.pose.curlR = base.curlR; }
      if (r) pose = blendPose(base, r.pose, r.w);
      actionEffects(a, ctx);
      if (a.u >= dur) {
        M.act = null;
        if (a.name === 'start') {
          M.timerReady = true; play('nod');   // v43：はじいたら、こちらを見てうなずく
          if (a.opt.ritual) { M.ritual = a.opt.ritual; M.ritualAt = t + ACTIONS.nod + PSY.ritualDelay; }   // v49：開始の儀式
        }
        if (phase === 'free') M.freeNext = t + RELAX.freeGap[0] + Math.random() * (RELAX.freeGap[1] - RELAX.freeGap[0]);   // v48：休む間をとる
        M.puzzle.group.visible = false;
      }
    }
    // ちらっとこちらを見る（首から上だけ重ねる。v43：見方・うなずき・笑顔は overlay.k）
    let smile = 0;
    if (M.overlay) {
      const O = M.overlay, k = O.k || GLANCE_KINDS.look, dur = O.dur || ACTIONS.glance;
      O.u += dt;
      const w = envelope(O.u, dur, 0.25, 0.5) * k.depth * (1 - sipW());   // v52：飲んでいるあいだは横を向かない
      const nod = k.nod ? Math.max(0, Math.sin((O.u - 0.45) * 2 * Math.PI / 0.55)) * 0.2 * (O.u > 0.45 && O.u < 1.55 ? 1 : 0) : 0;
      pose = clonePose(pose);
      pose.head = lerpArr(pose.head, [0.02 + nod, ctx.camYaw * 0.55, k.tilt], w);
      pose.neck = lerpArr(pose.neck, [0, ctx.camYaw * 0.25, 0], w);
      smile = k.smile * envelope(O.u, dur, 0.4, 0.5);
      if (O.u >= dur) M.overlay = null;
    }
    // v46：視線の逸れ（窓・腕の計器とタイマー・ドラゴン・こちら）。おどおどしている（c が低い）・疲れていると多く、作業中は少なく短い
    if (M.gazeNext == null) M.gazeNext = t + 12 + Math.random() * 20;
    if (!M.gaze && !M.act && !M.overlay && !M.gest && atDesk && t >= M.gazeNext && !sipping()) {
      const opts = [['window', ctx.windowYaw, 0.04], ['timer', ctx.timerYaw, 0.18], ['dragon', ctx.dragonAt ? ctx.dragonAt.yaw : null, ctx.dragonAt ? Math.max(-0.2, Math.min(0.45, ctx.dragonAt.pitch)) : 0], ['cam', ctx.camYaw, 0], ['hand', 0, 0.3]]
        .filter((o) => (phase === 'work' ? o[0] !== 'cam' && o[0] !== 'timer' : o[0] !== 'hand'))   // v52
        .filter((o) => typeof o[1] === 'number' && isFinite(o[1]));
      if (opts.length) {
        const o = opts[Math.floor(Math.random() * opts.length)];
        M.gaze = { name: o[0], yaw: Math.max(-0.9, Math.min(0.9, o[1])), pitch: o[2], u: 0, dur: phase === 'work' ? 1.3 : 2.4 };
      }
      const wander = 1 + Math.max(0, -md.c) * 1.5 + md.f * 1.5;
      M.gazeNext = t + ((phase === 'work' ? PSY.workGaze : 18) + Math.random() * 25) * deep / wander;
    }
    if (M.gaze) {
      const G = M.gaze;
      G.u += dt * (0.8 + 0.4 * (md.a + 1) / 2);
      const w = envelope(G.u, G.dur, 0.35, 0.5) * (1 - sipW());
      pose = clonePose(pose);
      pose.head = lerpArr(pose.head, [pose.head[0] * 0.5 + G.pitch, G.yaw * 0.55, pose.head[2]], w);
      pose.neck = lerpArr(pose.neck, [pose.neck[0], G.yaw * 0.25, 0], w);
      if (G.u >= G.dur || M.act || M.overlay) M.gaze = null;
    }
    // v43：PC の作業中は、ときどき左手でホログラムの画面を動かす
    const P = M.props.pc;
    let reach = 0;
    if (M.gest) {
      if (!P.group.visible || M.act) { M.gest = null; P.grab = null; }
      else { const G = M.gest; reach = stepGesture(dt); pose = reachPose(pose, reach, G.hand); }
    }
    if (phase === 'work' && kind === 'pc' && P.group.visible && M.pcShow >= 1.2 && !M.act && !M.gest && !M.overlay && (AUTO_GESTURES || d.gesture)) {
      const gg = d.gestGap || GESTURE_GAP;
      if (M.gestNext < 0 || M.gestNext - t > gg[1]) M.gestNext = t + gg[0] + Math.random() * (gg[1] - gg[0]);
      if (t >= M.gestNext) {
        const types = Object.keys(GESTURES);
        startGesture(d.gesture && GESTURES[d.gesture] ? d.gesture : types[Math.floor(Math.random() * types.length)]);
        M.gestNext = t + gg[0] + Math.random() * (gg[1] - gg[0]);
      }
    }
    // v43：表情（完了は笑顔・長い集中のあとの伸びは穏やかな顔・目が合うと少し笑う）
    const A = M.act;
    let happy = smile, relaxed = 0;
    if (A && A.name === 'done') happy = Math.max(happy, PSY.doneHappy[A.opt.size || 'mid'] * envelope(A.u, A.dur || ACTIONS.done, 0.5, 0.9));
    if (A && A.name === 'stretch' && A.opt.calm) relaxed = 0.8 * envelope(A.u, ACTIONS.stretch, 0.8, 1.2);
    if (A && A.name === 'stretch' && !A.opt.calm) relaxed = 0.35 * envelope(A.u, ACTIONS.stretch, 0.8, 1.2);
    if (A && A.name === 'pet') happy = Math.max(happy, 0.45 * envelope(A.u, ACTIONS.pet, 1.0, 1.0));
    if (A && A.name === 'chin') relaxed = Math.max(relaxed, 0.4 * envelope(A.u, ACTIONS.chin, 1.2, 1.2));
    // v45：伸びとおはようの伸びは、目を閉じて笑う
    let closed = 0;
    if (A && (A.name === 'stretch' || A.name === 'wake')) {
      const e = envelope(A.u, ACTIONS[A.name], 0.9, 1.0);
      closed = e;
      happy = Math.max(happy, 0.5 * e);
      relaxed = 0;
    }
    // v46：あくび（目を閉じて口を開ける）・二度見（終わりにほっとした顔）
    let yawnMouth = 0;
    if (A && A.name === 'yawn') { const e = envelope(A.u, ACTIONS.yawn, 0.7, 0.8); closed = Math.max(closed, e * 0.9); yawnMouth = e; happy = 0; }
    if (A && A.name === 'doubletake') happy = Math.max(happy, 0.5 * smooth01((A.u - 1.6) / 0.4) * envelope(A.u, ACTIONS.doubletake, 0.2, 0.4));
    if (A && A.name === 'rubeyes') closed = Math.max(closed, envelope(A.u, ACTIONS.rubeyes, 0.5, 0.6));
    if (A && A.name === 'neckroll') { closed = Math.max(closed, 0.7 * envelope(A.u, ACTIONS.neckroll, 0.6, 0.6)); relaxed = Math.max(relaxed, 0.3); }
    // v47：ゾーンの一発の動きの顔
    let sad = 0;
    if (M.kind === 'cards' && M.phase === 'work') closed = Math.max(closed, 0.9 * M_CARDS.recall);   // v58：単語を思い出すときは目を閉じる
    if (A && A.name === 'breath') { closed = Math.max(closed, 0.55 * envelope(A.u, ACTIONS.breath, 0.8, 1.0)); relaxed = Math.max(relaxed, 0.3 * envelope(A.u, ACTIONS.breath, 0.8, 1.0)); }
    if (A && A.name === 'perk') happy = Math.max(happy, 0.5 * envelope(A.u, ACTIONS.perk, 0.3, 0.8));
    if (A && A.name === 'sigh') { sad = 0.35 * envelope(A.u, ACTIONS.sigh, 0.4, 0.9); closed = Math.max(closed, 0.3 * sad); }
    M.expr.sad = (M.expr.sad || 0) + (sad - (M.expr.sad || 0)) * Math.min(1, dt * 6);
    M.expr.yawn = yawnMouth;
    M.expr.closed = (M.expr.closed || 0) + (closed - (M.expr.closed || 0)) * Math.min(1, dt * 6);
    M.expr.happy += (happy - M.expr.happy) * Math.min(1, dt * 6);
    M.expr.relaxed += (relaxed - M.expr.relaxed) * Math.min(1, dt * 6);
    setTargets(pose);
    applyTargets(dt);
    eyeTick(t, dt, ctx, phase, kind, life);   // v47：目（黒目）の向き

    // 道具を出す・しまう
    const startBusy = M.act && M.act.name === 'start';
    const doneBusy = M.act && M.act.name === 'done';
    const wantPc = phase === 'work' && !life && kind === 'pc' && !startBusy && !doneBusy;
    if (wantPc) {
      if (!P.group.visible) { P.group.visible = true; M.pcShow = 0; }
      M.pcShow = Math.min(1.2, M.pcShow + dt);
      const c = smooth01(M.pcShow / 0.45);
      const s = smooth01((M.pcShow - 0.35) / 0.6);
      P.circle.scale.setScalar(Math.max(0.001, c));
      P.circle.rotation.z = t * 0.25;
      P.circle.material.opacity = 0.55 + Math.sin(t * 1.8) * 0.15;
      P.screenY = LAYOUT.deskTop + 0.08 + 0.2 * s;
      P.n = screenCount(d);
      layoutHolo(dt, s);
      P.keyboard.scale.set(Math.max(0.001, s), Math.max(0.001, s), 1);
      // 打っているときだけ手に合わせる（エラーで頭をかく・ちらっと見る・画面を動かすときは、その場に残す）
      if (!M.act && !M.gest) { fitTypingHands(dt); placeKeyboard(dt, M.pcShow < 0.6); }
      drawScreen(t);
    } else if (P.group.visible) {
      hidePc(true);
    }
    M.props.study.visible = atDesk && !life && !(phase === 'work' && kind === 'write');   // v54：休憩中も机に残す（手前の空きを埋める）
    const wantWrite = phase === 'work' && !life && kind === 'write' && !startBusy && !doneBusy && !(M.act && M.act.name === 'chin');
    // v46：生活の道具（カップ・布）
    M.props.mug.visible = life === 'tea' && !startBusy && !doneBusy;
    if (life !== 'tea') M_TEA.s = 0;   // v52：お茶でないときは「飲んでいる」を残さない
    // v50：お茶が終わったら、カップを机に残す（CUP_LEFT.min 分。机にいるときだけ見える）
    if (M.lastLife === 'tea' && life !== 'tea') M.cupUntil = t + CUP_LEFT.min * 60;
    M.lastLife = life;
    M.props.cupLeft.visible = !M.props.mug.visible && atDesk && M.cupUntil != null && t < M.cupUntil;
    // v47：カップは両手の手のひらのあいだに、まっすぐ立てる（飲むときだけ口の方へ傾ける）。手の骨には付けない
    if (M.props.mug.visible) placeMug();
    // v54：湯気
    const hot = M.props.mug.visible ? M.props.mug : M.props.cupLeft.visible && M.cupUntil - t > (CUP_LEFT.min - 4) * 60 ? M.props.cupLeft : null;
    M.steam.forEach((s) => {
      s.visible = Boolean(hot);
      if (!hot) return;
      const u = (t / 3.6 + s.userData.ph) % 1;
      s.position.set(hot.position.x + Math.sin(t * 0.7 + s.userData.ph * 9) * 0.006 * u, hot.position.y + 0.045 + u * 0.09, hot.position.z);
      s.scale.set(0.025 + u * 0.025, 0.04 + u * 0.04, 1);
      s.material.opacity = 0.22 * Math.sin(u * Math.PI);
    });
    M.props.cloth.visible = life === 'fold' && !startBusy && !doneBusy;
    M.props.towel.visible = life === 'relax' && atDesk && !startBusy && !doneBusy;   // v58：入浴のときだけ首にタオル
    // v58：学習の種類ごとの小物
    const st = M.study;
    M.props.gradBook.visible = st === 'grad' && !doneBusy;
    {
      const lf = M.props.gradBook.userData.leaf, pu = M.act && M.act.name === 'pageturn' ? M.act.u : -1;
      lf.visible = M.props.gradBook.visible && pu >= 0.8 && pu < 2.3;
      if (lf.visible) lf.rotation.z = M.props.gradBook.userData.side * Math.PI * minJerk(Math.min(1, (pu - 0.8) / 1.4));
    }
    M.props.lecture.visible = st === 'class' && !startBusy && !doneBusy;
    if (M.props.lecture.visible) M.drawLecture(M.progress);
    M.props.papers.visible = st === 'assignment' && !doneBusy;
    M.props.papersHeld.visible = M.props.papers.visible && Boolean(M.act && M.act.name === 'papers') && M_PAPERS.held;
    M.props.ledger.visible = st === 'job';
    M.props.cards.visible = phase === 'work' && !life && kind === 'cards' && !startBusy && !doneBusy;
    if (M.props.cards.visible) { const f = M_CARDS.flip, k = f > 0.8 ? minJerk((f - 0.8) / 0.2) : 0; M.props.cards.userData.leaf.rotation.z = -Math.PI * k; M.props.cards.userData.leaf.visible = k > 0.02 && k < 0.98; }
    if (M.props.cloth.visible) { const c = (t % FOLD.cycle) / FOLD.cycle, f = Math.sin(c * Math.PI); M.props.cloth.scale.set(1 - 0.45 * f, 1, 1); M.props.cloth.position.y = LAYOUT.deskTop + 0.006 + FOLD.lift * f * 0.7; }   // v50：手と一緒に少し持ち上がる
    M.props.write.group.visible = wantWrite;
    // v45：ペン回しのあいだは、空き時間でもペンを持って指の上で回す
    const spin = M.act && M.act.name === 'penspin' && phase === 'free';
    const Q = M.props.write.quill;
    const showQuill = wantWrite || spin;
    M.props.write.quill.visible = showQuill;
    // v45.3：取り込んだ羽根ペン（.glb）が、隠しているはずの PC の作業中も手に見えていた（本人「羽ペン持ちながら作業しているのはだめ」）。
    // 隠すだけでは消えなかった（外すと消える）ので、使わないあいだは手から外しておき、書く・ペン回しのときだけ付ける
    const QH = Q.userData.glbHolder;
    if (QH) {
      if (showQuill && QH.parent !== Q) Q.add(QH);
      else if (!showQuill && QH.parent === Q) Q.remove(QH);
    }
    if (spin) {
      if (!Q.userData.baseRot) { Q.userData.baseRot = Q.rotation.clone(); Q.userData.basePos = Q.position.clone(); }
      // v56：前は書く持ち方のまま羽根ペンの Z 軸（親指の向き）で回していて、手のひらを突き抜けて縦に回っていた。
      //   いまは手の甲の面（持つ手の骨の Y 軸のまわり）で、親指の先を中心に回す。止まったときは指をまたぐ向き（骨の Z 方向から rest だけ指先へ）
      const u = M.act.u, live = u > 0.8 && u < ACTIONS.penspin - 0.8;
      const s = Q.userData.hand === 'rightHand' ? 1 : -1;   // 左手は指が +X
      const c = live ? (u - 0.8) % PENSPIN.cycle : 0;
      const ang = smooth01(Math.min(1, c / PENSPIN.turn)) * Math.PI * 2 * s;
      const qBase = new T.Quaternion().setFromAxisAngle(tmpV.set(1, 0, 0), Math.PI / 2);   // ペンの軸（+Y）を骨の +Z へ
      const qRest = new T.Quaternion().setFromAxisAngle(tmpV.set(0, 1, 0), -PENSPIN.rest * s);
      const qSpin = new T.Quaternion().setFromAxisAngle(tmpV.set(0, 1, 0), ang);
      Q.quaternion.copy(qSpin.multiply(qRest).multiply(qBase));
      Q.position.set(-PENSPIN.pivot[0] * s, PENSPIN.pivot[1], PENSPIN.pivot[2]).sub(tmpV.set(0, PENSPIN.mid, 0).applyQuaternion(Q.quaternion));
    } else if (Q.userData.baseRot) {
      Q.rotation.copy(Q.userData.baseRot);
      Q.position.copy(Q.userData.basePos);
      Q.userData.baseRot = null;
      Q.userData.basePos = null;
    }
    if (wantWrite) drawInk(M.progress);   // v43：進むほど羊皮紙の行が増える

    // v37：本（ベッドで読む。おやすみで閉じて、手から消える）
    const B = M.props.book;
    const wantOpen = phase === 'bedtime';
    M.bookOpen += ((wantOpen ? 1 : 0) - M.bookOpen) * Math.min(1, dt * 2.2);
    if (wantOpen && !B.group.visible) M.bookOpen = Math.max(M.bookOpen, 0.02);
    B.group.visible = wantOpen || M.bookOpen > 0.05;
    // v44：背表紙（Z）を軸に閉じる（v37 までは Y 軸で回していて、閉じずに横へ開いていた）。
    //   開いたときも平らにせず、少し閉じた V 字（片側 BOOK_V）。閉じると両側が立って重なる
    const ang = BOOK_V + (1 - M.bookOpen) * (Math.PI / 2 - BOOK_V);
    B.left.rotation.set(0, 0, ang);
    B.right.rotation.set(0, 0, -ang);
    // v51：読んでいるあいだは、両手のひらのまん中に本を置き、左右のふちを手のひらへ（本の横 X は右の手のひら→左の手のひら）
    const held = B.group.visible && wantOpen && B.group.parent && ctx && ctx.camPos && M.rig ? bookGrip() : null;
    if (held) {
      const hp = M.rig.bone('head').getWorldPosition(new T.Vector3());
      const toHead = hp.sub(held.c).normalize();
      const toCam = ctx.camPos.clone().sub(held.c).normalize();
      const n = toHead.multiplyScalar(1 - BOOK_TO_CAM).add(toCam.multiplyScalar(BOOK_TO_CAM));
      n.addScaledVector(held.x, -n.dot(held.x)).normalize();
      const z = new T.Vector3().crossVectors(held.x, n);
      const qw = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(held.x, n, z));
      B.group.parent.updateWorldMatrix(true, false);
      B.group.quaternion.copy(B.group.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(qw));
      B.group.position.copy(B.group.parent.worldToLocal(held.c.clone().addScaledVector(z, BOOK_HOLD.lift)));
    } else if (B.group.userData.home) B.group.position.copy(B.group.userData.home);
    // v44：ページ（+Y）を、キャラの顔といつものカメラのあいだへ向ける。背表紙は体の上下にそろえる
    if (!held && B.group.visible && B.group.parent && ctx && ctx.camPos && M.rig) {
      const head = M.rig.bone('head'), hips = M.rig.bone('hips');
      if (head && hips) {
      B.group.parent.updateWorldMatrix(true, false);
      const bp = B.group.getWorldPosition(new T.Vector3());
      const hp = head.getWorldPosition(new T.Vector3());
      const toHead = hp.clone().sub(bp).normalize();
      const toCam = ctx.camPos.clone().sub(bp).normalize();
      const n = toHead.multiplyScalar(1 - BOOK_TO_CAM).add(toCam.multiplyScalar(BOOK_TO_CAM)).normalize();
      const up = hp.clone().sub(hips.getWorldPosition(new T.Vector3())).normalize();
      const z = up.sub(n.clone().multiplyScalar(up.dot(n)));
      if (z.lengthSq() > 1e-6) {
        z.normalize();
        const x = new T.Vector3().crossVectors(n, z);
        const qw = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, z));
        B.group.quaternion.copy(B.group.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(qw));
      }
      }
    }

    // 光の粒
    const Pa = M.particles;
    if (Pa.pts.visible) {
      const age = t - Pa.t0;
      const pos = Pa.pts.geometry.attributes.position.array;
      for (let i = 0; i < Pa.N * 3; i++) pos[i] += Pa.vel[i] * dt;
      Pa.pts.geometry.attributes.position.needsUpdate = true;
      Pa.pts.material.opacity = Math.max(0, 1 - age / 1.3);
      if (age > 1.3) Pa.pts.visible = false;
    }
    // 星（手首から上がって消える）
    M.starList = M.starList.filter((s) => {
      const age = t - s.userData.t0;
      s.position.set(s.userData.from.x + Math.sin(age * 3) * 0.02, s.userData.from.y + age * 0.32, s.userData.from.z);
      s.scale.setScalar(0.03 + Math.sin(Math.min(1, age) * Math.PI) * 0.02);
      s.material.opacity = Math.max(0, 1 - Math.max(0, age - 0.8) / 1.0);
      s.material.rotation = age * 1.5;
      if (age > 1.8) { scene.remove(s); s.material.dispose(); return false; }
      return true;
    });
    // 腕の計器時計の針（ゆっくり回る）
    M.props.watch.needle.rotation.y = -t * 0.8;
  }

  // パズル：右手がいま動かしているかけら
  function puzzleAim(u) {
    const Z = M.puzzle;
    const idx = Math.min(5, Math.max(0, Math.floor((u - 2.5) / 1.4)));
    const s = Z.shards[idx];
    if (!s || !Z.group.visible || !M.rig) return {};
    const sh = bonePos(LEFT_HANDED ? 'leftUpperArm' : 'rightUpperArm', new T.Vector3());
    const p = s.getWorldPosition(new T.Vector3());
    if (!sh) return {};
    const dir = toLocal(p).sub(toLocal(sh)).normalize();
    return { puzzleAim: [dir.x, dir.y, dir.z], puzzleYaw: Math.atan2(dir.x, dir.z) };
  }

  // できごとの中で起きること（光の輪・星・パズル）
  function actionEffects(a, ctx) {
    const R = M.ring;
    if (a.name === 'start') {
      const watchPos = M.props.watch.group.getWorldPosition(new T.Vector3());
      M.props.watch.face.material.color.setHex(a.u > 0.5 && a.u < 1.5 ? 0x3aa8c8 : 0x18223a);
      if (a.u >= 1.0 && a.u < 1.5) {
        R.mesh.visible = true;
        R.mesh.position.copy(watchPos).add(tmpV.set(0, 0.04, 0));
        R.mesh.scale.setScalar(smooth01((a.u - 1.0) / 0.3) * 1.2 + 0.01);
        R.mesh.quaternion.copy(ctx.camQuat);
        R.from.copy(R.mesh.position);
      } else if (a.u >= 1.5 && a.u < 2.2) {
        const f = smooth01((a.u - 1.5) / 0.7);
        R.to.copy(ctx.timerPos).add(tmpV.set(0, 0.06, 0));
        const mid = R.from.clone().lerp(R.to, 0.5).add(tmpV.set(0, 0.12, 0));
        // 弧を描いて飛ぶ
        const p1 = R.from.clone().lerp(mid, f), p2 = mid.clone().lerp(R.to, f);
        R.mesh.position.copy(p1.lerp(p2, f));
        R.mesh.scale.setScalar(1.2 - f * 0.6);
        R.mesh.rotation.x += 0.2;
      } else if (a.u >= 2.2 && !a.fired.flash) {
        a.fired.flash = true;
        R.mesh.visible = false;
        M.timerFlash = 1;
        M.timerReady = true;
      }
    }
    if (a.name === 'done' && a.u > 0.9 && !a.fired.star) {
      a.fired.star = true;
      // 星は計器の腕時計の手首から
      const p = M.props.watch.group.getWorldPosition(new T.Vector3());
      spawnStar(p.add(tmpV.set(0, 0.05, 0)));
    }
    if (a.name === 'puzzle') {
      const Z = M.puzzle;
      Z.group.visible = a.u > 0.6 && a.u < ACTIONS.puzzle - 0.4;
      const show = smooth01((a.u - 0.6) / 0.8) * (1 - smooth01((a.u - (ACTIONS.puzzle - 1.6)) / 1.2));
      Z.shards.forEach((s, i) => {
        // i 番目のかけらは 2.5+1.4i 秒から指で動かされて、決まった場所へ
        const f = smooth01((a.u - (2.5 + i * 1.4)) / 1.1);
        const bob = Math.sin(M.t * 1.3 + i) * 0.006 * (1 - f);
        s.position.copy(s.userData.scatter).lerp(s.userData.slot, f);
        s.position.y += bob;
        s.rotation.set(M.t * 0.4 + i, M.t * 0.3 + i * 2, 0);
        if (f >= 1) s.rotation.copy(s.userData.slotRot);
        s.material.opacity = 0.85 * show;
      });
      // そろうと光る
      const done = smooth01((a.u - 11.4) / 0.6) * (1 - smooth01((a.u - 14.2) / 1.2));
      Z.shards.forEach((s) => { s.material.emissiveIntensity = 0.15 + done * 1.6; });
      Z.glow.intensity = done * 1.2;
      Z.group.rotation.y = done > 0 ? M.t * 0.8 : 0;
    }
  }

  function setRig(rig) {
    if (M.rig && M.rig.root && !M.rig.isVrm) { /* 仮のキャラは room3d.js が出し入れする */ }
    M.rig = rig;
    Object.keys(targets).forEach((k) => delete targets[k]);
    // 計器時計は利き手でない方の手首（左利きなら右）、羽根ペンは利き手（左利きなら左）の骨に付ける。
    // 左手の骨は +X が指先、右手の骨は −X が指先なので、置く場所の x は手で逆になる（s）
    const watchSide = LEFT_HANDED ? 'right' : 'left';
    const penSide = LEFT_HANDED ? 'left' : 'right';
    const wb = rig.bone(watchSide + 'Hand');
    const pb = rig.bone(penSide + 'Hand');
    // v44：ピアス（左耳。頭の骨から見た耳たぶのおおよその位置。キャラの左が +X）
    const hb = rig.bone('head');
    if (hb && M.earring) {
      hb.add(M.earring);
      M.earring.position.set(EAR[0], EAR[1], EAR[2]);
    }
    // v58：手に持つ資料・単語カードは書かない手の骨へ（左手の骨は +X、右手の骨は −X が指先）
    {
      const ns = LEFT_HANDED ? 'right' : 'left', nb = rig.bone(ns + 'Hand'), f = ns === 'left' ? 1 : -1;
      if (nb) {
        nb.add(M.props.papersHeld); M.props.papersHeld.position.set(f * 0.09, -0.02, 0.03);
        nb.add(M.props.cards); M.props.cards.position.set(f * CARDS.bone[0], CARDS.bone[1], CARDS.bone[2]); M.props.cards.rotation.set(0, 0, 0);
      }
    }
    if (M.props.ledger.parent !== M.props.write.group) M.props.write.group.add(M.props.ledger);
    // v58：タオルは胸の骨へ（upperChest がなければ chest）
    const tb = rig.bone(TOWEL.bone) || rig.bone('chest');
    if (tb) { tb.add(M.props.towel); M.props.towel.position.set(TOWEL.at[0], TOWEL.at[1], TOWEL.at[2]); }
    if (wb) {
      const s = watchSide === 'left' ? 1 : -1;
      wb.add(M.props.watch.group);
      M.props.watch.group.position.set(-0.025 * s, 0.028, 0);
      M.props.watch.group.rotation.set(0, 0, 0);
      M.props.watch.group.userData.hand = watchSide + 'Hand';
    }
    if (pb) {
      const s = penSide === 'right' ? 1 : -1;
      pb.add(M.props.write.quill);
      // ペン先は手の先の下・少し前、上の羽根は腕の方へ
      M.props.write.quill.position.set(-0.07 * s, -0.02, 0.025);
      M.props.write.quill.rotation.set(0.5, 0, -0.9 * s);
      M.props.write.quill.userData.hand = penSide + 'Hand';
      // v37：本も利き手で持つ（手のひらの前。ページがキャラの顔の方を向く）
      pb.add(M.props.book.group);
      M.props.book.group.position.set(-0.08 * s, 0.03, 0.06);
      M.props.book.group.userData.home = M.props.book.group.position.clone();   // v51：読み終えて閉じるときは、この持ち方に戻す
      M.props.book.group.rotation.set(0, 0, Math.PI / 2 * s);
      M.props.book.group.userData.hand = penSide + 'Hand';
      // v46：カップも利き手で持つ（手のひらの前、立てて）
      pb.add(M.props.mug);
      M.props.mug.position.set(-0.055 * s, -0.075, 0);
      M.props.mug.rotation.set(Math.PI / 2, 0, 0);
      M.props.mug.scale.setScalar(MUG_HOLD.scale);
    }
  }

  // v36：確認用。腕時計と羽根ペンがどちらの手の骨に付いているか・ペンの手の位置（キャラの左が +X）
  function handInfo() {
    const parentName = (o) => (o && o.parent ? o.parent.name || o.parent.userData.bone || '' : '');
    const w = M.props.watch && M.props.watch.group;
    const q = M.props.write && M.props.write.quill;
    const wp = (o) => (o ? o.getWorldPosition(new T.Vector3()) : null);
    const lh = wp(M.rig && M.rig.bone('leftHand'));
    const rh = wp(M.rig && M.rig.bone('rightHand'));
    const qp = wp(q);
    const near = (p) => (p && lh && rh ? (p.distanceTo(lh) < p.distanceTo(rh) ? 'left' : 'right') : null);
    // v56：ペン回しを確かめる用（羽根ペンの軸の向き・持つ手の甲の向き。どちらもワールド）
    const dirOf = (o, x, y, z) => (o ? new T.Vector3(x, y, z).transformDirection(o.matrixWorld).toArray().map((v) => +v.toFixed(3)) : null);
    const ph = q ? q.parent : null;
    return { left: LEFT_HANDED, watch: w ? (w.userData.hand || parentName(w)) : null, quill: q ? (q.userData.hand || parentName(q)) : null, quillNear: near(qp), watchNear: near(wp(w)), quillAxis: q && q.visible ? dirOf(q, 0, 1, 0) : null, quillMid: q && q.visible ? q.localToWorld(new T.Vector3(0, 0.05, 0)).toArray().map((v) => +v.toFixed(3)) : null, handUp: ph ? dirOf(ph, 0, 1, 0) : null };
  }
  // ---------- v44：段階5の Blender の形（.glb）を仮の小物と入れ替える（room3d.js の applyModels から） ----------
  // scene が null なら仮の形に戻す。入れ替えられたら true
  const swapped = {};
  function soloMat(o) {
    const m = o && (o.isMesh ? o : o.getObjectByProperty('isMesh', true));
    if (!m) return null;
    // 光らせたり透かしたりする部品は、材質を形ごとに別にする（輪郭線の材質は外す）
    m.material = (Array.isArray(m.material) ? m.material[0] : m.material).clone();
    return m;
  }
  function hideKids(g, keep) {
    g.children.forEach((c) => { if (!c.userData.glb && !c.isLight && (keep || []).indexOf(c) < 0) { c.userData.wasVisible = c.visible; c.visible = false; } });
  }
  function showKids(g) {
    g.children.slice().forEach((c) => { if (c.userData.glb) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } });
    g.children.forEach((c) => { if (c.userData.wasVisible !== undefined) { c.visible = c.userData.wasVisible; delete c.userData.wasVisible; } });
  }
  function holderOf(scene) {
    const h = new T.Group();
    h.userData.glb = true;
    h.add(scene);
    return h;
  }
  function setModel(name, scene) {
    const P = M.props;
    if (swapped[name]) { swapped[name](); delete swapped[name]; }
    if (!scene) return true;
    scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    if (name === 'inkwell') {
      hideKids(P.write.well);
      P.write.well.add(holderOf(scene));
      swapped[name] = () => showKids(P.write.well);
    } else if (name === 'quill') {
      hideKids(P.write.quill);
      const qh = holderOf(scene);
      P.write.quill.add(qh);
      P.write.quill.userData.glbHolder = qh;   // v45.3：使わないあいだは手から外す（update）
      swapped[name] = () => { if (qh.parent) qh.parent.remove(qh); P.write.quill.userData.glbHolder = null; showKids(P.write.quill); };
    } else if (name === 'parchment') {
      // 紙の板は横に寝かせてある（rotation.x = -π/2）。.glb は上が +Y なので、紙の中で起こし直す。文字は巻いた紙の上に浮かせる
      const h = holderOf(scene);
      h.rotation.x = Math.PI / 2;
      P.write.paper.add(h);
      P.write.paper.material.visible = false;
      P.write.ink.position.z = 0.006;
      swapped[name] = () => { showKids(P.write.paper); P.write.paper.material.visible = true; P.write.ink.position.z = 0.001; };
    } else if (name === 'watch') {
      const w = P.watch;
      const was = { face: w.face, needle: w.needle };
      hideKids(w.group);
      w.group.add(holderOf(scene));
      const face = soloMat(scene.getObjectByName('watch_face'));
      const needle = scene.getObjectByName('watch_needle');
      if (face) w.face = face;
      if (needle) w.needle = needle;
      swapped[name] = () => { showKids(w.group); w.face = was.face; w.needle = was.needle; };
    } else if (name === 'puzzle') {
      // かけら6つの形と材質を入れ替える。組み上がりの場所は .glb の並び（真ん中を原点に）、向きはそのまま
      const Z = M.puzzle;
      const was = Z.shards.map((s) => ({ g: s.geometry, m: s.material, slot: s.userData.slot, rot: s.userData.slotRot }));
      const c = new T.Vector3(0, 0.07, 0);
      let n = 0;
      Z.shards.forEach((s, i) => {
        const o = scene.getObjectByName('puzzle_shard_' + i);
        const m = soloMat(o);
        if (!m) return;
        n++;
        s.geometry = m.geometry;
        s.material = m.material;
        s.material.transparent = true;
        if (s.material.emissive) s.material.emissive.setHex(COLORS.cyan);   // そろうと水色に光る
        s.userData.slot = o.position.clone().sub(c);
        s.userData.slotRot = new T.Euler(0, 0, 0);
      });
      if (!n) return false;
      swapped[name] = () => Z.shards.forEach((s, i) => {
        s.geometry.dispose();
        s.geometry = was[i].g; s.material = was[i].m; s.userData.slot = was[i].slot; s.userData.slotRot = was[i].rot;
      });
    } else if (name === 'earring') {
      const h = holderOf(scene);
      M.earring = h;
      const hb = M.rig && M.rig.bone('head');
      if (hb) { hb.add(h); h.position.set(EAR[0], EAR[1], EAR[2]); }
      swapped[name] = () => { if (h.parent) h.parent.remove(h); M.earring = null; };
    } else return false;
    return true;
  }

  return {
    setRig: setRig,
    setModel: setModel,
    // v46：気持ち（{a,p,c,f,speed}）・喋る前の息つぎ
    setMood: (m) => { if (m) Object.assign(M.mood, m); },
    // v47：目の向き（ワールドの点か null）と、大きく目を動かした回数（まばたきを合わせる）
    eyeTarget: () => M.eyeW || null,
    eyeShifts: () => eye.shifts,
    breathe: () => { M.breathKick = 1; },
    mood: () => Object.assign({}, M.mood),
    gaze: () => (M.gaze ? M.gaze.name : null),
    _M: M,
    update: update,
    play: play,
    tap: () => play('glance'),
    timerFlash: () => { const v = M.timerFlash; M.timerFlash = Math.max(0, M.timerFlash - 0.05); return v; },
    timerReady: () => M.timerReady,
    // v43：表情の重み（room3d.js が .vrm の happy・relaxed に入れる）
    expression: () => M.expr,
    // v44：読んでいる本（目線を向ける先。読んでいないときは null）
    book: () => (M.props.book.group.visible && M.bookOpen > 0.5 ? M.props.book.group : null),
    // v43：いま何をしているか（作業の小さな音を鳴らす room3d.js の workSounds 用。軽い）
    breathRate: () => M.bpm || 15,   // v51：キャラの息（回/分）
    activity: () => ({ phase: M.phase, kind: M.kind, pc: M.props.pc.group.visible, act: M.act ? M.act.name : null, gest: M.gest ? M.gest.type : null, sip: M_TEA.s, mug: M.props.mug.visible, lean: (M.relaxW || 0) > 0.5 }),
    // v47 段階D：机に置いたり持ったりする小物（接地の影を付ける。k は影の濃さ）
    groundProps: () => [
      { o: M.props.mug, k: 0.6 }, { o: M.props.cupLeft, k: 0.6 }, { o: M.props.book.group, k: 0.6 }, { o: M.props.write.well, k: 0.75 },
      { o: M.props.write.paper, k: 0.22 }, { o: M.props.cloth, k: 0.2 },
      { o: M.props.study.userData.note, k: 0.55 }, { o: M.props.study.userData.book, k: 0.7 }
    ],
    // v43：左手（ドラゴンがのぞき込む先）
    handPos: (out) => bonePos(LEFT_HANDED ? 'leftHand' : 'rightHand', out),
    // v36：画面の上の札（同時に動いているブロック）で隠してはいけない道具（見えているものだけ）
    // v43：横の画面も（名前で見分ける）
    avoidObjects: () => [M.props.pc.keyboard].concat(M.props.pc.screens).filter((o) => o && M.props.pc.group.visible && o.visible && o.scale.x > 0.01),
    _slots: SLOTS,
    state: () => ({ act: M.act ? M.act.name : null, u: M.act ? +M.act.u.toFixed(2) : 0, overlay: M.overlay ? M.overlay.name : null, kind: M.kind, phase: M.phase, pc: M.props.pc.group.visible, write: M.props.write.group.visible, puzzle: M.puzzle.group.visible, ring: M.ring.mesh.visible, stars: M.starList.length, particles: M.particles.pts.visible, kb: kbInfo(), lift: +(M.typeLift || 0).toFixed(3), hands: handInfo(), book: { visible: M.props.book.group.visible, open: +M.bookOpen.toFixed(2), hand: M.props.book.group.userData.hand || null, grip: (() => { const g = bookGrip(); return g ? +g.w.toFixed(3) : null; })() }, overlayLook: M.overlay ? M.overlay.look || null : null, gest: M.gest ? M.gest.type : null, holo: { n: M.props.pc.n, order: M.props.pc.order.slice(), visible: M.props.pc.screens.filter((o) => o.visible).length }, progress: M.progress == null ? null : +M.progress.toFixed(3), workRun: +M.workRun.toFixed(1), expr: { happy: +M.expr.happy.toFixed(2), relaxed: +M.expr.relaxed.toFixed(2) }, life: M.life || null, mug: M.props.mug.visible, cloth: M.props.cloth.visible, towel: M.props.towel.visible, wipe: +M_BATH.wipe.toFixed(2), study: M.study || null, look: Boolean(M.look && M.look.on), cards: M.props.cards.visible, recall: +M_CARDS.recall.toFixed(2) })
  };
}
