---
name: verify-handoff
description: focus-guard PWA修正後の検証とMuseへの引き継ぎ手順。PWA画面（index.html/app.js/style.css/config.js/sw.js）を変更したときに使う。
---

# PWA修正の検証と引き継ぎ

## 検証
1. ローカルの静的サーバで画面を開き、コンソールエラーがないこと・変更した操作が動くことを確認する。
2. `sw.js` のキャッシュ名（CACHE_NAME）と `config.js` の APP_VERSION を揃えて上げたか確認する（上げないと公開後に修正が反映されない）。
3. VM側スクリプトにも触れた場合は、リポジトリ直下で `python3 -m pytest test_scheduler.py focus_guard/test_rescheduler.py` を通す。
4. スマホ実機での見え方は検証済みにせず、確認手順を書いて本人待ちとして残す。

## 引き継ぎ（報告に必ず書く）
- 触ったファイルと差分の要旨
- 検証結果（実行したコマンド・確認した操作と結果）
- Museへの引き継ぎ事項: 反映が必要なファイル、SPEC.mdへ追記してほしい内容の案、デプロイ・GAS反映の要否
- 残件と本人待ち項目（確認手順付き）

## 禁止
- 秘密値（キー・トークン・URL・ID）をコード・報告・ログに書かない。`hidden_files/`・`hidden_token.txt`・`gas_webapp_url.txt` は開かない・読まない。
- デプロイ・GAS反映・SPEC.md更新はしない（Muse担当）。コミット・pushは指示があるときのみ。
