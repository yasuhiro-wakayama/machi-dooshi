# まちどおし（てのひら工房）

https://machi-dooshi.tenohira-kobo.com

推しの誕生日・ライブ・記念日などの「その日」まで、あと何日かを数えるカウントダウンカード。
推し色・型・配色・書体・飾りを組み合わせてカードをつくり、画像で保存したり、URLで共有したりできる。

- 登録不要・無料。**サーバに何も保存しない**（v1）。設定は共有URLに、マイリストはブラウザ（localStorage）に入る
- カードは canvas で描く。画面のプレビューと保存するPNGは同じ絵
- 写真やイラストは使わず、文字・推し色・図形だけで組み立てる（肖像権・著作権の問題を起こさないため）

## 使い方（開発）

```bash
npm install
npm run dev        # 開発サーバ http://localhost:5173
npm test           # 単体テスト
npm run build      # dist/ に公開用ファイルを出力
```

ブラウザでの動作確認（型×モード×配色の全組み合わせのカード画像と、画面のスクリーンショットを e2e/out/ に出す）:

```bash
npm run build && npx vite preview --port 4173   # 別のターミナルで起動しておく
node e2e/check.cjs
```

共有用サムネイル（`public/og.png`）の作り直し:

```bash
npx vite --port 5173     # 別のターミナルで起動しておく
node scripts/og.cjs
```

## 構成

| ファイル | 役割 |
|---|---|
| `src/dates.ts` | 暦の日付の計算（日数の差・毎年くり返す日・2月29日の扱い） |
| `src/countdown.ts` | カウントダウン1件のデータ・検証・共有URL（`/c?d=...`）・「今日から見た表示」（View） |
| `src/design.ts` | デザインの選択肢・おすすめの組み合わせ・推し色を読める濃さにする調整 |
| `src/card.ts` | カードを canvas に描く（4つの型・飾り・フォントの読み込み） |
| `src/ics.ts` | カレンダーに追加する .ics ファイル |
| `src/share.ts` | Xへの投稿文 |
| `src/storage.ts` | マイリスト・編集中のデータの localStorage 保存 |
| `src/main.ts` | 画面とイベント処理 |
| `privacy.html` / `about.html` | プライバシーポリシー / 運営者情報・お願い・免責 |

フォントは Google Fonts（Zen Old Mincho / Zen Kaku Gothic New / Zen Maru Gothic / Klee One、どれも SIL OFL）。
利用者が入れる名前は前もって分からないので、工房TOPのような字の絞り込みはせず、Google Fonts が必要な字の分だけ配信する仕組みに任せている（プライバシーポリシーに記載）。

`/c?d=...` は存在しないパスなので、`wrangler.jsonc` で index.html を返す設定（SPAフォールバック）にしている。

## 決めていること

- v1 ではデータベースを持たない。短縮URL・共有後の編集（v2）、みんなのカード（v3）は、必要になったら追加する
- 保存するファイル名は英数字だけ（`machidooshi-2026-12-24.png`）。日本語のファイル名を扱えない環境があるため
- アクセス解析は入れていない。入れる場合はプライバシーポリシーもあわせて直す

## 公開前にやること

- [ ] Cloudflare Workers にデプロイし、`machi-dooshi.tenohira-kobo.com` を割り当てる
- [ ] 実機（iPhone / Android）で、画像の保存（共有シート）・カレンダーへの追加・Xへの投稿を確認
- [ ] 工房TOP（tenohira-kobo）の「つぎのアプリ」カードを、まちどおしのカードに差し替える
