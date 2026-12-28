# release-rule.md（Gyroscope固有のリリース方式）

リリースノート本文は GitHub Release を唯一の置き場とする。リポジトリ内に `release-vX.Y.Z-notes.md` のようなバージョン別ファイルは残さず、作成時は一時ファイルや `--notes` で `gh release create` へ渡す。

## 配布物（2点。両方必須）

- `gyroscope-portable-vX.Y.Z.zip`：ポータブル配布物一式。
- `gyroscope.exe`（単体）：アプリ内自動更新チェック（`commands/update.rs` の `UPDATE_ASSET_NAME`）がZIPではなくこの名前の単体ファイルを探すため、ZIPだけでは更新が配布されない。

## 生成と公開手順

1. バージョンを更新（`App/package.json`・`App/package-lock.json`・`App/src-tauri/tauri.conf.json`・`App/src-tauri/Cargo.toml`・`App/src-tauri/Cargo.lock`）。
2. `App/` で `npm run package:portable` を実行する。
3. `App/gyroscope-portable-vX.Y.Z.zip` と `App/dist-portable/gyroscope.exe` が生成されたことを確認する（`gyroscope.exe` は直接実行しない）。
4. ノート下書きと変更内容を承認してもらってから、`main` を push し、push 済み先端へタグを立てる。
5. `gh release create <タグ> --title "Gyroscope <タグ>" --notes-file <一時ファイル> App/gyroscope-portable-vX.Y.Z.zip App/dist-portable/gyroscope.exe` で公開する。
6. `gh release view <タグ> --json assets --jq ".assets[].name"` で2点の存在を確認し、一時ファイルを削除する。

## リリースノートの書き方

- 画面や操作に表れる変化だけを書く。
- 内部の仕組み・設計名・規約名（例: `Sleek` / `Balanced`・`aria-label`・`role="status"`・CSS 値・リポジトリ内のファイル整理）は書かない。

## 注意（再発防止の記録）

- `gh release create` に成果物を付け忘れる事故が v0.2.12 で実発生したため、公開後に必ずアセット一覧を確認する。
- タグは push 済み `main` の先端へ立てる。未 push のまま作成すると別枝へ付く（v0.2.7・v0.2.11 で実発生、後者は付け直し済み）。
- リリースノートをリポジトリ直下へコミットしない（GitHub Release 本文と二重管理になる）。
