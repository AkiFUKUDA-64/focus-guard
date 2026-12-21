# vendor — アプリに同梱している外部ライブラリ（v34〜）

3D の机の場面（room3d.js・motion3d.js）が使うライブラリ。電波がなくても 3D が出るように、CDN ではなくここに置いて sw.js のキャッシュに入れている。
中身は npm の公開パッケージから取り出したそのまま（書き換えていない）。版を上げるときは、同じ形で入れ替えて index.html の importmap と sw.js の一覧をそろえる。

| ライブラリ | 版 | 取り出したもの | ライセンス |
|---|---|---|---|
| three（three.js） | 0.186.0 | `build/three.module.js`・`build/three.core.js`・`examples/jsm/loaders/GLTFLoader.js`・`examples/jsm/utils/BufferGeometryUtils.js`・`examples/jsm/utils/SkeletonUtils.js` | MIT（`three/LICENSE`） |
| @pixiv/three-vrm | 3.6.1 | `lib/three-vrm.module.min.js` | MIT（`three-vrm/LICENSE`） |
| chibi-runtime（chibi-tts の実行部） | 0.2.0 | `js/tts.mjs`・`js/fetch.mjs`・`js/frontend.js`・`js/load.mjs`・`js/layer1.mjs`・`js/catalog.mjs`・`js/yomi.mjs`・`dist/tts/web/{simd,relaxed}/chibi_tts.js`・`chibi_tts_bg.wasm`（v46） | Apache-2.0（`chibi-runtime/LICENSE`） |

声のモデル本体（chibi-tts int4、約3.1MB）はここに置かない。初回に Hugging Face の `simulacra-inc/chibi-tts` から、catalog.mjs に固定された revision（f1d97065…）を取り、大きさと SHA-256（1679d028…）を照らしてから端末の Cache Storage（`chibi-runtime`）に入れる。読み（`yomi.mjs` の chibi-yomi）は使わず、アプリ側の `yomi.js` で読みを作る。
