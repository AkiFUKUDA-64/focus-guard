// config.js
// 公開リポジトリ（GitHub Pages）向けの設定ファイル。
// ※ここには FG_TOKEN や秘密鍵を絶対に書かないでください。
//   認証は初回Googleログイン（GOOGLE_CLIENT_ID）＋GAS発行の7日セッション鍵で行います。
window.FG_CONFIG = {
  // 既存「集中ガード検知.gs」の Web アプリ公開 URL（/exec）
  GAS_WEB_APP_URL:
    'https://script.google.com/macros/s/AKfycbwBxnWb-KrSje8ll9er-CEF9RpBOqoETgw_5CXAnH25ACqdDuoZHHgWt9O_g0nAvpCpXw/exec',

  // Google Cloud Console で発行した OAuth 2.0 クライアントID（ウェブアプリケーション）
  // GAS のスクリプトプロパティ GOOGLE_CLIENT_ID と同じ値を設定してください。
  GOOGLE_CLIENT_ID: '1013596543182-2eb9993bmeap28i1k4lo65rrchccvkbq.apps.googleusercontent.com',

  // アプリ表示名
  APP_NAME: '集中ガード'
};
