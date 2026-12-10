# 開発環境

Node.js 22 と Rust stable を使用します。OS ごとの前提は [Tauri のセットアップ手順](https://v2.tauri.app/start/prerequisites/) を参照してください。Debian / Ubuntu では、Tauri の前提に加えて前面アプリの取得に必要な開発用ライブラリをインストールします。

```bash
sudo apt install libxcb-ewmh-dev libxcb-randr0-dev libdbus-1-dev libclang-dev
```

このディレクトリで依存関係をインストールし、デスクトップ版を起動できます。

```bash
npm ci
npm run tauri -- dev
```

既存の Next.js 版をブラウザで開くときは `npm run dev` を使います。Web 版の集計は、このディレクトリの `app_usage.db` を読み取ります。PC の自動計測はデスクトップ版で動きます。

# ファイル構成
```
├── README.md
├── app
│   ├── api # API用のディレクトリ
│   ├── globals.css # 画面全体の配色やテーマ、UIの基本スタイルを定義するグローバルCSSファイル
│   ├── layout.tsx  # アプリ全体のレイアウトとメタデータ、グローバルスタイルを定義するルートコンポーネント
│   └── page.tsx    # 学習時間やアプリ使用状況を管理・可視化するダッシュボード画面のメインコンポーネント
├── components
│   ├── ai-feedback.tsx
│   ├── ai-goal-dialog.tsx  # AIと会話しながら目標を設定する
│   ├── app-management.tsx
│   ├── app-usage-chart.tsx # アプリ別使用時間のカードを定義
│   ├── category-management.tsx
│   ├── daily-report.tsx
│   ├── dashboard-overview.tsx
│   ├── goal-card.tsx
│   ├── goal-creation-dialog.tsx
│   ├── goal-overview.tsx
│   ├── goal-progress.tsx
│   ├── goal-roadmap.tsx    # 目標設定タブの道のりを定義
│   ├── goal-setting.tsx
│   ├── goal-subgoals.tsx
│   ├── settings-dialog.tsx # 設定画面の表示
│   ├── theme-provider.tsx # テーマ切り替え用プロバイダー
│   ├── time-distribution-chart.tsx # アプリごとの使用時間(円グラフの表示)
│   ├── ui # UIパーツ群
│   └── weekly-report.tsx # 週次の学習・使用状況レポートを表示
├── components.json
├── hooks
│   ├── use-mobile.ts
│   └── use-toast.ts
├── next-env.d.ts
├── next.config.mjs
├── package-lock.json
├── package.json
├── pnpm-lock.yaml
├── postcss.config.mjs
├── public
│   ├── placeholder-logo.png
│   ├── placeholder-logo.svg
│   ├── placeholder-user.jpg
│   ├── placeholder.jpg
│   └── placeholder.svg
├── styles
│   └── globals.css
└── tsconfig.json
```
