// room3d.js — 集中ガード v33（v36：キャラのタップを fgroom-tap で知らせる・吹き出し用の頭の位置 headScreen。v37：同時に動いている作業ごとのタイマー装置（timerTargets）・ベッドの場面・机とベッドの間のカメラの移動・ドラゴン（仮）・着替えの .vrm・窓の絵）：私室の机とベッドの場面（段階1 土台・段階2 の動きは motion3d.js・段階3 夜と朝）
// three.js と three-vrm で机の場面を描く。仕様は「ソシャゲ風画面 仕様書」第9版の「段階1 土台」。
// - カメラは決まった構図（動かさない）。キャラは腰から上が画面の真ん中で、画面の左の方を向いて作業する。
// - キャラは IndexedDB に取り込んだ .vrm。なければ仮の形（丸と円柱のマネキン）。
// - 机・窓・壁掛け時計・椅子・小物は簡単な仮の形（段階5で Blender の .glb に差し替える）。
// - 1秒30コマまで。画面が隠れている・ホーム以外を見ているときは描かない。
// - 素材（.vrm）は端末の IndexedDB にだけ置く。リポジトリ・GitHub Pages には置かない。
// app.js から <script type="module"> で読む。three.js は start() したときだけ読む（v34：vendor/ に同梱。index.html の importmap）。

const BUILD = 'v60';

// ---------- 仮の値（色・位置・大きさ。本番の形・本人の好みが決まったらここを直す） ----------
const COLORS = {
  wall: 0xdcc9a8,        // v54：明るいクリームの壁（前は焦げ茶 0x3a322e。光を足しても黒いままだった）。時間帯の暗さは LIGHT45 の wall・wallE
  wallTrim: 0x2a221e,
  wood: 0x6b4a32,        // 机
  woodDark: 0x4a3222,
  leather: 0x4b2d22,     // 椅子の背
  brass: 0xb8893e,       // 真鍮
  brassDark: 0x7a5a26,
  cyan: 0x5fe3ff,        // SF（ホログラム）
  purple: 0x9a6bff,      // 魔法（模様がかすかに光る程度）
  lampWarm: 0xffa04a,    // 部屋の灯り（暖かいオレンジ）
  coat: 0x1c1d22,        // 黒いコート
  inner: 0xe9e6df,       // 白いインナー
  skin: 0xc4926c,        // 日焼けした肌
  hair: 0x141416,
  hairTip: 0x7fcfb9,     // ミント（控えめ：毛先だけ）
  eye: 0x2f6fd6,
  cushion: 0x5a2f36,     // ドラゴンのクッション（深い赤）
  cushionRim: 0x3e2026,
  lens: 0x1d2a2e
};

// 構図（メートル。机の天板の高さ 0.74 を基準にした仮の値）
// v32 直し：参考画像の構図に合わせた。カメラはキャラ本人から見て左前（体の向きから CAM.offsetDeg ずれた所）、
// 目線より少し上から少し見下ろす。キャラは画面の左を向き、すぐ右後ろに大きな椅子の背、後ろに大きな窓。
// 縦画面と横画面でカメラの位置は同じ。変えるのは画角と見る高さだけ（縦は横の構図を縦に切り取った形）。
const CAM = {
  offsetDeg: 52,          // キャラの体の向きから、カメラがキャラの左へずれる角度（45〜60°）
  dist: 1.95,             // キャラ（腰の真上）からカメラまでの水平の距離
  aboveEye: 0.1,          // カメラの高さ＝キャラの目の高さ＋これ（目線より少し上から少し見下ろす）
  aboveEyePortrait: 0.6,  // v43：縦画面はもっと上から見下ろす（机の手前の端が画面の一番下に来る。タイマー装置が机からはみ出さない）
  fovLandscape: 26,       // 横画面の上下の視野角（望遠寄り）
  portraitWidth: 1.3,     // v44：1.3（v43 は 0.84）。少し引いて、窓と壁掛け時計、机の手前のドラゴンまで入れる    // 縦画面で、キャラの位置で横に見える幅
  // 目と頭のてっぺんの高さは、キャラ（仮の形・取り込んだ .vrm）から測る（R.fit）
  headTopFrac: 0.15,      // 頭のてっぺんを画面の上端から何割下に置くか（横画面）
  headTopFracPortrait: 0.3,   // v44：縦画面（上に窓と時計が入るぶん、頭を下げる）
  lookXLandscape: -0.04,   // 見る点の横のずれ（プラスでキャラが少し左寄りになる）
  lookXPortrait: 0.06,
  // 角度はそのまま、カメラと見る点を画面の左へ平行移動（机と小物をもっと入れる。キャラは中央より右寄り）
  shiftLandscape: 0,
  shiftPortrait: -0.05   // v44：-0.05（v43 は -0.13）
};

// v45：机の場面の構図は参考の絵（Chill with You）と同じ。部屋を斜め（窓の壁から 41.6°）から撮る。
// 値は参考の夕方の絵に、窓の縦の桟・窓の下の端・机のふち・頭と首の位置を重ねて合わせたもの（本人 OK の「斜め9」）。
// キャラと椅子とカメラを部屋の中で回して置く（部屋・窓・ベッドはそのまま）。机は窓に沿った長い板と、手前へのびる細い板のL字
const VIEW45 = {
  roomDeg: 41.58,                       // 窓の壁に対してカメラが斜めに見る角度
  cam: { pos: [-0.719, 1.028, 0.35], look: [0.598, 0.947, -1.153], fov: 41.03 },   // 16:9 のときの上下の画角
  headTop: 1.283,                       // この値を決めたときのキャラの頭のてっぺん（ほかの .vrm は差のぶんだけカメラを上下）
  // v47：これより細い画面は、横の見える幅をこの比の画面と同じにする（上下を広げる）。iPhone の横画面（2556×1179 など）≒ 19.5:9。
  // cam.fov はこの比の画面での上下の画角（v45〜v46 の iPhone の見え方と同じ）
  phoneAspect: 19.5 / 9
};

const LAYOUT = {
  deskTop: 0.74,
  seatHip: 0.56,                 // 座ったときの腰の高さ
  charPos: [0, 0, -0.423],       // キャラの位置（腰の真下）。v45：壁から 1.13m（v44 まで 1.55m）
  charYaw: -(CAM.offsetDeg + VIEW45.roomDeg) * Math.PI / 180,   // キャラの向き。v45：手前へのびる細い机（ワールドの -X）に向かう
  wallZ: -1.55,                  // キャラの後ろの壁（カメラと向かい合う）
  window: { x: 1.445, y: 2.0785, w: 3.12, h: 2.383 },   // v45：床から高い縦長の窓（縦の桟4本。下の端は机の少し上）
  // v45：L字の机（ワールドの座標。[x0, x1, z0, z1]）。窓に沿った長い板と、キャラの前へのびる細い板。ベッド（x 1.8〜）の手前で切る
  // 2026-12-20 本人：窓側の板の左に伸びた分は切ってL字に（長い板の左端＝細い板の外側。T字だったときは -1.8）
  ldesk: { long: [-0.801, 1.7, -1.55, -0.734], narrow: [-0.801, -0.351, -0.734, 1.077] },
  // 以下は机の上の物。キャラから見た位置 [左(+)/右(-), 0, 前(+)/後ろ(-)]
  desk: { x: 0.63, z: 0.54, w: 1.8, d: 0.45 },   // v45：キャラの前の細い机（タイマー装置をこの上に収める）
  timer: [0.5, 0, 0.22],         // ホログラムのタイマー装置・横画面（机の手前右の角。キャラの体に重ならない所）
  timerPortrait: [0.3, 0, 0.62], // 縦画面（手元の手前。右端のボタンに隠れない所）
  // v37：同時に動いている作業の数だけ並べるタイマー装置の台の場所（画面の幅・高さの割合。[台数][何台目]）と大きさ
  timerSpots: {
    portrait: { oneScale: 0.85, multiScale: 0.72, threeScale: 0.64, 1: [[0.7, 0.92]], 2: [[0.21, 0.968], [0.72, 0.92]], 3: [[0.19, 0.968], [0.6, 0.915], [0.855, 0.925]] },
    landscape: { oneScale: 0.8, multiScale: 0.68, threeScale: 0.62, lift: 0.14, 1: [[0.72, 1.1]], 2: [[0.62, 1.1], [0.8, 1.1]], 3: [[0.52, 1.1], [0.67, 1.1], [0.82, 1.1]] }
  },
  // v45：参考の絵で物が置いてある画面の位置から決めた（ランプ・ゴーグルは窓ぎわの長い机。ドラゴンは右手が届く所）
  lamp: [-0.808, 0, 0.498],      // ランプ（画面の左上・窓ぎわの机）
  cushion: [-0.43, 0, 0.55],     // v45.3：キーボードの右横（窓ぎわの長い板の上。本人「キーボードの横らへん」）。v45.2 まで [-0.62, 0, -0.06]。 ドラゴンのクッション（キャラの右うしろ・窓ぎわの机）。v45：[-0.735, 0, -0.104] では右手が 15cm 届かなかった
  goggles: [-0.55, 0, 0.14],     // ゴーグル（窓ぎわの机。v45：空き時間にいじるので右手が届く所へ。v44 までは [-1.12, 0, -0.418] の奥）
  // v45：丸みのあるゆったりした椅子（ワールドの位置・向き・大きさ）。キャラの前の細い机に正対
  // v54：体の中心の軸と椅子の中心の軸をそろえた。置き場所は「キャラの真後ろへ back（m）」だけで決め、向きは体と同じ（charYaw）。
  // 前（pos [0.24, -0.317]・51°）は体の左へ 9 cm ずれていて、椅子の横にいるように見えた
  chair: { back: 0.2, scale: 0.8 }
};

// v44：机の上の小物の置き場所を、縦画面と横画面で別に持つ（キャラから見た位置。画面を回すとその場で置き直す）。
// カメラはどちらもキャラの左斜め前。横は今までどおり。縦はドラゴンとクッションを机の手前左（画面の中）へ、
// ランプはキャラの右奥（PC のホログラムの画面と重ならない所）、ゴーグルは端から内側へ寄せる
// v45：縦に持っても中身を回して横で描くので、置き場所は1つ
const PLACE = {
  landscape: { lamp: LAYOUT.lamp, cushion: LAYOUT.cushion, goggles: LAYOUT.goggles },
  portrait: { lamp: LAYOUT.lamp, cushion: LAYOUT.cushion, goggles: LAYOUT.goggles }
};
function place() {
  return R.placeKey === 'portrait' ? PLACE.portrait : PLACE.landscape;
}

// キャラから見た位置（左+・前+）をワールドの座標に
function charLocal(lx, lz) {
  const y = LAYOUT.charYaw, p = LAYOUT.charPos;
  return [p[0] + lx * Math.cos(y) + lz * Math.sin(y), p[2] - lx * Math.sin(y) + lz * Math.cos(y)];
}

// ---------- v37：ベッドの場面（仮の形。段階5で Blender の .glb に差し替え） ----------
// 机の右（窓とは反対側）の壁ぎわに、画面に対して横向きに置く。頭は右。窓は映らず、朝の光は左（窓の方）から差す。
const BED = {
  x0: 1.8, x1: 4.0,             // 足側の端・頭側の端（ワールドの x）
  depth: 1.0,                   // 奥行き（壁から手前へ）
  frameTop: 0.42, mattressTop: 0.58,
  // v38：体はマットレスに少し沈む（腰の骨から背中まで backDepth、おなかまで frontDepth）。浮かないように hips の高さで合わせる
  hips: [3.1, 0.66, -1.05],     // 寝たときの腰の骨の位置
  backDepth: 0.1, frontDepth: 0.12,
  recline: { bedtime: 0.5, sleep: 0.06, before: 0.06, wake: 1.3 },   // 上半身の起こし方（ラジアン。0 で平ら）
  // 掛け布団：脚は x0 から腰まで。体の上は腰から上半身にそって、腰から頭までの長さの blanketUp 倍まで（寝る前は胸、眠ると肩まで）
  // 体の大きさがちがうモデル（仮のキャラ・.vrm・Blender の後）でも同じところまで掛かる
  blanketUp: { bedtime: 0.67, sleep: 0.88, before: 0.88, wake: 0.3 },
  blanketThick: 0.08,           // 体の上の掛け布団の厚み
  blanketHalfW: 0.3,            // 体の上のふくらみの半分の幅（奥行きの向き）
  legTop: 0.74,                 // 脚の上の掛け布団のいちばん上
  // 背もたれの枕（本を読むとき、上半身の角度にそって背中の下に入る。眠ると平らになってマットレスに沈む）
  backrest: { from: 0.18, len: 0.62, thick: 0.16 },
  pillow: { x: 3.7, top: 0.635 },   // 頭の枕（眠るとき）
  dragonAlong: -0.04,           // ドラゴン：腰から上半身にそって（m。マイナスは脚の側）＝おなかのあたりの布団の上
  // 手前の小さな丸い机（ベッドの頭の側・カメラの側）。ランプと、おやすみのあとは本を置く
  table: { x: 3.82, z: -0.2, h: 0.52, r: 0.19 },
  shelf: { x: 3.55, y: 1.24, w: 0.72 },
  sideWallX: 4.72
};
// ベッドのカメラ
const BEDCAM = {
  // v38：少し引いて、ベッド全体と手前の机が入る（床も少し見える）。
  // 縦画面：右のボタン列（画面の右端）より左に、ベッドの頭・顔・机・ランプが来る（少し上から見下ろす）
  // v44：近づけた（v43 まで landscape pos [2.95, 1.7, 2.1]・look [2.95, 0.6, -0.75]・fov 40 ／ portrait pos [3.3, 2.5, 3.5]・look [3.15, 0.2, -0.8]・width 3.28）。
  // 横：ベッドの頭の側・丸い机・壁棚が入る。縦：顔と丸い机が右のボタン列より左に来るよう、見る点を頭の側へ
  // v45：昼の机（斜め9）と同じくらいの距離へ寄せた（v44 まで pos [3.0, 1.5, 1.0]・look [3.3, 0.6, -1.0]・fov 46。頭まで 2.2 m → 1.29 m。机は 1.03 m。寝ている体は長いので少しだけ遠い）。
  // 足の側の斜め上から、顔・本・ドラゴン・枕もとが入る。縦に持っても中身を回して横で描くので、スマホはいつもこちら
  landscape: { pos: [2.7, 1.35, -0.15], look: [3.42, 0.78, -1.1], fov: 41 },
  landscapeUp: { pos: [2.45, 1.55, 0.45], look: [3.35, 0.95, -1.1], fov: 45 },   // 起き上がって伸びるとき（頭の上の手まで入る）
  portrait: { pos: [3.9, 1.7, 1.6], look: [3.7, 0.68, -0.9], width: 1.9 },   // width：見る点の深さで横に見える幅（m）
  moveSec: 3.4                  // 机とベッドの間をカメラが移る秒数
};
// v45：左上の日付・時刻・お知らせは、壁に掛けた真鍮の額の中のホロ（文字は app.js が HTML を額の中へ重ねる。押せるまま）
// x：額のまん中・top：額の上の端・z：掛ける面・w：中の画面の幅（m）。高さは中身に合わせて下へのびる
const INFO = {
  desk: { x: -0.32, top: 1.42, z: -1.49, w: 0.36 },  // v45.4：左上に全部入るよう、小さく下げる（本人「青丸のところに日時を」。前は x -0.36・top 1.5・w 0.42）。v45.3：窓（左の端 x -0.115）にかからないよう左へ。右の端 -0.124（本人。前は -0.1）。v45.2：小さく（前は 0.6）     // 窓の左の柱に掛ける（左は壁・右は窓に少しかかる）
  bed: { x: 3.02, top: 1.2, z: -1.53, w: 0.26 },     // v45.2：前は 0.34       // ベッドの壁棚の左（v45：カメラを寄せたので、左上に入るよう下げて小さく）
  aspect: 0.5                                          // 高さ ÷ 幅（中身が来るまでの仮）
};
const BED_PHASES = ['bedtime', 'sleep', 'before'];
const WAKE = { swapAt: 3.5, leaveAt: 4.0 };   // おはよう：伸び → 着替え（swapAt 秒）→ 机へ（leaveAt 秒からカメラが移る）
const WINDOW_KEYS = { morning: 'win_morning', day: 'win_day', evening: 'win_evening', night: 'win_night' };

const FPS = 30;
const FPS_MOVE = 60;             // v45：キャラ・カメラ・板が動いているあいだだけ（電池のため。止まっているときは 30）
const MAX_DPR = 1.5;             // v52：2 → 1.5（発熱と電池。本人の指示「DPR上限1.5」）。
                                 // 前の記録： 細かすぎる描画をしない（電池のため）。v45：1.5 → 2（iPhone で縁がギザギザだった）

// ---------- v43：端末の力に合わせた重さ（high：ふちのギザギザを消す・ほこりと雨粒を多めに／low：少なめ・解像度も少し下げる） ----------
// 手で決めるときは localStorage の fg_room_quality に 'high' か 'low'。重いと分かったら（1コマの描画が続けて遅い）その場で low へ下げる
const QUALITY_KEY = 'fg_room_quality';
const QUALITY = {
  high: { aa: true, dpr: MAX_DPR, motes: 70, rain: 140, snow: 90 },
  low: { aa: false, dpr: 1.15, motes: 26, rain: 50, snow: 36 }
};
function pickQuality() {
  try {
    const v = localStorage.getItem(QUALITY_KEY);
    if (v === 'high' || v === 'low') return v;
  } catch (e) {}
  // v45：iPhone・iPad はふちのギザギザ消しをオン・細かさ2倍にする（Safari は芯の数を少なめに見せるので、
  // 芯の数だけで決めると low になっていた）。重すぎたら watchCost がその場で軽くする
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'high';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return cores >= 6 && mem >= 4 ? 'high' : 'low';
}

// 時間帯ごとの窓の外（仮の絵：木だけ。段階3で本人の絵4枚に差し替え）
const SKY = {
  morning: { top: '#8fbfe6', bottom: '#f5d6ae', tree: '#3e6a4b', far: '#6f9a86', light: 0xffe2c0, sun: 0.9, amb: 0.55 },
  day:     { top: '#5ea7e3', bottom: '#cfe7f5', tree: '#3b7444', far: '#7fae8a', light: 0xfff4e0, sun: 1.1, amb: 0.65 },
  // v45：夕方は見本（構図_斜め9_案_夕方）に寄せた（本人「見本に寄せて」）。空の上も夕焼けの色（前は青 #39457a）
  evening: { top: '#c9706a', bottom: '#f7a45a', tree: '#3a3a2a', far: '#9a6a62', light: 0xffa070, sun: 0.7, amb: 0.45 },
  night:   { top: '#0a0f2c', bottom: '#1c2a4e', tree: '#0d1915', far: '#18263a', light: 0x6f86c8, sun: 0.18, amb: 0.28 }
};
// v41：部屋が暗すぎた（壁がほぼ黒・顔が影に沈む）。机の場面と、ベッドで本を読むあいだだけ足す明るさ。
// おやすみのあと（枕元のランプを消したあと）は足さない（今までの暗さのまま）
const LIFT = {
  amb: { morning: 0.45, day: 0.45, evening: 0.55, night: 0.55 },   // 部屋全体（暖かい白）
  fill: 0.55,              // カメラ側からの補助光に足す分（顔を読めるように）
  lamp: -0.8,              // 机のランプの強さに足す分（キャラのすぐ横なので、強いと顔と服がオレンジに白くとぶ。少し弱めて、届く距離で周りを照らす）
  lampReach: 1.6           // ランプの光が届く距離に足す分（周りの壁・机も照らす）
};

// v45：外の光が部屋の光を決める（本人の決定）。窓からの逆光の色と強さ・空の色の回り込み・照り返し（影の色）・キャラの縁の光。
// 机のランプはいつも暖色（色は変えない。強さ lampI だけ）。値は renders/光_*_窓の光で決める の絵と同じ。
// 画面の色（tint・lift）は弱め（tintK は絵の 1/4・lift は 6割。本人の「弱めの色づけ」）。applyGrade の重ね（CSS）で付ける
// bloom：窓のにじみの強さ。patch：机の日だまりの強さ
const LIGHT45 = {
  // v50：色温度（指示文 8節 時間生物学＋照明）。朝〜昼は 4000〜5000K（朝 約4000K＝[1, 0.9, 0.78]・昼 約5000K＝[1, 0.95, 0.89]。前は朝 約3500K・昼 約6000K）、
  //   夕方は暖色、22時より後は窓の光をほぼ落としてランプだけ（late）。時間帯が変わるときは LIGHT_FADE 秒かけて混ぜる（二つの明るさをぱっと切り替えない）
  morning: { sun: [1, 0.9, 0.78], sunI: 2.4, sunY: 1.4, sky: [0.95, 0.92, 1.0], bounce: [0.72, 0.6, 0.72], ambI: 1.55, fillI: 0.45, wall: [1, 0.96, 0.9], wallE: 0.26, wallC: [1, 0.86, 0.68], lampI: 0, rim: [1, 0.8, 0.62], exp: 1.08, lift: [24, 19, 28], tint: [1.05, 0.96, 0.86], tintK: 0.12, bloom: 0.4, patch: 0.6, winK: 5200, winI: 1.7 },
  day:     { sun: [1, 0.95, 0.89], sunI: 2.8, sunY: 3.2, sky: [0.82, 0.9, 1.0], bounce: [0.5, 0.52, 0.8], ambI: 1.7, fillI: 0.5, wall: [1, 1, 1], wallE: 0.3, wallC: [1, 0.93, 0.82], lampI: 0, rim: [0.85, 0.95, 1.0], exp: 1.08, lift: [20, 22, 43], tint: [1, 1, 1], tintK: 0, bloom: 0.35, patch: 1, winK: 6500, winI: 1.8 },
  // v54：wall＝壁の色に掛ける明るさ（夜はランプだけの暗さのまま）・wallE／wallC＝窓から入って床や机で跳ね返り、壁を照らし返す光の強さと色
  //   （影の計算をせず、壁の材質の発光で表す）。朝・昼は空の光 ambI も上げた（朝 1.2→1.55・昼 1.3→1.7。壁の色と合わせて「スタジオの黒」をなくす）
  // v45：夕方は見本に寄せて、窓からの光（sunI 2.6→3.3）・部屋の明るさ（ambI 1.0→1.2・exp 1.04→1.12）・にじみ（bloom 0.45→0.6）を上げた
  evening: { sun: [1, 0.52, 0.32], sunI: 3.3, sunY: 1.2, sky: [0.95, 0.55, 0.5], bounce: [0.75, 0.4, 0.45], ambI: 1.2, fillI: 0.35, wall: [0.55, 0.47, 0.42], wallE: 0.07, wallC: [1, 0.55, 0.32], lampI: 1.0, rim: [1, 0.55, 0.35], exp: 1.12, lift: [30, 11, 24], tint: [1.12, 0.72, 0.62], tintK: 0.175, bloom: 0.6, patch: 0, winK: 5000, winI: 0.9 },
  rain:    { sun: [0.7, 0.78, 0.9], sunI: 0.9, sunY: 3.0, sky: [0.72, 0.78, 0.88], bounce: [0.45, 0.5, 0.62], ambI: 1.35, fillI: 0.35, wall: [0.85, 0.87, 0.9], wallE: 0.14, wallC: [0.86, 0.92, 1], lampI: 0.9, rim: [0.7, 0.8, 0.95], exp: 1.0, lift: [18, 20, 29], tint: [0.88, 0.93, 1.02], tintK: 0.15, bloom: 0.2, patch: 0, winK: 6800, winI: 1.3 },
  night:   { sun: [0.5, 0.6, 1.0], sunI: 0.7, sunY: 2.4, sky: [0.38, 0.45, 0.8], bounce: [0.28, 0.28, 0.55], ambI: 0.9, fillI: 0.15, wall: [0.24, 0.21, 0.19], wallE: 0, wallC: [0.4, 0.45, 0.8], lampI: 1.4, rim: [0.55, 0.7, 1.0], exp: 1.0, lift: [11, 13, 31], tint: [0.62, 0.72, 1.08], tintK: 0.2, bloom: 0.2, patch: 0, winK: 8000, winI: 0.3 },
  // v50：22時より後（5時まで）。月の光と空の光を落とし、ランプを少し強く（部屋の明かりはランプだけ）
  late:    { sun: [0.45, 0.55, 0.95], sunI: 0.35, sunY: 2.4, sky: [0.34, 0.38, 0.66], bounce: [0.3, 0.24, 0.4], ambI: 0.6, fillI: 0.06, wall: [0.18, 0.15, 0.13], wallE: 0, wallC: [0.4, 0.45, 0.8], lampI: 1.6, rim: [0.85, 0.62, 0.5], exp: 0.97, lift: [12, 9, 20], tint: [0.8, 0.7, 0.92], tintK: 0.2, bloom: 0.15, patch: 0, winK: 8000, winI: 0.1 }
};
const LIGHT_FADE = 120;   // v50：時間帯の光を混ぜる秒（v52：確認用・天気の切り替えのときだけ）
// v52：本人「朝8時でも室内が夜のように暗く、窓の外だけ明るい」。調べた結果：窓からの光は窓の向こうから差す平行な光（sun）だけで、
//   部屋の中の手前を向いた面（壁・机の前・キャラの前・椅子）には届かず、空の光（HemisphereLight 1.2）と補助光（0.68）だけだった。
//   窓のすぐ内側に、窓の色の点の光（winLight）を足して、窓が部屋を照らす光のもとに見えるようにする。色は色温度（K）で決める：
//   ランプ LAMP_K（2800K）・窓 winK（朝 5200K・昼 6500K・夕 5000K・夜は月の 8000K）。時間帯は時計の時刻で少しずつ混ぜる（LIGHT_DAY）
const LAMP_K = 2800;
// v52：キャラの材質の影（MToon）。dark：影の色の暗さ（×）・toony：境目のくっきり（もと × toony）・shift：影の広さ（もと ＋ shift。下げると影が広い）
const CLOTH_LIGHT = { dark: 0.85, toony: 0.85, shift: -0.08 };
const WIN_LIGHT = { pos: [1.0, 1.75, -1.15], distance: 6, decay: 1.1 };
// 時刻（時）→ 光の表。あいだは なめらかに混ぜる。FGStage.timeOfDay（窓の絵）の区切り（8・16・18時）にだいたい合わせる
const LIGHT_DAY = [[0, 'late'], [5, 'late'], [6, 'morning'], [7.5, 'morning'], [9, 'day'], [15.5, 'day'], [16.5, 'evening'], [17.5, 'evening'], [18.5, 'night'], [21.5, 'night'], [22, 'late'], [24, 'late']];
const LIGHT_TAU = 20;     // v52：時刻で変わる光に追いつく速さ（秒）
// 色温度（K）→ 色（0〜1）。黒体の色の近似（Tanner Helland の式）
function kelvin(K) {
  const t = K / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [r, g, b].map((v) => Math.max(0, Math.min(255, v)) / 255);
}
const LATE_HOUR = 22;     // v50：この時より後は late（ランプだけ）

// ---------- 取り込んだ .vrm の保存（IndexedDB。stage.js の素材とは別の箱） ----------
const DB_NAME = 'fg-room';
const STORE = 'files';
const VRM_KEY = 'vrm';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('この端末では保存できません（IndexedDB がない）')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('保存場所を開けませんでした'));
  });
}

function idb(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const st = tx.objectStore(STORE);
    let out;
    const req = fn(st);
    if (req) req.onsuccess = () => { out = req.result; };
    tx.oncomplete = () => { db.close(); resolve(out); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error('保存できませんでした')); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('保存できませんでした（容量が足りないかもしれません）')); };
  }));
}

function vrmInfo() {
  return idb('readonly', (st) => st.get(VRM_KEY)).then((rec) => (rec ? { name: rec.name, size: rec.size, at: rec.at } : null));
}

// v37：保存してある .vrm の名前（vrm・outfit:d1〜d7・outfit:n1〜n3）
function refreshVrmKeys() {
  return idb('readonly', (st) => st.getAllKeys()).then((k) => { R.vrmKeys = new Set((k || []).map(String)); return R.vrmKeys; }).catch(() => { R.vrmKeys = new Set(); return R.vrmKeys; });
}

async function checkVrmFile(file) {
  if (!file) throw new Error('ファイルが選ばれていません');
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const magic = String.fromCharCode(head[0], head[1], head[2], head[3]);
  if (magic !== 'glTF') throw new Error('.vrm のファイルではないようです（VRoid Studio で「VRMエクスポート」したファイルを選んでください）');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

// v37：服の .vrm（id は d1〜d7＝服01〜07、n1〜n3＝寝01〜03）。画面に読むのはその日の1着だけ
const OUTFIT_IDS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'n1', 'n2', 'n3'];
// v40：opts.sync === false なら、保存だけして読み直さない（まとめて取り込むとき。最後に syncOutfitNow を1回）
async function importOutfit(id, file, opts) {
  if (OUTFIT_IDS.indexOf(id) < 0) throw new Error('服の番号が違います');
  if (!file) throw new Error('ファイルが選ばれていません');
  if (!/\.vrm$/i.test(String(file.name || ''))) throw new Error('.vrm のファイルではありません（名前の最後が .vrm のファイルを選んでください）');
  await checkVrmFile(file);
  await testLoadVrm(file);   // 読めないものは「取り込み済み」にしない
  const rec = { blob: file, name: file.name || (id + '.vrm'), size: file.size, at: Date.now() };
  try {
    await idb('readwrite', (st) => st.put(rec, 'outfit:' + id));
  } catch (err) {
    throw quotaError(err);
  }
  badKeys().delete('outfit:' + id);
  await refreshVrmKeys();
  if (R.started && !(opts && opts.sync === false)) await syncOutfit(true, 'outfit:' + id);
  return { id: id, name: rec.name, size: rec.size, at: rec.at };
}

async function removeOutfit(id) {
  await idb('readwrite', (st) => st.delete('outfit:' + id));
  badKeys().delete('outfit:' + id);
  await refreshVrmKeys();
  if (R.started) await syncOutfit(true);
}

// v40：保存に失敗したわけ（容量不足は分かる言い方にする）
function quotaError(err) {
  const name = err && err.name;
  const msg = String((err && err.message) || '');
  if (name === 'QuotaExceededError' || /quota/i.test(msg) || /容量/.test(msg)) {
    return new Error('端末の空き容量が足りず保存できませんでした（使っていない服を外すか、端末の空きを増やしてください）');
  }
  return new Error('保存できませんでした（' + (msg || '理由不明') + '）');
}

// v40：保存の前に、一度だけ読んでみる（画面には出さない）。読めたらすぐ片づけて、メモリに残さない
async function testLoadVrm(blob) {
  const [{ GLTFLoader }, V] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('@pixiv/three-vrm')
  ]);
  const loader = new GLTFLoader();
  loader.register((parser) => new V.VRMLoaderPlugin(parser));
  const url = URL.createObjectURL(blob);
  let gltf = null;
  try {
    gltf = await loader.loadAsync(url);
  } catch (err) {
    console.warn('[room3d] test load', err);
    throw new Error('VRM として読み込めませんでした（ファイルが壊れているか、VRM の形ではないかもしれません）');
  } finally {
    URL.revokeObjectURL(url);
  }
  const ok = Boolean(gltf && gltf.userData && gltf.userData.vrm && gltf.userData.vrm.humanoid);
  disposeTree(gltf && gltf.scene, V);
  gltf = null;
  if (!ok) throw new Error('VRM として読み込めませんでした（キャラの骨組みが入っていないファイルです）');
}

function disposeTree(root, V) {
  if (!root) return;
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      Object.values(m).forEach((v) => {
        if (v && v.isTexture && !seen.has(v)) {
          seen.add(v);
          const img = v.source && v.source.data;
          if (img && typeof img.close === 'function') { try { img.close(); } catch (e) {} }   // ImageBitmap
          v.dispose();
        }
      });
      m.dispose();
    });
  });
  if (V && V.VRMUtils && V.VRMUtils.deepDispose) { try { V.VRMUtils.deepDispose(root); } catch (e) {} }
}

// v40：読めなかった .vrm の名前（読めない服は、もとのキャラで代わりに出す）
function badKeys() {
  if (!R.badKeys) R.badKeys = new Set();
  return R.badKeys;
}

// v40：設定画面へ出す、いまの服のようす
function outfitStatus() {
  const want = resolveKey(outfitId(), true);
  const failed = want && want.indexOf('outfit:') === 0 && badKeys().has(want) ? want.slice(7) : null;
  return { failedId: failed, loadedKey: R.loadedKey || null };
}

function outfitInfo() {
  return Promise.all(OUTFIT_IDS.map((id) =>
    idb('readonly', (st) => st.get('outfit:' + id)).then((rec) => ({ id: id, has: Boolean(rec), name: rec ? rec.name : '', size: rec ? rec.size : 0 })).catch(() => ({ id: id, has: false }))
  ));
}

// .vrm は glTF のバイナリ（先頭4バイトが "glTF"）。拡張子だけでなく中身も確かめる
async function importVrm(file) {
  await checkVrmFile(file);
  const rec = { blob: file, name: file.name || 'character.vrm', size: file.size, at: Date.now() };
  await idb('readwrite', (st) => st.put(rec, VRM_KEY));
  await refreshVrmKeys();
  // いまの服がもとのキャラ（服の .vrm がない）なら読み直す
  if (R.started) await syncOutfit(true, VRM_KEY);
  return { name: rec.name, size: rec.size, at: rec.at };
}

async function removeVrm() {
  await idb('readwrite', (st) => st.delete(VRM_KEY));
  await refreshVrmKeys();
  if (R.started) await syncOutfit(true);
}

// ---------- v43：段階5の Blender の形（.glb）を取り込んで、仮の形と入れ替える ----------
// ・.glb はリポジトリに置かない。設定の「3Dの小物（.glb）の取り込み」で選んだものを、この端末（IndexedDB の glb:名前）にだけ保存する
// ・ファイルの名前（dragon.glb など）で、どの仮の形と入れ替えるかを決める（MODEL_SLOTS）
//   毛布は寝間着ごとの blanket_n1〜n3（v44）。前の blanket・blanketfit は使わない
// ・形は実寸（メートル）・正面は +Z で作ってある。置き場所は仮の形の位置に合わせ、床（または机の面）に下をそろえる
// ・v44：at が 'origin' のものは、Blender で仮の形と同じ原点に作ってあるので、原点どうしを重ねる（keep：隠さない仮の部品、on：動く部品の付け替え）
const MODEL_SLOTS = {
  dragon: { label: 'ドラゴン' },
  cushion: { label: 'クッション', floor: () => LAYOUT.deskTop - CUSHION_FIT.sink, group: () => R.parts.cushionGroup },
  goggles: { label: 'ゴーグル', floor: () => LAYOUT.deskTop, group: () => R.parts.gogglesGroup },
  // v45：椅子は丸みのある形（chair_round.glb）、机はL字（desk_l.glb）に変えた。前の chair.glb・desk.glb は形が合わないので使わない。
  // 窓枠は縦の桟に作り直し、壁掛け時計はなくしたので、window.glb・clock.glb も使わない
  chair_round: { label: '椅子', at: 'origin', group: () => R.parts.chairGroup, on: chairGlbOn },
  desk_l: { label: '机（L字）', at: 'origin', group: () => R.parts.deskGroup },
  lamp: { label: '机のランプ', at: 'origin', group: () => R.parts.lampGroup, on: (s) => lampGlbOn(s, 'lamp', R.parts, ['lampStone', 'lampGlass', 'lampRune']) },
  // 小さいランプの .glb は 0.72 倍で作ってある。仮の小さいランプのまとまりも 0.72 倍なので、そのぶん戻す
  bedlamp: { label: '小さいランプ', at: 'origin', group: () => R.parts.bedLamp.group, scale: 1 / 0.72, on: (s) => lampGlbOn(s, 'bedlamp', R.parts.bedLamp, ['stone', 'glass', 'rune']) },
  shelf: { label: '壁棚', at: 'origin', group: () => R.parts.shelf.group, on: shelfGlbOn },
  bedtable: { label: '丸い机', at: 'origin', group: () => R.parts.bedTableGroup, keep: () => [R.parts.tableBook] },
  book: { label: '本', at: 'origin', group: () => R.parts.tableBook },
  // ベッド：原点は足側の端の床・壁ぎわ（BED.x0, 0, 壁）。背もたれの枕は布団と一緒に動かす（fitBedding）
  bed: { label: 'ベッド', at: 'origin', group: () => R.parts.bedFrame, pos: () => [BED.x0, 0, LAYOUT.wallZ], on: bedGlbOn },
  // タイマーの台は何台もあるので、台ごとに写しを付ける（光の柱と表示の板は仮のまま）
  timer: { label: 'タイマーの台', custom: true },
  // v44：寝間着ごとの毛布（寝01〜03）。その寝間着の体に布を落として作った形。ワールドの位置で作ってある（ベッドの足側 x=1.8・壁 z=-1.55）。
  // 眠る形が基本で、読書（上半身を起こす）の形はモーフ（read）。上半身の起こし方（R.bedRecline）に合わせて混ぜる
  blanket_n1: { label: '毛布（寝01）', blanket: 'n1' },
  blanket_n2: { label: '毛布（寝02）', blanket: 'n2' },
  blanket_n3: { label: '毛布（寝03）', blanket: 'n3' }
};
// v44：motion3d.js の小物（羊皮紙・羽根ペン・インク壺・腕の計器時計・結晶のパズル・ピアス）は motion3d.js の setModel へ渡す
const MOTION_MODELS = ['parchment', 'quill', 'inkwell', 'watch', 'puzzle', 'earring'];
const MODEL_PREFIX = 'glb:';

async function importModels(files) {
  const list = Array.from(files || []);
  if (!list.length) throw new Error('ファイルが選ばれていません');
  const saved = [], skipped = [];
  for (const f of list) {
    const name = String(f.name || '').replace(/^.*[\\/]/, '').replace(/\.glb$/i, '').toLowerCase();
    if (!/\.glb$/i.test(String(f.name || '')) || !name) { skipped.push(f.name); continue; }
    const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
    if (String.fromCharCode(head[0], head[1], head[2], head[3]) !== 'glTF') { skipped.push(f.name); continue; }
    try {
      await idb('readwrite', (st) => st.put({ blob: f, name: f.name, size: f.size, at: Date.now() }, MODEL_PREFIX + name));
    } catch (err) {
      throw quotaError(err);
    }
    saved.push(name);
  }
  if (R.started) await applyModels(true);
  return { saved: saved, skipped: skipped };
}

async function removeModels() {
  const keys = await idb('readonly', (st) => st.getAllKeys());
  const del = (keys || []).map(String).filter((k) => k.indexOf(MODEL_PREFIX) === 0);
  if (del.length) await idb('readwrite', (st) => { del.forEach((k) => st.delete(k)); return null; });
  if (R.started) await applyModels(true);
}

async function modelInfo() {
  const keys = await idb('readonly', (st) => st.getAllKeys()).catch(() => []);
  const names = (keys || []).map(String).filter((k) => k.indexOf(MODEL_PREFIX) === 0).map((k) => k.slice(MODEL_PREFIX.length)).sort();
  return { names: names, used: names.filter((n) => MODEL_SLOTS[n] || MOTION_MODELS.indexOf(n) >= 0), applied: Object.keys(R.models || {}) };
}

// 仮の形の中身を隠して、.glb を入れる（外したときは元に戻す）
function swapIn(group, model, floorY, backZ) {
  const T = R.T;
  group.children.forEach((c) => { if (!c.userData.glb) { c.userData.wasVisible = c.visible; c.visible = false; } });
  // 形そのものの大きさ（まだどこにも付けていないので、形の座標のまま）
  model.updateWorldMatrix(true, true);
  const b = new T.Box3().setFromObject(model);
  const c = b.getCenter(new T.Vector3());
  const holder = new T.Group();
  holder.userData.glb = true;
  holder.add(model);
  group.add(holder);
  // 下を床（机の面）に、横と奥行きは仮の形の真ん中に（backZ があれば後ろの面をそこに）。仮の形の枠は傾いていない
  const gy = group.getWorldPosition(new T.Vector3()).y;
  holder.position.set(-c.x, floorY - gy - b.min.y, backZ != null ? backZ - b.min.z : -c.z);
  return holder;
}
function swapOut(group) {
  if (!group) return;
  group.children.slice().forEach((c) => { if (c.userData.glb) { group.remove(c); disposeTree(c); } });
  group.children.forEach((c) => { if (c.userData.wasVisible !== undefined) { c.visible = c.userData.wasVisible; delete c.userData.wasVisible; } });
}
// v44：原点どうしを重ねて入れる。明かりと keep の部品は隠さない
function swapAt(group, model, S) {
  const T = R.T;
  const keep = S.keep ? S.keep() : [];
  group.children.forEach((c) => { if (!c.userData.glb && !c.isLight && keep.indexOf(c) < 0) { c.userData.wasVisible = c.visible; c.visible = false; } });
  const holder = new T.Group();
  holder.userData.glb = true;
  holder.add(model);
  const pos = typeof S.pos === 'function' ? S.pos() : S.pos;
  if (pos) holder.position.set(pos[0], pos[1], pos[2]);
  if (S.scale) holder.scale.setScalar(S.scale);
  group.add(holder);
  return holder;
}
// 動く部品を .glb の部品に付け替える（戻すときの関数を返す）
function relink(obj, pairs) {
  const was = {};
  Object.keys(pairs).forEach((k) => { if (pairs[k]) { was[k] = obj[k]; obj[k] = pairs[k]; } });
  return () => Object.assign(obj, was);
}
// ランプ：石・ガラス・ルーンの材質を、点ける・消す（setLamp）で変えられるように付け替える。材質は形ごとに別にする
function lampGlbOn(s, pre, obj, keys) {
  const n = (x) => {
    const o = s.getObjectByName(pre + '_' + x);
    if (!o) return null;
    const m = o.isMesh ? o : o.getObjectByProperty('isMesh', true);
    if (m && m.material) m.material = (Array.isArray(m.material) ? m.material[0] : m.material).clone();   // 輪郭線の材質は外す
    return m || null;
  };
  const stone = n('stone');
  const pairs = {};
  pairs[keys[0]] = stone;
  const glass = n('glass');
  // v45：.glb のガラスは透けない材質のままで、中の光に照らされて白い玉に見えた。光に左右されない、橙のやわらかい光のガラスにする
  if (glass && glass.material) glass.material = lampGlassMat();
  pairs[keys[1]] = glass;
  pairs[keys[2]] = n('rune');
  return relink(obj, pairs);
}
function shelfGlbOn(s) {
  return relink(R.parts.shelf, { crystal: s.getObjectByName('shelf_crystal'), needle: s.getObjectByName('shelf_needle') });
}
// ベッド：背もたれの枕は、布団と同じ座標（ベッドのまとまり）へ移して、仮の枕の代わりに fitBedding で動かす
function bedGlbOn(s) {
  const P = R.parts.bedding;
  const bp = s.getObjectByName('backrest_pillow');
  if (!P || !bp) return null;
  bp.parent.remove(bp);
  bp.userData.glb = true;
  R.parts.bed.add(bp);
  const rest0 = P.rest;
  rest0.visible = false;
  P.rest = bp;
  return () => {
    R.parts.bed.remove(bp);
    disposeTree(bp);
    P.rest = rest0;
    rest0.visible = true;
  };
}
// タイマーの台：台ごとに写しを付ける。光る芯は写しの芯（timer_core）に付け替える
function timerGlbOn(tm) {
  const src = R.timerGlb;
  if (!src || tm.glb) return;
  const copy = src.clone(true);
  copy.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  const core = copy.getObjectByName('timer_core');
  const cm = core && (core.isMesh ? core : core.getObjectByProperty('isMesh', true));
  if (cm && cm.material) cm.material = (Array.isArray(cm.material) ? cm.material[0] : cm.material).clone();
  tm.base.forEach((m) => { m.visible = false; });
  const holder = new R.T.Group();
  holder.userData.glb = true;
  holder.add(copy);
  tm.group.add(holder);
  tm.glb = holder;
  if (cm) tm.core = cm;
}
function timerGlbOff(tm) {
  if (!tm.glb) return;
  tm.group.remove(tm.glb);
  tm.glb = null;   // 形と材質は写しの元と共有なので捨てない（元は R.timerGlb を外すときに捨てる）
  tm.base.forEach((m) => { m.visible = true; });
  tm.core = tm.core0;
}

async function applyModels(force) {
  if (R.modelsLoading) return R.modelsLoading;
  R.modelsLoading = (async () => {
    const T = R.T;
    const keys = (await idb('readonly', (st) => st.getAllKeys()).catch(() => [])) || [];
    const have = new Set(keys.map(String));
    R.models = R.models || {};
    // 外されたものは仮の形に戻す
    Object.keys(R.models).forEach((n) => {
      if (have.has(MODEL_PREFIX + n) && !force) return;
      const M = R.models[n];
      if (M.undo) M.undo();
      if (n === 'dragon') dragonModelOff();
      else if (n === 'timer') { (R.parts.timers || []).forEach(timerGlbOff); disposeTree(R.timerGlb); R.timerGlb = null; }
      else if (MODEL_SLOTS[n] && MODEL_SLOTS[n].blanket) blanketGlbOff(MODEL_SLOTS[n].blanket);
      else if (MOTION_MODELS.indexOf(n) >= 0) { if (R.motion && R.motion.setModel) R.motion.setModel(n, null); }
      else swapOut(MODEL_SLOTS[n].group());
      delete R.models[n];
    });
    const todo = Object.keys(MODEL_SLOTS).concat(MOTION_MODELS).filter((n) => have.has(MODEL_PREFIX + n) && !R.models[n]);
    if (!todo.length) return;
    const [{ GLTFLoader }, V] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('@pixiv/three-vrm')]);
    for (const n of todo) {
      const rec = await idb('readonly', (st) => st.get(MODEL_PREFIX + n));
      if (!rec || !rec.blob) continue;
      const loader = new GLTFLoader();
      // 段階5の .glb は VRM と同じアニメ風の材質（MToon）
      loader.register((parser) => new V.MToonMaterialLoaderPlugin(parser));
      const url = URL.createObjectURL(rec.blob);
      try {
        const g = await loader.loadAsync(url);
        g.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
        if (n !== 'dragon') glbSurfaces(g.scene);   // v51：素材ごとの光り方
        let undo = null;
        if (n === 'dragon') dragonModelOn(g);
        else if (n === 'timer') {
          // 光る芯（timer_core）は台の原点（床）で作ってあるので、芯の真ん中で大きくなるよう形を動かす
          const core = g.scene.getObjectByName('timer_core');
          const cm = core && (core.isMesh ? core : core.getObjectByProperty('isMesh', true));
          if (cm) {
            cm.geometry.computeBoundingBox();
            const c = cm.geometry.boundingBox.getCenter(new T.Vector3());
            cm.geometry.translate(-c.x, -c.y, -c.z);
            cm.position.add(c);
          }
          R.timerGlb = g.scene;
          (R.parts.timers || []).forEach(timerGlbOn);
        } else if (MODEL_SLOTS[n] && MODEL_SLOTS[n].blanket) {
          blanketGlbOn(MODEL_SLOTS[n].blanket, g.scene);
        } else if (MOTION_MODELS.indexOf(n) >= 0) {
          if (!R.motion || !R.motion.setModel || !R.motion.setModel(n, g.scene)) { disposeTree(g.scene); continue; }
        } else {
          const S = MODEL_SLOTS[n];
          const grp = S.group();
          if (!grp) continue;
          if (S.at === 'origin') {
            swapAt(grp, g.scene, S);
            if (S.on) undo = S.on(g.scene);
          } else swapIn(grp, g.scene, S.floor(), S.backZ ? S.backZ() : null);
        }
        R.models[n] = { at: rec.at, undo: undo };
      } catch (err) {
        console.warn('[room3d] glb', n, err);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    void T;
  })();
  try { await R.modelsLoading; } finally { R.modelsLoading = null; }
}

// v51：前からある .glb の素材ごとの光り方（指示文の残り 7）。段階5の .glb は全部アニメ風の材質（MToon）で、粗さ・金属らしさが
// 効かず、真鍮も木も布も同じ光り方だった。MToon の「ふちの光（rim）」と「影の色（shade）」で素材を分ける（材質の名前で見分ける）：
//   金属（真鍮・針・椅子の金具）＝ふちに細く強い金色の照り・影は深く（明暗の差が大きい）
//   ガラス・石・レンズ＝ふちに広く冷たい照り（つや）・影は浅い
//   木＝ふちにごく弱い照り（ニスの薄いつや）・影は暖かく中くらい
//   革＝弱いつや／布・紙・毛布・枕・クッション＝照りなし（光を吸う）・影は浅く柔らかい
//   光るもの（ホロ・魔法・ルーン・文字盤）は変えない
// rim：ふちの光の色（灯りに掛かる前の色）・power：大きいほど ふちだけ細く・lift：ふち以外も少し明るく・shade：影の色＝もとの色 × shade
const GLB_SURFACE = [
  { re: /brass|metal|needle/, rim: [0.55, 0.42, 0.2], power: 2.2, lift: 0.05, mix: 0.6, shade: 0.42 },
  { re: /glass|lens|crystal|stone|shard|ink$/, rim: [0.35, 0.42, 0.5], power: 1.4, lift: 0.12, mix: 0.6, shade: 0.7 },
  { re: /leather/, rim: [0.16, 0.1, 0.06], power: 3.5, lift: 0, mix: 0.7, shade: 0.55 },
  { re: /wood/, rim: [0.08, 0.05, 0.03], power: 4.5, lift: 0, mix: 0.7, shade: 0.58 },
  { re: /cloth|linen|blanket|pillow|cushion|strap|parchment|pages|cover|feather|leaf|pot/, rim: [0, 0, 0], power: 5, lift: 0, mix: 1, shade: 0.72 }
];
const GLB_KEEP = /glow|holo|magic|rune|face|lamp_stone/;
function glbSurfaces(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (!m || !m.isMToonMaterial || m.userData.surface) return;
      const nm = String(m.name || '').toLowerCase();
      if (GLB_KEEP.test(nm)) return;
      const S = GLB_SURFACE.find((x) => x.re.test(nm));
      if (!S) return;
      m.userData.surface = true;
      const chair = /chair_cloth/.test(nm);
      if (chair && m.color) m.color.setHex(CHAIR_COLOR);   // v53
      if (m.parametricRimColorFactor) m.parametricRimColorFactor.setRGB(S.rim[0], S.rim[1], S.rim[2]);
      if (chair && m.parametricRimColorFactor) m.parametricRimColorFactor.setRGB(0.12, 0.095, 0.065);   // v54：布のふちのわずかな照り
      m.parametricRimFresnelPowerFactor = chair ? 3 : S.power;
      m.parametricRimLiftFactor = S.lift;
      m.rimLightingMixFactor = S.mix;
      if (m.shadeColorFactor && m.color) m.shadeColorFactor.copy(m.color).multiplyScalar(S.shade);
    });
  });
}

// v55：毛布の「人がいない形」。体の上に布を落とした形しかなく、誰もいないのに人の形にふくらんでいた。
// マットレスの上の部分だけを、しわを少し残してつぶした形（flat）を、眠る形からの差として足す。横に垂れた部分はそのまま
const BLANKET_FLAT = { y: 0.605, keep: 0.14, rate: 2 };   // つぶす高さ（床から m）・ふくらみを残す割合・形が変わる速さ（1/秒）
function addFlatShape(scene) {
  const T = R.T;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.morphTargetDictionary || o.morphTargetDictionary.flat !== undefined) return;
    const g = o.geometry, MA = g.morphAttributes, pos = g.attributes.position, nor = g.attributes.normal;
    if (!g.morphTargetsRelative || !MA.position) return;
    const F = BLANKET_FLAT, dp = new Float32Array(pos.count * 3), dn = new Float32Array(pos.count * 3), n = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y <= F.y) continue;
      dp[i * 3 + 1] = (y - F.y) * (F.keep - 1);
      if (!nor) continue;
      n.set(nor.getX(i), nor.getY(i) / F.keep, nor.getZ(i)).normalize();   // つぶれたぶん、面は上を向く
      dn[i * 3] = n.x - nor.getX(i); dn[i * 3 + 1] = n.y - nor.getY(i); dn[i * 3 + 2] = n.z - nor.getZ(i);
    }
    const was = o.morphTargetDictionary, name = Object.keys(was);
    MA.position = MA.position.concat([new T.Float32BufferAttribute(dp, 3)]);
    if (MA.normal) MA.normal = MA.normal.concat([new T.Float32BufferAttribute(dn, 3)]);
    o.morphTargetDictionary = Object.assign({}, was, { flat: name.length });
    o.morphTargetInfluences = o.morphTargetInfluences.concat([0]);
  });
}

// v44：寝間着ごとの毛布（.glb）。入れたら場面に置き、どれを見せるかは毎コマ fitBlanketGlb で決める
function blanketGlbOn(id, scene) {
  R.blankets = R.blankets || {};
  if (R.blankets[id]) blanketGlbOff(id);
  scene.visible = false;
  addFlatShape(scene);
  R.scene.add(scene);
  R.blankets[id] = scene;
}
function blanketGlbOff(id) {
  const b = R.blankets && R.blankets[id];
  if (!b) return;
  if (b.parent) b.parent.remove(b);
  disposeTree(b);
  delete R.blankets[id];
}
// いまの寝間着（読んでいる寝間着の .vrm → 今晩の寝間着 → 前に見せた毛布）の毛布を出し、仮の掛け布団を隠す。
// 毛布の .glb がその寝間着の分だけないときは、ほかの寝間着の毛布を使う（どれもなければ仮の掛け布団のまま）
function fitBlanketGlb(dt) {
  const P = R.parts.bedding;
  const bl = R.blankets || {};
  const ids = Object.keys(bl);
  if (!P) return;
  let id = null;
  const lk = R.loadedKey || '';
  if (/^outfit:n[123]$/.test(lk)) id = lk.slice(7);
  else id = phaseNow().outfitNight || R.blanketId || null;
  if (id && !bl[id]) id = null;
  if (!id && ids.length) id = bl[R.blanketId] ? R.blanketId : ids.sort()[0];
  R.blanketId = id || R.blanketId || null;
  ids.forEach((k) => { bl[k].visible = k === id; });
  const ph = !id;
  [P.base, P.drape].forEach((m) => { if (m) m.visible = ph; });
  // v55：人がいないときは平らに（仮の掛け布団は、体と脚のふくらみを出さない）
  const inBed = R.charAt === 'bed';
  [P.torso, P.legs].forEach((m) => { if (m) m.visible = ph && inBed; });
  const flatTo = inBed ? 0 : 1;
  R.blanketFlat = R.blanketFlat == null ? flatTo : R.blanketFlat + (flatTo - R.blanketFlat) * Math.min(1, (dt || 0) * BLANKET_FLAT.rate);
  if (Math.abs(flatTo - R.blanketFlat) < 0.005) R.blanketFlat = flatTo;
  if (!id) return;
  // 眠る形（0）〜読書の形（1）。起きるときは読書の形のまま（上半身はその上へ起きる）
  const th = R.charAt === 'bed' ? R.bedRecline : BED.recline.sleep;
  const w = Math.max(0, Math.min(1, (th - BED.recline.sleep) / (BED.recline.bedtime - BED.recline.sleep)));
  bl[id].traverse((o) => {
    if (!o.morphTargetDictionary || !o.morphTargetInfluences) return;
    const i = o.morphTargetDictionary.read;
    if (i !== undefined) o.morphTargetInfluences[i] = w * (1 - R.blanketFlat);
    const f = o.morphTargetDictionary.flat;
    if (f !== undefined) o.morphTargetInfluences[f] = R.blanketFlat;
  });
}

// ドラゴン：体の骨と動き（idle・sleep・fly・spin・curl）つき。仮のドラゴンの体（D.body）の中に入れて、寝返りなどの動きはそのまま使う
function dragonModelOn(g) {
  const T = R.T;
  const D = R.parts.dragon;
  D.body.children.forEach((c) => { if (!c.userData.glb) { c.userData.wasVisible = c.visible; c.visible = false; } });
  const holder = new T.Group();
  holder.userData.glb = true;
  holder.rotation.y = Math.PI / 2;   // .glb の正面（+Z）を、仮のドラゴンの頭の向き（+X）へ
  holder.add(g.scene);
  D.body.add(holder);
  // 足の裏（いちばん下）を、仮のドラゴンの体の原点（クッション・布団の上）にそろえる
  D.group.updateWorldMatrix(true, true);
  // v44：骨つきの形（SkinnedMesh）は、まだ骨の行列ができていないので Box3.setFromObject では高さを間違える（約0.8m下がって机の下に隠れていた）。
  // 骨を使わない形そのものの大きさで測る
  const b = new T.Box3();
  g.scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
  });
  g.scene.position.y = (D.body.getWorldPosition(new T.Vector3()).y - b.min.y) / (D.group.getWorldScale(new T.Vector3()).y || 1);
  // v59：呼吸はおなかだけ。動き（.glb）に入っている体・胸の拡大縮小は外す（胸の骨は頭・前足・翼の親なので、全身がふくらんでいた）
  const clips = (g.animations || []).map((c) => { const k = c.clone(); k.tracks = k.tracks.filter((tr) => !/^(root|body|chest)\.scale$/.test(tr.name)); return k; });
  D.glb = { holder: holder, mixer: new T.AnimationMixer(g.scene), clips: clips, clip: '', belly: dragonBelly(g.scene) };
  dragonNapClips(D.glb, g.scene);
  // v47 段階D：黒いドラゴンが暗い部屋に沈まないよう、ふちを光らせる（アニメ風の材質のふちの光）。
  // v52：本人「暗部に潰れて黒い塊」。背中・角・翼にも当て、色は時間帯の光に合わせる（applyLight45 → dragonRim）
  D.glb.rimMats = [];
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (!m || !m.isMToonMaterial || !DRAGON_RIM.re.test(m.name || '')) return;
      D.glb.rimMats.push(m);
    });
  });
  dragonRim();
}
// 窓の光の色（P.rim）とランプの色を、ランプの点き具合で混ぜる。power が小さいほど ふちの光が広い（シルエットが読める太さ）
const DRAGON_RIM = { re: /skin|horn|wing|belly/, gain: 0.75, lampGain: 0.6, power: 2.6, lift: 0.03, mix: 1.0 };
function dragonRim() {
  const D = R.parts.dragon, P = R.light45;
  if (!D || !D.glb || !D.glb.rimMats || !P) return;
  const lampOn = Math.max(0, Math.min(1, P.lampI / 0.9));
  const lk = kelvin(LAMP_K), B = DRAGON_RIM;
  const c = P.rim.map((v, i) => v * B.gain * (1 - lampOn * 0.5) + lk[i] * B.lampGain * lampOn * 0.5);
  D.glb.rimMats.forEach((m) => {
    if (m.parametricRimColorFactor) m.parametricRimColorFactor.setRGB(c[0], c[1], c[2]);
    m.parametricRimFresnelPowerFactor = B.power;
    m.parametricRimLiftFactor = B.lift;
    m.rimLightingMixFactor = B.mix;
  });
}
function dragonModelOff() {
  const D = R.parts.dragon;
  if (!D || !D.glb) return;
  D.body.remove(D.glb.holder);
  disposeTree(D.glb.holder);
  D.body.children.forEach((c) => { if (c.userData.wasVisible !== undefined) { c.visible = c.userData.wasVisible; delete c.userData.wasVisible; } });
  D.glb = null;
}
function dragonModelPlay(name, dt, fade) {
  const G = R.parts.dragon && R.parts.dragon.glb;
  if (!G) return;
  if (G.clip !== name) {
    const clip = G.clips.find((c) => c.name === name) || G.clips.find((c) => c.name === 'idle');
    if (clip) {
      const next = G.mixer.clipAction(clip);
      next.reset().play();
      if (G.action && G.action !== next) G.action.crossFadeTo(next, fade || 0.6, false);
      G.action = next;
    }
    G.clip = name;
  }
  G.mixer.update(dt);
}

// ---------- v59：ドラゴンの寝相と、おなかの呼吸 ----------
// 寝相は骨の回転の表から作る（.glb の作り直し・取り込み直しはいらない）。軸は休みの形（立っている形）での向き：X 左右・Y 上・Z 前。
//   正の X は頭を下げる向き。root は体ぜんぶの回転（表の順に回す）。左右で同じ動きは pair に書く（右は Y・Z の回転を逆にする）
//   高さは、頭・体・足のいちばん低い所がクッション・布団にふれるように自動で合わせる（dragonNapClips）
//   w：選ばれやすさ（ヘソ天をいちばん多く）・cold：寒いとき（夜・雪・雨）の選ばれやすさ・at：desk（クッション）／bed（布団）だけの寝相
const NAP_BACK = [0, 0.79, 0.61];   // 背骨の向き（腰 → 頭）
const DRAGON_NAPS = {
  belly: { label: 'ヘソ天', w: 9, cold: 8,
    root: [['X', -2.2]], chest: [], head: [['X', 0.2], ['Y', 0.25]],
    pair: { leg_f: [['X', -0.7], ['Z', 0.75]], leg_h: [['X', 0.1], ['Z', 0.95]], wing: [[NAP_BACK, -0.75]] },
    tail: [[['X', -0.8]], [['Y', 0.3]], [['Y', 0.4]]] },
  bellyTwist: { label: 'ヘソ天（半ひねり）', w: 2, cold: 1.5,
    root: [['X', -2.2], ['Z', 0.5]], chest: [], head: [['X', 0.35], ['Y', -0.6]],
    pair: { leg_f: [['X', -1.0], ['Z', 0.2]], leg_h: [['X', -0.5], ['Z', 0.5]], wing: [[NAP_BACK, -0.75]] },
    tail: [[['X', -0.6]], [['Y', -0.5]], [['Y', -0.6]]] },
  curl: { label: '丸まる', w: 2, cold: 4,
    root: [['Z', -0.45]], chest: [['Y', -0.45], ['X', 0.2]], head: [['X', 0.6], ['Y', -0.6]],
    pair: { leg_f: [['X', -1.2]], leg_h: [['X', -1.2], ['Z', 0.3]], wing: [['Y', 0.9], ['Z', -0.35]] },
    tail: [[['Y', 0.9]], [['Y', 1.1]], [['Y', 1.0]]] },
  side: { label: '横向き', w: 2, cold: 1,
    root: [['Z', -1.3]], chest: [['X', 0.1]], head: [['X', 0.25]],
    pair: { leg_f: [['X', -0.8]], leg_h: [['X', -0.5]], wing: [['Y', 0.9], ['Z', -0.35]] },
    tail: [[['X', 0.2]], [], []] },
  chin: { label: 'うつ伏せ（あご乗せ）', w: 2, cold: 1.5,
    root: [['X', 0.35]], chest: [['X', 0.25]], head: [['X', -0.35], ['Y', -0.4]],
    pair: { leg_f: [['X', -1.5], ['Z', 0.1]], leg_h: [['X', -1.2], ['Z', 0.5]], wing: [['Y', 0.9], ['Z', -0.35]] },
    tail: [[], [['Y', 0.3]], [['Y', 0.4]]] },
  hug: { label: 'しっぽを抱える', w: 2, cold: 3,
    root: [['Z', -1.2]], chest: [['X', 0.35]], head: [['X', 0.45]],
    pair: { leg_f: [['X', -0.9], ['Z', -0.2]], leg_h: [['X', -0.6], ['Z', 0.35]], wing: [['Y', 0.9], ['Z', -0.35]] },
    tail: [[['X', -1.5]], [['X', -1.5]], [['X', -1.4]]] },
  lean: { label: 'クッションにもたれる', w: 2, cold: 1, at: 'desk', shift: -0.055,
    root: [['X', -1.45]], chest: [['X', 0.15]], head: [['X', 0.45], ['Y', -0.5]],
    pair: { leg_f: [['X', -0.3], ['Z', 0.2]], leg_h: [['X', -0.3], ['Z', 0.45]], wing: [[NAP_BACK, -0.6]] },
    tail: [[['X', 0.9]], [['Y', 0.5]], [['Y', 0.6]]] },
  drape: { label: '布団に抱きつく', w: 2, cold: 2, at: 'bed',
    root: [['X', 0.2]], chest: [['X', 0.2]], head: [['X', 0.1], ['Y', -0.7]],
    pair: { leg_f: [['X', -0.9], ['Z', 1.1]], leg_h: [['X', 0.3], ['Z', 1.0]], wing: [['Z', -0.7]] },
    tail: [[], [['Y', -0.3]], [['Y', -0.4]]] }
};
// 寝返りの間（秒）。机ではこれまでどおり（DRAGON_BIO.rollGap）、夜のベッドではゆっくり。rollSec：寝返りにかける秒・sink：布に沈む深さ（m）
const DRAGON_NAP = { bedGap: [180, 480], rollSec: 2.4, wakeSec: 1.0, sink: 0.005 };
const BONE_NAME = (n) => n.replace('.', '');   // three.js は骨の名前の「.」を消して読み込む（leg_f.L → leg_fL）

// 寝相ごとの動き（1コマだけの動き。切り替えは dragonModelPlay のなめらかな入れ替え）を作る
function dragonNapClips(G, scene) {
  const T = R.T, bones = {}, meshes = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) meshes.push(o); });
  if (!bones.root || !bones.body || !bones.head) return;   // 作りの違う .glb はもとの動きのまま
  const names = Object.keys(bones), rest = {}, inv = scene.matrixWorld.clone().invert();
  names.forEach((n) => { const o = bones[n]; rest[n] = { q: o.quaternion.clone(), p: o.position.clone(), w: o.getWorldQuaternion(new T.Quaternion()) }; });
  // v60：休みの形での骨の向き（.glb の中の座標）。足・翼を「体から見た軸」で回すのに使う（dragonBones）
  const sw0 = scene.getWorldQuaternion(new T.Quaternion()).invert();
  G.restRot = {}; G.restPos = {};
  names.forEach((n) => { G.restRot[n] = sw0.clone().multiply(rest[n].w); G.restPos[n] = rest[n].p; });
  const AX = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };
  const turn = (list, flip) => {
    const q = new T.Quaternion();
    (list || []).forEach(([ax, a]) => {
      const v = Array.isArray(ax) ? ax : AX[ax];
      q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(v[0], v[1], v[2]).normalize(), flip && v[0] === 0 ? -a : a));
    });
    return q;
  };
  const sw = scene.getWorldQuaternion(new T.Quaternion());
  const sleep = G.clips.find((c) => c.name === 'sleep');
  const eyes = sleep ? sleep.tracks.filter((tr) => /^eye/.test(tr.name)) : [];   // 閉じた目
  // 高さを測る頂点：体の色の形（いちばん大きい形）から、しっぽと翼を除く
  const skin = meshes.slice().sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count)[0];
  const solid = [];
  if (skin) {
    const si = skin.geometry.attributes.skinIndex, wt = skin.geometry.attributes.skinWeight;
    for (let i = 0; i < si.count; i++) {
      let off = 0;
      for (let k = 0; k < 4; k++) if (/^(tail|wing)/.test(skin.skeleton.bones[si.getComponent(i, k)].name)) off += wt.getComponent(i, k);
      if (off < 0.3) solid.push(i);
    }
  }
  const box = () => {
    scene.updateMatrixWorld(true);
    const b = new T.Box3(), v = new T.Vector3();
    solid.forEach((i) => { skin.getVertexPosition(i, v); b.expandByPoint(v.applyMatrix4(skin.matrixWorld).applyMatrix4(inv)); });
    return b;
  };
  const base = solid.length ? box() : null;
  // 寝返りの途中で高さを合わせるための頂点（間引いて約200）
  const step = Math.max(1, Math.floor(solid.length / 200));
  G.ground = base ? { skin: skin, scene: scene, list: solid.filter((x, i) => i % step === 0), y: base.min.y } : null;
  G.naps = {};
  Object.keys(DRAGON_NAPS).forEach((key) => {
    const N = DRAGON_NAPS[key], spec = { root: turn(N.root), chest: turn(N.chest), head: turn(N.head) };
    Object.keys(N.pair).forEach((p) => { spec[BONE_NAME(p + '.L')] = turn(N.pair[p]); spec[BONE_NAME(p + '.R')] = turn(N.pair[p], true); });
    N.tail.forEach((l, i) => { spec['tail' + (i + 1)] = turn(l); });
    const pos = rest.root.p.clone();
    names.forEach((n) => {
      const o = bones[n];
      o.quaternion.copy(rest[n].q);
      if (!spec[n]) return;
      const rw = sw.clone().invert().multiply(rest[n].w);   // 休みの形での骨の向き（.glb の中の座標）
      o.quaternion.multiply(rw.clone().invert().multiply(spec[n]).multiply(rw));
    });
    if (base) {
      bones.root.position.copy(rest.root.p);
      const b = box();
      pos.y += base.min.y - b.min.y - DRAGON_NAP.sink;
      pos.x -= (b.min.x + b.max.x) / 2;
      pos.z += -(b.min.z + b.max.z) / 2 + (N.shift || 0);   // 体のまん中を置き場所のまん中へ
    }
    const tracks = [new T.VectorKeyframeTrack('root.position', [0], pos.toArray())];
    names.forEach((n) => { if (!/^eye/.test(n)) tracks.push(new T.QuaternionKeyframeTrack(n + '.quaternion', [0], bones[n].quaternion.toArray())); });
    G.clips.push(new T.AnimationClip('nap:' + key, sleep ? sleep.duration : 3, tracks.concat(eyes)));
    G.naps[key] = true;
  });
  names.forEach((n) => { bones[n].quaternion.copy(rest[n].q); bones[n].position.copy(rest[n].p); });
  scene.updateMatrixWorld(true);
}

// おなかだけをふくらませる形（モーフ）を足す。体・胸の骨につく頂点のうち、おなかの向き（前の下）にあるものだけを外へ動かす。
// 背中・頭・手足・しっぽ・翼は動かない。骨より先に効くので、どの寝相でも同じおなかが動く。強さ 1 で 1 cm
const DRAGON_BELLY = { mid: [0, 0.046, 0.008], dir: [0, -0.5, 0.86], from: 0.2, to: 0.9, unit: 0.01 };
function dragonBelly(scene) {
  const T = R.T, B = DRAGON_BELLY, out = [];
  const mid = new T.Vector3().fromArray(B.mid), dir = new T.Vector3().fromArray(B.dir).normalize(), v = new T.Vector3();
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || !o.geometry.attributes.skinIndex) return;
    const g = o.geometry, p = g.attributes.position, si = g.attributes.skinIndex, wt = g.attributes.skinWeight;
    const d = new Float32Array(p.count * 3);
    let hit = false;
    for (let i = 0; i < p.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (/^(body|chest)$/.test(o.skeleton.bones[si.getComponent(i, k)].name)) w += wt.getComponent(i, k);
      w = smoothStep((w - 0.5) / 0.5);   // 頭・手足の付け根（半分以上ほかの骨につく所）は動かさない
      if (w <= 0) continue;
      v.fromBufferAttribute(p, i).sub(mid).normalize();
      w *= smoothStep((v.dot(dir) - B.from) / (B.to - B.from));
      if (w < 0.001) continue;
      hit = true;
      v.lerp(dir, 0.5).normalize().multiplyScalar(w * B.unit).toArray(d, i * 3);
    }
    if (!hit) return;
    g.morphAttributes.position = [new T.BufferAttribute(d, 3)];
    g.morphTargetsRelative = true;
    o.updateMorphTargets();
    out.push(o);
  });
  return out;
}

// 寝返り・起き上がりの途中で、体が浮いたり布にめり込んだりしないよう、いちばん低い所を布の高さに合わせる（合わせる量を返す。m）
function dragonGround(G, sink) {
  const S = G.ground, T = R.T, v = new T.Vector3();
  if (!S) return 0;
  G.holder.updateWorldMatrix(true, true);
  const inv = S.scene.matrixWorld.clone().invert().multiply(S.skin.matrixWorld);
  let y = 1e9;
  S.list.forEach((i) => { S.skin.getVertexPosition(i, v); y = Math.min(y, v.applyMatrix4(inv).y); });
  return S.y - sink - y;
}

// 次の寝相を選ぶ（いまと違うもの。寒いと丸まる・しっぽを抱えるが増える）
function dragonNextNap(D, cold) {
  const list = Object.keys(DRAGON_NAPS).filter((k) => k !== D.nap && (!DRAGON_NAPS[k].at || DRAGON_NAPS[k].at === D.at));
  const w = (k) => DRAGON_NAPS[k].w + (DRAGON_NAPS[k].cold - DRAGON_NAPS[k].w) * cold;
  let r = Math.random() * list.reduce((s, k) => s + w(k), 0);
  return list.find((k) => (r -= w(k)) < 0) || 'belly';
}

// ---------- 場面 ----------
const R = {
  started: false, startPromise: null,
  T: null, el: null, renderer: null, scene: null, camera: null,
  visible: false, raf: 0, last: 0, t0: 0,
  data: { phase: 'free' }, preview: null,
  parts: {}, placeholder: null, vrm: null, vrmLoading: null,
  tod: null, timerKey: '', clockKey: '',
  fit: { eye: 1.4, headTop: 1.5 },   // キャラの目と頭のてっぺんの高さ（仮の形・.vrm から測る）
  // v37：場面（desk 机／bed ベッド）・カメラの移り具合（0 机 → 1 ベッド）・おはようとおやすみの流れ
  view: 'desk', charAt: 'desk', seq: null, snap: true, camBlend: 0, camAnim: null, camDesk: null, camBed: null,
  bedRecline: 0.1, loadedKey: null, wantKey: null, vrmKeys: null, winSrc: 'painted', winCache: {}
};

function phaseNow() {
  return Object.assign({}, R.data, R.preview || {});
}

function timeOfDay() {
  const p = R.preview && R.preview.tod;
  if (p) return p;
  if (window.FGStage && window.FGStage.timeOfDay) return window.FGStage.timeOfDay();
  const h = new Date().getHours();
  return h < 5 ? 'night' : h < 8 ? 'morning' : h < 16 ? 'day' : h < 18 ? 'evening' : 'night';
}

function std(color, opt) {
  return new R.T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.7, metalness: 0 }, opt || {}));
}
function brassMat() { return std(COLORS.brass, { metalness: 0.85, roughness: 0.32 }); }
function mesh(geo, mat, x, y, z) {
  const m = new R.T.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}

// 窓の外の仮の絵（空のグラデーション＋木だけ。夜は星を少し）
function drawOutside(tod) {
  const c = R.parts.outsideCanvas;
  const g = c.getContext('2d');
  const s = SKY[tod] || SKY.day;
  const W = c.width, H = c.height;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, s.top);
  grad.addColorStop(1, s.bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  if (tod === 'night') {
    g.fillStyle = 'rgba(255,255,240,0.8)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 97.3) % W, y = (i * 53.7) % (H * 0.55);
      g.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
  }
  // 遠くの木（うすい色）
  g.fillStyle = s.far;
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * W, r = 46 + (i % 3) * 14;
    g.beginPath(); g.arc(x, H * 0.62, r, 0, Math.PI * 2); g.fill();
  }
  g.fillRect(0, H * 0.62, W, H);
  // 近くの木（幹と丸い葉のかたまり）
  g.fillStyle = s.tree;
  const trees = [[0.12, 0.5, 70], [0.36, 0.44, 86], [0.62, 0.52, 64], [0.86, 0.42, 92]];
  trees.forEach(([fx, fy, r]) => {
    const x = fx * W, y = fy * H;
    g.fillRect(x - 7, y, 14, H - y);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x - r * 0.6, y + r * 0.35, r * 0.7, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + r * 0.6, y + r * 0.3, r * 0.72, 0, Math.PI * 2); g.fill();
  });
  g.fillRect(0, H * 0.82, W, H);
  R.parts.outsideTex.needsUpdate = true;
}

// v37：窓の外の絵（取り込んだ 窓_朝・窓_昼・窓_夕方・窓_夜。なければ仮の絵）
function windowImage(tod) {
  if (R.winCache[tod] !== undefined) return Promise.resolve(R.winCache[tod]);
  const A = window.FGAssets;
  if (!A || !WINDOW_KEYS[tod]) return Promise.resolve(null);
  return A.get(WINDOW_KEYS[tod] + ':1').then((rec) => {
    if (!rec || !rec.blob) return null;
    return new Promise((resolve) => {
      const url = URL.createObjectURL(rec.blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }).catch(() => null).then((img) => { R.winCache[tod] = img; return img; });
}

function drawWindow(tod) {
  drawOutside(tod);
  R.winSrc = 'painted';
  windowImage(tod).then((img) => {
    if (!img || R.tod !== tod) return;
    const c = R.parts.outsideCanvas;
    const g = c.getContext('2d');
    // 窓いっぱいに（はみ出す分は切る）
    const k = Math.max(c.width / img.width, c.height / img.height);
    const w = img.width * k, h = img.height * k;
    g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
    R.parts.outsideTex.needsUpdate = true;
    R.winSrc = 'image:' + tod;
  });
}

function applyTimeOfDay(force) {
  const tod = timeOfDay();
  if (!force && tod === R.tod) return;
  R.tod = tod;
  drawWindow(tod);
  applyLight45(force);   // v50：時間帯が変わったときは混ぜる（force＝開いた直後・確認用の切り替えは すぐ）
}

// v45：いまの光（時間帯と天気。昼間の雨・雪・くもりは rain の光）
function lightKey() {
  const tod = R.tod || timeOfDay();
  if (tod === 'night') {
    if (R.preview && R.preview.tod) return 'night';
    const h = new Date().getHours();
    return h >= LATE_HOUR || h < 5 ? 'late' : 'night';
  }
  const wt = R.parts.amb44 ? R.parts.amb44.weather : 'clear';
  if (isRain(wt) || wt === 'snow' || wt === 'cloudy') return 'rain';
  return tod;
}

// v50：二つの光の表を混ぜる（数は直線で、色も成分ごとに）
function mixLight(a, b, u) {
  const o = {};
  Object.keys(b).forEach((k) => {
    const x = a[k], y = b[k];
    o[k] = Array.isArray(y) ? y.map((v, i) => x[i] + (v - x[i]) * u) : x + (y - x) * u;
  });
  return o;
}
// v52：いまの時刻の光の表（時刻であいだを混ぜる）。確認用の時間帯（preview.tod）と雨・雪・曇りは前のとおり表をそのまま
function lightTarget(key) {
  if ((R.preview && R.preview.tod) || key === 'rain') return LIGHT45[key];
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  for (let i = 0; i < LIGHT_DAY.length - 1; i++) {
    const [h0, a] = LIGHT_DAY[i], [h1, b] = LIGHT_DAY[i + 1];
    if (h >= h0 && h < h1) {
      if (a === b) return LIGHT45[a];
      const u = (h - h0) / (h1 - h0);
      return mixLight(LIGHT45[a], LIGHT45[b], u * u * (3 - 2 * u));
    }
  }
  return LIGHT45[key];
}
function applyLight45(force) {
  const key = lightKey();
  const now = performance.now() / 1000;
  // 確認用の時間帯・天気が変わったときは LIGHT_FADE で混ぜる（force はすぐ）。ふだんは 1 秒ごとに、時刻の光へ LIGHT_TAU で寄せる
  const sig = key + '|' + ((R.preview && R.preview.tod) || '');
  if (!force && sig === R.lightSig && R.lightVrm === R.vrm && !R.lightFade && now - (R.lightAt || 0) < 1) return;
  const dtL = Math.min(5, now - (R.lightAt || now));
  R.lightAt = now;
  let P = lightTarget(key);
  if (force || !R.light45) R.lightFade = null;
  else if (sig !== R.lightSig) R.lightFade = { from: R.light45, t0: now };
  if (R.lightFade) {
    const G = R.lightFade, u = Math.min(1, (now - G.t0) / LIGHT_FADE);
    P = u >= 1 ? P : mixLight(G.from, P, u * u * (3 - 2 * u));
    if (u >= 1) R.lightFade = null;
  } else if (!force && R.light45) P = mixLight(R.light45, P, Math.min(1, dtL / LIGHT_TAU));
  R.lightSig = sig;
  const C = (a) => new R.T.Color(a[0], a[1], a[2]);
  const fading = true;   // v52：光は少しずつ変わり続けるので、キャラの材質は 2 秒ごとに合わせる
  R.lightKey = key;
  R.light45 = P;
  R.parts.sun.color.copy(C(P.sun));
  R.parts.sun.intensity = P.sunI;
  R.parts.sun.position.set(-0.6, P.sunY, -2.2);
  R.parts.amb.color.copy(C(P.sky));
  R.parts.amb.groundColor.copy(C(P.bounce));
  R.parts.fill.color.copy(C(P.sky));
  R.parts.lampLight.color.copy(C(kelvin(LAMP_K)));   // ランプはいつも暖色（v52：2800K）
  // v52：窓の内側の光（窓が部屋を照らす）
  if (!R.parts.winLight) {
    const W = WIN_LIGHT;
    R.parts.winLight = new R.T.PointLight(0xffffff, 0, W.distance, W.decay);
    R.parts.winLight.position.set(W.pos[0], W.pos[1], W.pos[2]);
    R.scene.add(R.parts.winLight);
  }
  R.parts.winLight.color.copy(C(kelvin(P.winK)));
  R.parts.winLight.intensity = P.winI * (R.charAt === 'bed' && R.lift === 0 ? 0.3 : 1);
  // ランプは夕方・夜・雨の日に点く（暖かいオレンジ。台座のルーン模様は点けたときだけかすかに紫）。v52：朝・昼は消す（点き具合 lampOn 0〜1）
  const lampOn = Math.max(0, Math.min(1, P.lampI / 0.9));
  const on = lampOn > 0.02;
  R.lampBase = on ? P.lampI - LIFT.lamp : 0;   // 部屋の明るさを足した後（applyLift）で lampI になる
  applyLift();
  // v45：石が強すぎて白い玉に見えた（1.6・ガラス 0.35）。橙の石が琥珀色のガラス越しに見える強さへ。
  // v52：消えているときは石とガラスを光らせず、石の色も暗く（本人「ランプ下の六角形が謎の光球に見える」）
  const st = R.parts.lampStone.material;
  if (!st.userData.c0 && st.color) st.userData.c0 = st.color.clone();
  // 点いているときは、すぐ横のランプの光を受けて白く飛ぶので、受ける色は 0 に寄せて自分の琥珀色だけで光らせる
  const dim = 0.25 * (1 - lampOn);
  if (st.userData.c0) st.color.copy(st.userData.c0).multiplyScalar(dim);
  if (st.shadeColorFactor) {
    if (!st.userData.sh0) st.userData.sh0 = st.shadeColorFactor.clone();
    st.shadeColorFactor.copy(st.userData.sh0).multiplyScalar(dim);
  }
  st.emissiveIntensity = 0.9 * lampOn;
  R.parts.lampGlass.material.opacity = 0.3 * lampOn;
  R.parts.lampGlass.visible = lampOn > 0.02;
  R.parts.lampRune.material.emissiveIntensity = 0.55 * lampOn;
  if (R.renderer) R.renderer.toneMappingExposure = 1.05 * P.exp;
  // キャラの縁の光は窓の光の色。影の色は照り返しの色へ少し寄せる（.vrm の MToon だけ）
  R.lightVrm = R.vrm;
  const lampOnV = Math.max(0, Math.min(1, P.lampI / 0.9));
  const wk = kelvin(P.winK), lkV = kelvin(LAMP_K);
  const shadeTint = wk.map((v, i) => (v * (1 - lampOnV) + lkV[i] * lampOnV) * CLOTH_LIGHT.dark);
  if (R.vrm && (!fading || !R.lightVrmAt || now - R.lightVrmAt > 2)) {   // v50：混ぜている間は 2 秒ごと
    R.lightVrmAt = now;
    R.vrm.scene.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => {
        if (!m || !m.isMToonMaterial) return;
        if (m.parametricRimColorFactor) m.parametricRimColorFactor.copy(C(P.rim));
        m.parametricRimFresnelPowerFactor = 5.0;
        m.parametricRimLiftFactor = 0.0;
        m.rimLightingMixFactor = 0.8;
        if (m.shadeColorFactor) {
          if (!m.userData.sh0) m.userData.sh0 = m.shadeColorFactor.clone();
          // v52：本人「紫の衣装と白袖だけ光を受けずステッカーのように浮く」。影の色を部屋の光の色（窓の色⇔ランプの色）で染め、少し暗く
          m.shadeColorFactor.copy(m.userData.sh0).multiply(C(shadeTint)).lerp(C(P.bounce), 0.2);
        }
        // 光と影の境目を少しやわらかく・影の側を少し広く（光を浴びて回り込む感じ）。もとの値から相対で
        if (m.userData.toony0 == null) { m.userData.toony0 = m.shadingToonyFactor; m.userData.shift0 = m.shadingShiftFactor; }
        if (m.userData.toony0 != null) m.shadingToonyFactor = m.userData.toony0 * CLOTH_LIGHT.toony;
        if (m.userData.shift0 != null) m.shadingShiftFactor = m.userData.shift0 + CLOTH_LIGHT.shift;
      });
    });
  }
  dragonRim();   // v52
  applyGrade(P);
}

// v41：時間帯の明るさに、部屋の明るさ（R.lift：0〜1）を足す
function applyLift() {
  const P = R.light45 || LIGHT45.day;
  const k = R.lift == null ? 1 : R.lift;
  // v45：おやすみのあと（k が 0）は、空の光を 6 割に落とす
  R.parts.amb.intensity = P.ambI * (0.6 + 0.4 * k);
  R.parts.fill.intensity = P.fillI + k * LIFT.fill * 0.6;
  // v54：壁の色と照り返し。おやすみのあと（k が 0）は 4 割に落とす
  const wm = R.parts.wallMat;
  if (wm && P.wall) {
    wm.color.set(COLORS.wall);
    wm.color.r *= P.wall[0]; wm.color.g *= P.wall[1]; wm.color.b *= P.wall[2];
    wm.emissive.set(COLORS.wall);
    wm.emissive.r *= P.wallC[0]; wm.emissive.g *= P.wallC[1]; wm.emissive.b *= P.wallC[2];
    wm.emissiveIntensity = P.wallE * (0.4 + 0.6 * k);
  }
  const on = R.lampBase > 0 ? 1 : 0;
  R.parts.lampLight.intensity = on * Math.max(0, R.lampBase + k * LIFT.lamp);
  R.parts.lampLight.distance = 3.2 + k * LIFT.lampReach;
}

// v45：画面の色づけ（弱め）・周辺減光・画面の下の網点。3D の絵の上に CSS の板を重ねるだけ（描く手間はほぼない）
function applyGrade(P) {
  const el = R.el;
  if (!el) return;
  let g = R.parts.grade;
  if (!g) {
    g = document.createElement('div');
    g.className = 'room-grade';
    g.innerHTML = '<i class="g-tint"></i><i class="g-lift"></i><i class="g-dots"></i><i class="g-vig"></i>';
    el.appendChild(g);
    R.parts.grade = g;
  }
  const c255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  g.style.setProperty('--g-tint', 'rgb(' + P.tint.map((v) => c255(v * 255)).join(',') + ')');
  g.style.setProperty('--g-tint-k', String(P.tintK));
  g.style.setProperty('--g-lift', 'rgb(' + P.lift.map(c255).join(',') + ')');
}

function buildRoom() {
  const T = R.T;
  const sc = R.scene;
  sc.background = new T.Color(0x1a1512);

  // 光：窓からの光（時間帯で色が変わる）と部屋の弱い光
  R.parts.amb = new T.HemisphereLight(0xfff0e0, 0x2a1d16, 0.6);
  sc.add(R.parts.amb);
  R.parts.sun = new T.DirectionalLight(0xffffff, 1);
  R.parts.sun.position.set(-0.6, 2.4, -2.2);
  sc.add(R.parts.sun);
  const fill = new T.DirectionalLight(0xffd9b0, 0.35);   // カメラ側からの弱い補助光（顔が真っ暗にならないように）
  fill.position.set(1.5, 1.6, 2.5);
  sc.add(fill);
  R.parts.fill = fill;

  // 壁と窓
  const L = LAYOUT;
  const wallMat = std(COLORS.wall, { roughness: 0.9 });
  R.parts.wallMat = wallMat;   // v54：時間帯で明るさを変える（applyLift）
  const w = L.window;
  const wallW = 10, wallH = 5;   // v37：右（ベッドの側）まで伸ばした
  const wz = L.wallZ;
  // 窓の穴をあけた壁（4枚の板で囲む）
  const left = w.x - w.w / 2, right = w.x + w.w / 2, bottom = w.y - w.h / 2, top = w.y + w.h / 2;
  const addWall = (x0, x1, y0, y1) => {
    const m = mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), wallMat, (x0 + x1) / 2, (y0 + y1) / 2, wz);
    sc.add(m);
  };
  addWall(-wallW / 2, left, -0.5, wallH);
  addWall(right, wallW / 2, -0.5, wallH);
  addWall(left, right, top, wallH);
  addWall(left, right, -0.5, bottom);
  // 窓の外（平らな絵1枚）
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  R.parts.outsideCanvas = cv;
  R.parts.outsideTex = new T.CanvasTexture(cv);
  R.parts.outsideTex.colorSpace = T.SRGBColorSpace;
  const outside = mesh(new T.PlaneGeometry(w.w * 1.5, w.h * 1.5), new T.MeshBasicMaterial({ map: R.parts.outsideTex }), w.x, w.y, wz - 0.6);
  sc.add(outside);
  R.parts.outsidePlane = outside;   // v44：取り込んだ窓の絵があるときだけ使う（ないときは 3D の浮島と飛行船。buildOutside）
  // v45：窓枠は参考の絵と同じ暗い縦の桟（両はしの太い枠と、3つに分ける細い桟2本）と、下の細い枠
  const frameMat = std(0x54402f, { roughness: 0.7 });   // v54：木の茶（前はほぼ黒の 0x2a2630。明るい壁の中で黒い柱に見えないように）
  const win = new T.Group();
  win.position.set(w.x, w.y, wz);
  const wadd = (m) => { m.position.x -= w.x; m.position.y -= w.y; m.position.z -= wz; win.add(m); };
  const bar = (x, bw) => wadd(mesh(new T.BoxGeometry(bw, w.h, 0.1), frameMat, x, w.y, wz + 0.03));
  bar(left, 0.12); bar(right, 0.12);
  [1 / 3, 2 / 3].forEach((k) => bar(left + w.w * k, 0.09));
  wadd(mesh(new T.BoxGeometry(w.w + 0.2, 0.06, 0.12), frameMat, w.x, bottom, wz + 0.03));
  sc.add(win);
  R.parts.windowGroup = win;

  // 床（木。v54：明るい壁に合わせて一段明るく。前は 0x2a1c14）
  const floor = mesh(new T.PlaneGeometry(12, 8), std(0x5e4330, { roughness: 0.85 }), 0.5, 0, 1);
  floor.rotation.x = -Math.PI / 2;
  sc.add(floor);

  // v37：ベッドの側の右の壁（部屋の角）
  const side = mesh(new T.PlaneGeometry(4.5, wallH + 0.5), wallMat, BED.sideWallX, wallH / 2 - 0.25, wz + 2.25);
  side.rotation.y = -Math.PI / 2;
  sc.add(side);

  // v45：壁掛け時計はなくした（本人の決定。時刻は左上の真鍮の額のホログラム）
  buildDesk();
  buildChair();
  buildLamp();
  buildCushion();
  buildGoggles();
  buildDeskProps();
  buildTimer();
  buildBed();
  buildShelf();
  buildInfoFrames();
  buildBedTable();
  buildMorningLight();
  buildDragon();
  buildAmbience();
  buildOutside();
  buildLook45();
}

// v45：L字の机（窓に沿った長い板と、キャラの前へのびる細い板）。仮の形（Blender の desk_l.glb があれば入れ替える）。
// まとまりの原点はワールドの原点（Blender でも同じ座標で作る）
function buildDesk() {
  const T = R.T;
  const top = LAYOUT.deskTop, th = 0.05;
  const g = new T.Group();
  const wood = std(COLORS.wood, { roughness: 0.55 });
  const legMat = std(COLORS.woodDark, { roughness: 0.65 });
  const slab = ([x0, x1, z0, z1]) => g.add(mesh(new T.BoxGeometry(x1 - x0, th, z1 - z0), wood, (x0 + x1) / 2, top - th / 2, (z0 + z1) / 2));
  const L = LAYOUT.ldesk.long, N = LAYOUT.ldesk.narrow;
  slab(L);
  slab(N);
  // 脚（手前の角だけ。奥は壁につく）と、長い板の前の幕板
  const leg = (x, z) => g.add(mesh(new T.BoxGeometry(0.05, top - th, 0.05), legMat, x, (top - th) / 2, z));
  leg(L[0] + 0.05, L[3] - 0.05); leg(L[1] - 0.05, L[3] - 0.05);
  leg(N[0] + 0.05, N[3] - 0.05); leg(N[1] - 0.05, N[3] - 0.05);
  g.add(mesh(new T.BoxGeometry(L[1] - N[1], 0.08, 0.02), legMat, (N[1] + L[1]) / 2, top - th - 0.04, L[3] - 0.03));
  // 手前のふち（真鍮の細い線）
  const rim = brassMat();
  const edge = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const e = mesh(new T.BoxGeometry(len, 0.012, 0.012), rim, (x0 + x1) / 2, top + 0.002, (z0 + z1) / 2);
    e.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    g.add(e);
  };
  if (N[0] - L[0] > 0.01) edge(L[0], L[3], N[0], L[3]);
  edge(N[1], L[3], L[1], L[3]);
  edge(N[1], N[2], N[1], N[3]);
  edge(N[0], N[3], N[1], N[3]);
  R.scene.add(g);
  R.parts.deskGroup = g;
}

// v45：丸みのあるゆったりした椅子（仮の形。Blender の chair_round.glb があれば入れ替える）。
// まとまりの原点は椅子の足もとの床の真ん中、正面は +Z（座る人の前）
// v52：本人「前景の赤い椅子が画面の約3分の1をのっぺり占め、顔より目立つ」。形と大きさ（キャラが座る高さ）は変えず、
// 布の色だけを変える（.glb の chair_cloth も同じ色に）。窓の光で椅子の手前は影になる
// v53：部屋の配色を 60-30-10 に。60＝木の茶と暗い壁・30＝青（服・窓の外）・10＝赤（クッションと毛布）と真鍮。
// 前は椅子の赤が画面の約 3 割で、青より多く目を取っていた。椅子は木と同じ仲間のこげ茶にする
// v54：明るい壁の前で暗い塊に見えたので、同じ茶のまま明るく（前は 0x3e322c）。ふちに布のわずかな照り
const CHAIR_COLOR = 0x68523f;
const CHAIR_TRIM = 0x3a2618;   // ふちのパイピングと縫い目
// v54：背もたれと頭のクッションの大きさ（もとの形に対する倍率と位置）。前の面（背中が当たる所）は動かさず、後ろだけ薄くする
const CHAIR_FIT = {
  back: { scale: [0.84, 0.78, 0.7], at: [0, 0.9, -0.13] },
  head: { scale: [0.85, 0.75, 0.75], at: [0, 1.2, -0.085] }
};
// ふちのパイピング（細い管）と、前の面の縫い目（点線）。部品の本当の表面を測って、その上に付ける。o は部品（大きさは o.scale）
function chairTrim(o) {
  const T = R.T, src = o.isMesh ? o : o.getObjectByProperty('isMesh', true);
  if (!src) return;
  const geo = src.geometry;
  geo.computeBoundingBox();
  const s = geo.boundingBox.getSize(new T.Vector3()).multiplyScalar(0.5);
  const probe = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster();
  const hit = (from, dir) => { ray.set(from, dir); const h = ray.intersectObject(probe, false)[0]; return h ? h.point : null; };
  const rim = [], seam = [], n = 72;
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2, x = Math.cos(a) * s.x, y = Math.sin(a) * s.y;
    if (i % 2 === 0) {
      const p = hit(new T.Vector3(x * 3, y * 3, s.z * 0.3), new T.Vector3(-x, -y, 0).normalize());
      if (p) rim.push(p);
    }
    const q = hit(new T.Vector3(x * 0.8, y * 0.8, s.z * 3), new T.Vector3(0, 0, -1));
    if (q) { q.z += s.z * 0.02; seam.push(q); }
  }
  probe.material.dispose();
  const mm = 1 / (o.scale.x || 1);   // 部品は伸び縮みしているので、管の太さ（m）をその分もどす
  if (rim.length > 8) src.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rim, true), 96, 0.0045 * mm, 6, true), std(CHAIR_TRIM, { roughness: 0.75 })));
  if (seam.length > 8) src.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(seam.slice(0, seam.length - seam.length % 2)), new T.LineBasicMaterial({ color: CHAIR_TRIM, transparent: true, opacity: 0.7 })));
}
function fitChairPart(o, F) {
  o.scale.multiply(new R.T.Vector3(F.scale[0], F.scale[1], F.scale[2]));
  o.position.set(F.at[0], F.at[1], F.at[2]);
}
function chairGlbOn(s) {
  const back = s.getObjectByName('chair_back'), head = s.getObjectByName('chair_head');
  if (back) { fitChairPart(back, CHAIR_FIT.back); chairTrim(back); }
  if (head) { fitChairPart(head, CHAIR_FIT.head); chairTrim(head); }
}
function buildChair() {
  const T = R.T;
  const C = LAYOUT.chair;
  const g = new T.Group();
  const cloth = std(CHAIR_COLOR, { roughness: 0.85 });
  const dark = std(0x2b2420, { roughness: 0.5, metalness: 0.3 });
  const blob = (rx, ry, rz, x, y, z, rotX) => {
    const s = mesh(new T.SphereGeometry(1, 40, 28), cloth, x, y, z);
    s.scale.set(rx, ry, rz);
    if (rotX) s.rotation.x = rotX;
    g.add(s);
    return s;
  };
  blob(0.34, 0.1, 0.32, 0, 0.47, 0.1);                 // 座面（ふっくら）
  const back = blob(0.38, 0.54, 0.17, 0, 0.98, -0.18, -0.18);   // 背もたれ（丸い）
  const head = blob(0.2, 0.1, 0.09, 0, 1.38, -0.1, -0.18);      // 頭のクッション
  fitChairPart(back, CHAIR_FIT.back); chairTrim(back);
  fitChairPart(head, CHAIR_FIT.head); chairTrim(head);
  [-1, 1].forEach((sx) => {
    blob(0.07, 0.07, 0.26, sx * 0.33, 0.66, 0.05);     // ひじかけ
    blob(0.06, 0.12, 0.06, sx * 0.33, 0.55, 0.05);
  });
  g.add(mesh(new T.CylinderGeometry(0.03, 0.03, 0.34, 16), dark, 0, 0.22, 0.08));
  g.add(mesh(new T.CylinderGeometry(0.28, 0.3, 0.04, 32), dark, 0, 0.04, 0.08));
  const at = charLocal(0, -C.back);
  g.position.set(at[0], 0, at[1]);
  g.rotation.y = LAYOUT.charYaw;
  g.scale.setScalar(C.scale);
  R.scene.add(g);
  R.parts.chairGroup = g;
}

// ランプ（真鍮の台座とアームにガラスの球。中で魔法の石が浮いて回る。夜だけ点く）
// v37：枕元のランプも同じ作りを小さくしたもの（makeLamp）
function buildLamp() {
  const [x, z] = charLocal(place().lamp[0], place().lamp[2]);
  const L = makeLamp(1.0);    // v45：左上の額にかからないよう 1.35 → 1.0（ランプの頭が額の下に来る）
  L.group.position.set(x, LAYOUT.deskTop, z);
  R.parts.lampGroup = L.group;   // v44：縦と横で置き場所を変える
  R.parts.lampLight = L.light;
  R.parts.lampStone = L.stone;
  R.parts.lampGlass = L.glass;
  R.parts.lampRune = L.rune;
}

// v45：ランプのガラス。照らされると白くとぶので光を受けない材質で、点くと橙にほんのり光る（足し算）。opacity は点け消しで変える
function lampGlassMat() {
  return new R.T.MeshBasicMaterial({ color: 0xffa860, transparent: true, opacity: 0.14, blending: R.T.AdditiveBlending, depthWrite: false });
}

function makeLamp(scale) {
  const T = R.T;
  const g = new T.Group();
  g.scale.setScalar(scale);
  const b = brassMat();
  g.add(mesh(new T.CylinderGeometry(0.075, 0.09, 0.025, 28), b, 0, 0.0125, 0));
  const rune = mesh(new T.TorusGeometry(0.082, 0.004, 6, 40), std(0x2a1d3a, { emissive: COLORS.purple, emissiveIntensity: 0 }), 0, 0.027, 0);
  rune.rotation.x = Math.PI / 2;
  g.add(rune);
  const arm = mesh(new T.CylinderGeometry(0.01, 0.01, 0.34, 10), b, 0.02, 0.18, 0);
  arm.rotation.z = -0.12;
  g.add(arm);
  const arm2 = mesh(new T.CylinderGeometry(0.009, 0.009, 0.16, 10), b, 0.08, 0.36, 0);
  arm2.rotation.z = -1.0;
  g.add(arm2);
  const glass = mesh(new T.SphereGeometry(0.07, 24, 16), lampGlassMat(), 0.15, 0.36, 0);
  g.add(glass);
  g.add(mesh(new T.CylinderGeometry(0.03, 0.035, 0.02, 16), b, 0.15, 0.43, 0));
  const stone = mesh(new T.OctahedronGeometry(0.026, 0), std(0xffb060, { emissive: COLORS.lampWarm, emissiveIntensity: 0, roughness: 0.3 }), 0.15, 0.36, 0);
  g.add(stone);
  const light = new T.PointLight(COLORS.lampWarm, 0, 3.2, 1.6);
  light.position.set(0.15, 0.36, 0);
  g.add(light);
  R.scene.add(g);
  return { group: g, light: light, stone: stone, glass: glass, rune: rune };
}

// ランプを点ける・消す（on：0〜1）
function setLamp(L, on, power) {
  L.light.intensity = on * power;
  L.stone.material.emissiveIntensity = 0.05 + on * 1.55;
  L.glass.material.opacity = 0.05 + on * 0.25;
  L.rune.material.emissiveIntensity = on * 0.55;
}

// ---------- v37：ベッド（木の枠に厚手の毛布。頭は右） ----------
function buildBed() {
  const T = R.T;
  const B = BED;
  const g = new T.Group();
  const wood = std(COLORS.wood, { roughness: 0.6 });
  const woodDark = std(COLORS.woodDark, { roughness: 0.6 });
  const zBack = LAYOUT.wallZ, zFront = zBack + B.depth, zMid = (zBack + zFront) / 2;
  const len = B.x1 - B.x0, midX = (B.x0 + B.x1) / 2;
  // v44：枠・マットレス・枕は1つのまとまり（frame）にして、取り込んだ .glb と入れ替えられるようにする。布団と背もたれの枕は動くので別
  const bedG = g;
  const frame = new T.Group();
  bedG.add(frame);
  {
  const g = frame;
  // 枠（手前の横板・脚・頭側の板）
  g.add(mesh(new T.BoxGeometry(len + 0.06, B.frameTop, 0.05), wood, midX, B.frameTop / 2, zFront - 0.02));
  g.add(mesh(new T.BoxGeometry(len + 0.06, 0.03, 0.06), woodDark, midX, B.frameTop + 0.005, zFront - 0.02));
  [B.x0, B.x1].forEach((x) => g.add(mesh(new T.BoxGeometry(0.07, B.frameTop, 0.07), woodDark, x, B.frameTop / 2, zFront - 0.03)));
  g.add(mesh(new T.BoxGeometry(0.07, 0.62, B.depth + 0.04), wood, B.x0 - 0.035, 0.31, zMid));   // 足側の板
  const head = mesh(new T.BoxGeometry(0.07, 1.0, B.depth + 0.04), wood, B.x1 + 0.035, 0.5, zMid);
  g.add(head);
  g.add(mesh(new T.CylinderGeometry(0.04, 0.04, B.depth + 0.08, 12), woodDark, B.x1 + 0.035, 1.0, zMid).rotateX(Math.PI / 2));
  // 敷き布団（マットレス）
  g.add(mesh(new T.BoxGeometry(len, B.mattressTop - B.frameTop, B.depth - 0.02), std(0xe4dccb, { roughness: 0.95 }), midX, (B.frameTop + B.mattressTop) / 2, zMid));
  // 頭の枕（平たい）
  const pillow = mesh(new T.SphereGeometry(0.2, 20, 12), std(0xf2ece0, { roughness: 0.95 }), B.pillow.x, B.mattressTop, zMid);
  pillow.scale.set(1, (B.pillow.top - B.mattressTop) / 0.2, 1.35);
  g.add(pillow);
  }
  R.parts.bedFrame = frame;
  // 背もたれの枕（上半身の角度にそって動く。fitBedding）
  const rest = mesh(new T.SphereGeometry(0.5, 24, 14), std(0xe9e0cf, { roughness: 0.95 }), 0, 0, zMid);   // ふっくらした楕円の枕
  rest.scale.set(B.backrest.len, B.backrest.thick, B.depth * 0.5);
  g.add(rest);
  // 掛け布団（厚手）：脚の上（ふくらみ・手前に垂れた部分）と、体の上（上半身にそって動く）・端の折り返し
  const blanket = std(0x6a2f3a, { roughness: 1 });
  const zb = B.hips[2];
  const legs = new T.Group();
  const legLen = B.hips[0] - B.x0 + 0.02;
  // 平らな部分：マットレス全体を足から布団の端まで覆う（長さは fitBedding）
  const base = mesh(new T.BoxGeometry(1, B.legTop - 0.06 - B.mattressTop, B.depth + 0.02), blanket, 0, (B.legTop - 0.06 + B.mattressTop) / 2, zMid);
  g.add(base);
  const bump = mesh(new T.CapsuleGeometry(0.15, legLen - 0.3, 6, 16), blanket, B.x0 + legLen / 2 + 0.05, B.legTop - 0.063, zb);
  bump.rotation.z = Math.PI / 2;
  bump.scale.set(0.42, 1, 1);
  legs.add(bump);
  g.add(legs);
  const drape = mesh(new T.BoxGeometry(1, 0.4, 0.05), blanket, 0, 0, zFront + 0.02);   // 手前に垂れた部分（長さは fitBedding）
  g.add(drape);
  const torso = new T.Group();   // 原点＝腰。上半身にそって +x
  // 体の上のふくらみ（横に寝かせたカプセル。長さ・高さは fitBedding）
  const top = mesh(new T.CapsuleGeometry(0.5, 3, 8, 20), blanket, 0, 0, 0);
  top.rotation.z = -Math.PI / 2;
  torso.add(top);
  const fold = mesh(new T.CylinderGeometry(0.03, 0.03, B.blanketHalfW * 1.4, 14), std(0x8a4a52, { roughness: 1 }), 1, 0, 0);
  fold.rotation.x = Math.PI / 2;
  fold.scale.set(1.5, 1, 0.6);   // 平たい折り返し
  torso.add(fold);
  g.add(torso);
  R.scene.add(g);
  R.parts.bed = g;
  R.parts.bedding = { rest: rest, base: base, legs: legs, drape: drape, torso: torso, top: top, fold: fold, up: B.blanketUp.sleep * 0.48, zMid: zMid, zFront: zFront };
}

// v38：掛け布団・背もたれの枕・ドラゴンを、いまの上半身の角度（R.bedRecline）に合わせる
function fitBedding(dt) {
  const T = R.T;
  const B = BED;
  const P = R.parts.bedding;
  if (!P) return;
  const d = phaseNow();
  const key = R.seq && R.seq.name === 'wake' ? 'wake' : (B.blanketUp[d.phase] != null ? d.phase : 'sleep');
  const want = B.blanketUp[key] * (R.bodyLen || 0.48);
  P.up += (want - P.up) * Math.min(1, (dt || 1) * 1.6);
  const th = R.charAt === 'bed' ? R.bedRecline : B.recline.sleep;
  const c = Math.cos(th), sn = Math.sin(th);
  const hx = B.hips[0], hy = B.hips[1];
  const at = (along, normal) => [hx + along * c - normal * sn, hy + along * sn + normal * c];
  // 背もたれの枕：背中の線（腰から -backDepth）の下に、上半身の角度で
  const br = B.backrest;
  const [rx, ry] = at(br.from + br.len / 2, -B.backDepth - br.thick / 2);
  P.rest.position.set(rx, ry, P.zMid);
  P.rest.rotation.set(0, 0, th);
  // 体の上のふくらみ：腰（少し脚の側から）から上半身にそって P.up まで。いちばん高いところはおなか（+frontDepth）の上に blanketThick
  P.torso.position.set(hx, hy, B.hips[2]);
  P.torso.rotation.set(0, 0, th);
  const from = -0.2, rise = B.frontDepth + B.blanketThick;
  const span = Math.max(0.05, P.up - from);
  P.top.scale.set(rise / 0.5, span / 4, B.blanketHalfW / 0.5);   // カプセルの全長は 4（半径 0.5 ×2 ＋ 長さ 3）
  P.top.position.set((from + P.up) / 2, 0, 0);
  P.fold.position.set(P.up - span / 8, rise * 0.72, 0);   // 端の折り返し（丸くなり始めるところ）
  // 平らな部分と手前に垂れた部分：足から布団の端まで
  const endX = Math.max(at(P.up, 0)[0], hx);
  const dl = endX - B.x0 + 0.02;
  P.base.scale.x = dl;
  P.base.position.x = B.x0 - 0.01 + dl / 2;
  P.drape.scale.x = dl;
  P.drape.position.set(B.x0 - 0.01 + dl / 2, (B.legTop - 0.06 + 0.3) / 2 + 0.02, P.zFront + 0.02);
  P.drape.scale.y = (B.legTop - 0.06 - 0.3) / 0.4;
  // ドラゴン：おなかのあたりの布団の上
  const D = R.parts.dragon;
  if (D && D.at === 'bed') {
    const [dx, dy] = at(B.dragonAlong, B.frontDepth + B.blanketThick);
    D.group.position.set(dx, Math.max(dy, B.legTop) - 0.005, B.hips[2] + 0.05);
  }
  fitBlanketGlb(dt);
}

// ヘッドボードの上の小さな壁棚（浮かぶ結晶のパズル・小さな真鍮の計器・観葉植物）
function buildShelf() {
  const T = R.T;
  const S = BED.shelf;
  const g = new T.Group();
  g.position.set(S.x, S.y, LAYOUT.wallZ);
  g.add(mesh(new T.BoxGeometry(S.w, 0.03, 0.17), std(COLORS.woodDark, { roughness: 0.55 }), 0, 0, 0.085));
  [-1, 1].forEach((sx) => g.add(mesh(new T.BoxGeometry(0.02, 0.08, 0.02), brassMat(), sx * (S.w / 2 - 0.06), -0.05, 0.03)));
  // 浮かぶ結晶
  const crystal = mesh(new T.OctahedronGeometry(0.04, 0), new T.MeshStandardMaterial({ color: 0xd9ccff, emissive: COLORS.purple, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.9 }), -0.22, 0.12, 0.09);
  crystal.scale.set(0.8, 1.3, 0.8);
  g.add(crystal);
  // 小さな真鍮の計器
  const gauge = new T.Group();
  gauge.add(mesh(new T.CylinderGeometry(0.045, 0.05, 0.03, 20), brassMat()).rotateX(Math.PI / 2));
  gauge.add(mesh(new T.CircleGeometry(0.036, 20), std(0xf0e2c0, { roughness: 0.5 }), 0, 0, 0.016));
  const gn = mesh(new T.BoxGeometry(0.004, 0.03, 0.002), new T.MeshBasicMaterial({ color: 0x8a2a1a }), 0, 0.01, 0.018);
  gauge.add(gn);
  gauge.position.set(0.02, 0.065, 0.08);
  g.add(gauge);
  // 観葉植物
  const plant = new T.Group();
  plant.add(mesh(new T.CylinderGeometry(0.04, 0.03, 0.07, 14), std(0x9a5a3a, { roughness: 0.8 }), 0, 0.035, 0));
  const leaf = std(0x3f7a4a, { roughness: 0.8 });
  [[0, 0.1, 0, 0.045], [-0.03, 0.13, 0.01, 0.035], [0.03, 0.12, -0.01, 0.038], [0.005, 0.16, 0.0, 0.03]].forEach(([x, y, z, r]) => plant.add(mesh(new T.SphereGeometry(r, 10, 8), leaf, x, y, z)));
  plant.position.set(0.24, 0.015, 0.08);
  g.add(plant);
  R.scene.add(g);
  R.parts.shelf = { group: g, crystal: crystal, needle: gn };
}

// v38：ベッドの手前（頭の側）の小さな丸い机。ランプと、おやすみのあとは読んでいた本を置く
// ---------- v45：日付と時刻の額（窓の左の柱と、ベッドの壁棚のとなり） ----------
function makeInfoFrame(S) {
  const T = R.T;
  const g = new T.Group();
  g.position.set(S.x, S.top, S.z);
  const brass = brassMat();
  const bar = 0.026;
  const glass = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x061a20, transparent: true, opacity: 0.82, depthWrite: false }));
  // 走査線とふちの光（文字は HTML。ここは画面の地だけ）
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 128;
  const c = cv.getContext('2d');
  for (let y = 0; y < 128; y += 4) { c.fillStyle = 'rgba(127,232,255,0.07)'; c.fillRect(0, y, 64, 2); }
  const tex = new T.CanvasTexture(cv);
  tex.wrapT = T.RepeatWrapping;
  const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, color: 0x7fe8ff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.z = 0.002;
  const bars = [0, 1, 2, 3].map(() => new T.Mesh(new T.BoxGeometry(1, 1, 0.022), brass));
  const rivetGeo = new T.SphereGeometry(0.009, 8, 6);
  const rivets = [0, 1, 2, 3].map(() => new T.Mesh(rivetGeo, brass));
  const nail = mesh(new T.SphereGeometry(0.012, 8, 6), brass, 0, 0.16, -0.01);
  const chainMat = std(0x8a6a2c, { metalness: 0.8, roughness: 0.4 });
  const chains = [-1, 1].map(() => new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 1, 5), chainMat));
  [glass, glow, nail].concat(bars, rivets, chains).forEach((m) => g.add(m));
  R.scene.add(g);
  const F = { group: g, spec: S, w: S.w, h: S.w * INFO.aspect };
  F.size = (aspect) => {
    const w = S.w, h = Math.max(0.12, w * aspect);
    F.h = h;
    glass.scale.set(w, h, 1); glass.position.set(0, -h / 2, 0);
    glow.scale.set(w, h, 1); glow.position.set(0, -h / 2, 0.002);
    tex.repeat.set(1, h / 0.12); tex.needsUpdate = true;
    const o = bar / 2;
    bars[0].scale.set(w + bar * 2, bar, 1); bars[0].position.set(0, o, 0.004);
    bars[1].scale.set(w + bar * 2, bar, 1); bars[1].position.set(0, -h - o, 0.004);
    bars[2].scale.set(bar, h, 1); bars[2].position.set(-w / 2 - o, -h / 2, 0.004);
    bars[3].scale.set(bar, h, 1); bars[3].position.set(w / 2 + o, -h / 2, 0.004);
    [[-1, 0], [1, 0], [-1, -h], [1, -h]].forEach(([sx, y], i) => rivets[i].position.set(sx * (w / 2 + o), y + (y ? -o : o), 0.016));
    // 釘から額の上の両端へ、鎖を V の字に
    const top = new T.Vector3(0, 0.16, -0.005);
    [-1, 1].forEach((sx, i) => {
      const end = new T.Vector3(sx * (w / 2 - 0.02), o, 0);
      const len = top.distanceTo(end);
      chains[i].scale.set(1, len, 1);
      chains[i].position.copy(top).add(end).multiplyScalar(0.5);
      chains[i].rotation.set(0, 0, Math.atan2(end.y - top.y, end.x - top.x) - Math.PI / 2);
    });
  };
  F.size(INFO.aspect);
  return F;
}

function buildInfoFrames() {
  R.parts.info = { desk: makeInfoFrame(INFO.desk), bed: makeInfoFrame(INFO.bed), aspect: INFO.aspect };
  // v51：日付と時刻は画面の左上に固定（本人「場所に関係なく全て左上に」。app.js・room.css の .room-info.pinned）。壁の額は出さない
  R.parts.info.desk.group.visible = false;
  R.parts.info.bed.group.visible = false;
}

// 中の画面の四隅（左上・右上・右下・左下）を、絵の左上からの CSS の px で返す。カメラが移るあいだは null（文字を消す）
function infoQuad() {
  if (!R.started || !R.camera || !R.renderer || !R.parts.info || R.camAnim) return null;
  const T = R.T;
  const F = R.parts.info[R.view === 'bed' ? 'bed' : 'desk'];
  const el = R.renderer.domElement;
  const cw = el.clientWidth, ch = el.clientHeight;
  const S = F.spec, w = S.w, h = F.h;
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]].map(([x, y]) => {
    const p = new T.Vector3(S.x + x, S.top + y, S.z + 0.004).project(R.camera);
    return [+((p.x + 1) / 2 * cw).toFixed(1), +((1 - p.y) / 2 * ch).toFixed(1), p.z];
  });
  if (pts.some((p) => p[2] > 1)) return null;
  return { view: R.view, quad: pts.map((p) => [p[0], p[1]]) };
}

function pushInfo() {
  if (!R.onInfo) return;
  const q = infoQuad();
  const key = q ? JSON.stringify(q) : '';
  if (key === R.infoKey) return;
  R.infoKey = key;
  R.onInfo(q);
}

function buildBedTable() {
  const T = R.T;
  const S = BED.table;
  const g = new T.Group();
  g.position.set(S.x, 0, S.z);
  R.parts.bedTableGroup = g;   // v44：取り込んだ .glb と入れ替える（本はそのまま）
  const wood = std(COLORS.wood, { roughness: 0.6 });
  const woodDark = std(COLORS.woodDark, { roughness: 0.6 });
  g.add(mesh(new T.CylinderGeometry(S.r, S.r, 0.03, 32), wood, 0, S.h - 0.015, 0));
  g.add(mesh(new T.CylinderGeometry(S.r * 1.02, S.r * 1.02, 0.008, 32), brassMat(), 0, S.h - 0.032, 0));   // 真鍮のふち
  g.add(mesh(new T.CylinderGeometry(0.025, 0.035, S.h - 0.04, 12), woodDark, 0, (S.h - 0.04) / 2 + 0.02, 0));
  [0, 1, 2].forEach((i) => {
    const a = i * Math.PI * 2 / 3;
    const foot = mesh(new T.BoxGeometry(0.16, 0.025, 0.03), woodDark, Math.cos(a) * 0.07, 0.0125, Math.sin(a) * 0.07);
    foot.rotation.y = -a;
    g.add(foot);
  });
  // 読んでいた本（おやすみのあと、閉じて机の上に置く）
  const book = new T.Group();
  book.add(mesh(new T.BoxGeometry(0.15, 0.024, 0.11), std(0x5a2a2a, { roughness: 0.7 }), 0, 0.012, 0));
  book.add(mesh(new T.BoxGeometry(0.142, 0.018, 0.104), std(0xf1e6cf, { roughness: 0.9 }), 0.004, 0.012, 0));
  book.position.set(-0.05, S.h, 0.07);
  book.rotation.y = 0.5;
  book.visible = false;
  g.add(book);
  R.scene.add(g);
  // 小さなランプ（机のランプを小さくしたもの・真鍮とガラス玉・暖かいオレンジ）。ガラスの玉はベッドの方（奥）へ
  const L = makeLamp(0.72);
  L.group.position.set(S.x + 0.06, S.h, S.z - 0.05);
  L.group.rotation.y = Math.PI * 0.6;
  L.light.distance = 2.4;
  R.parts.bedLamp = L;
  R.parts.tableBook = book;
  R.bedLampOn = 0;
}

// 朝の光：左（窓の方）から差し込み、壁に窓枠の形の光が落ちる（窓そのものは映さない）
function buildMorningLight() {
  const T = R.T;
  const sun = new T.DirectionalLight(0xffd9a8, 0);
  sun.position.set(0.4, 2.3, 0.4);
  sun.target.position.set(3.4, 0.6, -1.1);
  R.scene.add(sun);
  R.scene.add(sun.target);
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  // 斜めに落ちた窓枠の形（4枚のガラスの光と十字の桟。ふちはぼかす）
  c.filter = 'blur(3px)';
  c.fillStyle = 'rgba(255,214,150,0.95)';
  const pane = (x, y, w, h) => { c.beginPath(); c.moveTo(x + 22, y); c.lineTo(x + w + 22, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill(); };
  pane(30, 30, 88, 88); pane(130, 30, 88, 88); pane(30, 130, 88, 88); pane(130, 130, 88, 88);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const patch = mesh(new T.PlaneGeometry(0.95, 0.95), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), 3.05, 1.62, LAYOUT.wallZ + 0.006);
  R.scene.add(patch);
  R.parts.morning = { sun: sun, patch: patch, level: 0 };
  // ベッドの場面のときだけの弱い明かり（手前の左から。顔と毛布が真っ暗にならないように）
  const fill = new T.PointLight(0xc8c0e0, 0, 4.5, 1.2);
  fill.position.set(2.3, 1.7, 0.4);
  R.scene.add(fill);
  R.parts.bedFill = fill;
}

// ---------- v37：ドラゴン（仮の形。手のひらに乗るくらいの丸い黒い子どものドラゴン。本番は段階5で Blender） ----------
function buildDragon() {
  const T = R.T;
  const g = new T.Group();
  const black = std(0x1b1a20, { roughness: 0.8 });
  const belly = std(0x3a3640, { roughness: 0.85 });
  const body = new T.Group();
  g.add(body);
  const torso = mesh(new T.SphereGeometry(0.05, 18, 14), black, 0, 0.045, 0);
  torso.scale.set(1.1, 0.9, 1);
  body.add(torso);
  const tummy = mesh(new T.SphereGeometry(0.036, 14, 10), belly, 0, 0.04, 0.025);
  body.add(tummy);
  // 頭（体とほぼ同じ大きさ）・赤い丸い目・小さく丸い角2本
  const head = new T.Group();
  head.position.set(0.045, 0.06, 0.02);
  head.add(mesh(new T.SphereGeometry(0.047, 18, 14), black));
  const eyeMat = new T.MeshBasicMaterial({ color: 0xd8202a });
  const eyes = [];
  [-1, 1].forEach((sz) => {
    const e = mesh(new T.SphereGeometry(0.012, 10, 8), eyeMat, 0.03, 0.008, sz * 0.022);
    head.add(e);
    eyes.push(e);
    head.add(mesh(new T.SphereGeometry(0.011, 8, 6), std(0x2e2b33, { roughness: 0.6 }), -0.008, 0.045, sz * 0.022));
  });
  body.add(head);
  // 首輪（細い真鍮）と水色に光る小さなチャーム
  const collar = mesh(new T.TorusGeometry(0.03, 0.004, 6, 20), brassMat(), 0.03, 0.035, 0.012);
  collar.rotation.y = Math.PI / 2;
  body.add(collar);
  body.add(mesh(new T.SphereGeometry(0.007, 8, 6), new T.MeshBasicMaterial({ color: COLORS.cyan }), 0.05, 0.022, 0.014));
  // 柔らかい膜の翼（枠なし。内側はほんのり深い赤）
  const wings = [];
  [-1, 1].forEach((sz) => {
    const w = new T.Group();
    w.position.set(-0.01, 0.08, sz * 0.03);
    const outer = mesh(new T.CircleGeometry(0.035, 12, 0, Math.PI), black, 0, 0, 0);
    outer.material = std(0x1b1a20, { roughness: 0.8, side: T.DoubleSide });
    const inner = mesh(new T.CircleGeometry(0.03, 12, 0, Math.PI), std(0x5a1420, { roughness: 0.8, side: T.DoubleSide }), 0, 0.002, sz * 0.001);
    w.add(outer); w.add(inner);
    w.rotation.set(sz * 0.4, 0, 0.3);
    body.add(w);
    wings.push(w);
  });
  // 短く丸い尻尾と、先の小さな歯車の輪
  const tail = mesh(new T.TorusGeometry(0.045, 0.012, 8, 16, Math.PI * 0.9), black, -0.02, 0.025, 0);
  tail.rotation.set(Math.PI / 2, 0, Math.PI * 0.55);
  body.add(tail);
  const gear = mesh(new T.TorusGeometry(0.011, 0.003, 6, 12), brassMat(), -0.05, 0.02, -0.045);
  body.add(gear);
  // 短い手足
  [[0.03, 0.03], [0.03, -0.03], [-0.03, 0.03], [-0.03, -0.03]].forEach(([x, z]) => body.add(mesh(new T.SphereGeometry(0.014, 8, 6), black, x, 0.008, z)));
  R.scene.add(g);
  R.parts.dragon = { group: g, body: body, head: head, eyes: eyes, wings: wings, gear: gear, tummy: tummy, nap: 'belly', at: 'desk', awake: 0 };
}

// ドラゴンの置き場所：机ではクッション、ベッドではキャラの体の上（布団の上）
function placeDragon(at) {
  const D = R.parts.dragon;
  if (!D) return;
  if (D.at !== at) { D.nap = 'belly'; D.napAt = null; }   // v59：場面が変わったら、まずヘソ天から
  D.at = at;
  D.mv = { spot: 'cushion', trip: null, ph: 0, roll: 0 };   // v51：場面が変わったらクッションへ戻す
  if (at === 'bed') {
    D.group.rotation.set(0, -0.5, 0);
    fitBedding(1);
  } else {
    const [x, z] = charLocal(place().cushion[0], place().cushion[2]);
    D.group.position.set(x, LAYOUT.deskTop + CUSHION_FIT.nest, z);
    D.group.rotation.set(0, LAYOUT.charYaw + 1.9, 0);
  }
}

// ---------- v43：空気（ランプの光の中のほこり・ランプのにじむ光・ときどき窓の外の雨や雪） ----------
// ---------- v45：見た目（窓のにじみ・机の日だまり・接地の影） ----------
function buildLook45() {
  const T = R.T;
  const w = LAYOUT.window, wz = LAYOUT.wallZ;
  // 窓のにじみ：窓の前にやわらかい光の板（足し算）。キャラや物が前にあれば隠れる
  const glow = new T.Mesh(new T.PlaneGeometry(w.w * 1.25, w.h * 1.15), new T.MeshBasicMaterial({ map: softDotTex('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.35)'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.set(w.x, w.y, wz + 0.08);
  R.scene.add(glow);
  // v54：窓から差し込む光。窓の3枚のガラスの形を、日の向き（SUNBEAM）に沿って机・床・ベッドへ写す。影の計算はせず、
  // 「この場所へ届く光は、窓のどこを通ったか」を絵の座標（uv）にして1枚の窓の絵を貼るだけ。もとの色に掛け算で明るくする（白くかぶらない）
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, 256, 128);
  const fall = c.createLinearGradient(0, 0, 0, 128);   // 窓の上の方を通った光（部屋の奥まで届く）ほど弱く
  fall.addColorStop(0, '#4a4a4a'); fall.addColorStop(1, '#fff');
  c.filter = 'blur(2.5px)';
  c.fillStyle = fall;
  for (let i = 0; i < 3; i++) c.fillRect(256 * i / 3 + 7, 6, 256 / 3 - 14, 114);
  const ptex = new T.CanvasTexture(cv);
  const beamMat = new T.MeshBasicMaterial({ map: ptex, color: 0x000000, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, side: T.DoubleSide });
  beamMat.blending = T.CustomBlending;
  beamMat.blendSrc = T.DstColorFactor; beamMat.blendDst = T.OneFactor;
  beamMat.blendSrcAlpha = T.ZeroFactor; beamMat.blendDstAlpha = T.OneFactor;
  const patch = new T.Group();
  R.scene.add(patch);
  const flat = ([x0, x1, z0, z1], y) => {
    const g = new T.BufferGeometry(), p = [], uv = [];
    [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].forEach(([x, z]) => { p.push(x, y, z); uv.push.apply(uv, sunUv(x, y, z)); });
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    const m = new T.Mesh(g, beamMat);
    m.renderOrder = -1;   // 接地の影より先に描く（影が光で消えない）
    patch.add(m);
  };
  flat(LAYOUT.ldesk.long, LAYOUT.deskTop + 0.002);
  flat(LAYOUT.ldesk.narrow, LAYOUT.deskTop + 0.002);
  flat([-0.3, 3.4, -0.06, 1.6], 0.004);   // 床（長い机の影になる所は除く）
  // 接地の影：物の下のやわらかい暗がり（放射グラデーションの板）
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const s = sc.getContext('2d');
  const gr = s.createRadialGradient(64, 64, 4, 64, 64, 64);
  // v54：物のふちの所（半径の 約 7 割）まで濃く、そこから外へ薄れる。前は濃い所が物の下に隠れて、ふちの外がほとんど暗くならなかった
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.78, 'rgba(0,0,0,0.36)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = gr; s.fillRect(0, 0, 128, 128);
  const stex = new T.CanvasTexture(sc);
  const blobMat = (k) => new T.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false, opacity: k, color: 0x1c1016, polygonOffset: true, polygonOffsetFactor: -2 });
  const blobs = new T.Group();
  R.scene.add(blobs);
  const hands = ['leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand'].map((n) => {
    const m = new T.Mesh(new T.PlaneGeometry(0.22, 0.16), blobMat(0.55));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.userData.bone = n;
    R.scene.add(m);
    return m;
  });
  R.parts.look = { glow: glow, patch: patch, beamMat: beamMat, blobs: blobs, blobMat: blobMat, hands: hands, at: -99 };
}

// v54：窓から差す日の向き（下へ 1 m 進むあいだに、左へ・部屋の中へ何 m 進むか）。接地の影のずれと、差し込む光で同じ向きを使う
const SUNBEAM = { dir: [-1.35, -1, 0.9], gain: 0.42 };
// 場所 → その光が通った窓の上の位置（0〜1。窓の外なら 0〜1 の外＝絵のふちの黒＝光なし）
function sunUv(x, y, z) {
  const w = LAYOUT.window, d = SUNBEAM.dir, k = (z - LAYOUT.wallZ) / d[2];
  return [(x - d[0] * k - (w.x - w.w / 2)) / w.w, (y - d[1] * k - (w.y - w.h / 2)) / w.h];
}
// ベッドの上に落ちる光。毛布の形にそわせ、毛布が替わったときだけ作り直す
function bedBeam() {
  const L = R.parts.look, B = R.parts.bedding;
  const bl = R.blankets && R.blanketId && R.blankets[R.blanketId];
  const key = [R.blanketId || '-', Boolean(bl), Boolean(R.models && R.models.bed), Math.round((R.blanketFlat || 0) * 4)].join();
  if (L.bedKey === key) return;
  L.bedKey = key;
  if (!L.bed) { L.bed = new R.T.Mesh(new R.T.BufferGeometry(), L.beamMat); L.bed.renderOrder = -1; L.patch.add(L.bed); }
  L.bed.geometry.dispose();
  L.bed.geometry = drapeOver([BED.x0 + 0.02, 3.1, LAYOUT.wallZ + 0.05, LAYOUT.wallZ + BED.depth - 0.03], 18, [R.parts.bedFrame, B.base, B.drape, B.legs, B.torso, bl], 0.006, sunUv);
}

// v47 段階D：接地の影の決まり。影は灯り（机のランプ）と反対の側へ少しずれる（光の向きと影の向きをそろえる）。
// 床や机から浮くほど薄くなり、fade の高さで消える（物が置いてあるのか、持ち上げているのかが分かる）
const GROUND = {
  shift: 0.15,    // 影のずれ（物の大きさの割合）。灯りが斜め上にあるので少しだけ
  fade: 0.15,     // この高さ（m）まで浮くと影が消える（手の影と同じ）
  sink: 0.05,     // これより下に沈んでいたら影を付けない（隠れている）
  dragon: [0.23, 0.2, 0.75]   // ドラゴンの下（クッションの上）の影の幅・奥行き・濃さ。v54：クッションのくぼみの形にそわせる（前は平らな板 0.15×0.11 で、くぼみの中に隠れていた）
};
// v54：上から見た四角 [x0, x1, z0, z1] を n×n に分け、下にある物の表面にそわせた板を作る（一度作れば、あとは描くだけ）
function drapeOver(rect, n, targets, lift, uvOf) {
  const T = R.T, meshes = [];
  targets.forEach((g) => { if (g) { g.updateWorldMatrix(true, true); g.traverse((o) => { if (o.isMesh && shownInWorld(o)) meshes.push(o); }); } });
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0), from = new T.Vector3();
  const pos = [], uv = [], idx = [], ok = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = rect[0] + (rect[1] - rect[0]) * i / n, z = rect[2] + (rect[3] - rect[2]) * j / n;
    ray.set(from.set(x, 1.5, z), down);
    const hit = ray.intersectObjects(meshes, false)[0];
    const y = hit ? hit.point.y + lift : 0;
    ok.push(Boolean(hit));
    pos.push(x, y, z);
    uv.push.apply(uv, uvOf(x, y, z, i / n, j / n));
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, c, b, b, c, d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
// 机の板の上か（ふちから 3 cm 内側まで）
function overDesk(x, z) {
  const D = LAYOUT.ldesk;
  return [D.long, D.narrow].some(([x0, x1, z0, z1]) => x > x0 && x < x1 - 0.03 && z > z0 && z < z1);
}
function shownInWorld(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
// 灯りと反対の向き（xz）。灯りが見つからないときはずらさない。v54：ランプが消えている朝・昼は、窓と反対（部屋の側）へ
function awayFromLamp(x, z) {
  if (!(R.lampBase > 0)) return [-0.45, 0.85];
  const lg = R.parts.lampGroup;
  if (!lg) return [0, 0];
  const lp = lg.getWorldPosition(R.lampW || (R.lampW = new R.T.Vector3()));
  const dx = x - lp.x, dz = z - lp.z, d = Math.hypot(dx, dz) || 1;
  return [dx / d, dz / d];
}
// 箱（Box3）の下に影の板を置く
function blobUnder(m, b, y, scale, k) {
  const w = (b.max.x - b.min.x) * scale, d = (b.max.z - b.min.z) * scale;
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const [ax, az] = awayFromLamp(cx, cz);
  const sh = GROUND.shift * Math.max(w, d);
  m.scale.set(w, d, 1);
  m.position.set(cx + ax * sh, y + 0.003, cz + az * sh);
  m.material.opacity = k;
}

// 物の下の影を置き直す（.glb を読んだ後も合うように、ときどき測り直す）
function placeBlobs() {
  const T = R.T, L = R.parts.look;
  L.blobs.children.slice().forEach((m) => { L.blobs.remove(m); m.geometry.dispose(); m.material.dispose(); });
  const under = (obj, y, scale, k) => {
    if (!obj || !shownInWorld(obj)) return;
    obj.updateWorldMatrix(true, true);
    const b = new T.Box3().setFromObject(obj);
    if (b.isEmpty()) return;
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), L.blobMat(k));
    m.rotation.x = -Math.PI / 2;
    blobUnder(m, b, y == null ? b.min.y : y, scale, k);
    L.blobs.add(m);
  };
  const desk = LAYOUT.deskTop;
  under(R.parts.cushionGroup, desk, 1.35, 0.9);
  under(R.parts.gogglesGroup, desk, 1.5, 0.8);
  under(R.parts.lampGroup, desk, 0.6, 0.8);
  (R.parts.deskProps || []).forEach((g) => under(g, desk, g.userData.blob || 1.2, 0.85));   // v49：増やした机の小物
  under(R.parts.chairGroup, 0, 1.1, 0.8);
  // v47：タイマーの台（台座だけ測る。光の柱と表示の板は光なので影を作らない）・ベッドのそばの丸い机と小さいランプ・ベッド
  (R.parts.timers || []).forEach((tm) => { if (tm.group.visible) under(tm.glb || tm.base[0], desk, 1.3, 0.75); });
  under(R.parts.bedTableGroup, 0, 1.2, 0.7);
  if (R.parts.bedLamp) under(R.parts.bedLamp.group, null, 0.7, 0.7);
  under(R.parts.bedFrame, 0, 1.04, 0.55);
}

// v47：動く小物（カップ・本・インク壺・紙・布）とドラゴンの影は毎コマ置き直す
function moveBlobs(deskView) {
  const T = R.T, L = R.parts.look, desk = LAYOUT.deskTop;
  const list = R.motion && R.motion.groundProps ? R.motion.groundProps() : [];
  if (!L.dyn) L.dyn = [];
  while (L.dyn.length < list.length + 1) {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), L.blobMat(0.5));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    R.scene.add(m);
    L.dyn.push(m);
  }
  const b = L.box || (L.box = new T.Box3());
  list.forEach((it, i) => {
    const m = L.dyn[i];
    m.visible = false;
    if (!deskView || R.charAt !== 'desk' || !it.o || !shownInWorld(it.o)) return;
    it.o.updateWorldMatrix(true, true);
    b.setFromObject(it.o);
    if (b.isEmpty()) return;
    const h = b.min.y - desk;
    if (h > GROUND.fade || h < -GROUND.sink) return;
    m.visible = true;
    blobUnder(m, b, desk, 1.3, it.k * (1 - Math.max(0, h) / GROUND.fade));
  });
  // ドラゴン（クッションの上）。骨つきの形は箱の位置がずれるので、体の原点の位置で置く
  const dm = L.dyn[list.length], D = R.parts.dragon;
  dm.visible = Boolean(deskView && D && D.at === 'desk' && shownInWorld(D.group));
  if (L.nest) L.nest.visible = false;
  if (dm.visible) {
    const p = D.group.getWorldPosition(R.tmpD || (R.tmpD = new T.Vector3()));
    const home = dragonHome(), nested = p.y < home.y + 0.02 && Math.hypot(p.x - home.x, p.z - home.z) < 0.03;
    const cg = R.parts.cushionGroup, key = nested ? [p.x.toFixed(3), p.z.toFixed(3), cg.children.length, cg.visible].join() : '';
    if (nested && L.nestKey !== key) {
      L.nestKey = key;
      const w = GROUND.dragon[0] / 2, d = GROUND.dragon[1] / 2;
      if (!L.nest) { L.nest = new T.Mesh(new T.BufferGeometry(), L.blobMat(GROUND.dragon[2])); L.nest.frustumCulled = false; R.scene.add(L.nest); }
      L.nest.geometry.dispose();
      L.nest.geometry = drapeOver([p.x - w, p.x + w, p.z - d, p.z + d], 14, [cg], 0.0015, (x, y, z, u, v) => [u, v]);
    }
    if (L.nest) L.nest.visible = nested;
    dm.visible = !nested;
    if (!nested) {
      const h = Math.max(0, p.y - desk - DRAGON_MOVE.standY);   // 跳んでいるあいだは薄く
      b.min.set(p.x - 0.085, desk, p.z - 0.07);
      b.max.set(p.x + 0.085, desk, p.z + 0.07);
      blobUnder(dm, b, desk, 1, GROUND.dragon[2] * Math.max(0.15, 1 - h / GROUND.fade));
    }
  }
}

function updateLook45(t) {
  const L = R.parts.look;
  const P = R.light45;
  if (!L || !P) return;
  const deskView = R.camBlend < 0.98;
  L.glow.material.opacity = P.bloom * (0.92 + Math.sin(t * 0.4) * 0.08);
  L.glow.visible = P.bloom > 0.01;
  // v54：差し込む光の強さと色（窓の光の色）。暗い所ほど目立つので、もとの色の 4 割増しまで
  const bk = P.patch * SUNBEAM.gain;
  L.beamMat.color.setRGB(P.sun[0] * bk, P.sun[1] * bk, P.sun[2] * bk, R.T.SRGBColorSpace);
  L.patch.visible = P.patch > 0.01 && deskView;
  if (t - L.at > 3) { L.at = t; placeBlobs(); if (L.patch.visible) bedBeam(); }
  L.blobs.visible = deskView;
  moveBlobs(deskView);
  // 腕と手が机に乗っているときだけ、その下に影
  const T = R.T, desk = LAYOUT.deskTop;
  L.hands.forEach((m) => {
    const b = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode(m.userData.bone) : (R.phRig ? R.phRig.bone(m.userData.bone) : null);
    if (!b || !deskView || R.charAt !== 'desk') { m.visible = false; return; }
    const p = b.getWorldPosition(R.tmpV || (R.tmpV = new T.Vector3()));
    m.visible = p.y < desk + 0.2 && p.y > desk - 0.1 && overDesk(p.x, p.z);   // v54：机の外（体の前）には出さない
    if (m.visible) { m.position.set(p.x, desk + 0.003, p.z); m.material.opacity = 0.55 * (1 - Math.max(0, p.y - desk) / 0.2); }
  });
}

function softDotTex(inner, outer) {
  const T = R.T;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// ---------- v44：窓の外の3D（浮島と飛行船）と草津の本物の天気 ----------
// ・景色はアプリの世界のもの：木の生えた浮島を真鍮の鎖がつなぎ、灯台は水色。飛行船がゆっくり横切り、夕方と夜は窓に灯りが点く
// ・草津（滋賀県草津市）は、日の出と日の入り（stage.js の timeOfDay）と天気（雨・雪・空の色）を決めるのにだけ使う
// ・取り込んだ窓の絵（窓_朝 など）があるときは、今まで通りその絵を出す（3D の景色は隠す）
// ・天気は Open-Meteo（鍵なし）。送るのは草津の決まった緯度経度だけ。30分ごと・画面が見えているときだけ取りに行き、端末に残す。取れないときは今までの仮の天気
const WX = {
  url: 'https://api.open-meteo.com/v1/forecast?latitude=35.02&longitude=135.96&current=weather_code,wind_speed_10m,cloud_cover&wind_speed_unit=ms&timezone=Asia%2FTokyo',
  key: 'fg_weather_v1',
  every: 30 * 60 * 1000,   // 取り直す間
  keep: 3 * 60 * 60 * 1000, // これより古い天気は使わない
  windy: 10                 // m/s 以上で「強風」（雨や雪がないとき）
};
// 天気の種類：clear（晴れ）・cloudy（くもり）・lightRain（小雨）・heavyRain（大雨）・thunder（雷雨）・snow（雪）・wind（強風）
const WX_SKY = {
  cloudy: { top: '#7d8796', bottom: '#b9c0c8', nightTop: '#14171f', nightBottom: '#272c38' },
  rain: { top: '#5d6673', bottom: '#8e97a3', nightTop: '#0e1118', nightBottom: '#1d222c' },
  snow: { top: '#9aa3ad', bottom: '#d6dbe0', nightTop: '#1a1e27', nightBottom: '#2f3542' }
};

function readWx() {
  try { return JSON.parse(localStorage.getItem(WX.key) || 'null'); } catch (e) { return null; }
}
function fetchWeather() {
  const now = Date.now();
  const c = readWx();
  if (c && now - c.at < WX.every) return;
  if (R.wxBusy || (R.wxFail && now - R.wxFail < 10 * 60 * 1000) || document.visibilityState !== 'visible') return;
  if (typeof fetch !== 'function') return;
  R.wxBusy = true;
  fetch(WX.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then((j) => {
      const cur = j && j.current;
      if (!cur || cur.weather_code == null) throw new Error('no data');
      const rec = { at: Date.now(), code: Number(cur.weather_code), wind: Number(cur.wind_speed_10m) || 0, cloud: Number(cur.cloud_cover) || 0 };
      try { localStorage.setItem(WX.key, JSON.stringify(rec)); } catch (e) {}
    })
    .catch((err) => { R.wxFail = Date.now(); console.warn('[room3d] weather', err && err.message); })
    .then(() => { R.wxBusy = false; });
}
// WMO の天気コード → 種類
function wxKind(rec) {
  const c = rec.code;
  if (c >= 95) return 'thunder';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if (c === 63 || c === 65 || c === 67 || c === 81 || c === 82) return 'heavyRain';
  if ((c >= 51 && c <= 57) || c === 61 || c === 66 || c === 80) return 'lightRain';
  if (rec.wind >= WX.windy) return 'wind';
  if (c === 2 || c === 3 || c === 45 || c === 48 || rec.cloud >= 75) return 'cloudy';
  return 'clear';
}
const isRain = (w) => w === 'lightRain' || w === 'heavyRain' || w === 'thunder';
// 天気と時間帯 → 環境音の名前（roomsound.js の setAmbience）
function ambienceName(w, tod) {
  return { clear: tod === 'night' ? 'clear_night' : 'clear_day', cloudy: 'cloudy', lightRain: 'light_rain', heavyRain: 'heavy_rain', thunder: 'thunder', snow: 'snow', wind: 'wind' }[w] || null;
}

// 空（3D の景色の奥の大きな板。グラデーション・星・雲の色は天気で変える）
function drawSky(tod, wt) {
  const c = R.parts.skyCanvas;
  if (!c) return;
  const g = c.getContext('2d');
  const s = SKY[tod] || SKY.day;
  const grey = wt === 'cloudy' || wt === 'wind' ? WX_SKY.cloudy : isRain(wt) ? WX_SKY.rain : wt === 'snow' ? WX_SKY.snow : null;
  const night = tod === 'night';
  let top = s.top, bottom = s.bottom;
  if (grey) { top = night ? grey.nightTop : grey.top; bottom = night ? grey.nightBottom : tod === 'evening' ? '#a07a6a' : grey.bottom; }
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  if (night && !grey) {
    g.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 260; i++) {
      const x = (i * 97.3) % c.width, y = (i * 53.7) % (c.height * 0.7);
      g.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
  }
  R.parts.skyTex.needsUpdate = true;
}

// v53：窓の外の点が、どれかのカメラ（机・ベッド・そのあいだを移る途中）から窓を通して見えるか。
// 画角は、いちばん横長の画面（2.4:1）と、いちばん縦に広がる画面（PC の 4:3）でも足りるように取る
function outsideEyes() {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return a.map((v) => v / l); };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const tan = (fov) => Math.tan(fov * Math.PI / 360);
  const P = BEDCAM.portrait, pt = P.width / 2 / Math.hypot(...sub(P.look, P.pos));
  const C = VIEW45.cam, desk = { pos: C.pos, look: C.look, t: [tan(C.fov) * 2.4, tan(C.fov) * VIEW45.phoneAspect / 1.3] };
  const beds = [BEDCAM.landscape, BEDCAM.landscapeUp].map((b) => ({ pos: b.pos, look: b.look, t: [tan(b.fov) * 2.4, tan(b.fov)] }));
  beds.push({ pos: P.pos, look: P.look, t: [pt, pt / 0.45] });
  const eyes = [];
  beds.forEach((B) => {
    for (let i = 0; i <= 8; i++) {   // applyCamera と同じ道すじ
      const k = i / 8, back = Math.sin(k * Math.PI) * 0.35, pos = mix(desk.pos, B.pos, k);
      pos[1] += back * 0.2; pos[2] += back;
      const f = unit(sub(mix(desk.look, B.look, k), pos)), r = unit(cross(f, [0, 1, 0]));
      eyes.push({ pos: pos, f: f, r: r, u: cross(r, f), t: mix(desk.t, B.t, k) });
    }
  });
  const w = LAYOUT.window, wz = LAYOUT.wallZ, M = 0.1;   // M：余裕（m。キャラの背の高さでカメラが上下する分も）
  const seen = (e, p) => {
    const d = sub(p, e.pos), z = dot(d, e.f);
    if (z <= 0 || Math.abs(dot(d, e.r)) > z * e.t[0] * 1.08 || Math.abs(dot(d, e.u)) > z * e.t[1] * 1.08) return false;
    const k = (wz - e.pos[2]) / d[2];
    return Math.abs(e.pos[0] + d[0] * k - w.x) < w.w / 2 + M && Math.abs(e.pos[1] + d[1] * k - w.y) < w.h / 2 + M;
  };
  // e から p までのあいだに箱（[x0,x1,y0,y1,z0,z1]）があるか
  const blocked = (e, p, b) => {
    let t0 = 0, t1 = 0.999;
    for (let a = 0; a < 3; a++) {
      const o = e.pos[a], d = p[a] - o;
      if (Math.abs(d) < 1e-9) { if (o < b[a * 2] || o > b[a * 2 + 1]) return false; continue; }
      const u = (b[a * 2] - o) / d, v = (b[a * 2 + 1] - o) / d;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      if (t0 >= t1) return false;
    }
    return true;
  };
  return (p, boxes) => eyes.some((e) => seen(e, p) && !boxes.some((b) => blocked(e, p, b)));
}

function buildOutside() {
  const T = R.T;
  const w = LAYOUT.window, wz = LAYOUT.wallZ;
  const O = { group: new T.Group(), mats: [], glows: [], snow: [], clouds: [], t0: 0 };
  R.parts.outside = O;
  R.scene.add(O.group);
  // 外の物はアニメ風に少し平らな陰影。陰の側も暗くなりすぎないよう、時間帯で自分の明るさ（emissive）を足す（outsideShade）
  const lam = (color, depth) => {
    const m = new T.MeshLambertMaterial({ color: color, flatShading: true });
    m.userData.base = new T.Color(color);
    m.userData.depth = depth || 0;   // 0（近い）〜1（遠い）。遠いほど空の色にかすむ
    O.mats.push(m);
    return m;
  };
  const glowMat = (color, op) => new T.MeshBasicMaterial({ color: color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false });
  // v53：机・ベッド・起きるときのカメラから、窓を通して見える横の範囲（いちばん奥の空の板の所、ワールドの x）。
  //   これより外には何も置かない（本人「見えない範囲なら削除していい」）
  const SEEN = { x0: -9, x1: 54, y0: -17, y1: 34 };
  // 空：奥の板
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;   // v53：横を細かく（星が横にのびて線に見えていた）
  R.parts.skyCanvas = cv;
  R.parts.skyTex = new T.CanvasTexture(cv);
  R.parts.skyTex.colorSpace = T.SRGBColorSpace;
  const skyMat = new T.MeshBasicMaterial({ map: R.parts.skyTex, depthWrite: false });
  const sky = mesh(new T.PlaneGeometry(SEEN.x1 - SEEN.x0, SEEN.y1 - SEEN.y0), skyMat, (SEEN.x0 + SEEN.x1) / 2, (SEEN.y0 + SEEN.y1) / 2, wz - 24);
  O.group.add(sky);
  O.sky = sky;
  // 太陽と月（時間帯で出し分け）
  const sun = new T.Sprite(new T.SpriteMaterial({ map: softDotTex('rgba(255,250,225,1)', 'rgba(255,220,150,0.45)'), transparent: true, depthWrite: false }));
  sun.position.set(w.x - 5, w.y + 6, wz - 22);
  sun.scale.setScalar(4.5);
  O.group.add(sun);
  O.sun = sun;
  const moon = new T.Sprite(new T.SpriteMaterial({ map: softDotTex('rgba(240,244,255,1)', 'rgba(170,190,255,0.3)'), transparent: true, depthWrite: false }));
  moon.position.set(w.x + 4, w.y + 5.5, wz - 22);
  moon.scale.setScalar(3);
  O.group.add(moon);
  O.moon = moon;

  // v50：窓の外を作り直し（本人「窓の外作り直し」→「おすすめで」）。空の港町：部屋は町の高い塔の上にあり、
  //   遠くに山並み、その手前に町の屋根が2列（夜は窓に灯り・煙突から煙）、中ほどに時計塔と飛行船の係留塔（てっぺんに水色の灯り）。
  //   前の浮島・灯台・真鍮の鎖・窓の外の両わきの木はなくした。飛行船・雲・太陽と月・バルコニーの手すりはそのまま
  const snowMat = new T.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true });
  snowMat.userData.base = new T.Color(0xf4f7fb);
  snowMat.userData.depth = 0;
  O.mats.push(snowMat);
  // 窓の中の位置（横 f・縦 g は窓の 0〜1、D は壁からの奥行き m）→ 世界の座標。カメラ（斜め9）から窓のその点を通る線の上
  const C0 = VIEW45.cam.pos;
  const through = (f, g, D) => {
    const wx = w.x - w.w / 2 + f * w.w, wy = w.y - w.h / 2 + g * w.h;
    const k = (C0[2] - (wz - D)) / (C0[2] - wz);
    return [C0[0] + (wx - C0[0]) * k, C0[1] + (wy - C0[1]) * k, wz - D];
  };
  // 形をまとめて1つにする（描く回数を減らす。同じ材質の物は1つの形に）
  const merged = (parts) => {
    const pos = [], nor = [];
    parts.forEach(({ geo, m }) => {
      const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      g.dispose(); if (g !== geo) geo.dispose();
    });
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    bg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    return bg;
  };
  const M4 = (x, y, z, sx, sy, sz, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry || 0), new T.Vector3(sx, sy, sz));
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // 切妻屋根の形（幅 1・高さ 1・奥行き 1。下の端が y 0、棟は X の向き）
  const gable = () => {
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], e = [-0.5, 1, 0], f = [0.5, 1, 0];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e, a, d, c, a, c, b].flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  const TOWN = {
    walls: [0xd9cbb0, 0xc4b296, 0xb7a58c, 0xe4d8c2], roofs: [0x8a4a3a, 0x56697a, 0x6b4f3a, 0x7d4440],
    // 斜め9 のカメラから窓が見えるのは、左のおよそ 4 分の 1（f 0〜0.3）・下の 4 分の 1（下の端は手すり）。目の高さ（地平線）は g 0.06
    // v52：本人「窓の外からの風景を、部屋の角度にあった風景に」。前は遠い家ほど大きく、向きもばらばらで、目の高さより上に壁のように並んでいた。
    //   家の大きさは奥行きによらず同じ（遠近は本物のカメラに任せる）・向きは部屋の壁とそろえる・手前の屋根は目の高さより下、奥へ丘を登っていく
    rows: [   // 手前から。D 奥行き・n 軒数・f の範囲・軒の高さ（窓の縦 g の範囲）・かすみ
      { D: 8, n: 9, span: [-0.12, 0.62], top: [0.025, 0.05], depth: 0.25 },
      { D: 11, n: 12, span: [-0.1, 0.62], top: [0.06, 0.08], depth: 0.38 },
      { D: 14, n: 14, span: [-0.08, 0.62], top: [0.09, 0.11], depth: 0.5 },
      { D: 17.5, n: 16, span: [-0.08, 0.62], top: [0.115, 0.14], depth: 0.6 },
      { D: 20.5, n: 18, span: [-0.08, 0.62], top: [0.145, 0.17], depth: 0.7 },
      // v53：窓の右の方（f 0.62 より右）にも町を続ける（前はここで町も空も切れていた）
      { D: 8, n: 6, span: [0.62, 1.06], top: [0.025, 0.05], depth: 0.25 },
      { D: 11, n: 8, span: [0.62, 1.06], top: [0.06, 0.08], depth: 0.38 },
      { D: 14, n: 9, span: [0.62, 1.06], top: [0.09, 0.11], depth: 0.5 },
      { D: 17.5, n: 11, span: [0.62, 1.06], top: [0.115, 0.14], depth: 0.6 },
      { D: 20.5, n: 12, span: [0.62, 1.06], top: [0.145, 0.17], depth: 0.7 }
    ],
    wd: [1.0, 1.35],   // 家の幅（m。どの列も同じ）
    base: -8,        // 建物の下の端（バルコニーの下で見えない）
    lit: 0.45        // 夜に灯りの点く窓の割合
  };
  const winLit = [], winDark = [], chimneys = [];
  const snowParts = [];
  const houses = [];   // v53：先に全部の家を決めてから、見える物だけを作る
  TOWN.rows.forEach((row) => {
    for (let i = 0; i < row.n; i++) {
      const f = row.at ? row.at[i] : row.span[0] + (i + rnd() * 0.6) / row.n * (row.span[1] - row.span[0]);
      const top = through(f, row.top[0] + rnd() * (row.top[1] - row.top[0]), row.D);
      const bw = TOWN.wd[0] + rnd() * (TOWN.wd[1] - TOWN.wd[0]), bd = bw * (0.8 + rnd() * 0.3);
      const h = top[1] - TOWN.base, ry = 0;
      const x = top[0], z = top[2] - rnd() * 0.6;
      const H = { i: i, depth: row.depth, box: [x - bw / 2, x + bw / 2, TOWN.base, top[1], z - bd / 2, z + bd / 2], wins: [] };
      houses.push(H);
      H.wall = { m: M4(x, TOWN.base + h / 2, z, bw, h, bd, ry) };
      // 屋根（切妻）と雪。棟は部屋の壁と平行（4軒に1つは手前向き）。軒を少し出す
      const rh = bw * (0.36 + rnd() * 0.16), side = i % 4 === 2;
      const roofM = (up, k) => side ? M4(x, top[1] + up, z, bd * 1.14 * k, rh, bw * 1.14 * k, Math.PI / 2) : M4(x, top[1] + up, z, bw * 1.14 * k, rh, bd * 1.14 * k, 0);
      H.roof = roofM(0, 1); H.snow = roofM(rh * 0.07, 0.97);
      H.ridge = side ? [[x, top[1] + rh, z + bw * 0.5], [x, top[1] + rh, z], [x, top[1] + rh, z - bw * 0.5]] : [[x - bw * 0.5, top[1] + rh, z], [x, top[1] + rh, z], [x + bw * 0.5, top[1] + rh, z]];
      // 煙突（3軒に1つ）
      if (rnd() < 0.4) {
        const cx = x + bw * 0.22, cy = top[1] + rh * 0.55, ch = bw * 0.35;
        H.chimney = { m: M4(cx, cy, z, bw * 0.12, ch, bw * 0.12, ry), p: new T.Vector3(cx, cy + ch / 2, z), s: bw * 0.35 };
      }
      // 窓（手前の面。上から4段・横に何列か）
      const cols = Math.max(2, Math.round(bw / 1.4)), ww = bw * 0.14, wh = bw * 0.18;
      for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) {
        const wx = x + (c - (cols - 1) / 2) * (bw / (cols + 0.5)), wy = top[1] - wh * 1.3 - r * wh * 2.1;
        H.wins.push({ lit: rnd() < TOWN.lit, p: [wx, wy, z + bd / 2 + 0.02], half: [ww / 2, wh / 2, 0], m: M4(wx, wy, z + bd / 2 + 0.02, ww, wh, 1, 0) });
      }
      // v52：カメラの側に見える横の面（-X）にも窓
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        const at = [x - bw / 2 - 0.02, top[1] - wh * 1.3 - r * wh * 2.1, z + (c - 0.5) * bd * 0.42];
        H.wins.push({ lit: rnd() < TOWN.lit, p: at, half: [0, wh / 2, ww / 2], m: M4(at[0], at[1], at[2], ww, wh, 1, -Math.PI / 2) });
      }
    }
  });
  // v53：窓を通して見えない家・窓・煙突（手前の家に隠れる物も）は作らない
  const canSee = outsideEyes(), boxes = houses.map((H) => H.box);
  const geoOf = {};   // かすみ（奥行き）ごとに、壁と屋根をまとめる
  houses.forEach((H) => {
    const b = H.box, my = (b[3] * 3 + b[2]) / 4, zf = b[5] + 0.03, xl = b[0] - 0.03;
    const pts = H.ridge.concat([[b[0], b[3] + 0.02, b[5]], [(b[0] + b[1]) / 2, b[3] + 0.02, b[5]], [b[1], b[3] + 0.02, b[5]], [b[0], b[3] + 0.02, b[4]], [b[1], b[3] + 0.02, b[4]],
      [b[0], my, zf], [b[1], my, zf], [xl, b[3] - 0.3, b[4]], [xl, b[3] - 0.3, b[5]]]);
    H.wins = H.wins.filter((n) => [-1, 1].some((u) => [-1, 1].some((v) => canSee([n.p[0] + n.half[0] * u, n.p[1] + n.half[1] * v, n.p[2] + n.half[2] * u], boxes))));
    if (!H.wins.length && !pts.some((p) => canSee(p, boxes))) return;
    const G = geoOf[H.depth] || (geoOf[H.depth] = { walls: TOWN.walls.map(() => []), roofs: TOWN.roofs.map(() => []) });
    G.walls[H.i % 4].push({ geo: new T.BoxGeometry(1, 1, 1), m: H.wall.m });
    G.roofs[(H.i + 1) % 4].push({ geo: gable(), m: H.roof });
    snowParts.push({ geo: gable(), m: H.snow });
    if (H.chimney && canSee(H.chimney.p.toArray(), boxes)) {
      G.walls[(H.i + 2) % 4].push({ geo: new T.BoxGeometry(1, 1, 1), m: H.chimney.m });
      chimneys.push(H.chimney);
    }
    H.wins.forEach((n) => (n.lit ? winLit : winDark).push(n.m));
    H.made = true;
  });
  O.count = { houses: [houses.filter((H) => H.made).length, houses.length], windows: winLit.length + winDark.length, chimneys: chimneys.length };
  Object.keys(geoOf).forEach((d) => {
    geoOf[d].walls.forEach((ps, i) => { if (ps.length) O.group.add(new T.Mesh(merged(ps), lam(TOWN.walls[i], Number(d)))); });
    geoOf[d].roofs.forEach((ps, i) => { if (ps.length) O.group.add(new T.Mesh(merged(ps), lam(TOWN.roofs[i], Number(d)))); });
  });
  const snowRoofs = new T.Mesh(merged(snowParts), snowMat);
  O.group.add(snowRoofs);
  O.snow.push(snowRoofs);
  // 窓の灯り（夜は暖かい橙・昼は暗い色）。かすみの材質ではなく、自分で光る板
  const winGeo = new T.PlaneGeometry(1, 1);
  const mkWin = (list, color) => {
    const mat = new T.MeshBasicMaterial({ color: color });
    const im = new T.InstancedMesh(winGeo, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    O.group.add(im);
    return mat;
  };
  O.townWin = { lit: mkWin(winLit, 0xffc070), dark: mkWin(winDark, 0x3a4250) };
  // 遠くの山並み（いちばん奥。空の色にかすむ）
  [[0.0, 0.2, 7], [0.2, 0.24, 8], [0.45, 0.21, 6], [0.75, 0.3, 7], [0.98, 0.22, 8]].forEach(([f, g, r]) => {
    const p = through(f, g, 22.5);
    const h = p[1] - TOWN.base;
    O.group.add(mesh(new T.ConeGeometry(r, h, 6, 1), lam(0x6d7f9c, 0.92), p[0], TOWN.base + h / 2, p[2]));
  });
  // 時計塔（中ほど・左寄り）：石の塔・真鍮の文字盤・とがった屋根・てっぺんに水色の灯り
  {
    const p = through(0.13, 0.25, 15.8), g = new T.Group();   // 3列目と4列目のあいだ
    const k = 0.38, bw = 2.2, h = (p[1] - TOWN.base) / k;   // 形は 2.2 m 幅で作って k 倍に縮める
    g.scale.setScalar(k);
    g.add(mesh(new T.BoxGeometry(bw, h, bw), lam(0xcbbd9f, 0.35), 0, h / 2, 0));
    g.add(mesh(new T.BoxGeometry(bw * 1.12, 0.3, bw * 1.12), lam(COLORS.brass, 0.35), 0, h - 2.6, 0));
    const face = mesh(new T.CylinderGeometry(0.75, 0.75, 0.12, 24), lam(0xf0e4c6, 0.35), 0, h - 1.4, bw / 2 + 0.06);
    face.rotation.x = Math.PI / 2;
    g.add(face);
    g.add(mesh(new T.TorusGeometry(0.75, 0.09, 6, 24), lam(COLORS.brass, 0.35), 0, h - 1.4, bw / 2 + 0.1));
    const hand = (len, a) => { const m = mesh(new T.BoxGeometry(0.07, len, 0.04), lam(0x2a2018, 0.35), 0, 0, 0); m.geometry.translate(0, len / 2, 0); m.rotation.z = a; m.position.set(0, h - 1.4, bw / 2 + 0.16); g.add(m); return m; };
    O.clock = { min: hand(0.55, -0.6), hour: hand(0.4, 1.9), at: -1 };   // v54：針はいまの時刻（animateOutside）
    g.add(mesh(new T.ConeGeometry(bw * 0.85, 2.6, 4), lam(0x56697a, 0.35), 0, h + 1.3, 0).rotateY(Math.PI / 4));
    const lampTop = mesh(new T.SphereGeometry(0.18, 10, 8), new T.MeshBasicMaterial({ color: COLORS.cyan }), 0, h + 2.75, 0);
    g.add(lampTop);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: softDotTex('rgba(170,245,255,1)', 'rgba(95,227,255,0.35)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.copy(lampTop.position);
    halo.scale.setScalar(2.2);
    g.add(halo);
    O.glows.push({ sprite: halo, day: 0.25, night: 1 });
    g.position.set(p[0], TOWN.base, p[2]);
    O.group.add(g);
  }
  // 飛行船の係留塔（中ほど・右寄り）：真鍮の格子の塔・てっぺんの灯台の光（夜にゆっくり回る＝O.beam）
  {
    const p = through(0.27, 0.24, 19), g = new T.Group();
    const k = 0.35, h = (p[1] - TOWN.base) / k;
    g.scale.setScalar(k);
    g.add(mesh(new T.CylinderGeometry(0.35, 1.3, h, 6, 1, true), lam(0x8a6a3a, 0.45), 0, h / 2, 0));
    for (let y = 2; y < h; y += 2.2) g.add(mesh(new T.TorusGeometry(0.35 + 0.95 * (1 - y / h), 0.06, 4, 12).rotateX(Math.PI / 2), lam(COLORS.brass, 0.45), 0, y, 0));
    g.add(mesh(new T.CylinderGeometry(0.9, 0.9, 0.25, 12), lam(COLORS.brass, 0.45), 0, h, 0));
    const lantern = mesh(new T.CylinderGeometry(0.28, 0.28, 0.45, 10), new T.MeshBasicMaterial({ color: COLORS.cyan }), 0, h + 0.35, 0);
    g.add(lantern);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: softDotTex('rgba(170,245,255,1)', 'rgba(95,227,255,0.4)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    glow.position.set(0, h + 0.35, 0);
    glow.scale.setScalar(3);
    g.add(glow);
    O.glows.push({ sprite: glow, day: 0.3, night: 1 });
    const beamGeo = new T.ConeGeometry(1.2, 12, 16, 1, true);
    beamGeo.translate(0, -6, 0);
    beamGeo.rotateZ(Math.PI / 2);
    const beam = new T.Mesh(beamGeo, glowMat(COLORS.cyan, 0.08));
    beam.position.set(0, h + 0.35, 0);
    g.add(beam);
    O.beam = beam;
    g.position.set(p[0], TOWN.base, p[2]);
    O.group.add(g);
  }
  // 煙突の煙（やわらかい玉が上へ昇って消える。風が強いと横へ流れる）
  O.smoke = [];
  const smokeTex = softDotTex('rgba(235,235,240,0.9)', 'rgba(220,220,230,0.25)');
  chimneys.slice(0, 6).forEach((c, i) => {
    for (let j = 0; j < 3; j++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
      O.group.add(sp);
      O.smoke.push({ sprite: sp, from: c.p, s: c.s, ph: (j / 3 + i * 0.17) % 1 });
    }
  });

  // 飛行船（右から左へゆっくり横切る。4分で1回。夕方と夜は窓に灯り）
  const ship = new T.Group();
  const balloon = mesh(new T.SphereGeometry(1, 18, 10), lam(0x7a5a34, 0.5), 0, 0, 0);
  balloon.scale.set(1.25, 0.42, 0.42);
  ship.add(balloon);
  const band = mesh(new T.TorusGeometry(0.425, 0.018, 6, 24), lam(COLORS.brass, 0.5), 0.15, 0, 0);
  band.rotation.y = Math.PI / 2;
  ship.add(band);
  ship.add(mesh(new T.BoxGeometry(1.9, 0.02, 0.02), lam(COLORS.brass, 0.5), 0, 0, 0.42));
  [[1, 0], [0, 1]].forEach(([a, b]) => {
    const fin = mesh(new T.BoxGeometry(0.32, a ? 0.36 : 0.03, b ? 0.36 : 0.03), lam(0x5a4026, 0.5), 1.15, 0, 0);
    ship.add(fin);
  });
  ship.add(mesh(new T.BoxGeometry(0.62, 0.15, 0.2), lam(0x3a2c22, 0.5), 0, -0.55, 0));
  [-0.18, 0.12].forEach((x) => ship.add(mesh(new T.CylinderGeometry(0.008, 0.008, 0.16, 4), lam(0x3a2c22, 0.5), x, -0.42, 0)));
  const winMat = new T.MeshBasicMaterial({ color: 0xd9a35a });
  O.shipWin = winMat;
  [-0.18, 0, 0.18].forEach((x) => ship.add(mesh(new T.PlaneGeometry(0.08, 0.06), winMat, x, -0.55, 0.101)));
  const prop = mesh(new T.TorusGeometry(0.12, 0.012, 6, 18), lam(COLORS.brass, 0.5), 1.42, 0, 0);
  prop.rotation.y = Math.PI / 2;
  ship.add(prop);
  ship.scale.setScalar(0.9);
  O.group.add(ship);
  O.ship = ship;
  O.shipPath = { x0: 22, x1: -3, y: w.y + 0.55, z: wz - 8.5, sec: 400 };   // v53：窓の右の外から左の外まで（前は窓の途中で急に現れた）
  // 雲（白い玉を寄せたもの。ゆっくり流れる。くもり・雨では増えて灰色に）
  const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
  cloudMat.userData.base = new T.Color(0xffffff);
  cloudMat.userData.depth = 0.5;
  O.mats.push(cloudMat);
  O.cloudMat = cloudMat;
  // v53：見える範囲（SEEN）だけを流れる。1つの雲は1つの形にまとめる（描く回数を減らす）
  O.cloudX = [SEEN.x0 - 1, SEEN.x1 + 1];
  for (let i = 0; i < 16; i++) {
    const k = 3 + (i % 3), ps = [];
    for (let j = 0; j < k; j++) {
      const r = 0.6 + ((i + j) % 3) * 0.25;
      ps.push({ geo: new T.SphereGeometry(r, 8, 6), m: M4(j * 0.7 - k * 0.35, ((j * 37) % 5) * 0.06, ((j * 13) % 3) * 0.2, 1, 1, 1, 0) });
    }
    const c = new T.Mesh(merged(ps), cloudMat);
    const big = 1 + (i % 4) * 0.25;
    c.scale.set(1.2 * big, 0.55 * big, 0.8);
    c.userData = { x: (i / 16) * (O.cloudX[1] - O.cloudX[0]), y: w.y + 3 + ((i * 7) % 5) * 1.3, z: wz - 20 - (i % 3), v: 0.05 + (i % 4) * 0.02, extra: i % 2 === 1 };   // 時計塔より奥
    O.group.add(c);
    O.clouds.push(c);
  }
  // 手前の真鍮の手すり（窓のすぐ外のバルコニー）。v50：両わきの木はなくした（窓の枠で切れて見えた）
  const railY = w.y - w.h / 2 + 0.12, rz = wz - 0.75;
  const railMat = lam(COLORS.brass, 0);
  O.group.add(mesh(new T.BoxGeometry(w.w + 1.4, 0.035, 0.035), railMat, w.x, railY, rz));
  for (let i = 0; i < 12; i++) O.group.add(mesh(new T.BoxGeometry(0.02, 0.22, 0.02), railMat, w.x - (w.w + 1.2) / 2 + i * ((w.w + 1.2) / 11), railY - 0.11, rz));
  O.group.add(mesh(new T.BoxGeometry(w.w + 1.6, 0.08, 0.6), lam(0x3a3026, 0), w.x, railY - 0.26, rz + 0.25));
  const railSnow = mesh(new T.BoxGeometry(w.w + 1.4, 0.03, 0.06), snowMat, w.x, railY + 0.03, rz);
  O.group.add(railSnow);
  O.snow.push(railSnow);
  O.snow.forEach((m) => { m.visible = false; });
  O.key = '';
}

// 時間帯と天気で、外の物の色（かすみ）と明るさを決める
function outsideShade(tod, wt) {
  const O = R.parts.outside;
  if (!O) return;
  const T = R.T;
  const s = SKY[tod] || SKY.day;
  const grey = wt === 'cloudy' || wt === 'wind' || isRain(wt) || wt === 'snow';
  const haze = new T.Color(grey ? (tod === 'night' ? '#1d222c' : '#9aa3ad') : s.bottom);
  const light = { morning: 0.5, day: 0.62, evening: 0.55, night: 0.1 }[tod] * (grey ? 0.75 : 1);   // v45：夕方 0.38 → 0.55（見本に寄せた）
  const tint = new T.Color(s.light);
  O.mats.forEach((m) => {
    const d = m.userData.depth || 0;
    m.color.copy(m.userData.base).lerp(haze, Math.min(0.85, d * (grey ? 0.75 : 0.55) + (tod === 'night' ? 0.25 : 0)));
    m.emissive.copy(m.color).multiply(tint).multiplyScalar(light);
  });
  O.cloudMat.color.multiplyScalar(isRain(wt) ? 0.6 : wt === 'cloudy' ? 0.8 : 1);
  O.cloudMat.opacity = isRain(wt) || wt === 'cloudy' ? 0.95 : 0.85;
  O.clouds.forEach((c) => { c.visible = !c.userData.extra || grey; });
  O.sun.visible = !grey && tod !== 'night';
  O.sun.material.color.set(tod === 'evening' ? 0xffb27a : tod === 'morning' ? 0xffe2c0 : 0xffffff);
  O.sun.position.y = LAYOUT.window.y + (tod === 'day' ? 7 : 2.5);
  O.moon.visible = !grey && tod === 'night';
  O.shipWin.color.setHex(tod === 'night' || tod === 'evening' ? 0xffc070 : 0x6a5040);
  // v50：町の窓（夜と夕方は灯りが点く。昼はガラスが暗く見える。雨の昼は少しだけ点く）
  if (O.townWin) {
    const on = tod === 'night' ? 1 : tod === 'evening' ? 0.75 : grey ? 0.25 : 0;
    O.townWin.lit.color.setHex(0x3a4250).lerp(new T.Color(0xffc070), on);
    O.townWin.dark.color.setHex(tod === 'night' ? 0x1a2030 : 0x3a4250);
  }
  O.night = tod === 'night' || tod === 'evening' ? 1 : 0;
  O.snow.forEach((m) => { m.visible = wt === 'snow'; });
  drawSky(tod, wt);
}

function animateOutside(t, dt, wt) {
  const O = R.parts.outside;
  if (!O) return;
  const painted = typeof R.winSrc === 'string' && R.winSrc.indexOf('image:') === 0;
  O.group.visible = !painted;
  R.parts.outsidePlane.visible = painted;
  if (painted) return;
  const key = R.tod + '|' + wt;
  if (key !== O.key) { O.key = key; outsideShade(R.tod, wt); }
  // v54：時計塔の針（1分ごと）
  if (O.clock) {
    const n = new Date(), m = n.getHours() * 60 + n.getMinutes();
    if (m !== O.clock.at) { O.clock.at = m; O.clock.min.rotation.z = -(m % 60) / 60 * Math.PI * 2; O.clock.hour.rotation.z = -(m % 720) / 720 * Math.PI * 2; }
  }
  // 飛行船
  const P = O.shipPath;
  const u = ((t / P.sec + 0.6) % 1 + 1) % 1;   // 開いてすぐ窓の中ほどを通るように
  O.ship.position.set(P.x0 + (P.x1 - P.x0) * u, P.y + Math.sin(t * 0.4) * 0.08, P.z);
  O.ship.rotation.z = Math.sin(t * 0.3) * 0.03;
  // 雲（強風のときは速く）
  const speed = wt === 'wind' ? 6 : 1;
  O.clouds.forEach((c) => {
    const d = c.userData;
    const L = O.cloudX[1] - O.cloudX[0];
    c.position.set(O.cloudX[0] + ((d.x - t * d.v * speed) % L + L) % L, d.y, d.z);
  });
  // v50：煙突の煙（昇りながら広がって消える。強風なら横へ）
  (O.smoke || []).forEach((q) => {
    const u = ((t / 9 + q.ph) % 1 + 1) % 1;
    q.sprite.position.set(q.from.x + u * q.s * (wt === 'wind' ? 6 : 1.2), q.from.y + u * q.s * 4, q.from.z);
    q.sprite.scale.setScalar(q.s * (0.6 + u * 1.8));
    q.sprite.material.opacity = Math.sin(u * Math.PI) * (R.tod === 'night' ? 0.18 : 0.4);
  });
  // 係留塔の灯りの筋（夕方と夜だけ。ゆっくり回る）と、灯りのにじみ
  O.beam.visible = O.night > 0;
  O.beam.rotation.y = t * 0.6;
  O.glows.forEach((g) => { g.sprite.material.opacity = O.night ? g.night : g.day; });
  // 雷：ときどき空が光る（雷雨のとき）
  let flash = 0;
  if (wt === 'thunder') {
    if (!O.flashAt || t > O.flashAt + 1) O.flashAt = t + 6 + Math.random() * 14;
    const f = t - O.flashAt;
    if (f > 0 && f < 0.5) flash = (f < 0.08 || (f > 0.18 && f < 0.26)) ? 1 : 0;
  }
  O.sky.material.color.setScalar(1 + flash * 1.6);
  O.flash = flash;
}

function buildAmbience() {
  const T = R.T;
  const Q = QUALITY[R.quality || 'low'];
  const lampPos = R.parts.lampLight.getWorldPosition(new T.Vector3());
  // ランプのにじむ光（足し算で明るくする板。ブルームの代わりに軽く）
  const halo = new T.Sprite(new T.SpriteMaterial({ map: softDotTex('rgba(255,214,150,0.9)', 'rgba(255,170,80,0.25)'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
  halo.position.copy(lampPos);
  halo.scale.setScalar(0.55);
  R.scene.add(halo);
  // ほこり（ランプのまわりの箱の中をゆっくり漂う）
  const N = Q.motes;
  const box = { c: lampPos.clone().add(new T.Vector3(0.12, -0.18, 0.1)), sx: 0.7, sy: 0.55, sz: 0.6 };
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seed[i * 3] = Math.random(); seed[i * 3 + 1] = Math.random(); seed[i * 3 + 2] = Math.random();
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const motes = new T.Points(geo, new T.PointsMaterial({ map: softDotTex('rgba(255,240,210,1)', 'rgba(255,220,170,0.5)'), size: 0.012, color: 0xffe2b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
  motes.frustumCulled = false;
  R.scene.add(motes);
  // 窓の外の雨（短い線）と雪（点）。窓の外の絵と窓ガラスの間に降らせる
  const w = LAYOUT.window;
  const wz = LAYOUT.wallZ;
  const RN = Q.rain, SN = Q.snow;
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(RN * 6), 3));
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0xc8d8f0, transparent: true, opacity: 0.45, depthWrite: false }));
  rain.frustumCulled = false;
  rain.visible = false;
  R.scene.add(rain);
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(SN * 3), 3));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ map: softDotTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.6)'), size: 0.035, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  snow.frustumCulled = false;
  snow.visible = false;
  R.scene.add(snow);
  const drops = [];
  for (let i = 0; i < Math.max(RN, SN); i++) drops.push({ x: Math.random(), y: Math.random(), z: Math.random(), v: 0.8 + Math.random() * 0.4, ph: Math.random() * 6.28 });
  R.parts.amb44 = { halo, motes, seed, box, rain, snow, drops, win: { x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2, z0: wz - 0.5, z1: wz - 0.05 }, weather: 'none' };
}

// 天気（v44）：草津の本物の天気（fetchWeather で取って端末に残したもの。3時間より古ければ使わない）。
// 取れていないときは今までの仮の天気：3時間ごとに決まる（読み直しても同じ）。だいたい5回に1回、雨か雪（12〜2月は雪）
const LEGACY_WX = { none: 'clear', rain: 'lightRain' };
function weatherNow() {
  const p = R.preview && R.preview.weather;
  if (p) return LEGACY_WX[p] || p;
  const now = Date.now();
  if (!R.wxRead || now - R.wxRead.at > 20000) R.wxRead = { at: now, rec: readWx() };
  const rec = R.wxRead.rec;
  if (rec && now - rec.at < WX.keep) return wxKind(rec);
  return LEGACY_WX[weatherFake()] || weatherFake();
}
function weatherFake() {
  const d = new Date();
  const slot = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + Math.floor(d.getHours() / 3) * 0.1;
  let h = Math.floor(slot * 10) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  if ((h % 5) !== 0) return 'none';
  return [12, 1, 2].indexOf(d.getMonth() + 1) >= 0 ? 'snow' : 'rain';
}

function animateAmbience(t, dt) {
  const A = R.parts.amb44;
  if (!A) return;
  // ランプの明るさ（0〜1）。昼はほこりを窓の光の中で少しだけ見せる
  const lampOn = Math.min(1, (R.parts.lampLight.intensity || 0) / 2.2);
  const deskView = R.camBlend < 0.98;
  A.halo.material.opacity = 0.55 * lampOn;
  A.halo.visible = lampOn > 0.01 && deskView;
  const mo = deskView ? 0.25 + 0.6 * lampOn : 0;
  A.motes.material.opacity = mo;
  A.motes.visible = mo > 0.01 && !R.lowAuto;
  if (A.motes.visible) {
    const p = A.motes.geometry.attributes.position.array, s = A.seed, b = A.box;
    for (let i = 0; i < s.length; i += 3) {
      // ゆっくり漂って、少しずつ下りる（箱の中を回る）
      const yy = (s[i + 1] - t * 0.012 * (0.5 + s[i])) % 1;
      p[i] = b.c.x + (s[i] - 0.5) * b.sx + Math.sin(t * 0.21 + s[i + 2] * 9) * 0.03;
      p[i + 1] = b.c.y + ((yy + 1) % 1 - 0.5) * b.sy;
      p[i + 2] = b.c.z + (s[i + 2] - 0.5) * b.sz + Math.cos(t * 0.17 + s[i] * 7) * 0.03;
    }
    A.motes.geometry.attributes.position.needsUpdate = true;
  }
  // 窓の外の天気（v44：草津の天気を 1 分ごとに見に行く。取り直すのは 30 分ごと）
  if (!R.wxCheck || t - R.wxCheck > 60) { R.wxCheck = t; fetchWeather(); }
  const wt = weatherNow();
  A.weather = wt;
  A.rain.visible = isRain(wt);
  A.snow.visible = wt === 'snow';
  // 小雨は雨粒を半分に、大雨と雷雨は全部
  A.rain.geometry.setDrawRange(0, wt === 'lightRain' ? Math.floor(A.rain.geometry.attributes.position.count / 4) * 2 : Infinity);
  animateOutside(t, dt, wt);
  // 環境音（天気と時間帯で1つ。鳴らす・止めるの決まりは roomsound.js）
  const an = ambienceName(wt, R.tod);
  if (an !== R.ambName && window.FGSound && window.FGSound.setAmbience) { R.ambName = an; window.FGSound.setAmbience(an); }
  const W = A.win;
  if (A.rain.visible) {
    const p = A.rain.geometry.attributes.position.array;
    const n = p.length / 6;
    for (let i = 0; i < n; i++) {
      const d = A.drops[i];
      const y = W.y1 - ((d.y + t * 1.6 * d.v) % 1) * (W.y1 - W.y0 + 0.3);
      const x = W.x0 + d.x * (W.x1 - W.x0) - (W.y1 - y) * 0.06;
      const z = W.z0 + d.z * (W.z1 - W.z0);
      p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z;
      p[i * 6 + 3] = x - 0.012; p[i * 6 + 4] = y - 0.09; p[i * 6 + 5] = z;
    }
    A.rain.geometry.attributes.position.needsUpdate = true;
  }
  if (A.snow.visible) {
    const p = A.snow.geometry.attributes.position.array;
    const n = p.length / 3;
    for (let i = 0; i < n; i++) {
      const d = A.drops[i];
      const y = W.y1 - ((d.y + t * 0.08 * d.v) % 1) * (W.y1 - W.y0 + 0.2);
      p[i * 3] = W.x0 + d.x * (W.x1 - W.x0) + Math.sin(t * 0.6 + d.ph) * 0.05;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = W.z0 + d.z * (W.z1 - W.z0);
    }
    A.snow.geometry.attributes.position.needsUpdate = true;
  }
}

// 重さの見張り：low でない端末で、描画が続けて遅い（1コマ 45ms 超が 3 秒ぶん）ときは、その場で軽くする
function watchCost(ms) {
  if (R.quality === 'low' || R.lowAuto) return;
  R.costAvg = R.costAvg == null ? ms : R.costAvg * 0.97 + ms * 0.03;
  R.costN = (R.costN || 0) + 1;
  if (R.costN > 90 && R.costAvg > 45) {
    R.lowAuto = true;
    R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY.low.dpr));
    resize();
  }
}

// v52：本物の影（v51 の窓の光の影）はやめた（本人「本物の影はなし」）。影は接地のやわらかい影（placeBlobs）だけ

// ---------- v43：作業の小さな音（キーを打つ・ペンで書く・ページをめくる。鳴らす決まりは roomsound.js） ----------
function workSounds(t) {
  const S = window.FGSound;
  if (!S || !S.work || !R.motion || !R.motion.activity || !R.visible) return;
  const a = R.motion.activity();
  const W = R.wsnd || (R.wsnd = { next: 0, burst: 0, page: t + 20, swiped: false });
  const rnd = Math.random;
  // v52：動きに合わせた生活音。カップを机に置く・椅子がきしむ（もたれる／起きる・伸び）・眠っているドラゴンの寝息
  if (a.mug) {
    if (a.sip > 0.4) W.up = true;
    else if (W.up && a.sip < 0.04) { W.up = false; S.work('cup'); }
  } else W.up = false;
  if (W.lean == null) W.lean = a.lean;
  const creak = a.lean !== W.lean || (a.act !== W.act && (a.act === 'stretch' || a.act === 'straighten'));
  W.lean = a.lean; W.act = a.act;
  if (creak && t >= (W.creakAt || 0)) { S.work('chair'); W.creakAt = t + 20; }
  const D = R.parts.dragon;
  if (D && D.life && D.life.mode === 'sleep') {
    // 吸う・吐くの 1 回 3 秒（毎分20回）。5 回ほど聞こえたら、しばらく静かに
    if (W.breath == null) { W.breath = t + 8; W.breathN = 0; }
    if (t >= W.breath) {
      S.work('breath');
      W.breathN++;
      W.breath = t + (W.breathN % 5 === 0 ? 50 + rnd() * 70 : 60 / DRAGON_BIO.breathPerMin.sleep);
    }
  } else W.breath = null;
  if (a.phase === 'work' && a.kind === 'pc' && a.pc && !a.act && !a.gest) {
    if (t >= W.next) {
      if (W.burst <= 0) W.burst = 4 + Math.floor(rnd() * 14);
      S.work('key');
      W.burst--;
      W.next = t + (W.burst > 0 ? 0.08 + rnd() * 0.15 : 0.9 + rnd() * 2.6);
    }
  } else if (a.phase === 'work' && a.kind === 'write' && !a.act) {
    if (t >= W.next) {
      S.work('pen');
      W.next = t + (rnd() < 0.15 ? 2 + rnd() * 3 : 0.3 + rnd() * 0.7);
    }
    if (t >= W.page) { S.work('page'); W.page = t + 40 + rnd() * 50; }
  } else if (a.phase === 'bedtime') {
    if (t >= W.page) { S.work('page'); W.page = t + 25 + rnd() * 25; }
  } else {
    W.next = t + 0.5;
  }
  if (a.gest === 'swipe' || a.gest === 'swap') {
    if (!W.swiped) { W.swiped = true; S.work('page'); }
  } else W.swiped = false;
}

// v47 段階C：ドラゴンの暮らし（生物学）。大きさは子猫〜小さな猫くらい（体長 約20cm・決めたとおり変えない）なので、数は猫を手本にする。
// 数はここにまとめる（根拠はそれぞれの右）。決め方：欲求（眠気・暖かさ・社交・退屈）から、いちばん強いものを選ぶ（ユーティリティAI）。
// すぐ切り替わらないよう、いまの動きには上乗せ（inertia）と、続ける最短の秒（minSec）がある
const DRAGON_BIO = {
  breathPerMin: { sleep: 20, awake: 30 },   // 猫の安静時の呼吸は毎分 20〜30 回。眠っているときは少ない側（獣医の目安）
  breathIE: 1.3,                            // 吸う:吐く ≈ 1:1.3（小動物は人より吐く方が少し長いだけ）
  breathBelly: { sleep: 0.8, awake: 0.3 }, // v59：おなかのふくらみ（cm。DRAGON_BELLY の強さ）。おなかだけが動く。全身・胸の拡大縮小はしない
  sighGap: [180, 420],                      // ため息（深い一回）：哺乳類はおよそ数分に1回（ネズミ 約2分・人 約5分）
  sighGain: 1.4, sighSec: 4.5,              // ため息はふだんより深く吸って、長く吐く（v59：おなかだけなので 2.2 → 1.4）
  need: {                                   // 欲求（0〜1）の増え方・減り方（1秒あたり）。猫は1日の 6〜7割 を寝て過ごす → 起きている時間は短め
    sleepyUp: 1 / 900, sleepyDown: 1 / 1500,  // 起きて15分で眠気いっぱい・25分寝ると眠気がとれる
    boredUp: 1 / 600, boredDown: 1 / 90,      // 寝ていても退屈は少しずつ増える（起こす理由）。見ていると減る
    socialUp: 1 / 1200, socialDown: 1 / 60    // 撫でられる・のぞき込むと満たされる
  },
  nightSleepy: 0.3,                         // 夜は眠気に上乗せ（夜は寝る側へ）
  inertia: 0.15,                            // いまの動きを続けたい分
  minSec: { sleep: 90, watch: 20, peek: 6, snuggle: 40 },
  workSleepy: 0.3,                          // v54：作業中は眠気に上乗せ（静かに寝ている）
  restWake: { sleepy: 0.15, sec: 25 },      // v54：完了・休憩で起きる（眠気をここまで下げ、sec 秒は起きてキャラを見る）
  decideEvery: 2,                           // 決め直す間（秒）
  lag: [0.6, 1.4],                          // キャラの動きに気づいて動き出すまで（秒）。小動物の反応＋動き出し
  follow: 0.35,                             // 頭で手を追うときの遅れ（秒・なめらかに追いつく時定数）
  wake: { stretch: 2.6, yawn: 3.0 },        // 起きるときは 伸び → あくび（猫の寝起きの順番）
  rollGap: [60, 150],                       // 寝ているあいだの寝返りの間（秒）
  tail: { hzAwake: 0.35, hzSleep: 0.05, ampAwake: 0.22, ampSleep: 0.04, flickSec: 0.7, flickAmp: 0.55 },
  tiredF: 0.5,                              // キャラの疲れ（気持ちの f）がこれを超えると寄り添う
  // v50：毛づくろい（猫の待機行動の主役。急なできごとの直後にも出る＝転位行動）。脇腹へ首を回し、2.5 回/秒 くらいでなめる
  groom: { sec: 6, hz: 2.5, yaw: 1.0, pitch: -0.35, lick: 0.07, afterWake: 0.5, afterStartle: 0.35, idleGap: [60, 150], idleP: 0.5 },
  // v50：音の方へ向く（耳の骨がないので耳の代わりに、目→頭の順で向く。速く向いて、しばらく見て、ゆっくり戻る）
  orient: { turn: 0.15, hold: 1.2, back: 0.8, max: 0.9 },
  // v51：近さ（近接学を猫に置きかえる）。寄り添う＝ふれる距離（すきま 0。DRAGON_MOVE.arm）・のぞく＝手もとへ頭を向ける距離（クッションから）・
  //   見ている＝クッションから。いちばん近いのは、キャラが疲れているときだけ（tiredF）
  // 弱いまね（ミラーリング）：キャラのあくび・伸びを見ると、ときどき同じことをする（犬・猫のあくびのうつりは弱い。3割くらい・1〜3秒あと）
  mirror: { p: 0.3, lag: [1.0, 3.0] },
  // 寄り添っているあいだは、息をキャラに合わせていく（キャラの 2 倍の回数にそろえる。猫の呼吸の範囲 20〜30 回/分の中で）。合わせる速さ（秒）
  sync: { ratio: 2, tau: 20 }
};
const DRAGON_ONESHOT = { roll: 3.2, yawn: DRAGON_BIO.wake.yawn, stretch: DRAGON_BIO.wake.stretch, peek: 5.0, groom: DRAGON_BIO.groom.sec };

function rand(a, b) { return a + Math.random() * (b - a); }

// 寒さ（0〜1）：雪・雨・夜で寒い。暖かい灯りのそばでも夜は少し寒い側
function dragonCold() {
  const wt = R.parts.amb44 ? R.parts.amb44.weather : 'none';
  const c = (wt === 'snow' ? 0.6 : wt === 'rain' ? 0.35 : 0) + (R.tod === 'night' ? 0.4 : R.tod === 'evening' ? 0.15 : 0);
  return Math.min(1, c);
}

// 呼吸：吸う（短い）・吐く（長い）。ときどきため息（深く吸ってゆっくり吐く）。返すのはおなかのふくらみ（cm）
function dragonBreath(t, dt, D, sleeping) {
  const B = DRAGON_BIO;
  const L = D.breath || (D.breath = { ph: 0, sighNext: t + rand(B.sighGap[0], B.sighGap[1]), sigh: -1 });
  let rate = sleeping ? B.breathPerMin.sleep : B.breathPerMin.awake;
  // v51：寄り添っているあいだは、キャラの息に少しずつ合わせる（愛着で同期）
  const near = D.life && D.life.mode === 'snuggle' && R.motion && R.motion.breathRate;
  const want = near ? Math.max(B.breathPerMin.sleep, Math.min(B.breathPerMin.awake, R.motion.breathRate() * B.sync.ratio)) : rate;
  L.rate = L.rate == null ? rate : L.rate + (want - L.rate) * Math.min(1, dt / B.sync.tau);
  if (near || Math.abs(L.rate - rate) > 0.2) rate = L.rate;
  let speed = rate / 60, gain = 1;
  if (L.sigh < 0 && t >= L.sighNext && L.ph < 0.02) L.sigh = 0;
  if (L.sigh >= 0) {
    L.sigh += dt;
    gain = B.sighGain;
    speed = 1 / B.sighSec;
    if (L.sigh >= B.sighSec) { L.sigh = -1; L.sighNext = t + rand(B.sighGap[0], B.sighGap[1]); }
  }
  L.ph = (L.ph + dt * speed) % 1;
  const inF = 1 / (1 + B.breathIE);
  const v = L.ph < inF ? Math.sin((L.ph / inF) * Math.PI / 2) : Math.cos(((L.ph - inF) / (1 - inF)) * Math.PI / 2);
  return v * v * (sleeping ? B.breathBelly.sleep : B.breathBelly.awake) * gain;
}

// 欲求と動きの決め方（机のクッションの上だけ）。返すのは姿勢の目標
function dragonLife(t, dt, D) {
  const B = DRAGON_BIO, N = B.need;
  const L = D.life || (D.life = { need: { sleepy: 0.5, bored: 0.2, social: 0.3 }, mode: 'sleep', since: t, decideAt: t + 4, seq: [], react: [], lastAct: null, flick: -1, rollAt: t + rand(B.rollGap[0], B.rollGap[1]), yaw: 0, pitch: 0, wasFlash: false });
  const n = L.need;
  const sleeping = L.mode === 'sleep';
  const cl = (x) => Math.max(0, Math.min(1, x));
  n.sleepy = cl(n.sleepy + dt * (sleeping ? -N.sleepyDown : N.sleepyUp));
  n.bored = cl(n.bored + dt * (L.mode === 'watch' || L.mode === 'peek' ? -N.boredDown : N.boredUp * (sleeping ? 0.5 : 1)));
  n.social = cl(n.social + dt * (L.mode === 'peek' || L.mode === 'snuggle' ? -N.socialDown : N.socialUp));
  const cold = dragonCold();
  // v54：作業から休憩へ移ったら起きる（完了のときは、下の「キャラの動きへの反応」で起きる）
  const phNow = phaseNow().phase;
  if (L.phase === 'work' && phNow === 'free') L.react.push({ at: t + rand(B.lag[0], B.lag[1]), kind: 'rest' });
  L.phase = phNow;
  const md = R.mood || {};
  const tired = (md.f || 0) > B.tiredF && R.charAt === 'desk';

  // キャラの動きに、少し遅れて反応する
  const a = R.motion && R.motion.activity ? R.motion.activity() : null;
  const act = a ? a.act : null;
  if (act !== L.lastAct) {
    if (act === 'pet' || act === 'done' || act === 'perk' || act === 'start') L.react.push({ at: t + rand(B.lag[0], B.lag[1]), kind: act });
    // v51：弱いまね。起きていて、キャラがあくび・伸びをしたら、ときどき遅れて同じことを
    if ((act === 'yawn' || act === 'stretch') && !sleeping && Math.random() < B.mirror.p) L.react.push({ at: t + rand(B.mirror.lag[0], B.mirror.lag[1]), kind: 'mirror', what: act });
    L.lastAct = act;
  }
  const dial = document.getElementById('room-dial');
  const flash = Boolean(dial && dial.classList.contains('ring-hit'));
  if (flash && !L.wasFlash) L.react.push({ at: t + rand(B.lag[0], B.lag[1]), kind: 'ring' });
  L.wasFlash = flash;
  while (L.react.length && L.react[0].at <= t) {
    const r = L.react.shift();
    if (r.kind === 'mirror') { if (!L.seq.length && L.mode !== 'sleep' && !(D.mv && D.mv.trip)) L.seq.push({ kind: r.what, u: 0 }); continue; }
    L.flick = 0;                                  // しっぽをぴくっと
    // v54：完了・休憩のときは、寝ていても起きてキャラの方を見る（薄目 → 伸び → 見る）。タスクが終わったごほうび
    if ((r.kind === 'done' || r.kind === 'rest') && L.mode === 'sleep') {
      n.sleepy = Math.min(n.sleepy, B.restWake.sleepy);
      L.mode = 'peek'; L.since = t; L.decideAt = t + B.restWake.sec;
      L.seq = [{ kind: 'stretch', u: 0 }];
      L.hop = 0;
      continue;
    }
    if (r.kind === 'rest') { n.sleepy = Math.min(n.sleepy, 0.4); continue; }
    if (r.kind === 'pet') { n.social = 0; if (sleeping) L.peekEye = 1.6; }   // 寝ていても、撫でられると薄目を開ける
    else if (!sleeping) L.hop = 0;                // 起きていれば、頭をひょいと上げる
    // v50：音の方へ向く（光の輪のチャイムは机のタイマー、そのほかはキャラ）。寝ていると薄目だけ
    if (r.kind !== 'pet') {
      const src = r.kind === 'ring' && R.parts.timers && R.parts.timers[0] ? R.parts.timers[0].group.getWorldPosition(new R.T.Vector3()) : new R.T.Vector3(LAYOUT.charPos[0], LAYOUT.deskTop + 0.3, LAYOUT.charPos[2]);
      D.body.updateWorldMatrix(true, false);
      const l = D.body.worldToLocal(src);
      if (sleeping) L.peekEye = Math.max(L.peekEye || 0, 1.0);
      else L.orient = { u: 0, yaw: Math.max(-B.orient.max, Math.min(B.orient.max, Math.atan2(-l.z, l.x))) };
      // 急なできごとのあとに毛づくろい（転位行動）
      if (!sleeping && r.kind === 'ring' && !L.seq.length && Math.random() < B.groom.afterStartle) L.seq.push({ kind: 'groom', u: 0, side: Math.random() < 0.5 ? 1 : -1 });
    }
  }

  // v50：起きていて退屈でないときは、ときどき毛づくろい
  if (!sleeping && !L.seq.length && L.mode === 'watch') {
    if (L.groomAt == null) L.groomAt = t + rand(B.groom.idleGap[0], B.groom.idleGap[1]);
    if (t >= L.groomAt) { if (Math.random() < B.groom.idleP) L.seq.push({ kind: 'groom', u: 0, side: Math.random() < 0.5 ? 1 : -1 }); L.groomAt = t + rand(B.groom.idleGap[0], B.groom.idleGap[1]); }
  }
  // 寝返り（寝ているときだけ）
  if (sleeping && !L.seq.length && t >= L.rollAt) { L.seq.push({ kind: 'roll', u: 0 }); D.nap = dragonNextNap(D, cold); L.rollAt = t + rand(B.rollGap[0], B.rollGap[1]); }

  // 見本（設定画面の「ドラゴン」）：そのときの動きをすぐ見せる
  const want = R.preview && R.preview.dragon;
  if (want && want !== D.lastWant) {
    if (DRAGON_ONESHOT[want]) { L.seq = [{ kind: want, u: 0 }]; if (want === 'roll') D.nap = dragonNextNap(D, cold); }
    else if (B.minSec[want]) { L.mode = want; L.since = t; }
  }
  D.lastWant = want || null;

  // 決め直す（一発の動きの途中と、最短の秒が過ぎていないときはしない）
  const mv = D.mv || (D.mv = { spot: 'cushion', trip: null, ph: 0, roll: 0 });
  if (!want && !L.seq.length && !mv.trip && t >= L.decideAt && t - L.since >= B.minSec[L.mode]) {
    L.decideAt = t + B.decideEvery;
    const u = {
      sleep: n.sleepy + (R.tod === 'night' ? B.nightSleepy : 0) + (phNow === 'work' ? B.workSleepy : 0) + cold * 0.1,
      watch: n.bored * 0.8 + 0.05,
      peek: n.social * 0.9,
      snuggle: tired ? 0.6 + n.social * 0.4 : 0
    };
    u[L.mode] += B.inertia;
    let best = L.mode;
    Object.keys(u).forEach((k) => { if (u[k] > u[best]) best = k; });
    if (best !== L.mode) {
      if (L.mode === 'sleep') {
        L.seq = [{ kind: 'stretch', u: 0 }, { kind: 'yawn', u: 0 }];   // 寝起き：伸び → あくび
        if (Math.random() < B.groom.afterWake) L.seq.push({ kind: 'groom', u: 0, side: Math.random() < 0.5 ? 1 : -1 });   // v50：起きたら毛づくろい
      }
      else if (best === 'sleep') L.seq = [{ kind: 'yawn', u: 0 }];                            // 寝る前：あくび
      L.mode = best;
      L.since = t;
    }
  }

  // v51：寄り添うときは腕の横まで歩いて行き、終わったら戻る（道が見つからなければ、クッションの上で寄り添う＝前のまま）
  if (!mv.trip && R.charAt === 'desk') {
    if (L.mode === 'snuggle' && mv.spot === 'cushion' && !mv.tried) { mv.trip = dragonTrip(D, 'arm'); mv.tried = true; if (mv.trip) mv.roll = mv.trip.end.roll; }
    else if (L.mode !== 'snuggle' && mv.spot === 'arm') mv.trip = dragonTrip(D, 'cushion');
    if (L.mode !== 'snuggle') mv.tried = false;
  }
  // 姿勢の目標
  const P = { open: sleeping ? 0 : 1, pitch: 0, yaw: 0, roll: D.rolled ? 0.5 : 0, lean: 0, stretch: 0, yawn: 0, sleeping: sleeping, cold: cold };
  if (L.mode === 'snuggle') { P.open = 0.35; P.pitch = -0.2; }
  if (mv.trip) { P.open = 1; P.pitch = 0; P.sleeping = false; }
  if (!mv.trip && (L.mode === 'peek' || L.mode === 'watch' || L.mode === 'snuggle')) {
    // 手元（peek・watch）・キャラの体（snuggle：寄り添う）の方へ向く。頭は少し遅れて追いつく
    const T = R.T;
    const cp = LAYOUT.charPos;
    const hp = L.mode === 'snuggle' ? new T.Vector3(cp[0], LAYOUT.deskTop, cp[2]) : R.motion && R.motion.handPos ? R.motion.handPos(new T.Vector3()) : null;
    let want2 = 0;
    if (hp) { D.body.updateWorldMatrix(true, false); const l = D.body.worldToLocal(hp); want2 = Math.max(-1.1, Math.min(1.1, Math.atan2(-l.z, l.x))); }
    L.yaw += (want2 - L.yaw) * Math.min(1, dt / B.follow);
    P.yaw = L.yaw * (L.mode === 'watch' ? 0.6 : 1);
    if (L.mode !== 'snuggle') P.pitch = L.mode === 'peek' ? 0.25 : 0.1;
  } else L.yaw *= Math.max(0, 1 - dt / B.follow);
  const S = L.seq[0];
  if (S) {
    S.u += dt;
    const dur = DRAGON_ONESHOT[S.kind];
    const f = Math.min(1, S.u / dur);
    const bump = Math.sin(f * Math.PI);
    if (S.kind === 'roll') {
      const from = D.rolled ? 0.5 : 0, to = D.rolled ? 0 : 0.5;
      P.roll = from + (to - from) * (f * f * (3 - 2 * f)) + bump * 0.35;
      if (f >= 1) D.rolled = !D.rolled;
    } else if (S.kind === 'stretch') { P.stretch = bump; P.open = 0.5 * bump; P.pitch += 0.35 * bump; }
    else if (S.kind === 'yawn') { P.yawn = bump; P.open = Math.min(P.open, 1 - 0.7 * bump); P.pitch += 0.35 * bump; }
    else if (S.kind === 'peek') { P.open = 0.9; P.pitch = 0.25 * bump; }
    else if (S.kind === 'groom') {
      // 首を脇腹へ回して下げ、小さく速くなめる（はじめと終わりはなめらかに）
      const g = B.groom, e = Math.min(1, f / 0.15, (1 - f) / 0.15);
      const w = e * e * (3 - 2 * e);
      P.yaw = (S.side || 1) * g.yaw * w;
      P.pitch = g.pitch * w;
      P.lick = Math.sin(S.u * g.hz * Math.PI * 2) * g.lick * w;   // なめる小さな上下は、なめらかにする前に足す（速いので消えないように）
      P.open = 1 - 0.6 * w;   // 目を細める
    }
    if (f >= 1) L.seq.shift();
  }
  if (L.peekEye > 0) { L.peekEye -= dt; P.open = Math.max(P.open, 0.45 * Math.min(1, L.peekEye)); }
  if (L.orient) {
    // v50：音の方へ。速く向いて（turn）、見て（hold）、ゆっくり戻る（back）
    const O = B.orient, q = L.orient;
    q.u += dt;
    const k = q.u < O.turn ? q.u / O.turn : q.u < O.turn + O.hold ? 1 : 1 - (q.u - O.turn - O.hold) / O.back;
    if (k <= 0 && q.u > O.turn) L.orient = null;
    else { const w = Math.max(0, Math.min(1, k)); P.yaw = P.yaw * (1 - w) + q.yaw * w; P.open = Math.max(P.open, w); }
  }
  if (L.hop >= 0) { L.hop += dt; P.pitch += Math.sin(Math.min(1, L.hop / 0.6) * Math.PI) * 0.3; if (L.hop >= 0.6) L.hop = -1; }
  P.flick = L.flick >= 0 ? Math.sin(Math.min(1, L.flick / B.tail.flickSec) * Math.PI * 2) : 0;
  if (L.flick >= 0) { L.flick += dt; if (L.flick >= B.tail.flickSec) L.flick = -1; }
  D.idle = S ? { kind: S.kind } : (L.mode !== 'sleep' ? { kind: L.mode } : null);
  return P;
}

// ---------- v51：ドラゴンが歩く・跳ぶ（指示文の残り 5・9） ----------
// 寄り添うとき（snuggle）は、クッションから跳び降りて、机の小物を避けて歩き、キャラの右の前腕（書かない方の手）の横に
// 体を寄せて横になる（脇腹を腕にふれさせ、体を腕の方へ少し傾ける）。寄り添い終わると歩いて戻り、クッションへ跳び乗る。
// 数は猫を手本にする（体長 約20cm の子猫〜小さな猫）：
//   ・歩き方は「外側の順のなみ足」（猫・犬のゆっくり歩き。左後ろ→左前→右後ろ→右前を 1/4 ずつずらす。いつも3本は地面）
//   ・ゆっくり歩く速さ 約0.1 m/s・一歩の回数 約1.6 回/秒（小さな猫のゆっくり歩き）。体は一歩ごとに小さく上下
//   ・跳ぶ前に「溜め」（体を沈めて、着く所へ頭を向ける 約0.35秒）→ 跳ぶ（約0.3秒・放物線）→ 着地は前足から（頭が下がり、
//     体を沈めて衝撃を受け、戻る 約0.25秒）。跳び乗る（登る）ときは溜めを長く・高く
//   ・避けるとき：机の板の上だけを、小物・カップ・タイマー・キャラの腕から体の半径＋1cm 離れて通る（2cm のます目で道を探す）
const DRAGON_MOVE = {
  speed: 0.1, stepHz: 1.6, legSwing: 0.5, bob: 0.004, turnRate: 3.0,
  legPhase: { 'leg_h.L': 0, 'leg_f.L': 0.25, 'leg_h.R': 0.5, 'leg_f.R': 0.75 },
  hop: { crouch: 0.35, crouchUp: 0.5, flight: 0.3, land: 0.25, apex: 0.06, apexUp: 0.1, sink: 0.02 },
  radius: 0.075, grid: 0.02, margin: 0.01,
  standY: 0.012,                 // 机の上で立つときの体の原点の高さ（クッションでは CUSHION_FIT.nest）
  outFrom: 0.23,                 // クッションのまん中から、降りる・乗る所まで
  arm: { along: 0.45, gap: 0.115, roll: 0.22 }   // 前腕の肘→手首の 45% の所の横・腕の芯から体の芯まで・腕の方へ傾ける
};

function dragonHome() {
  const [x, z] = charLocal(place().cushion[0], place().cushion[2]);
  return { x: x, z: z, y: LAYOUT.deskTop + CUSHION_FIT.nest, yaw: LAYOUT.charYaw + 1.9 };
}

// 避ける物（世界の xz の箱）。体の半径＋すきまだけ広げる
function dragonObstacles(skipCushion) {
  const T = R.T, M = DRAGON_MOVE, pad = M.radius + M.margin;
  const out = [];
  const box = (o) => {
    if (!o || !shownInWorld(o)) return;
    o.updateWorldMatrix(true, true);
    const b = new T.Box3().setFromObject(o);
    if (b.isEmpty() || b.max.y < LAYOUT.deskTop - 0.02 || b.min.y > LAYOUT.deskTop + 0.3) return;
    out.push([b.min.x - pad, b.max.x + pad, b.min.z - pad, b.max.z + pad]);
  };
  if (!skipCushion) box(R.parts.cushionGroup);
  box(R.parts.gogglesGroup);
  box(R.parts.lampGroup);
  (R.parts.deskProps || []).forEach(box);
  (R.parts.timers || []).forEach((tm) => { if (tm.group.visible) box(tm.glb || tm.base[0]); });
  (R.motion && R.motion.groundProps ? R.motion.groundProps() : []).forEach((g) => box(g.o || g));
  // キャラの前腕（肘→手首）を、太さ 4cm の棒として
  ['left', 'right'].forEach((side) => {
    const e = charBone(side + 'LowerArm'), h = charBone(side + 'Hand');
    if (!e || !h) return;
    for (let i = 0; i <= 4; i++) {
      const p = e.clone().lerp(h, i / 4);
      if (p.y > LAYOUT.deskTop + 0.15) continue;
      out.push([p.x - 0.04 - pad, p.x + 0.04 + pad, p.z - 0.04 - pad, p.z + 0.04 + pad]);
    }
  });
  return out;
}

function charBone(name) {
  const b = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode(name) : (R.phRig && R.phRig.bone(name));
  return b ? b.getWorldPosition(new R.T.Vector3()) : null;
}

// 机の板の上の道（2cm のます目・8方向の A*）。返すのは曲がり角だけの点の列 [[x, z], ...]
function dragonPath(from, to, obs) {
  const M = DRAGON_MOVE, g = M.grid, pad = M.radius + 0.005;
  const rects = [LAYOUT.ldesk.long, LAYOUT.ldesk.narrow].map(([x0, x1, z0, z1]) => [x0 + pad, x1 - pad, z0 + pad, z1 - pad]);
  const x0 = Math.min(...rects.map((r) => r[0])), x1 = Math.max(...rects.map((r) => r[1]));
  const z0 = Math.min(...rects.map((r) => r[2])), z1 = Math.max(...rects.map((r) => r[3]));
  const W = Math.ceil((x1 - x0) / g) + 1, H = Math.ceil((z1 - z0) / g) + 1;
  const inR = (x, z, r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3];
  const free = (x, z) => rects.some((r) => inR(x, z, r)) && !obs.some((r) => inR(x, z, r));
  const cell = (x, z) => [Math.round((x - x0) / g), Math.round((z - z0) / g)];
  const pos = (i, j) => [x0 + i * g, z0 + j * g];
  const ok = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, z] = pos(i, j); ok[j * W + i] = free(x, z) ? 1 : 0; }
  const near = (c) => {   // ふさがっていれば、いちばん近い空いたます目
    if (c[0] >= 0 && c[0] < W && c[1] >= 0 && c[1] < H && ok[c[1] * W + c[0]]) return c;
    for (let r = 1; r < 20; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = c[0] + di, j = c[1] + dj;
      if (i >= 0 && i < W && j >= 0 && j < H && ok[j * W + i]) return [i, j];
    }
    return null;
  };
  const s = near(cell(from[0], from[1])), e = near(cell(to[0], to[1]));
  if (!s || !e) return null;
  const key = (c) => c[1] * W + c[0];
  const gS = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H);
  gS[key(s)] = 0;
  const open = [[Math.hypot(e[0] - s[0], e[1] - s[1]), key(s)]];
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const cur = open.splice(bi, 1)[0][1];
    if (done[cur]) continue;
    done[cur] = 1;
    if (cur === key(e)) break;
    const ci = cur % W, cj = (cur - ci) / W;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || i >= W || j < 0 || j >= H || !ok[j * W + i]) continue;
      const n = j * W + i, gv = gS[cur] + Math.hypot(di, dj);
      if (gv < gS[n]) { gS[n] = gv; prev[n] = cur; open.push([gv + Math.hypot(e[0] - i, e[1] - j), n]); }
    }
  }
  if (!done[key(e)]) return null;
  const cells = [];
  for (let k = key(e); k >= 0; k = prev[k]) cells.unshift([k % W, (k - (k % W)) / W]);
  // 見通せる点は飛ばす（糸を引くように）
  const see = (a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
    for (let k = 0; k <= n; k++) { const i = Math.round(a[0] + (b[0] - a[0]) * k / n), j = Math.round(a[1] + (b[1] - a[1]) * k / n); if (!ok[j * W + i]) return false; }
    return true;
  };
  const pts = [cells[0]];
  let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !see(cells[a], cells[b])) b--;
    pts.push(cells[b]);
    a = b;
  }
  return pts.map((c) => pos(c[0], c[1]));
}

// 寄り添う所：キャラの右の前腕の横（体の外側）。向きは前腕にそろえて頭を手の方へ。roll は腕の方へ傾ける向き
function dragonArmSpot() {
  const A = DRAGON_MOVE.arm;
  const e = charBone('rightLowerArm'), h = charBone('rightHand');
  if (!e || !h) return null;
  const m = e.clone().lerp(h, A.along);
  const d = h.clone().sub(e).setY(0).normalize();
  let n = new R.T.Vector3(-d.z, 0, d.x);
  const c = LAYOUT.charPos;
  if (n.x * (m.x - c[0]) + n.z * (m.z - c[2]) < 0) n.negate();
  const yaw = Math.atan2(-d.z, d.x);
  // ドラゴンの右（体の前 +X・上 +Y のとき +Z）が腕の方なら、右へ傾ける
  const right = new R.T.Vector3(0, 0, 1).applyAxisAngle(new R.T.Vector3(0, 1, 0), yaw);
  const side = right.dot(n) < 0 ? 1 : -1;
  return { x: m.x + n.x * A.gap, z: m.z + n.z * A.gap, y: LAYOUT.deskTop + DRAGON_MOVE.standY, yaw: yaw, roll: side * A.roll };
}

// 道のりを作る（cushion → arm：跳び降りて歩く ／ arm → cushion：歩いて跳び乗る）
function dragonTrip(D, to) {
  const M = DRAGON_MOVE, H = dragonHome(), y = LAYOUT.deskTop + M.standY;
  const p = D.group.position;
  const obs = dragonObstacles(true);
  if (to === 'arm') {
    const S = dragonArmSpot();
    if (!S) return null;
    const dir = Math.atan2(S.z - H.z, S.x - H.x);
    const out = [H.x + Math.cos(dir) * M.outFrom, H.z + Math.sin(dir) * M.outFrom];
    const path = dragonPath(out, [S.x, S.z], obs.concat([dragonCushionBox()]));
    if (!path) return null;
    return { to: 'arm', end: S, steps: [{ k: 'hop', from: p.clone(), to: new R.T.Vector3(out[0], y, out[1]), u: 0, up: false }, { k: 'walk', pts: path, i: 0 }, { k: 'turn', yaw: S.yaw }, { k: 'lie', u: 0 }] };
  }
  const dir = Math.atan2(p.z - H.z, p.x - H.x);
  const out = [H.x + Math.cos(dir) * M.outFrom, H.z + Math.sin(dir) * M.outFrom];
  const path = dragonPath([p.x, p.z], out, obs.concat([dragonCushionBox()]));
  const steps = [{ k: 'rise', u: 0 }];
  if (path) steps.push({ k: 'walk', pts: path, i: 0 });
  steps.push({ k: 'hop', from: null, to: new R.T.Vector3(H.x, H.y, H.z), u: 0, up: true }, { k: 'turn', yaw: H.yaw });
  return { to: 'cushion', end: H, steps: steps };
}

function dragonCushionBox() {
  const H = dragonHome(), r = 0.143 + DRAGON_MOVE.radius;
  return [H.x - r, H.x + r, H.z - r, H.z + r];
}

function angleTo(a, b, max) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + Math.max(-max, Math.min(max, d));
}

// 毎コマ：道のりを進める。返すのは体の形（脚の振り・体の沈み・前後の傾き・翼）と、終わったか
function dragonMoveStep(D, dt) {
  const M = DRAGON_MOVE, tr = D.mv.trip, st = tr.steps[0];
  const g = D.group, pose = { gait: -1, sink: 0, pitch: 0, roll: 0, wing: 0, lie: 0, reach: 0 };
  if (!st) { D.mv.spot = tr.to; D.mv.trip = null; return pose; }
  const yawNow = g.rotation.y;
  if (st.k === 'hop') {
    if (!st.from) st.from = g.position.clone();
    const up = st.up, c = up ? M.hop.crouchUp : M.hop.crouch, f0 = M.hop.flight, l0 = M.hop.land;
    st.u += dt;
    const dir = Math.atan2(-(st.to.z - st.from.z), st.to.x - st.from.x);
    if (st.u < c) {
      // 溜め：着く所へ向いて、体を沈める
      g.rotation.y = angleTo(yawNow, dir, M.turnRate * dt * 1.5);
      const e = Math.sin(Math.min(1, st.u / c) * Math.PI / 2);
      pose.sink = -M.hop.sink * e;
      pose.pitch = (up ? 0.18 : -0.12) * e;   // 跳び乗るときは頭を上へ・降りるときは下へ
    } else if (st.u < c + f0) {
      const f = (st.u - c) / f0;
      const apex = up ? M.hop.apexUp : M.hop.apex;
      g.position.lerpVectors(st.from, st.to, f);
      g.position.y += apex * 4 * f * (1 - f);
      pose.pitch = (up ? 0.25 : -0.05) * (1 - f) - 0.2 * f;   // 空中で前足を着く方へ
      pose.reach = 1;
      pose.wing = 0.35 * Math.sin(f * Math.PI);   // 翼を少し開いて釣り合いをとる
    } else if (st.u < c + f0 + l0) {
      g.position.copy(st.to);
      const f = (st.u - c - f0) / l0;
      const k = Math.sin(f * Math.PI);
      pose.sink = -M.hop.sink * 0.8 * k;   // 前足から着いて、沈んで受ける
      pose.pitch = -0.2 * (1 - f);
    } else tr.steps.shift();
    return pose;
  }
  if (st.k === 'walk') {
    const tgt = st.pts[Math.min(st.i, st.pts.length - 1)];
    const dx = tgt[0] - g.position.x, dz = tgt[1] - g.position.z, dist = Math.hypot(dx, dz);
    if (dist < 0.01) { st.i++; if (st.i >= st.pts.length) tr.steps.shift(); return pose; }
    const dir = Math.atan2(-dz, dx);
    g.rotation.y = angleTo(yawNow, dir, M.turnRate * dt);
    // 向きが合うまでは、その場で足踏みしながら回る（大きく外れているときは進まない）
    let d = dir - g.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const go = Math.max(0, Math.cos(d)) * M.speed * dt;
    const step = Math.min(dist, go);
    g.position.x += dx / dist * step;
    g.position.z += dz / dist * step;
    g.position.y = LAYOUT.deskTop + M.standY;
    D.mv.ph = (D.mv.ph + dt * M.stepHz) % 1;
    pose.gait = D.mv.ph;
    return pose;
  }
  if (st.k === 'turn') {
    g.rotation.y = angleTo(yawNow, st.yaw, M.turnRate * dt);
    D.mv.ph = (D.mv.ph + dt * M.stepHz) % 1;
    pose.gait = D.mv.ph;
    let d = st.yaw - g.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) < 0.02) { g.rotation.y = st.yaw; tr.steps.shift(); }
    return pose;
  }
  if (st.k === 'lie' || st.k === 'rise') {
    // 腕の横で横になる（lie）・起き上がる（rise）。0.8秒
    st.u += dt;
    const f = Math.min(1, st.u / 0.8), e = f * f * (3 - 2 * f);
    pose.lie = st.k === 'lie' ? e : 1 - e;
    if (f >= 1) tr.steps.shift();
    return pose;
  }
  tr.steps.shift();
  return pose;
}

// 丸くなって寝る（awake 0）↔ 起きて伸び（awake 1・stretch で体と翼をのばす）
function animateDragon(t, dt) {
  const D = R.parts.dragon;
  if (!D) return;
  const B = DRAGON_BIO;
  const seq = R.seq;
  const wakeU = seq && seq.name === 'wake' ? seq.u : -1;
  const target = wakeU >= 0 && wakeU < WAKE.leaveAt ? 1 : 0;
  D.awake += (target - D.awake) * Math.min(1, dt * 3);
  let P;
  if (D.at === 'desk' && wakeU < 0) P = dragonLife(t, dt, D);
  else {
    // ベッド（夜、おなかの上で寝る）と、おはよう（伸び）
    D.idle = null;
    // v59：一晩のうちに、ときどき寝返りで寝相が変わる
    if (wakeU < 0) {
      if (D.napAt == null) D.napAt = t + rand(DRAGON_NAP.bedGap[0], DRAGON_NAP.bedGap[1]);
      if (t >= D.napAt) { D.nap = dragonNextNap(D, dragonCold()); D.napAt = t + rand(DRAGON_NAP.bedGap[0], DRAGON_NAP.bedGap[1]); }
    }
    const st = wakeU >= 0.6 && wakeU < 3.2 ? Math.sin(Math.min(1, (wakeU - 0.6) / 2.6) * Math.PI) : 0;
    P = { open: D.awake, pitch: (1 - D.awake) * -0.35 + st * 0.4, yaw: 0, roll: 0, lean: 0, stretch: st, yawn: 0, sleeping: D.awake < 0.5, cold: 1, flick: 0 };
  }
  // 目と体の動きをなめらかに（急に開かない・急に閉じない）
  const sm = D.sm || (D.sm = { open: P.open, pitch: 0, yaw: 0, lean: 0 });
  const k = Math.min(1, dt * 4);
  ['open', 'pitch', 'yaw', 'lean'].forEach((key) => { sm[key] += (P[key] - sm[key]) * k; });
  const br = dragonBreath(t, dt, D, P.sleeping);
  const tl = B.tail, sway = Math.sin(t * Math.PI * 2 * (P.sleeping ? tl.hzSleep : tl.hzAwake)) * (P.sleeping ? tl.ampSleep : tl.ampAwake) + P.flick * tl.flickAmp;
  // v51：歩く・跳ぶ・腕の横で横になる（DRAGON_MOVE）
  const mv = D.at === 'desk' && D.mv ? D.mv : null;
  const mp = mv && mv.trip ? dragonMoveStep(D, dt) : { gait: -1, sink: 0, pitch: 0, wing: 0, reach: 0, lie: mv && mv.spot === 'arm' ? 1 : 0 };
  const bob = mp.gait >= 0 ? Math.cos(mp.gait * Math.PI * 4) * DRAGON_MOVE.bob : 0;
  // v59：取り込んだドラゴンの寝相（DRAGON_NAPS）。寝返り・起き上がりのあいだは dragonGround で高さを合わせる
  const G = D.glb, pn = R.preview && R.preview.nap;   // 確認用の画面で選んだ寝相
  const asleep = P.sleeping && P.stretch === 0 && P.yawn === 0 && mp.lie <= 0.5 && !(mv && mv.trip);
  const nap = G && G.naps && asleep ? 'nap:' + (pn && G.naps[pn] ? pn : D.nap) : null;
  if (G && nap !== G.nap) { G.napSec = nap && G.nap ? DRAGON_NAP.rollSec : DRAGON_NAP.wakeSec; G.turnU = G.nap === undefined ? 1 : 0; G.nap = nap; }
  if (G && G.turnU < 1) G.turnU = Math.min(1, G.turnU + dt / G.napSec);
  D.body.rotation.set((G && G.naps ? 0 : P.roll) + mp.lie * (mv ? mv.roll : 0), 0, sm.lean * 0.22 + mp.pitch);
  D.body.position.y = mp.sink + bob;
  if (D.glb) {
    // 取り込んだドラゴン：寝る（v59：DRAGON_NAPS の寝相）・起きている（idle）。v51：腕の横では横になる（sleep の形で目は半分）
    const lying = mp.lie > 0.5;
    dragonModelPlay(nap || (lying || asleep ? 'sleep' : 'idle'), dt, G.napSec);
    D.glb.holder.rotation.y = Math.PI / 2 + sm.yaw * 0.6;
    dragonBones(D, { awake: G.clip === 'idle', breath: br, open: sm.open, pitch: (nap ? 0 : sm.pitch) + (P.lick || 0), yaw: sm.yaw * 0.4, tail: sway, stretch: P.stretch, yawn: P.yawn, gait: mp.gait, reach: mp.reach, wing: mp.wing });
    if (G.naps && G.turnU < 1 && !(mv && mv.trip)) D.body.position.y += dragonGround(G, nap ? DRAGON_NAP.sink : 0) * Math.min(1, 6 * G.turnU * (1 - G.turnU) / 0.9);
    return;
  }
  // 仮のドラゴン（形が取り込まれていないとき）
  const sl = 1 - Math.max(sm.open, P.stretch);
  D.body.scale.set(1 + P.stretch * 0.12, 1 + P.stretch * 0.15 + P.yawn * 0.06, 1);
  D.tummy.position.z = 0.025 + br * 0.01;   // v59：呼吸はおなかの玉だけ
  D.head.position.set(0.045 - sl * 0.01, 0.06 - sl * 0.025 + P.stretch * 0.02 + Math.max(0, sm.pitch) * 0.02, 0.02 + sl * 0.02);
  D.head.rotation.set(0, sm.yaw, sm.pitch);
  D.eyes.forEach((e) => e.scale.set(1, Math.max(0.12, sm.open), 1));
  D.wings.forEach((w, i) => { const sz = i ? 1 : -1; w.rotation.set(sz * (0.4 + P.stretch * 0.9), 0, 0.3 + P.stretch * 0.5); });
  D.gear.rotation.z = t * (0.3 + P.stretch * 4) + sway;
}

// 取り込んだドラゴンの骨に、動き（.glb の動き）の上から足す。動きは毎コマ全部の骨を書き直すので、足した分はたまらない
function dragonBones(D, p) {
  const eyeIn = R.eyeIn || (R.eyeIn = new R.T.Vector3(0, -0.0012, -0.0049));   // 閉じたときに奥へ入る量（頭の骨から見て。.glb の動きの値）
  const G = D.glb, T = R.T;
  if (!G.bones) {
    // v60：three.js は骨の名前の「.」を消す（leg_f.L → leg_fL）。そのままの名前で探していたので、足・翼・目が v51 から動いていなかった
    G.bones = {};
    ['head', 'chest', 'tail1', 'tail2', 'tail3', 'wing.L', 'wing.R', 'eye.L', 'eye.R', 'leg_f.L', 'leg_f.R', 'leg_h.L', 'leg_h.R'].forEach((nm) => {
      const o = G.holder.getObjectByName(BONE_NAME(nm)) || G.holder.getObjectByName(nm);
      if (o) G.bones[nm] = o;
    });
  }
  const b = G.bones;
  const q = new T.Quaternion(), e = new T.Euler();
  // v48：three.js の動き（AnimationMixer）は、動きの値が変わらない骨（しっぽ・頭など .glb の中で止まっている骨）を毎コマ書き直さない。
  // そのまま掛け算すると回転がたまって、しっぽがぐるぐる回り ねじれた（本人の写真）。動きが書いた形（base）を覚えておき、毎コマ base に足す
  if (!G.base) { G.base = {}; G.last = {}; }
  const add = (nm, x, y, z) => {
    const o = b[nm];
    if (!o) return;
    if (!G.base[nm] || !G.last[nm] || !o.quaternion.equals(G.last[nm])) G.base[nm] = o.quaternion.clone();   // 動きが書き直した → それを新しい base に
    e.set(x, y, z);
    o.quaternion.copy(G.base[nm]).multiply(q.setFromEuler(e));
    G.last[nm] = o.quaternion.clone();
  };
  G.belly.forEach((o) => { o.morphTargetInfluences[0] = p.breath; });   // v59：おなかだけ（胸の骨の拡大縮小はやめた）
  // v60：体から見た軸（休みの形の X 左右・Y 上・Z 前）のまわりに回す
  const ax = new T.Vector3(), inv = new T.Quaternion();
  const addAxis = (nm, x, y, z, ang) => {
    const o = b[nm], rw = o && G.restRot ? G.restRot[o.name] : null;
    if (!rw) return;
    ax.set(x, y, z).applyQuaternion(inv.copy(rw).invert());
    q.setFromAxisAngle(ax, ang);
    e.setFromQuaternion(q);
    add(nm, e.x, e.y, e.z);
  };
  add('head', -(p.pitch + p.stretch * 0.3 + p.yawn * 0.2), p.yaw, 0);
  ['tail1', 'tail2', 'tail3'].forEach((nm, i) => add(nm, 0, 0, p.tail * (0.5 + i * 0.25)));
  ['wing.L', 'wing.R'].forEach((nm, i) => addAxis(nm, 0, 0, 1, (i ? -1 : 1) * (Math.max(0, p.stretch) * 0.7 + (p.wing || 0))));   // 上へ開く
  // v51：脚。歩くときは外側の順のなみ足（DRAGON_MOVE.legPhase）。跳んでいるあいだは前足を前へ・後ろ足を後ろへのばす
  const MV = DRAGON_MOVE;
  Object.keys(MV.legPhase).forEach((nm) => {
    let a = 0;
    if (p.gait >= 0) a = Math.sin((p.gait - MV.legPhase[nm]) * Math.PI * 2) * MV.legSwing;
    if (p.reach) a += (nm.indexOf('leg_f') === 0 ? 0.45 : -0.35) * p.reach;
    addAxis(nm, 1, 0, 0, -a);   // 正で足先が前へ
  });
  // 目：起きている動き（idle）のまばたきは残し、眠い・あくびの分だけ細める。寝ているとき・寄り添うときは、薄目の分だけ開ける
  // 閉じた目は、縦につぶれて（scale.z 0.3）少し奥へ入る（.glb の動きと同じ形）
  if (!G.eye) G.eye = {};
  const open = Math.max(0, Math.min(1, p.open));
  ['eye.L', 'eye.R'].forEach((nm) => {
    const o = b[nm];
    if (!o) return;
    const E = G.eye[nm] || (G.eye[nm] = { rest: G.restPos ? G.restPos[o.name] : o.position.clone(), clip: 1, last: -1 });
    if (Math.abs(o.scale.z - E.last) > 1e-6) E.clip = Math.max(0, Math.min(1, (o.scale.z - 0.3) / 0.7));   // 動きが書き直した → 動きの目の開き
    const v = p.awake ? E.clip * open : open;
    o.scale.z = E.last = 0.3 + 0.7 * v;
    o.position.copy(E.rest).addScaledVector(eyeIn, Math.pow(1 - v, 3));   // 引っ込むのは閉じる直前だけ（先に引っ込むと薄目が見えない）
  });
}

// v49：ドラゴンのクッション（猫の丸いベッドと同じ考え）。丸くなったドラゴン（約 20×18 cm）がくぼみに収まる大きさにする。
// 前の大きさ（外 25×21 cm・くぼみ 約 8 cm）では、ドラゴンがふちに乗り上げていた。取り込んだ .glb も縦横高さを同じ倍率で（形は変えない）。
// nest：ドラゴンの置き場所（体の原点）の高さ。くぼみの底（机から 約 6 cm）に、ドラゴンの重さで 1 cm 沈む
// v54：クッションの底は丸いので、机に sink だけ沈めて置く（ふちの下にすき間が見えて浮いていた）。
// nest はくぼみの底を測り直した高さ（底は机から 4.5 cm）。前の 0.075 は底から 約 1.8 cm 浮いていた
const CUSHION_FIT = { scale: 1.3, nest: 0.046, sink: 0.012 };
function buildCushion() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(place().cushion[0], place().cushion[2]);
  g.position.set(x, LAYOUT.deskTop - CUSHION_FIT.sink, z);
  g.scale.setScalar(CUSHION_FIT.scale);
  const body = mesh(new T.CylinderGeometry(0.1, 0.11, 0.045, 28), std(COLORS.cushion, { roughness: 0.95 }), 0, 0.03, 0);
  body.scale.set(1, 1, 0.82);
  g.add(body);
  const rim = mesh(new T.TorusGeometry(0.1, 0.026, 10, 32), std(COLORS.cushionRim, { roughness: 0.95 }), 0, 0.05, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 0.82, 1);
  g.add(rim);
  R.scene.add(g);
  R.parts.cushionGroup = g;
}

// ---------- v49：机の小物を増やす（指示文 9・10節。浮かせない・接地の影・素材の区別・実寸・部屋の色の中） ----------
// 置き場所は窓ぎわの長い板（ワールドの座標 [x, z]。机の面 y = deskTop に底をそろえる）と、キャラの前の細い板（キャラから見た位置）。
// 大きさは実物の寸法（m）。色は部屋の配色（木の茶・深い赤・真鍮）の中で、くすませた色にする。素材で 粗さ・金属らしさを変える：
//   紙・布・素焼き＝光を吸う（粗さ 0.9 以上）／革の表紙＝少しつや（0.6）／陶器＝つや（0.35）／真鍮＝金属（brassMat）／ガラス＝透ける・つや
// 高さを変えて3点（本の山 約 9 cm・砂時計 12 cm・鉢植え 約 18 cm）にして、窓の下の見通しはふさがない（窓の下の端より低い）
const DESK_PROPS = {
  books: { at: [-0.12, -1.4], list: [   // 下が大きく安定する順（下から）。[幅, 奥行き, 厚さ, 表紙の色, 回転]
    [0.23, 0.16, 0.034, 0x5e2a2c, 0.06],   // 深い赤の革（A5 より大きい本）
    [0.2, 0.14, 0.028, 0x2f4f4a, -0.12],   // くすんだ青緑の布
    [0.17, 0.12, 0.022, 0x6a4a2e, 0.22]    // 茶色の革（いちばん上・少しずらす＝使っている途中の感じ）
  ] },
  hourglass: { at: [0.06, -1.42], h: 0.12, r: 0.034 },   // 砂時計（実物の机用は高さ 10〜15 cm）
  plant: { at: [-0.58, -1.46], potR: 0.045, potH: 0.07 }, // 素焼きの鉢（直径 9 cm）。窓ぎわの左の角
  penPot: { at: [-0.2, -1.21], r: 0.032, h: 0.09 },      // ペン立て（本の手前）。陶器
  notes: { at: [-0.3, -1.12], list: [[0.1, 0.075, 0.3], [0.1, 0.075, -0.18]] }   // メモ（10×7.5 cm）を2枚ずらして重ねる＝使った跡
};
function buildDeskProps() {
  const T = R.T, top = LAYOUT.deskTop, P = DESK_PROPS;
  const list = [];
  const put = (g, x, z, blob) => { g.position.set(x, top, z); g.userData.blob = blob || 1.2; R.scene.add(g); list.push(g); };
  // 本の山：表紙（少しつやのある革・布）と、3方に見える紙の小口（クリーム色・光を吸う）
  {
    const g = new T.Group();
    let y = 0;
    const pages = std(0xe3d6b8, { roughness: 0.95 });
    P.books.list.forEach(([w, d, h, col, rot], i) => {
      const b = new T.Group();
      const cover = std(col, { roughness: i === 1 ? 0.92 : 0.6 });
      const c = 0.003;   // 表紙の厚さ
      b.add(mesh(new T.BoxGeometry(w, c, d), cover, 0, c / 2, 0));
      b.add(mesh(new T.BoxGeometry(w, c, d), cover, 0, h - c / 2, 0));
      b.add(mesh(new T.BoxGeometry(c * 2, h, d), cover, -w / 2 + c, h / 2, 0));   // 背
      b.add(mesh(new T.BoxGeometry(w - c * 3, h - c * 2, d - c * 2), pages, c * 0.5, h / 2, 0));
      b.position.y = y;
      b.rotation.y = rot;
      g.add(b);
      y += h;
    });
    put(g, P.books.at[0], P.books.at[1], 1.15);
  }
  // 砂時計：真鍮の上下の板と3本の柱、ガラスの2つのふくらみ、下にたまった砂
  {
    const H = P.hourglass, g = new T.Group(), b = brassMat();
    const plate = 0.008;
    g.add(mesh(new T.CylinderGeometry(H.r, H.r, plate, 24), b, 0, plate / 2, 0));
    g.add(mesh(new T.CylinderGeometry(H.r, H.r, plate, 24), b, 0, H.h - plate / 2, 0));
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      g.add(mesh(new T.CylinderGeometry(0.0028, 0.0028, H.h - plate * 2, 8), b, Math.cos(a) * (H.r - 0.005), H.h / 2, Math.sin(a) * (H.r - 0.005)));
    }
    const inner = H.h - plate * 2, gr = H.r - 0.009;
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16, yy = u * inner;
      const k = Math.abs(u - 0.5) * 2;   // 真ん中で細く
      pts.push(new T.Vector2(0.003 + gr * Math.sin(Math.min(1, k) * Math.PI / 2) * (1 - 0.15 * k * k), yy));
    }
    const glass = mesh(new T.LatheGeometry(pts, 24), new T.MeshStandardMaterial({ color: 0xdfeef0, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false }), 0, plate, 0);
    g.add(glass);
    g.add(mesh(new T.ConeGeometry(gr * 0.78, inner * 0.2, 20), std(0xc9a66b, { roughness: 0.95 }), 0, plate + inner * 0.1, 0));   // 下にたまった砂
    g.add(mesh(new T.ConeGeometry(gr * 0.45, inner * 0.12, 20).rotateX(Math.PI), std(0xc9a66b, { roughness: 0.95 }), 0, plate + inner * 0.64, 0));   // 上に残った砂
    put(g, H.at[0], H.at[1], 1.3);
  }
  // 鉢植え：素焼きの鉢（光を吸う）・土・葉（少しつや）
  {
    const Q = P.plant, g = new T.Group();
    g.add(mesh(new T.CylinderGeometry(Q.potR, Q.potR * 0.78, Q.potH, 20), std(0x9a5a3a, { roughness: 0.95 }), 0, Q.potH / 2, 0));
    g.add(mesh(new T.TorusGeometry(Q.potR, 0.006, 6, 20).rotateX(Math.PI / 2), std(0x8c5034, { roughness: 0.95 }), 0, Q.potH, 0));
    g.add(mesh(new T.CylinderGeometry(Q.potR - 0.006, Q.potR - 0.006, 0.004, 20), std(0x3a2a1e, { roughness: 1 }), 0, Q.potH - 0.008, 0));
    const leaf = std(0x46784c, { roughness: 0.55, side: T.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, len = 0.07 + (i % 3) * 0.018;
      const l = mesh(new T.SphereGeometry(1, 10, 6), leaf, 0, 0, 0);
      l.scale.set(0.016, 0.004, len / 2);
      const stem = new T.Group();
      stem.position.set(0, Q.potH - 0.006, 0);
      stem.rotation.set(0, a, 0);
      const tilt = new T.Group();
      tilt.rotation.x = -0.55 - (i % 3) * 0.25;   // 外へ開く（上の葉ほど立つ）
      l.position.z = len / 2;
      tilt.add(l); stem.add(tilt); g.add(stem);
    }
    put(g, Q.at[0], Q.at[1], 1.25);
  }
  // ペン立て：陶器（つや）に鉛筆2本と羽根ペンの予備1本
  {
    const Q = P.penPot, g = new T.Group();
    g.add(mesh(new T.CylinderGeometry(Q.r, Q.r * 0.92, Q.h, 20, 1, true), std(0x3d5a6a, { roughness: 0.35, side: T.DoubleSide }), 0, Q.h / 2, 0));
    g.add(mesh(new T.CylinderGeometry(Q.r * 0.92, Q.r * 0.92, 0.006, 20), std(0x3d5a6a, { roughness: 0.35 }), 0, 0.003, 0));
    const pencil = (col, x, z, rx, rz, len) => {
      const p = new T.Group();
      p.add(mesh(new T.CylinderGeometry(0.0035, 0.0035, len, 6), std(col, { roughness: 0.6 }), 0, len / 2, 0));
      p.add(mesh(new T.ConeGeometry(0.0035, 0.012, 6), std(0xd9c39a, { roughness: 0.9 }), 0, len + 0.006, 0));
      p.position.set(x, 0.006, z);
      p.rotation.set(rx, 0, rz);
      g.add(p);
    };
    pencil(0x8a2f2a, 0.008, 0.006, 0.12, -0.1, 0.15);
    pencil(0x2f4a3a, -0.01, -0.004, -0.1, 0.16, 0.14);
    // v50：予備の羽根ペン。前は四角い板の羽根を 0.2 rad 傾けて、筒の外へ突き抜けて定規のように見えた。
    // 羽根は先の細い形にし、軸は筒の縁（高さ Q.h）で内側に収まる傾き（中心から 0.6 cm・0.1 rad → 縁で 1.5 cm < 半径 3.2 cm）
    const q = new T.Group();
    q.add(mesh(new T.CylinderGeometry(0.0022, 0.0015, 0.17, 6), std(0xd8cfc0, { roughness: 0.6 }), 0, 0.085, 0));
    const fs = new T.Shape();
    fs.moveTo(0, 0); fs.quadraticCurveTo(0.014, 0.03, 0.01, 0.075); fs.quadraticCurveTo(0.004, 0.095, 0, 0.1);
    fs.quadraticCurveTo(-0.006, 0.07, -0.008, 0.04); fs.quadraticCurveTo(-0.006, 0.015, 0, 0);
    const f = mesh(new T.ShapeGeometry(fs, 8), std(0xf0ebe0, { roughness: 0.85, side: T.DoubleSide }), 0, 0.075, 0);
    q.add(f);
    q.position.set(-0.006, 0.006, 0.004); q.rotation.set(0.04, 0.6, -0.1);
    g.add(q);
    put(g, Q.at[0], Q.at[1], 1.4);
  }
  // メモ：薄い紙を2枚ずらして重ねる（重ねた上の紙は 0.4 mm 上）。1枚目に短い書きつけ
  {
    const g = new T.Group();
    P.notes.list.forEach(([w, d, rot], i) => {
      const m = mesh(new T.PlaneGeometry(w, d), std(i ? 0xefe4c8 : 0xe6d7b0, { roughness: 0.97 }), (i - 0.5) * 0.02, 0.0012 + i * 0.0004, (0.5 - i) * 0.012);
      m.rotation.set(-Math.PI / 2, 0, rot);
      g.add(m);
    });
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96;
    const c2 = cv.getContext('2d');
    c2.strokeStyle = 'rgba(30,24,20,0.8)'; c2.lineWidth = 1.2;
    for (let r = 0; r < 4; r++) {
      c2.beginPath();
      let x = 12; const y = 22 + r * 18, end = 12 + (r === 3 ? 50 : 90 + (r * 13) % 20);
      c2.moveTo(x, y);
      while (x < end) { x += 2.2; c2.lineTo(x, y + Math.sin(x * 0.9 + r) * 2.2); if ((x | 0) % 23 === 0) { x += 5; c2.moveTo(x, y); } }
      c2.stroke();
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const w0 = P.notes.list[1];
    const ink = mesh(new T.PlaneGeometry(w0[0] * 0.9, w0[1] * 0.9), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 0.01, 0.0024, -0.006);
    ink.rotation.set(-Math.PI / 2, 0, w0[2]);
    g.add(ink);
    put(g, P.notes.at[0], P.notes.at[1], 1.1);
  }
  R.parts.deskProps = list;
}

function buildGoggles() {
  const T = R.T;
  const g = new T.Group();
  const [x, z] = charLocal(place().goggles[0], place().goggles[2]);
  g.position.set(x, LAYOUT.deskTop + 0.02, z);
  g.rotation.y = 0.5;
  const b = brassMat();
  [-0.045, 0.045].forEach((dx) => {
    const rim = mesh(new T.TorusGeometry(0.032, 0.009, 8, 24), b, dx, 0.012, 0);
    rim.rotation.x = -Math.PI / 2 + 0.25;
    g.add(rim);
    const lens = mesh(new T.CircleGeometry(0.03, 20), std(COLORS.lens, { metalness: 0.2, roughness: 0.15 }), dx, 0.014, 0.002);
    lens.rotation.x = -Math.PI / 2 + 0.25;
    g.add(lens);
  });
  g.add(mesh(new T.BoxGeometry(0.03, 0.008, 0.01), b, 0, 0.012, 0));
  const strap = mesh(new T.TorusGeometry(0.1, 0.007, 6, 30, Math.PI), std(0x3a2618, { roughness: 0.9 }), 0, 0.006, -0.01);
  strap.rotation.x = -Math.PI / 2;
  strap.rotation.z = Math.PI;
  g.add(strap);
  R.scene.add(g);
  R.parts.gogglesGroup = g;
}

// ホログラムのタイマー装置（真鍮の小さな台座から水色のホログラム。作業中だけ残り時間と光の輪）
// v37：同時に動いている作業の数だけ並べる（1台目はいつも机の上。2台目からは作業があるときだけ）
function buildTimer() {
  const [x, z] = charLocal(LAYOUT.timer[0], LAYOUT.timer[2]);
  R.parts.timer = makeTimerDevice();
  R.parts.timer.group.position.set(x, LAYOUT.deskTop, z);
  R.parts.timers = [R.parts.timer];
}

function makeTimerDevice() {
  const T = R.T;
  const g = new T.Group();
  const b = brassMat();
  const base = mesh(new T.CylinderGeometry(0.05, 0.058, 0.022, 24), b, 0, 0.011, 0);
  const ring = mesh(new T.CylinderGeometry(0.036, 0.042, 0.014, 24), std(COLORS.brassDark, { metalness: 0.8, roughness: 0.4 }), 0, 0.029, 0);
  g.add(base);
  g.add(ring);
  const core = mesh(new T.CylinderGeometry(0.02, 0.02, 0.006, 20), new T.MeshBasicMaterial({ color: COLORS.cyan }), 0, 0.038, 0);
  g.add(core);
  // 光の柱（作業中だけ）
  const beam = mesh(new T.CylinderGeometry(0.075, 0.018, 0.13, 24, 1, true), new T.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 0.105, 0);
  g.add(beam);
  // 表示の板（いつもカメラの方を向く）
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const panel = mesh(new T.PlaneGeometry(0.15, 0.15), new T.MeshBasicMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), 0, 0.2, 0);
  g.add(panel);
  R.scene.add(g);
  const tm = { group: g, core: core, beam: beam, panel: panel, canvas: cv, tex: tex, key: '', blockId: null, base: [base, ring, core], core0: core };
  if (R.timerGlb) timerGlbOn(tm);   // v44：取り込んだ台の形があれば、あとから増えた台にも付ける
  return tm;
}

// 並べ方：台の位置を画面の上の場所（幅と高さの割合）で決め、そこから机の上へ下ろす。
// 顔・PC のホログラムの画面とキーボード・右と下のボタンにかぶらない所（LAYOUT.timerSpots）。2台以上は少し小さくする
// v43：机の上の点（ワールド）を、机の天板の内側（端から margin）へ寄せる
function clampToDesk(v, margin) {
  const D = LAYOUT.desk, y = LAYOUT.charYaw, p = LAYOUT.charPos;
  const dx = v.x - p[0], dz = v.z - p[2];
  // ワールド → キャラから見た位置（左+・前+）。charLocal の逆
  let lx = dx * Math.cos(y) - dz * Math.sin(y);
  let lz = dx * Math.sin(y) + dz * Math.cos(y);
  lx = Math.max(D.x - D.w / 2 + margin, Math.min(D.x + D.w / 2 - margin, lx));
  lz = Math.max(D.z - D.d / 2 + margin, Math.min(D.z + D.d / 2 - margin, lz));
  const [x, z] = charLocal(lx, lz);
  v.x = x;
  v.z = z;
  return v;
}

function layoutTimers(n) {
  const T = R.T;
  if (!R.camDesk || !R.camera) return;
  const portrait = R.camera.aspect < 1;
  const key = n + '|' + (portrait ? 'p' : 'l') + '|' + R.camera.aspect.toFixed(3);
  if (key === R.timerLayoutKey) return;
  R.timerLayoutKey = key;
  const S = portrait ? LAYOUT.timerSpots.portrait : LAYOUT.timerSpots.landscape;
  const k = Math.max(1, n);
  const spots = S[Math.min(k, 3)];
  const C = R.camDesk;
  const cam = new T.PerspectiveCamera(C.fov, R.camera.aspect, 0.05, 50);
  cam.position.set(C.pos[0], C.pos[1], C.pos[2]);
  cam.lookAt(C.look[0], C.look[1], C.look[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const ray = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -LAYOUT.deskTop);
  const hit = new T.Vector3();
  R.parts.timers.forEach((tm, i) => {
    // 4台目からは並びの続き（下の段に少しずつずらす）
    const sp = spots[i] || [spots[spots.length - 1][0] - 0.12 * (i - spots.length + 1), spots[spots.length - 1][1]];
    ray.setFromCamera(new T.Vector2(sp[0] * 2 - 1, 1 - sp[1] * 2), cam);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    clampToDesk(hit, 0.16);   // v43：台が机の端からはみ出さないように（机の上に収める）
    tm.group.position.copy(hit);
    tm.group.scale.setScalar(k > 2 ? S.threeScale : k > 1 ? S.multiScale : S.oneScale);
    // 横画面は台が画面の下の外にあるので、ホログラムを高く上げる（光の柱ものばす）
    const lift = S.lift || 0;
    tm.panel.position.y = 0.2 + lift;
    tm.beam.scale.y = (0.13 + lift) / 0.13;
    tm.beam.position.y = 0.04 + (0.13 + lift) / 2;
  });
}

function fmtRemain(sec) {
  const over = sec < 0;
  let s = Math.abs(Math.round(sec));
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  const ss = s % 60;
  const p2 = (n) => (n < 10 ? '0' : '') + n;
  return (over ? '+' : '') + (h > 0 ? h + ':' + p2(m) : String(m)) + ':' + p2(ss);
}

// v45.2：ホログラムのタイマー装置はやめた（本人「ホロタイマー自体無くして。右上に丸いやつだけ」）。作りは残して、出さない
const TIMER_3D = false;

function updateTimer(nowMs) {
  const d = phaseNow();
  // 作業ごとの残り時間（app.js の d.blocks。ないとき・お試しのときは d.endMs の1件）
  let list = [];
  if (d.phase === 'work') {
    if (Array.isArray(d.blocks) && d.blocks.length) list = d.blocks;
    else if (d.endMs) list = [{ id: null, title: d.title, endMs: d.endMs, totalSec: d.totalSec }];
  }
  const ready = !R.motion || R.motion.timerReady();
  while (R.parts.timers.length < list.length) R.parts.timers.push(makeTimerDevice());
  layoutTimers(list.length);
  R.parts.timers.forEach((tm, i) => {
    const b = list[i];
    const on = Boolean(b) && ready;
    tm.group.visible = TIMER_3D && (i === 0 || Boolean(b));   // v45.2：机の上の装置は出さない（右上の丸いタイマーは app.js）
    tm.blockId = b ? b.id : null;
    tm.beam.visible = on && TIMER_3D;
    tm.panel.visible = on && TIMER_3D;
    tm.core.material.color.setHex(on ? COLORS.cyan : 0x2b5560);
    if (on && TIMER_3D) drawTimer(tm, b, nowMs, d.paused);
  });
}

function drawTimer(tm, b, nowMs, paused) {
  const rem = (b.endMs - nowMs) / 1000;
  const key = Math.round(rem) + '|' + (b.title || '') + '|' + (paused ? 1 : 0);
  if (key === tm.key) return;
  tm.key = key;
  const c = tm.canvas.getContext('2d');
  c.clearRect(0, 0, 256, 256);
  const total = Math.max(60, b.totalSec || 60);
  const frac = Math.max(0, Math.min(1, rem / total));
  const over = rem < 0;
  const col = over ? 'rgba(255,170,110,' : 'rgba(110,232,255,';
  // 光の輪（残りの割合）
  c.lineCap = 'round';
  c.strokeStyle = col + '0.22)';
  c.lineWidth = 10;
  c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = col + '0.95)';
  c.shadowColor = col + '1)';
  c.shadowBlur = 14;
  c.beginPath(); c.arc(128, 128, 104, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (over ? 1 : frac)); c.stroke();
  c.shadowBlur = 8;
  c.fillStyle = col + '1)';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 46px ui-monospace, Menlo, Consolas, monospace';
  c.fillText(fmtRemain(rem), 128, 122);
  c.font = '500 19px system-ui, sans-serif';
  let title = b.title || '';
  if (title.length > 9) title = title.slice(0, 8) + '…';
  c.fillText(title, 128, 168);
  if (paused) {
    c.font = '500 16px system-ui, sans-serif';
    c.fillText('一時停止中', 128, 78);
  }
  tm.tex.needsUpdate = true;
}

// v45：絵の左上を (0,0) にした CSS の px の箱。縦持ちでページを回していても、部屋の部品（room-ui）と同じ向きの座標になる
function canvasBox() {
  const el = R.renderer.domElement;
  return { left: el.offsetLeft || 0, top: el.offsetTop || 0, width: el.clientWidth, height: el.clientHeight };
}

// v37：画面の上の各タイマー装置の「丸いところ」（ホログラムの輪）の位置と半径（CSS の px）。長押しの場所に使う
function timerTargets() {
  if (!R.started || !R.camera || !R.renderer || !R.parts.timers) return [];
  const T = R.T;
  const r = canvasBox();
  const toScreen = (v) => { const p = v.clone().project(R.camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; };
  const camRight = new T.Vector3(1, 0, 0).applyQuaternion(R.camera.quaternion);
  const out = [];
  R.parts.timers.forEach((tm) => {
    if (!tm.panel.visible || !tm.group.visible) return;
    const c = tm.panel.getWorldPosition(new T.Vector3());
    const s = toScreen(c);
    const e = toScreen(c.clone().addScaledVector(camRight, 0.15 * 112 / 256 * tm.group.scale.x));   // 輪の外側（半径 104px＋線の太さ）
    const core = toScreen(tm.core.getWorldPosition(new T.Vector3()));
    out.push({ id: tm.blockId, x: s.x, y: s.y, r: Math.hypot(e.x - s.x, e.y - s.y), coreX: core.x, coreY: core.y });
  });
  return out;
}

// ---------- 取り込んだ .vrm ----------
// v37：どの .vrm を読むか。ベッドにいるあいだ（おはようで着替えるまで）は寝間着、それ以外は普段着。
// 服の .vrm がなければ、もとのキャラ（vrm）。それもなければ仮の形。読むのはいつも1つだけ
function outfitId() {
  const d = phaseNow();
  const night = R.charAt === 'bed' && !(R.seq && R.seq.name === 'wake' && R.seq.swapped);
  return night ? (d.outfitNight || null) : (d.outfitDay || null);
}

function resolveKey(id, raw) {
  const keys = R.vrmKeys || new Set();
  // v40：読めなかった服は、もとのキャラへ（raw は設定画面で「どの服を読むはずだったか」を知るため）
  if (id && keys.has('outfit:' + id) && (raw || !badKeys().has('outfit:' + id))) return 'outfit:' + id;
  return keys.has(VRM_KEY) ? VRM_KEY : null;
}

// force：同じ名前でも中身を入れ替えたので読み直す（changedKey がいま読むものと同じとき）
async function syncOutfit(force, changedKey) {
  if (!R.vrmKeys) await refreshVrmKeys();
  const key = resolveKey(outfitId());
  R.wantKey = key;
  if (R.vrmLoading) { R.syncAgain = true; return R.vrmLoading; }
  const reload = force && changedKey && changedKey === key;
  if (key === R.loadedKey && !reload) return null;
  if (!key) { dropVrm(); return null; }
  if (badKeys().has(key) && !reload) return null;
  return loadVrm(key);
}

// v55：服の絵の「うすい線」が穴になるのを防ぐ。服06（ルーン編みの大きなニット）は編み目の線が半透明（約 2〜35%）で描いてあり、
// 切り抜き（半分より薄い所は描かない）で線がぜんぶ穴になって、下の色が見えていた。色は絵に残っているので、切り抜く境目を下げて線も描く。
// 絵を調べて、同じ薄さが広く並ぶ（平らな半透明の線）ときだけ。なめらかに薄れる絵（わざと透かした服）や髪・顔は変えない
const THIN_LINES = { from: 3, share: 0.02, flat: 0.5, cut: 0.01 };
function keepThinLines(vrm) {
  const seen = new Map();
  vrm.scene.traverse((o) => {
    (o.material ? [].concat(o.material) : []).forEach((m) => {
      if (!m || !m.isMToonMaterial || !(m.alphaTest > 0) || !/CLOTH/.test(m.name || '') || !m.map || !m.map.image) return;
      if (!seen.has(m.map)) {
        let thin = false;
        try {
          const n = 512, c = document.createElement('canvas');
          c.width = c.height = n;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.imageSmoothingEnabled = false;
          g.drawImage(m.map.image, 0, 0, n, n);
          const px = g.getImageData(0, 0, n, n).data, h = new Uint32Array(128);
          let mid = 0;
          for (let i = 3; i < px.length; i += 4) if (px[i] >= THIN_LINES.from && px[i] < 128) { h[px[i]]++; mid++; }
          const top = Array.from(h).sort((a, b) => b - a).slice(0, 4).reduce((s, v) => s + v, 0);
          thin = mid / (n * n) > THIN_LINES.share && top / mid > THIN_LINES.flat;
        } catch (e) {}
        seen.set(m.map, thin);
      }
      if (seen.get(m.map)) m.alphaTest = THIN_LINES.cut;
    });
  });
}
async function loadVrm(key) {
  key = key || VRM_KEY;
  const job = (async () => {
    const rec = await idb('readonly', (st) => st.get(key)).catch(() => null);
    if (!rec || !rec.blob) { dropVrm(); return null; }
    const [{ GLTFLoader }, V] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('@pixiv/three-vrm')
    ]);
    const loader = new GLTFLoader();
    loader.register((parser) => new V.VRMLoaderPlugin(parser));
    const url = URL.createObjectURL(rec.blob);
    let gltf;
    try {
      gltf = await loader.loadAsync(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('VRM として読めませんでした');
    V.VRMUtils.removeUnnecessaryVertices(gltf.scene);
    if (V.VRMUtils.combineSkeletons) V.VRMUtils.combineSkeletons(gltf.scene);
    V.VRMUtils.rotateVRM0(vrm);
    vrm.scene.traverse((o) => { o.frustumCulled = false; });
    keepThinLines(vrm);   // v55
    const first = !R.vrm;   // v43：何も出ていない所に出すときだけ、ふわっと出す（着替えのときは今まで通り）
    dropVrm();
    poseVrm(vrm);
    vrm.scene.userData.fgVrm = key;
    R.scene.add(vrm.scene);
    R.vrm = vrm;
    R.loadedKey = key;
    R.failedKey = null;
    badKeys().delete(key);
    if (R.placeholder) R.placeholder.root.visible = false;
    if (first) startVrmFade(vrm);
    if (R.motion) R.motion.setRig(R.Mo.vrmRig(vrm));
    placeChar(true);
    resize();
    return vrm;
  })();
  R.vrmLoading = job;
  try {
    return await job;
  } catch (err) {
    console.warn('[room3d] vrm', err);
    R.failedKey = key;
    badKeys().add(key);
    window.dispatchEvent(new Event('fgroom-outfit'));   // v40：設定画面が開いていれば書き直す
    // v43：もとのキャラで代わりに出せるときは、仮の形（灰色の人の形）を出さない
    const next = resolveKey(outfitId());
    if (R.placeholder && !R.vrm && (!next || badKeys().has(next))) R.placeholder.root.visible = true;
    throw err;
  } finally {
    if (R.vrmLoading === job) R.vrmLoading = null;
    if (R.syncAgain) { R.syncAgain = false; setTimeout(() => syncOutfit().catch(() => {}), 0); }
  }
}

// v43：取り込んだキャラをふわっと出す（0.9秒）。終わったら材質を元に戻す
function startVrmFade(vrm) {
  const mats = [];
  vrm.scene.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => {
      if (mats.some((x) => x.m === m)) return;
      mats.push({ m: m, transparent: m.transparent, opacity: m.opacity });
      m.transparent = true;
      m.opacity = 0;
      m.needsUpdate = true;
    });
  });
  R.vrmFade = { u: 0, mats: mats };
}

function stepVrmFade(dt) {
  const F = R.vrmFade;
  if (!F) return;
  F.u = Math.min(1, F.u + dt / 0.9);
  const e = smoothStep(F.u);
  F.mats.forEach((x) => { x.m.opacity = x.opacity * e; });
  if (F.u >= 1) {
    F.mats.forEach((x) => { x.m.transparent = x.transparent; x.m.opacity = x.opacity; x.m.needsUpdate = true; });
    R.vrmFade = null;
  }
}

function dropVrm() {
  R.vrmFade = null;
  if (R.vrm) {
    if (R.motion && R.phRig) R.motion.setRig(R.phRig);   // 手首の時計と羽根ペンを仮のキャラへ戻してから片づける
    R.scene.remove(R.vrm.scene);
    R.vrm.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach((m) => { Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); }); m.dispose(); });
    });
    R.vrm = null;
  }
  R.loadedKey = null;
  if (R.placeholder) R.placeholder.root.visible = true;
  if (R.phRig) R.fit = Object.assign({}, R.phRig.fit);
  placeChar(true);
  resize();
}

// 座る形（脚を曲げる）と、椅子に合わせた位置。上半身の動きは motion3d.js
function poseVrm(vrm) {
  const h = vrm.humanoid;
  const bone = (name) => h.getNormalizedBoneNode(name);
  const set = (name, x, y, z) => { const b = bone(name); if (b) b.rotation.set(x, y, z); };
  set('leftUpperLeg', -1.45, 0, 0);
  set('rightUpperLeg', -1.45, 0, 0);
  set('leftLowerLeg', 1.45, 0, 0);
  set('rightLowerLeg', 1.45, 0, 0);
  vrm.update(0);
  // 腰の高さを椅子に合わせる
  const hips = bone('hips');
  vrm.scene.updateMatrixWorld(true);
  const hp = new R.T.Vector3();
  if (hips) hips.getWorldPosition(hp);
  const p = LAYOUT.charPos;
  vrm.scene.position.set(p[0], LAYOUT.seatHip - hp.y + 0.04, p[2]);
  vrm.scene.rotation.y = LAYOUT.charYaw;
  R.vrmDeskPos = vrm.scene.position.clone();   // v37：ベッドから机へ戻るときの位置
  // 目と頭のてっぺんの高さを測って、カメラを合わせる（キャラの背の高さが違っても同じ構図になるように）
  vrm.scene.updateMatrixWorld(true);
  const headB = bone('head');
  const eyeB = h.getRawBoneNode('leftEye') || h.getRawBoneNode('rightEye');
  const v = new R.T.Vector3();
  if (headB) {
    headB.getWorldPosition(v);
    const headY = v.y;
    let eyeY = headY + 0.06;
    if (eyeB) { eyeB.getWorldPosition(v); eyeY = v.y; }
    // 頭のてっぺん：髪まで含めた見た目の上端（頭の骨より上にある点のいちばん上。測れなければ骨＋0.17）
    const box = new R.T.Box3().setFromObject(vrm.scene);
    const top = isFinite(box.max.y) && box.max.y > headY && box.max.y < headY + 0.45 ? box.max.y : headY + 0.17;
    R.fit = { eye: eyeY, headTop: top };
    // v43：次に開いたとき、読み終わる前から同じ構図にする（読み終わってカメラが跳ねないように）
    try { localStorage.setItem(FIT_KEY, JSON.stringify({ eye: +eyeY.toFixed(3), headTop: +top.toFixed(3) })); } catch (e) {}
  }
}

const FIT_KEY = 'fg_room_fit_v1';
function savedFit() {
  try {
    const f = JSON.parse(localStorage.getItem(FIT_KEY) || 'null');
    return f && isFinite(f.eye) && isFinite(f.headTop) && f.headTop > f.eye ? { eye: f.eye, headTop: f.headTop } : null;
  } catch (e) { return null; }
}

function animateVrm(t, dt) {
  const vrm = R.vrm;
  if (!vrm) return;
  const d = phaseNow();
  // まばたき（表情があるときだけ。おやすみ中は目を閉じる）
  const em = vrm.expressionManager;
  const md = moodTick(t);
  if (em) {
    const asleep = (d.phase === 'sleep' || d.phase === 'before') && !(R.seq && R.seq.name === 'wake');
    // v43：表情（完了の笑顔・長い集中のあとの穏やかな顔・目が合ったときの小さな笑顔）。表情のない .vrm では何も起きない
    const ex = R.motion && R.motion.expression ? R.motion.expression() : null;
    // v45：伸びのあいだは目を閉じる（ex.closed）
    // v46：まばたきの間隔と閉じている長さは気持ちで変わる（眠い・疲れていると間があき、閉じている時間が長い。少しまぶたが下がる）
    const blink = blinkTick(t, md);
    // v47：笑顔は目（AU6）と口（AU12）を分けて動かす（faceTick。動かせない .vrm は今までどおり happy）
    const smileWant = asleep || !ex ? 0 : Math.min(1, ex.happy + (md.happy || 0));
    const F = faceTick(vrm, t, dt, smileWant);
    em.setValue('blink', asleep ? 1 : Math.max(blink * (1 - (F ? F.eye * FACE.blinkUnderJoy : 0)), ex && ex.closed ? ex.closed : 0));
    if (ex) {
      em.setValue('happy', F ? 0 : smileWant);
      em.setValue('relaxed', asleep ? 0 : Math.min(1, ex.relaxed + (md.relaxed || 0)));
      if (md.sad != null || ex.sad) em.setValue('sad', asleep ? 0 : Math.min(1, (md.sad || 0) + (ex.sad || 0)));   // v47：ため息の顔（ex.sad）
    }
    // v46 段階2：あくびの口
    const yawn = ex && ex.yawn > 0.01 ? ex.yawn : 0;
    if (yawn) { em.setValue('aa', asleep ? 0 : yawn * 0.85); R.yawnWas = true; }
    else if (R.yawnWas) { em.setValue('aa', 0); R.yawnWas = false; }
    // v46：口（声に合わせて あいうえお）
    const mo = window.FGVoice && window.FGVoice.speaking() ? window.FGVoice.mouth() : (R.mouthWas ? window.FGVoice.mouth() : null);
    if (mo) {
      // v47：口の形の合計は 1 まで（足して 1 を超えると、口の中の形が下唇の下へはみ出して黒く見えた。本人の写真4）。
      // 笑った口（faceTick）が残っている分は先に引く
      const sum = mo.aa + mo.ih + mo.ou + mo.ee + mo.oh;
      const room = Math.max(0, FACE.mouthMax - (F ? F.mouthUsed : 0));
      const k = sum > room ? room / sum : 1;
      em.setValue('aa', asleep ? 0 : mo.aa * k); em.setValue('ih', asleep ? 0 : mo.ih * k); em.setValue('ou', asleep ? 0 : mo.ou * k);
      em.setValue('ee', asleep ? 0 : mo.ee * k); em.setValue('oh', asleep ? 0 : mo.oh * k);
      R.mouthWas = sum > 0.001;
      R.talkMouth = sum * k;
    } else R.talkMouth = 0;
  }
  // v44：寝る前の読書では、目線を本へ（.vrm の目の向き。読んでいないときは正面へ戻す）
  const L = vrm.lookAt;
  if (L) {
    const book = R.motion && R.motion.book ? R.motion.book() : null;
    // v47：本を読んでいないときも、見る物へ目を向ける（motion3d.js の eyeTarget。目が先に跳び、頭はあとから）
    const eyeAt = !book && R.motion && R.motion.eyeTarget ? R.motion.eyeTarget() : null;
    if (eyeAt) { if (!R.eyeObj) { R.eyeObj = new R.T.Object3D(); R.scene.add(R.eyeObj); } R.eyeObj.position.copy(eyeAt); }
    const want = book || (eyeAt ? R.eyeObj : null);
    if (want && L.target !== want) L.target = want;
    else if (!want && L.target) { L.target = null; if (L.reset) L.reset(); }
  }
  vrm.update(dt);
  faceApply(vrm);   // v47：vrm.update のあと（表情の仕組みが触らない形の値を、ここで入れる）
}

// ---------- v47：笑顔の顔（FACS の AU12 口角・AU6 頬と目元。本物の笑顔は AU6 が少し遅れて入る） ----------
// VRoid の .vrm は、目だけの笑い（Fcl_EYE_Joy）・口だけの笑い（Fcl_MTH_Fun は口を閉じたまま、Fcl_MTH_Joy は開ける）・眉（Fcl_BRW_Fun）を
// 別々に持っている。前は「happy」1つ（Fcl_ALL_Joy）を 0.3 などで動かしていて、口だけ歯を見せて目は見開いたまま（本人の写真3）だった
const FACE = {
  eyeDelay: 0.4,        // 秒。目元（AU6）は口角より遅れて入る（Duchenne smile の時間差の目安。本人の指示 0.4 秒）
  mouthRate: 9,         // 口角が追う速さ（1/秒）
  eyeRate: 5,           // 目元が追う速さ（1/秒）。目元はゆっくり
  closedUpTo: 0.55,     // この笑いまでは口を閉じたまま（歯を見せない）
  mthFun: 0.85,         // 口を閉じた笑い（Fcl_MTH_Fun）の最大
  mthJoy: 0.55,         // 大きく笑ったときに口を開ける分（Fcl_MTH_Joy）の最大
  eyeJoy: 0.75,         // 目元の笑い（Fcl_EYE_Joy）の最大。1 だと目が閉じきる
  brow: 0.5,            // 眉（Fcl_BRW_Fun）
  blinkUnderJoy: 0.7,   // 目が笑っているときは、まばたきを弱める（まぶたが二重に閉じて見えないように）
  mouthMax: 1.0         // 口の形（笑った口＋声の口）の合計の上限
};
function faceRig(vrm) {
  if (vrm.scene.userData.fgFace !== undefined) return vrm.scene.userData.fgFace;
  const names = ['Fcl_EYE_Joy', 'Fcl_MTH_Fun', 'Fcl_MTH_Joy', 'Fcl_BRW_Fun'];
  const list = [];
  vrm.scene.traverse((o) => {
    const dict = o.morphTargetDictionary;
    if (!dict || dict.Fcl_EYE_Joy == null || dict.Fcl_MTH_Fun == null) return;
    list.push({ mesh: o, idx: names.map((n) => (dict[n] == null ? -1 : dict[n])) });
  });
  vrm.scene.userData.fgFace = list.length ? { list: list, mouth: 0, eye: 0, hist: [] } : null;
  return vrm.scene.userData.fgFace;
}
function faceTick(vrm, t, dt, want) {
  const F = faceRig(vrm);
  if (!F) return null;
  F.hist.push([t, want]);
  while (F.hist.length > 2 && F.hist[1][0] <= t - FACE.eyeDelay) F.hist.shift();
  const late = F.hist[0][0] <= t - FACE.eyeDelay ? F.hist[0][1] : 0;
  F.mouth += (want - F.mouth) * Math.min(1, dt * FACE.mouthRate);
  F.eye += (Math.min(want, late) - F.eye) * Math.min(1, dt * FACE.eyeRate);   // 入るのは遅れて、消えるのは口と同じころ
  // 喋っているあいだは、笑った口を閉じた笑いだけにする（声の口と重ねない）
  const talking = (R.talkMouth || 0) > 0.05;
  const open = talking ? 0 : Math.max(0, (F.mouth - FACE.closedUpTo) / (1 - FACE.closedUpTo));
  F.w = [F.eye * FACE.eyeJoy, Math.min(F.mouth / FACE.closedUpTo, 1) * FACE.mthFun * (talking ? 0.5 : 1), open * FACE.mthJoy, F.eye * FACE.brow];
  F.mouthUsed = F.w[2] + F.w[1] * 0.3;
  return F;
}
function faceApply(vrm) {
  const F = vrm.scene.userData.fgFace;
  if (!F || !F.w) return;
  F.list.forEach((x) => x.idx.forEach((i, k) => { if (i >= 0) x.mesh.morphTargetInfluences[i] = F.w[k]; }));
}

// v46：気持ち（emotion.js・段階2の FGMood）を動きに渡す（0.5秒ごと）。返すのは表情に足す分
function moodTick(t) {
  if (!R.moodAt || t - R.moodAt > 0.5 || t < R.moodAt) {
    R.moodAt = t;
    let m = { a: 0, p: 0, c: 0, f: 0, speed: 1 };
    try {
      if (window.FGMood && window.FGMood.motion) m = window.FGMood.motion();
      else if (window.FGEmotion && (!window.FGVoice || window.FGVoice.settings().on !== false)) { const e = window.FGEmotion.now(); m = { a: e.a, p: e.p, c: e.c, f: 0, speed: 1 }; }
    } catch (e) {}
    R.mood = m;
    if (R.motion && R.motion.setMood) R.motion.setMood(m);
  }
  return R.mood || {};
}
// v47：まばたき（motion3d.js の BIO）。集中中は少なく（毎分 約 5 回）、くつろぎ中は多く（約 15 回）、疲れると多く・閉じている時間が長い。
// 閉じるのは速く・開けるのはゆっくり。目を大きく動かしたときは、いっしょにまばたきしやすい
function blinkTick(t, md) {
  const Bio = R.Mo && R.Mo.BIO;
  const B = R.blink || (R.blink = { next: t + 2, t0: -1, close: 0.07, hold: 0, open: 0.2, shifts: 0 });
  const sleepy = Math.max(0, -(md.a || 0)) + (md.f || 0) * 0.6;
  const d = phaseNow();
  const focus = d.phase === 'work' && !d.life;
  const rate = Bio ? (focus ? Bio.blinkPerMin.focus : Bio.blinkPerMin.rest) + ((md.f || 0) > 0.5 ? (Bio.blinkPerMin.tired - Bio.blinkPerMin.rest) * ((md.f || 0) - 0.5) * 2 : 0) : 12;
  const shifts = R.motion && R.motion.eyeShifts ? R.motion.eyeShifts() : 0;
  const withSaccade = shifts !== B.shifts && B.t0 < 0 && t - (B.last || 0) > 1.2 && Math.random() < (Bio ? Bio.blinkWithSaccade : 0.3);
  B.shifts = shifts;
  if ((t >= B.next || withSaccade) && B.t0 < 0) {
    B.t0 = t;
    B.close = Bio ? Bio.blinkClose : 0.07;
    B.open = Bio ? Bio.blinkOpen : 0.2;
    B.hold = Bio ? Math.min(Bio.blinkTiredHold, 0.03 + sleepy * 0.25) : 0.03;
  }
  let v = 0;
  if (B.t0 >= 0) {
    const u = t - B.t0;
    if (u < B.close) v = u / B.close;
    else if (u < B.close + B.hold) v = 1;
    else v = Math.max(0, 1 - (u - B.close - B.hold) / B.open);
    if (u >= B.close + B.hold + B.open) {
      B.t0 = -1; B.last = t;
      const mean = 60 / Math.max(2, rate);
      B.next = t + mean * (0.5 + Math.random());   // 平均のまわりにばらつかせる
    }
  }
  return Math.max(v, Math.min(0.35, sleepy * 0.22));
}

// v47：右上の丸いホロタイマーが、部屋の中のどこに見えるか（カメラから DIAL_DEPTH 先の点）。出ていなければ null
const DIAL_DEPTH = 0.9;   // m。キャラ（カメラから約1.4m）より手前で、輪が画面の右上の丸に吸いこまれて見える距離
function dialPoint() {
  const el = document.getElementById('room-dial');
  if (!el || !R.camera || !R.el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width) return null;
  // 回した画面（縦持ち）では、画面の上の位置を回したページの中の位置に直す（app.js の fgLocal）
  const loc = window.fgLocal ? window.fgLocal(r.left + r.width / 2, r.top + r.height / 2) : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  const w = R.el.clientWidth || window.innerWidth, h = R.el.clientHeight || window.innerHeight;
  const v = new R.T.Vector3((loc.x / w) * 2 - 1, -(loc.y / h) * 2 + 1, 0.5).unproject(R.camera);
  const dir = v.sub(R.camera.position).normalize();
  // motion3d.js は着く所を「装置の少し上（+0.06 m）」にするので、その分を下げておく（丸の真ん中に着く）
  return R.camera.position.clone().addScaledVector(dir, DIAL_DEPTH).add(new R.T.Vector3(0, -0.06, 0));
}

// v47：なでる所（ドラゴンの背中のいちばん上と、体の向き）をキャラの枠の座標で足す。見えている形（.glb か仮の形）の箱から測る
function dragonReach(r, toLocal) {
  const D = R.parts.dragon, T = R.T;
  if (!r || !D) return r;
  const obj = D.glb && D.glb.holder ? D.glb.holder : D.body;
  obj.updateWorldMatrix(true, true);
  const b = new T.Box3();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    b.expandByObject(o);
  });
  if (b.isEmpty()) return r;
  // 箱からは大きさだけを使う（骨で動く .glb は、箱の位置が本当の位置からずれることがある。測ると約 1 m ずれていた）。
  // 位置はクッションの上の置き場所（D.group）から。背中は真ん中から少し後ろ（頭は前にあるので、体の向きの逆へ 15%）
  const c = D.group.getWorldPosition(new T.Vector3());
  const fwd = new T.Vector3(1, 0, 0).applyQuaternion(D.group.getWorldQuaternion(new T.Quaternion())).setY(0).normalize();
  const size = b.getSize(new T.Vector3());
  const top = c.clone().addScaledVector(fwd, -0.15 * Math.max(size.x, size.z));
  top.y = c.y + size.y - 0.012;   // ドラゴンの足もと（クッションの上）＋ドラゴンの高さ
  // v49：.glb は、いま見えている形（骨で曲がった後の頂点）から背中のいちばん上を測る。箱の大きさは角・翼の先まで入っていて、手が 約 8 cm 浮いていた
  const back = D.glb ? dragonBackTop(D) : null;
  if (back) top.copy(back);
  const tl = toLocal(top);
  const ax = toLocal(top.clone().add(fwd)).sub(tl).setY(0).normalize();
  r.top = [tl.x, tl.y, tl.z];
  r.axis = [ax.x, 0, ax.z];
  r.size = [size.x, size.y, size.z];
  return r;
}

// v49：.glb のドラゴンの背中のいちばん上（世界の座標）。体の骨（body）から横に 3.5 cm 以内で、頭の骨から 6 cm より離れた頂点（耳・角を除く）で一番高い所。
// 頂点を数えるのは重いので 0.4 秒ごと
function dragonBackTop(D) {
  const T = R.T, G = D.glb, now = performance.now();
  if (G.backAt && now - G.backAt < 400) return G.back;
  G.backAt = now;
  let bodyB = null, headB = null;
  G.holder.traverse((o) => { if (o.isBone && o.name === 'body') bodyB = o; if (o.isBone && o.name === 'head') headB = o; });
  if (!bodyB) { G.back = null; return null; }
  const mid = bodyB.getWorldPosition(new T.Vector3());
  const hp = headB ? headB.getWorldPosition(new T.Vector3()) : null;
  const v = new T.Vector3(), best = new T.Vector3(mid.x, -1e9, mid.z);
  G.holder.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 2) {
      if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(pa, i);
      v.applyMatrix4(o.matrixWorld);
      if (Math.hypot(v.x - mid.x, v.z - mid.z) < 0.035 && v.y > best.y && (!hp || v.distanceTo(hp) > 0.06)) best.copy(v);
    }
  });
  G.back = best.y > -1e8 ? best : null;
  return G.back;
}

// 動きに渡す向き（キャラから見たタイマー装置・窓・カメラ）
function motionCtx() {
  const T = R.T;
  // v37：ベッドでは、カメラの方を見る向きだけ（キャラの体から見たカメラの向き）
  if (R.charAt === 'bed') {
    const root = charRoot();
    const head = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : R.phRig.bone('head');
    const hp = head ? head.getWorldPosition(new T.Vector3()) : new T.Vector3();
    root.updateMatrixWorld(true);
    const c = root.worldToLocal(R.camera.position.clone()).sub(root.worldToLocal(hp));
    return { timerPos: new T.Vector3(), timerDir: [0, 0, 1], timerYaw: 0, windowYaw: 0, camYaw: Math.atan2(c.x, c.z), camQuat: R.camera.quaternion, camPos: R.camera.position, worldPts: { cam: R.camera.position.clone() } };   // v44：camPos は本の向き
  }
  const frame = new T.Object3D();
  frame.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
  frame.rotation.y = LAYOUT.charYaw;
  frame.updateMatrixWorld(true);
  const toLocal = (v) => frame.worldToLocal(v.clone());
  // v47：光の輪は、右上の丸いホロタイマー（#room-dial）へ飛ばす（v45 からタイマーは右上。机の装置へ飛ばすと何もない所へ消えていた）
  const timerPos = dialPoint() || R.parts.timer.group.getWorldPosition(new T.Vector3());
  // タイマー装置へ光の輪をはじく手の肩（v36：左利きなので左肩。キャラから見て +X が左）
  const shoulder = toLocal(new T.Vector3(LAYOUT.charPos[0], LAYOUT.seatHip + 0.58, LAYOUT.charPos[2])).add(new T.Vector3(R.Mo && R.Mo.LEFT_HANDED === false ? -0.18 : 0.18, 0, 0));
  const tl = toLocal(timerPos).add(new T.Vector3(0, 0.08, 0)).sub(shoulder).normalize();
  const head = new T.Vector3(0, R.fit.eye, 0);
  const win = toLocal(new T.Vector3(LAYOUT.window.x, LAYOUT.window.y, LAYOUT.wallZ)).sub(head);
  const cam = toLocal(R.camera.position).sub(head);
  // v45：空き時間に右手でなでるドラゴンと、いじるゴーグル（右肩から見た向き・頭から見た向き）
  // 右肩：.vrm なら本物の骨の位置（座ると思ったより低い）。なければ目安
  const rArm = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode(R.Mo && R.Mo.LEFT_HANDED === false ? 'leftUpperArm' : 'rightUpperArm') : null;
  const rShoulder = rArm ? toLocal(rArm.getWorldPosition(new T.Vector3())) : toLocal(new T.Vector3(LAYOUT.charPos[0], LAYOUT.seatHip + 0.58, LAYOUT.charPos[2])).add(new T.Vector3(R.Mo && R.Mo.LEFT_HANDED === false ? 0.18 : -0.18, 0, 0));
  const reach = (o, up) => {
    if (!o) return null;
    const v = toLocal(o.getWorldPosition(new T.Vector3())).add(new T.Vector3(0, up, 0));
    const d = v.clone().sub(rShoulder);
    const h = v.clone().sub(head);
    return { dir: [d.x, d.y, d.z], dist: d.length(), yaw: Math.atan2(h.x, h.z), pitch: Math.atan2(-h.y, Math.hypot(h.x, h.z)) };
  };
  const D = R.parts.dragon;
  return {
    dragonAt: D && D.at === 'desk' ? dragonReach(reach(D.head || D.group, 0.02), toLocal) : null,
    gogglesAt: reach(R.parts.gogglesGroup, 0.03),
    timerPos: timerPos,
    timerDir: [tl.x, tl.y, tl.z],
    timerYaw: Math.atan2(tl.x, tl.z),
    windowYaw: Math.atan2(win.x, win.z),
    camYaw: Math.atan2(cam.x, cam.z),
    camQuat: R.camera.quaternion,
    portrait: R.camera.aspect < 1,   // v43：縦画面（ホログラムの画面の置き場所を変える）
    // v47：目で見る物（ワールドの点）
    worldPts: {
      cam: R.camera.position.clone(),
      window: new T.Vector3(LAYOUT.window.x, LAYOUT.window.y, LAYOUT.wallZ),
      dragon: D && D.at === 'desk' ? D.group.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.1, 0)) : null,
      goggles: R.parts.gogglesGroup ? R.parts.gogglesGroup.getWorldPosition(new T.Vector3()) : null
    }
  };
}

// ---------- カメラ（v37：机とベッドの2つの決まった構図。あいだはゆっくり移る） ----------
function deskCam(aspect) {
  // v45：参考の絵に合わせて決めたカメラ（VIEW45）。キャラの背の高さがちがう .vrm では、頭のてっぺんの差だけ上下にずらす。
  // 画角は上下の角度。16:9 より細い画面（縦に持ったときに回す前など）は、横に見える幅が 16:9 と同じになるよう上下を広げる
  const C = VIEW45.cam;
  const dy = (R.fit && R.fit.headTop ? R.fit.headTop : VIEW45.headTop) - VIEW45.headTop;
  // v47：横の見える幅は、本人が毎日見ている iPhone の横画面（VIEW45.phoneAspect）にそろえる。
  // 前は 16:9 にそろえていたので、PC（16:10・4:3）では iPhone より左右が切れて、寄って（アップに）見えた
  let fov = C.fov;
  const wide = VIEW45.phoneAspect;
  if (aspect < wide) fov = 2 * Math.atan(Math.tan((C.fov / 2) * Math.PI / 180) * wide / aspect) * 180 / Math.PI;
  return { pos: [C.pos[0], C.pos[1] + dy, C.pos[2]], look: [C.look[0], C.look[1] + dy, C.look[2]], fov: fov };
}

function bedCam(aspect) {
  if (aspect >= 1) {
    // v45：上半身を起こす（起きる）ほど、landscapeUp へ寄せる
    const L = BEDCAM.landscape, U = BEDCAM.landscapeUp;
    const r = R.charAt === 'bed' && R.bedRecline != null ? R.bedRecline : 0;
    const k = smoothStep((r - BED.recline.bedtime) / (BED.recline.wake - BED.recline.bedtime));
    const m = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
    return { pos: m(L.pos, U.pos), look: m(L.look, U.look), fov: L.fov + (U.fov - L.fov) * k };
  }
  const P = BEDCAM.portrait;
  const dist = Math.hypot(P.look[0] - P.pos[0], P.look[1] - P.pos[1], P.look[2] - P.pos[2]);
  const hf = Math.atan(P.width / 2 / dist);
  return { pos: P.pos.slice(), look: P.look.slice(), fov: 2 * Math.atan(Math.tan(hf) / aspect) * 180 / Math.PI };
}

function smoothStep(x) {
  const e = Math.max(0, Math.min(1, x));
  return e * e * (3 - 2 * e);
}

function applyCamera() {
  const cam = R.camera;
  if (!cam || !R.camDesk) return;
  const b = smoothStep(R.camBlend);
  const A = R.camDesk, B = R.camBed;
  const mix = (i, k) => A[k][i] + (B[k][i] - A[k][i]) * b;
  // 途中は少し後ろへ引いて、部屋の壁をなめるように移る
  const back = Math.sin(b * Math.PI) * 0.35;
  cam.position.set(mix(0, 'pos'), mix(1, 'pos') + back * 0.2, mix(2, 'pos') + back);
  cam.fov = A.fov + (B.fov - A.fov) * b;
  cam.lookAt(mix(0, 'look'), mix(1, 'look'), mix(2, 'look'));
  cam.updateProjectionMatrix();
}

// ---------- v37：机とベッド（夜と朝の流れ） ----------
function charRoot() {
  return R.vrm ? R.vrm.scene : (R.phRig ? R.phRig.root : null);
}

// ベッドでは脚をのばす。机では椅子に座る形（.vrm だけ。仮のキャラには脚がない）
function setVrmLegs(bent) {
  if (!R.vrm) return;
  const h = R.vrm.humanoid;
  ['left', 'right'].forEach((side) => {
    const u = h.getNormalizedBoneNode(side + 'UpperLeg');
    const l = h.getNormalizedBoneNode(side + 'LowerLeg');
    if (u) u.rotation.set(bent ? -1.45 : 0, 0, 0);
    if (l) l.rotation.set(bent ? 1.45 : 0.05, 0, 0);
  });
}

// キャラを机の椅子か、ベッドに置く。ベッドではあおむけ（頭は右・体の左側がカメラの方）で、recline だけ上半身を起こす
function placeChar(force) {
  const root = charRoot();
  if (!root || !R.T) return;
  const T = R.T;
  if (R.charAt === 'bed') {
    if (force || R.placedAt !== 'bed') setVrmLegs(false);
    const q = new T.Quaternion().setFromEuler(new T.Euler(0, 0, R.bedRecline));
    q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, -Math.PI / 2, 0)));
    q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)));
    root.quaternion.copy(q);
    root.updateMatrixWorld(true);
    const hips = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('hips') : R.phRig.bone('hips');
    if (hips) {
      const hp = hips.getWorldPosition(new T.Vector3());
      // 腰から頭までの長さ（掛け布団をどこまで掛けるかの物差し）。ベッドに置いたときに測る
      const headB = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : R.phRig.bone('head');
      if (headB && (force || R.placedAt !== 'bed' || !R.bodyLen)) R.bodyLen = Math.max(0.3, Math.min(0.9, headB.getWorldPosition(new T.Vector3()).distanceTo(hp)));
      root.position.add(new T.Vector3(BED.hips[0], BED.hips[1], BED.hips[2]).sub(hp));
    }
  } else if (force || R.placedAt !== 'desk') {
    setVrmLegs(true);
    root.rotation.set(0, LAYOUT.charYaw, 0);
    if (R.vrm && R.vrmDeskPos) root.position.copy(R.vrmDeskPos);
    else root.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
  }
  R.placedAt = R.charAt;
}

// 場面を切り替える（snap：カメラを動かさずにすぐ）
function setView(v, snap) {
  R.view = v;
  R.charAt = v;
  if (v === 'bed') {
    const d = phaseNow();
    R.bedRecline = BED.recline[d.phase] != null ? BED.recline[d.phase] : BED.recline.sleep;
  }
  placeChar(true);
  placeDragon(v);
  const to = v === 'bed' ? 1 : 0;
  if (snap) { R.camBlend = to; R.camAnim = null; applyCamera(); }
  else R.camAnim = { from: R.camBlend, to: to, u: 0 };
  syncOutfit().catch(() => {});
}

// 毎コマ：状態を見て、ベッドへ行く・起きて机へ戻る流れを進める
function updateScene(t, dt) {
  const d = phaseNow();
  const wantBed = BED_PHASES.indexOf(d.phase) >= 0;
  if (R.snap) {
    // 開いた直後は動かさずにその場面から
    R.snap = false;
    setView(wantBed ? 'bed' : 'desk', true);
  }
  if (!R.seq) {
    if (wantBed && R.view === 'desk') {
      // 22時過ぎ（v38）か全部済んだ：寝間着に着替えてベッドへ（カメラがゆっくり移る）
      R.seq = { name: 'tobed', u: 0 };
      setView('bed', false);
    } else if (!wantBed && R.view === 'bed') {
      // おはよう：起きて伸び → その日の服に着替え → 机へ
      R.seq = { name: 'wake', u: 0, swapped: false, left: false };
      if (R.motion) R.motion.play('wake', { forced: true });
    }
  }
  const S = R.seq;
  if (S) {
    S.u += dt;
    if (S.name === 'tobed' && S.u >= BEDCAM.moveSec) R.seq = null;
    if (S.name === 'wake') {
      if (!S.swapped && S.u >= WAKE.swapAt) { S.swapped = true; syncOutfit().catch(() => {}); }
      if (!S.left && S.u >= WAKE.leaveAt) { S.left = true; setView('desk', false); }
      if (S.u >= WAKE.leaveAt + BEDCAM.moveSec) R.seq = null;
    }
  }
  // カメラの移動
  if (R.camAnim) {
    const A = R.camAnim;
    A.u += dt / BEDCAM.moveSec;
    R.camBlend = A.from + (A.to - A.from) * Math.min(1, A.u);
    applyCamera();
    if (A.u >= 1) R.camAnim = null;
  }
  // ベッドの上半身の起こし方（本を読む・眠る・起きる）
  if (R.charAt === 'bed') {
    const key = R.seq && R.seq.name === 'wake' ? 'wake' : d.phase;
    const target = BED.recline[key] != null ? BED.recline[key] : BED.recline.sleep;
    const before = R.bedRecline;
    R.bedRecline += (target - R.bedRecline) * Math.min(1, dt * 1.6);
    if (Math.abs(R.bedRecline - before) > 1e-4 || R.placedAt !== 'bed') {
      placeChar(false);
      // v45：起き上がって伸びると頭と手が上に出るので、ベッドのカメラも少し引いて上を見る
      if (R.camera && R.camera.aspect >= 1) { R.camBed = bedCam(R.camera.aspect); if (!R.camAnim) applyCamera(); }
    }
  }
  fitBedding(dt);
  // おやすみのあと（と朝）は、読んでいた本を手前の机に置く
  R.parts.tableBook.visible = R.charAt === 'bed' && (d.phase === 'sleep' || d.phase === 'before');
  // 服（読むのは1つだけ。変わったときだけ読み直す）
  if (R.vrmKeys && !R.vrmLoading) {
    const key = resolveKey(outfitId());
    if (key !== R.loadedKey && !badKeys().has(key)) syncOutfit().catch(() => {});
  }
  // 枕元のランプ：本を読んでいるあいだだけ点く（おやすみで消す）
  const lampOn = R.charAt === 'bed' && d.phase === 'bedtime' ? 1 : 0;
  R.bedLampOn += (lampOn - R.bedLampOn) * Math.min(1, dt * 2.5);
  setLamp(R.parts.bedLamp, R.bedLampOn, 1.6);
  // 朝の光（朝と昼。ベッドの場面のときだけ。左から差す）
  const M = R.parts.morning;
  const sunLevel = R.tod === 'morning' ? 1 : R.tod === 'day' ? 0.6 : 0;
  M.level = sunLevel * smoothStep(R.camBlend);
  M.sun.intensity = 1.8 * M.level;
  M.patch.material.opacity = 0.55 * M.level;
  M.patch.visible = M.level > 0.01;
  R.parts.bedFill.intensity = 1.1 * smoothStep(R.camBlend) * (1 - M.level * 0.6);
  // v41：部屋の明るさ。ベッドにいて本を読んでいないとき（おやすみのあと・朝の起きる前）は足さない
  const liftTo = R.charAt === 'bed' && d.phase !== 'bedtime' ? 0 : 1;
  const liftWas = R.lift == null ? liftTo : R.lift;
  R.lift = liftWas + (liftTo - liftWas) * Math.min(1, dt * 2.5);
  if (Math.abs(R.lift - liftTo) < 0.002) R.lift = liftTo;
  if (R.lift !== liftWas || R.liftTod !== R.tod) { R.liftTod = R.tod; applyLift(); }
  // ベッドの場面の明かりは、ベッドを見ている・カメラが移っているあいだだけ入れる（机の場面の絵を重くしない）
  const bedLights = R.camBlend > 0.001 || R.charAt === 'bed';
  [R.parts.bedFill, M.sun, R.parts.bedLamp.light].forEach((L) => { if (L.visible !== bedLights) L.visible = bedLights; });
  // 壁棚の結晶はゆっくり浮かぶ
  const Sh = R.parts.shelf;
  Sh.crystal.position.y = 0.12 + Math.sin(t * 1.1) * 0.01;
  Sh.crystal.rotation.y = t * 0.5;
  animateDragon(t, dt);
}

// ---------- 描画（1秒30コマまで。見ていないときは止める） ----------
// v44：縦と横で小物を置き直す（ランプ・クッションとドラゴン・ゴーグル。ランプのにじむ光とほこりも一緒に）
function applyPlace(key) {
  if (key === R.placeKey) return;
  R.placeKey = key;
  const T = R.T;
  const P = place();
  const at = (a, g, y) => { if (!g) return; const [x, z] = charLocal(a[0], a[2]); g.position.set(x, y, z); };
  at(P.lamp, R.parts.lampGroup, LAYOUT.deskTop);
  at(P.cushion, R.parts.cushionGroup, LAYOUT.deskTop);
  at(P.goggles, R.parts.gogglesGroup, LAYOUT.deskTop + 0.02);
  const D = R.parts.dragon;
  if (D && D.at === 'desk') placeDragon('desk');
  const A = R.parts.amb44;
  if (A && R.parts.lampLight) {
    R.parts.lampGroup.updateMatrixWorld(true);
    const lp = R.parts.lampLight.getWorldPosition(new T.Vector3());
    A.halo.position.copy(lp);
    A.box.c.copy(lp).add(new T.Vector3(0.12, -0.18, 0.1));
  }
}

function resize() {
  if (!R.renderer) return;
  const w = R.el.clientWidth || window.innerWidth;
  const h = R.el.clientHeight || window.innerHeight;
  applyPlace(w < h ? 'portrait' : 'landscape');
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[R.quality || 'low'].dpr));
  R.renderer.setSize(w, h, false);
  const aspect = w / h;
  R.camera.aspect = aspect;
  R.camDesk = deskCam(aspect);
  R.camBed = bedCam(aspect);
  applyCamera();
  // タイマー装置は画面の向き（と台数）で置き場所を変える
  if (R.parts.timers) {
    R.timerLayoutKey = null;
    layoutTimers(Math.max(1, R.parts.timers.filter((tm) => tm.blockId != null || tm === R.parts.timer).length));
  }
  if (R.started) frame(performance.now(), true);
}

function frame(now, force) {
  const t = (now - R.t0) / 1000;
  const dt = Math.min(0.1, (now - (R.last || now)) / 1000);
  R.last = now;
  R.frames = (R.frames || 0) + 1;
  applyTimeOfDay(false);
  applyLight45(false);
  stepVrmFade(dt);
  updateTimer(Date.now());
  R.parts.lampStone.rotation.y = t * 0.6;
  R.parts.lampStone.position.y = 0.36 + Math.sin(t * 1.2) * 0.006;
  const flash = R.motion ? R.motion.timerFlash() : 0;
  // v47：輪が右上のホロタイマーに着いたら、丸を一度光らせる（room.css の .ring-hit）
  if (flash >= 1) {
    const dial = document.getElementById('room-dial');
    if (dial) { dial.classList.remove('ring-hit'); void dial.offsetWidth; dial.classList.add('ring-hit'); setTimeout(() => dial.classList.remove('ring-hit'), 900); }
  }
  R.parts.timers.forEach((tm, i) => {
    tm.core.scale.setScalar(1 + flash * 1.5);
    tm.beam.material.opacity = 0.08 + flash * 0.3;
    if (tm.panel.visible) {
      tm.panel.quaternion.copy(R.camera.quaternion);
      tm.panel.material.opacity = 0.88 + Math.sin(t * 2.2 + i * 1.3) * 0.06;
    }
  });
  updateScene(t, dt);
  if (R.motion) {
    let d = phaseNow();
    // v37：起きて机へ戻るまでは、ベッドの形（空き時間の動きは始めない）
    if (R.seq && R.seq.name === 'wake' && !R.seq.left) d = Object.assign({}, d, { phase: 'wake' });
    else if (R.charAt === 'bed' && BED_PHASES.indexOf(d.phase) < 0) d = Object.assign({}, d, { phase: 'wake' });
    // ベッドへ移る途中・ベッドにいるあいだは、机の道具（PC・羊皮紙）を出さない
    R.motion.update(t, dt, d, motionCtx());
  }
  animateVrm(t, dt);
  animateAmbience(t, dt);
  updateLook45(t);
  workSounds(t);
  const c0 = performance.now();
  pushInfo();
  R.renderer.render(R.scene, R.camera);
  watchCost(performance.now() - c0 + (c0 - now > 0 && c0 - now < 200 ? c0 - now : 0));
}

// v45：動いているか（カメラが移る・ベッドと机の行き来・できごとの動き・手の身ぶり・板の出し入れ）。動いているときだけ 60コマ
function moving(now) {
  if (R.camAnim || R.seq) return true;
  if (R.fastUntil && now < R.fastUntil) return true;
  const a = R.motion && R.motion.activity ? R.motion.activity() : null;
  return Boolean(a && (a.act || a.gest));
}

function loop(now) {
  R.raf = 0;
  if (!shouldRun()) return;
  R.raf = requestAnimationFrame(loop);
  const fps = moving(now) ? FPS_MOVE : FPS;
  if (now - R.lastDraw < 1000 / fps - 2) return;   // 止まっているときは 30コマ・動いているときは 60コマまで
  R.lastDraw = now;
  R.fps = fps;
  frame(now);
}

function shouldRun() {
  return R.started && R.visible && document.visibilityState === 'visible';
}

// v37：確かめる用（場面・流れ・服・ドラゴン・ランプ・朝の光・窓の絵）
function sceneState() {
  const D = R.parts.dragon;
  return {
    view: R.view, charAt: R.charAt, seq: R.seq ? { name: R.seq.name, u: +R.seq.u.toFixed(2), swapped: Boolean(R.seq.swapped) } : null,
    camBlend: +R.camBlend.toFixed(3), moving: Boolean(R.camAnim), recline: +R.bedRecline.toFixed(3),
    outfit: { want: outfitId(), key: R.wantKey, loaded: R.loadedKey, loading: Boolean(R.vrmLoading), vrmCount: R.scene ? R.scene.children.filter((o) => o.userData && o.userData.fgVrm).length : 0 },
    dragon: D ? { at: D.at, awake: +D.awake.toFixed(2), pos: D.group.position.toArray().map((x) => +x.toFixed(2)), mode: D.life ? D.life.mode : null, need: D.life ? { sleepy: +D.life.need.sleepy.toFixed(2), bored: +D.life.need.bored.toFixed(2), social: +D.life.need.social.toFixed(2) } : null, idle: D.idle ? D.idle.kind : null, clip: D.glb ? D.glb.clip : null, nap: D.nap } : null,
    tableBook: Boolean(R.parts.tableBook && R.parts.tableBook.visible), blanketUp: R.parts.bedding ? +(R.parts.bedding.up / (R.bodyLen || 0.48)).toFixed(2) : 0, bodyLen: +(R.bodyLen || 0).toFixed(3),
    bedLamp: +R.bedLampOn.toFixed(2), deskLamp: R.parts.lampLight ? +R.parts.lampLight.intensity.toFixed(2) : 0,
    morning: R.parts.morning ? +R.parts.morning.level.toFixed(2) : 0, tod: R.tod, win: R.winSrc,
    body: bodyAt(), screen: bedScreen()
  };
}

// 確認用：ベッドの大事なところが画面のどこに映るか（CSS ピクセル）
function bedScreen() {
  if (!R.T || !R.camera || !R.renderer) return null;
  const T = R.T;
  const B = BED, S = BED.table;
  const zBack = LAYOUT.wallZ, zFront = zBack + B.depth;
  const el = R.renderer.domElement;
  const w = el.clientWidth, h = el.clientHeight;
  const pr = (p) => { const v = new T.Vector3(p[0], p[1], p[2]).project(R.camera); return [Math.round((v.x + 1) / 2 * w), Math.round((1 - v.y) / 2 * h)]; };
  const out = {
    footFront: pr([B.x0 - 0.07, B.legTop, zFront]), footFloor: pr([B.x0 - 0.07, 0, zFront]),
    headTop: pr([B.x1 + 0.07, 1.04, (zBack + zFront) / 2]), headFloor: pr([B.x1 + 0.07, 0, zFront]),
    tableL: pr([S.x - S.r, S.h, S.z + S.r]), tableR: pr([S.x + S.r, S.h, S.z + S.r]), tableFloor: pr([S.x, 0, S.z + S.r]),
    lampTop: pr([S.x + 0.06, S.h + 0.45, S.z - 0.05]), size: [w, h]
  };
  const D = R.parts.dragon;
  if (D) out.dragon = pr(D.group.position.toArray());
  const b = bodyAt();
  if (b && b.head) out.head = pr(b.head);
  return out;
}

// 確認用：頭と腰のワールド位置（ベッドで頭が右・枕の上にあるか）
function bodyAt() {
  if (!R.T) return null;
  const at = (name) => {
    const b = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode(name) : (R.phRig ? R.phRig.bone(name) : null);
    return b ? b.getWorldPosition(new R.T.Vector3()).toArray().map((x) => +x.toFixed(2)) : null;
  };
  return { head: at('head'), hips: at('hips') };
}

function updateLoop() {
  if (shouldRun()) {
    if (!R.raf) { R.last = performance.now(); R.lastDraw = 0; R.raf = requestAnimationFrame(loop); }
  } else if (R.raf) {
    cancelAnimationFrame(R.raf);
    R.raf = 0;
  }
}

async function start(el) {
  if (R.startPromise) return R.startPromise;
  R.startPromise = (async () => {
    const T = await import('three');
    R.T = T;
    R.el = el;
    let renderer;
    try {
      R.quality = pickQuality();
      renderer = new T.WebGLRenderer({ antialias: QUALITY[R.quality].aa, alpha: false, powerPreference: 'low-power' });
    } catch (e) {
      throw new Error('この端末では3Dを表示できません（WebGL が使えない）');
    }
    renderer.outputColorSpace = T.SRGBColorSpace;
    // v45：窓の光で決めた色（renders/光_*）は Neutral の色の出し方で作った。古い three なら今まで通り
    renderer.toneMapping = T.NeutralToneMapping || T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    R.renderer = renderer;
    el.appendChild(renderer.domElement);
    R.scene = new T.Scene();
    R.camera = new T.PerspectiveCamera(50, 1, 0.05, 80);   // v53：奥は 30→80 m。窓の右の方の空（斜めに見るので 30 m より遠い）が切れて、黒い板に見えていた
    buildRoom();
    // 動き（段階2）と仮のキャラ（人型の骨で組んだもの）
    R.Mo = await import('./motion3d.js?v=' + BUILD.replace(/^v/, ''));
    const env = { T: T, scene: R.scene, mesh: mesh, std: std, brassMat: brassMat, COLORS: COLORS, LAYOUT: LAYOUT };
    R.phRig = R.Mo.buildPlaceholderRig(env);
    R.phRig.root.position.set(LAYOUT.charPos[0], 0, LAYOUT.charPos[2]);
    R.phRig.root.rotation.y = LAYOUT.charYaw;
    R.scene.add(R.phRig.root);
    R.phRig.root.visible = false;   // v43：取り込んだキャラを読み終わるまで、仮の形（亡霊のような人の形）は出さない
    R.placeholder = { root: R.phRig.root };
    R.fit = savedFit() || Object.assign({}, R.phRig.fit);   // v43：前に読んだキャラの背の高さ（なければ仮の形）
    R.motion = R.Mo.createMotion(env);
    R.motion.setRig(R.phRig);
    // v46：声（voice.js）。喋る前に小さく息を吸い、言い終わったらこちらを見て小さくうなずく
    if (window.FGVoice && !R.voiceHooked) {
      R.voiceHooked = true;
      window.FGVoice.on((ev) => {
        const Mm = R.motion && R.motion._M;
        if (!Mm) return;
        if (ev.type === 'start') R.motion.breathe();
        else if (ev.type === 'end' && !ev.cut && !Mm.act && !Mm.overlay && R.charAt === 'desk') R.motion.play('nod');
      });
    }
    applyTimeOfDay(true);
    R.t0 = performance.now();
    R.started = true;
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
    // 画面（キャラのいる所）をタップしたら、ちらっとこちらを見る
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 12 && performance.now() - down.t < 600) {
        // v52：反応は人の反応の速さ（0.2〜0.6 秒）でばらつかせ、たまに遅れる。集中中は反応しない
        const ph = phaseNow().phase;
        down = null;
        if (ph === 'work' || R.tapWait) return;
        R.tapWait = true;
        setTimeout(() => {
          R.tapWait = false;
          event('glance');
          // v36：app.js へ知らせる（集中中でなければ一言しゃべる）
          window.dispatchEvent(new CustomEvent('fgroom-tap', { detail: { phase: phaseNow().phase } }));
        }, (Math.random() < 0.12 ? 900 + Math.random() * 700 : 200 + Math.random() * 400));
      }
      down = null;
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(el);
    else window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', updateLoop);
    placeDragon(R.charAt === 'bed' ? 'bed' : 'desk');
    resize();
    updateLoop();
    // v43：取り込んだ段階5の形（.glb）があれば入れ替える
    applyModels(false).catch((err) => console.warn('[room3d] models', err));
    // v37：取り込んだ絵が変わったら窓の絵を読み直す
    window.addEventListener('fg-assets-changed', () => { R.winCache = {}; applyTimeOfDay(true); });
    refreshVrmKeys().then(() => {
      // v43：取り込んだキャラがないときだけ、仮の形を出す
      if (!resolveKey(outfitId()) && R.placeholder && !R.vrm) {
        R.placeholder.root.visible = true;
        R.fit = Object.assign({}, R.phRig.fit);
        resize();
      }
      return syncOutfit();
    }).catch(() => {
      // v40：服だけ読めなかったときは、もとのキャラで出す（知らせは設定の「着替え」に出す）
      if (R.failedKey && R.failedKey !== VRM_KEY && R.vrmKeys && R.vrmKeys.has(VRM_KEY)) return;
      if (window.FGRoomOnError) window.FGRoomOnError('取り込んだキャラ（.vrm）を読めなかったので、仮の形で表示しています。');
    });
    return true;
  })();
  R.startPromise.catch(() => { R.startPromise = null; });
  return R.startPromise;
}

function setVisible(on) {
  R.visible = Boolean(on);
  updateLoop();
}

// app.js から：いまの状態（phase：work 作業中／free 空き時間／before 始まる前／sleep おやすみ中／other 今日以外）
function update(d) {
  R.data = Object.assign({ phase: 'free' }, d || {});
  if (R.parts.timers) R.parts.timers.forEach((tm) => { tm.key = ''; });
  // v37：最初の状態が来るまでは場面を決めない（開いた直後はベッドへ移る動きを見せず、その場面から始める）
  if (!R.gotData) { R.gotData = true; R.snap = true; }
}

// できごと（app.js から）：start 作業開始／done 完了／error 通信エラー／glance ちらっと見る。
// 確認用の画面からは、空き時間の動き（stretch・window・puzzle）も試せる
// v36：吹き出しを出す場所（頭の少し上）を、画面の座標（CSS ピクセル）で返す
function headScreen() {
  if (!R.started || !R.camera || !R.renderer) return null;
  const T = R.T;
  const v = new T.Vector3();
  const hb = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : R.phRig.bone('head');
  if (hb) hb.getWorldPosition(v);
  else v.set(LAYOUT.charPos[0], R.fit.headTop, LAYOUT.charPos[2]);
  v.y += 0.2;
  v.project(R.camera);
  const r = canvasBox();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}

// v36：画面の上で隠してはいけない場所（CSS の px の四角）：顔・PC のホログラムの画面とキーボード・机のタイマーの表示
function avoidRects() {
  if (!R.started || !R.camera || !R.renderer) return [];
  const T = R.T;
  const r = canvasBox();
  const toScreen = (v) => { const p = v.clone().project(R.camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; };
  const rectOf = (pts, name) => {
    const s = pts.map(toScreen);
    const xs = s.map((p) => p.x), ys = s.map((p) => p.y);
    return { name: name, left: Math.min.apply(null, xs), right: Math.max.apply(null, xs), top: Math.min.apply(null, ys), bottom: Math.max.apply(null, ys) };
  };
  const boxRect = (o, name) => {
    o.updateWorldMatrix(true, true);
    const b = new T.Box3().setFromObject(o);
    if (b.isEmpty()) return null;
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
    return rectOf(pts, name);
  };
  const out = [];
  // 顔：頭の骨のまわり（横 ±0.13m、首の少し上から頭の上まで）
  const hb = R.vrm ? R.vrm.humanoid.getNormalizedBoneNode('head') : (R.phRig && R.phRig.bone('head'));
  if (hb) {
    const c = hb.getWorldPosition(new T.Vector3());
    const pts = [];
    [-0.13, 0.13].forEach((dx) => [-0.06, 0.24].forEach((dy) => [-0.1, 0.1].forEach((dz) => pts.push(new T.Vector3(c.x + dx, c.y + dy, c.z + dz)))));
    out.push(rectOf(pts, 'face'));
  }
  if (R.motion && R.motion.avoidObjects) R.motion.avoidObjects().forEach((o) => { const x = boxRect(o, o.name || 'screen'); if (x) out.push(x); });
  (R.parts.timers || []).forEach((tm) => { if (tm.panel.visible) { const x = boxRect(tm.panel, 'timer'); if (x) out.push(x); } });
  return out;
}

function event(name, opt) {
  if (!R.motion) return;
  R.motion.play(name, Object.assign({}, opt || {}, { forced: true }));   // v47：opt.size（完了の喜び方の大きさ）
  if (R.started && !R.raf) frame(performance.now(), true);
}

// 確認用：状態と時間帯を仮に変えて見る（本物のデータは変えない）。null で本物に戻す
function preview(p) {
  R.preview = p ? Object.assign({}, p) : null;
  if (R.parts.timers) R.parts.timers.forEach((tm) => { tm.key = ''; });
  applyTimeOfDay(true);
  if (R.started && !R.raf) frame(performance.now(), true);
}

window.FGRoom = {
  version: BUILD,
  start: start,
  // v45：板を出し入れするあいだなど、しばらく 60コマで描く（ms）
  boost: (ms) => { R.fastUntil = Math.max(R.fastUntil || 0, performance.now() + (ms || 600)); },
  setVisible: setVisible,
  update: update,
  event: event,
  get PSY() { return R.Mo ? R.Mo.PSY : null; },   // v47 段階E：心理の定数表（app.js が完了の大きさを決めるのに使う）
  // v46 段階2：ほかの動きをしていないときだけ出す動き（あくび・二度見など。出せたら true）
  soft: (name, opt) => {
    const Mm = R.motion && R.motion._M;
    if (!Mm || Mm.act || Mm.overlay || Mm.gest || !R.started || R.charAt !== 'desk') return false;
    R.motion.play(name, opt);
    R.fastUntil = Math.max(R.fastUntil || 0, performance.now() + 4000);
    if (!R.raf) frame(performance.now(), true);
    return true;
  },
  workKind: (key) => (R.Mo ? R.Mo.workKind(key) : null),
  // v46 段階2：いまの天気（clear・cloudy・lightRain・heavyRain・thunder・snow・wind。まだ分からないときは null）
  weather: () => (R.parts.amb44 && R.parts.amb44.weather !== 'none' ? R.parts.amb44.weather : null),
  motionState: () => (R.motion ? R.motion.state() : null),
  headScreen: headScreen,
  avoidRects: avoidRects,
  timerTargets: timerTargets,
  // v45：日付と時刻の額。fn(q) は額の中の四隅が変わったときに呼ぶ（q は infoQuad の形か null）。aspect は中身の高さ÷幅
  onInfo: (fn) => { R.onInfo = fn; R.infoKey = null; if (R.started) pushInfo(); },
  setInfoAspect: (aspect) => {
    const I = R.parts.info;
    if (!I || !(aspect > 0) || Math.abs(aspect - I.aspect) < 0.005) return;
    I.aspect = aspect; I.desk.size(aspect); I.bed.size(aspect);
    if (R.started && !R.raf) frame(performance.now(), true);
  },
  infoQuad: () => infoQuad(),
  preview: preview,
  getPreview: () => (R.preview ? Object.assign({}, R.preview) : null),
  importVrm: importVrm,
  removeVrm: removeVrm,
  vrmInfo: vrmInfo,
  // v43：段階5の形（.glb）
  importModels: importModels,
  removeModels: removeModels,
  modelInfo: modelInfo,
  // v37：着替えの服（.vrm）
  importOutfit: importOutfit,
  removeOutfit: removeOutfit,
  outfitInfo: outfitInfo,
  outfitStatus: outfitStatus,
  syncOutfitNow: () => (R.started ? refreshVrmKeys().then(() => syncOutfit(true, resolveKey(outfitId()))) : Promise.resolve(null)),
  sceneState: sceneState,
  hasVrm: () => Boolean(R.vrm),
  // 確かめる用
  // v44：確認用（カメラと小物の置き場所をその場で変えて試す）
  _dragonMove: DRAGON_MOVE,   // v51：確かめる用（歩き方の数）
  _tune: (c) => { if (c.cam) Object.assign(CAM, c.cam); if (c.portrait) Object.assign(PLACE.portrait, c.portrait); if (c.landscape) Object.assign(PLACE.landscape, c.landscape); if (c.bed) { if (c.bed.portrait) Object.assign(BEDCAM.portrait, c.bed.portrait); if (c.bed.landscape) Object.assign(BEDCAM.landscape, c.bed.landscape); } R.placeKey = null; resize(); return { cam: CAM, place: PLACE, bed: BEDCAM }; },
  _setSlots: (c) => { const S = R.motion && R.motion._slots; if (S && c) c.forEach((x, i) => Object.assign(S[i], x)); },
  _debug: () => ({ fps: R.fps || 0, frames: R.frames || 0, started: R.started, running: Boolean(R.raf), visible: R.visible, tod: R.tod, vrm: Boolean(R.vrm), placeholder: Boolean(R.placeholder && R.placeholder.root.visible), timerOn: Boolean(R.parts.timer && R.parts.timer.panel.visible), dpr: R.renderer ? R.renderer.getPixelRatio() : 0, quality: R.quality || null, lowAuto: Boolean(R.lowAuto), weather: R.parts.amb44 ? R.parts.amb44.weather : null, motes: Boolean(R.parts.amb44 && R.parts.amb44.motes.visible), halo: Boolean(R.parts.amb44 && R.parts.amb44.halo.visible), dragonIdle: R.parts.dragon && R.parts.dragon.idle ? R.parts.dragon.idle.kind : null, dragonRolled: Boolean(R.parts.dragon && R.parts.dragon.rolled), cam: R.camera ? { pos: R.camera.position.toArray().map((x) => +x.toFixed(3)), fov: +R.camera.fov.toFixed(1), fit: R.fit } : null })
};
window.dispatchEvent(new Event('fgroom-ready'));
