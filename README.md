# ネオン・ブロック崩し（Block Game）

Vite + React（Spark UI）製のブロック崩しゲームです。iPad/タッチ操作に対応し、GitHub Pages で公開できます。

## 開発（ローカル）

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
npm run preview
```

## GitHub Pages デプロイ

本リポジトリは GitHub Pages（プロジェクトサイト）を前提に、Vite の `base` を `/block-game/` に設定済みです。

1. リポジトリを自分のアカウントへ Fork（推奨）
2. ローカルから push:
	```bash
	git remote rename origin upstream
	git remote add origin https://github.com/<your-username>/block-game.git
	git push -u origin main
	```
3. GitHub → Settings → Pages で Source を「GitHub Actions」に設定（すでに `.github/workflows/deploy.yml` 済み）
4. Actions が完了後、公開 URL へアクセス:
	- https://<your-username>.github.io/block-game/

## iPad（タッチ操作）

- `タップで開始`、スワイプでパドル移動に対応しています。
- iOS のオーディオ制限に配慮し、ユーザー操作後にサウンドが再生されます。

## ライセンス

MIT
