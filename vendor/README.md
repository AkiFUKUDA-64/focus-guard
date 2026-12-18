# vendor — アプリに同梱している外部ライブラリ（v34〜）

3D の机の場面（room3d.js・motion3d.js）が使うライブラリ。電波がなくても 3D が出るように、CDN ではなくここに置いて sw.js のキャッシュに入れている。
中身は npm の公開パッケージから取り出したそのまま（書き換えていない）。版を上げるときは、同じ形で入れ替えて index.html の importmap と sw.js の一覧をそろえる。

| ライブラリ | 版 | 取り出したもの | ライセンス |
|---|---|---|---|
| three（three.js） | 0.186.0 | `build/three.module.js`・`build/three.core.js`・`examples/jsm/loaders/GLTFLoader.js`・`examples/jsm/utils/BufferGeometryUtils.js`・`examples/jsm/utils/SkeletonUtils.js` | MIT（`three/LICENSE`） |
| @pixiv/three-vrm | 3.6.1 | `lib/three-vrm.module.min.js` | MIT（`three-vrm/LICENSE`） |
