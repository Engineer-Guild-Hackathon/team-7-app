# Study Time Tracker

---

## チーム情報
- チーム番号: 7
- チーム名: 灰コーダー
- プロダクト名: Study Time Tracker
- メンバー: 佐藤謙成，丸山祐樹，岩村萌花，山本翔

---

## デモ　/ プレゼン資料
- デモURL: https://drive.google.com/file/d/1FVbMatyW38sEEL039BSwYH-BhRMatWs3/view?usp=sharing
- プレゼンURL：https://docs.google.com/presentation/d/1yzT1qHAX7waUtxVA_TBrVs6MdA33-59EwOcXr_CyntQ/edit?usp=sharing


## デスクトップ版

Windows・macOS・Linux 向けの Tauri 2 アプリです。配布版では画面と SQLite を同梱しており、アプリを開くだけで起動します。自動計測は Windows・macOS・Linux の X11 セッションを対象とします。Wayland では画面から既存の記録を閲覧できます。

### 開発とビルド

[開発環境の手順](frontend/README.md)に従い、`frontend` ディレクトリで実行します。

| ビルド環境 | コマンド | 配布ファイル |
| --- | --- | --- |
| Windows | `npm run tauri -- build --bundles nsis` | `.exe` インストーラー |
| macOS | `npm run tauri -- build --bundles dmg` | `.dmg` |
| Linux | `npm run tauri -- build --bundles deb,appimage` | `.deb` と `.AppImage` |

macOS 13.3 以降を対象とします。ローカルビルドはビルド機の CPU に対応します。Apple Silicon と Intel の両方に配布する場合は、両方の Rust ターゲットを追加し、ビルドコマンドに `--target universal-apple-darwin` を付けます。生成先は `frontend/src-tauri/target` 以下の `bundle` ディレクトリです。[Desktop ワークフロー](.github/workflows/desktop.yml)でも 3 OS 向けにビルドします。macOS の既定のビルドはアドホック署名です。一般配布時は配布者の証明書で署名し、macOS では公証も行います。

### GitHub Releases で配布する

`frontend/src-tauri/tauri.conf.json` の `version` に対応するタグを GitHub にプッシュすると、3 OS のビルドとテストが成功した後に Release の下書きが作成されます。たとえば、バージョンが `0.1.0` の場合は `v0.1.0` を使います。

下書きの Assets には Windows x64 のインストーラー、macOS のユニバーサル DMG、Linux x64 の `.deb` と `.AppImage` が添付されます。ファイルとリリースノートを確認してから GitHub の画面で公開します。添付処理の途中で失敗した場合は、Actions の実行結果から不足しているファイルを取得し、既存の下書きに追加できます。

### 使用時間データと AI

SQLite の `app_usage.db` はユーザーごとのアプリデータフォルダに保存します。

| OS | フォルダ |
| --- | --- |
| Windows | `%APPDATA%\app.study-time-tracker.desktop` |
| macOS | `~/Library/Application Support/app.study-time-tracker.desktop` |
| Linux | `${XDG_DATA_HOME:-$HOME/.local/share}/app.study-time-tracker.desktop` |

旧 Electron 版の記録を移す場合は、旧版を終了し、初回起動時に `STUDY_TIME_TRACKER_IMPORT_DB` に旧版の `frontend/app_usage.db` の絶対パスを指定します。新しい保存先に履歴がすでにある場合、インポートは失敗し、双方の記録が保たれます。

```bash
# macOS
STUDY_TIME_TRACKER_IMPORT_DB="/path/to/frontend/app_usage.db" \
  "/Applications/Study Time Tracker.app/Contents/MacOS/study-time-tracker"

# Linux
STUDY_TIME_TRACKER_IMPORT_DB="/path/to/frontend/app_usage.db" study-time-tracker
```

```powershell
# Windows
$env:STUDY_TIME_TRACKER_IMPORT_DB = "C:\path\to\frontend\app_usage.db"
& "C:\path\to\installed\study-time-tracker.exe"
Remove-Item Env:STUDY_TIME_TRACKER_IMPORT_DB
```

AI を使うには、配布版を通常の方法で一度起動してから、上のアプリデータフォルダに `gemini-api-key` というファイルを作成し、Gemini API キーを一行で保存します。ターミナルから起動する場合は `GOOGLE_API_KEY_GOALAI` 環境変数でも指定できます。使用時間の記録と集計はキーなしで使えます。
