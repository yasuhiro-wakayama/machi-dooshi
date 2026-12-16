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
node e2e/check.cjs      # エディタ
node e2e/viewer.cjs     # 共有URLで開く、動くカードのページ（型ごとの動きの途中と最後）
node e2e/fit.cjs        # スマホの幅で、どの書体・型でも数字が枠からはみ出さないか
node e2e/season.cjs     # 季節のカード（12月〜元日に出る「お正月までのカードをつくる」）
```

デザインの見た目が変わっていないかの確認（`npx vite --port 5173` を起動しておく）:

```bash
node e2e/golden.cjs            # 記録したカード画像（e2e/golden/）と比べる
```

開発サーバ（`npm run dev`）では、動くカードのページは `/c.html?d=...` で開く（本番とプレビューでは `/c?d=...`）。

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
| `src/main.ts` | エディタの画面とイベント処理 |
| `c.html` / `src/view.ts` / `src/view.css` | 共有URL（`/c?d=...`）で開く、見る人向けの動くカードのページ。動きはすべてCSSアニメーション（日めくりがめくれる・判子が押される・飾りが降る・当日は紙吹雪）。「動きを減らす」設定の人には止まった絵で見せる。検索には出さない（noindex） |
| `privacy.html` / `about.html` | プライバシーポリシー / 運営者情報・お願い・免責 |

フォントは Google Fonts（Zen Old Mincho / Zen Kaku Gothic New / Zen Maru Gothic / Klee One、どれも SIL OFL）。
利用者が入れる名前は前もって分からないので、工房TOPのような字の絞り込みはせず、Google Fonts が必要な字の分だけ配信する仕組みに任せている（プライバシーポリシーに記載）。

`/c` は `c.html` が返る（`html_handling`）。そのほかのファイルのないパスでは index.html を返す（SPAフォールバック）。

## 季節のカード

- 12月1日〜1月1日は、編集画面の上に「お正月までのカードをつくる」が出る（`src/main.ts` の `isNewYearSeason`）。押すと、イベント「お正月」・次の1月1日・おすすめ「お正月」（日めくり×お正月×明朝×扇）のカードになる
- イベント「お正月」は、元日に「あけまして おめでとう／賀」、ハッシュタグは `#年越しカウントダウン`（元日は `#謹賀新年`）
- 配色「お正月」は紅に金の青海波。青海波の並びは `seigaihaCircles`（design.ts）で決め、カードと動くページで同じにしている

## 決めていること

- v1 ではデータベースを持たない。短縮URL・共有後の編集（v2）、みんなのカード（v3）は、必要になったら追加する
- 保存するファイル名は英数字だけ（`machidooshi-2026-12-24.png`）。日本語のファイル名を扱えない環境があるため
- アクセス解析は Cloudflare Web Analytics（Cookieなし）。コードには入れておらず、Cloudflare 側の自動挿入（tenohira-kobo.com のゾーン全体）。集計はパス単位で、`?d=` の中身は集計に入らない。解析を変えるときはプライバシーポリシーもあわせて直す
- 共有リンクのプレビュー（下の「共有リンクのプレビュー」）のため、サーバは `?d=` を読む。カードの内容は保存しない（画像のキャッシュは最長2日）

## デザインを変えるときの決まり

共有リンクには、型・配色・書体・飾りの**名前（id）だけ**が入っていて、見た目はリンクを開くたびにいまのコードで描き直す。
だから、公開した名前の見た目を変えると、すでに配られた過去のカードもすべて変わってしまう。

- **追加**：新しい名前で足す。選択肢のどこに足してもよい（並び順は共有リンクに関係しない）
- **変更**：見た目を変えたいときは新しい名前（例：`grad2`）で足し、古いほうに `retired: true` をつけて選択肢から外す
- **削除・名前の付け替え**：しない。`retired: true` にするだけで、描き方は残す
- 知らない名前が来たときは `FALLBACK_DESIGN` に置き換える。初期設定 `DEFAULT_DESIGN` とは別で、こちらは変えない
- 動くページの見た目（`src/view.css` の数字の飾り・飾りの動き）も同じ考え方で、既存の名前の見た目を変えない

見張り役のテストが2つある。意図しない変更なら直し、新しい名前を足したなど意図した変更なら記録を更新する。

- `src/design.snapshot.test.ts`：配色ごとの色の計算結果（全配色×推し色）、書体、飾りの形と置き場所。更新は `npx vitest run -u`
- `e2e/golden.cjs`：型×配色・書体・飾り・当日／経過のカード画像61枚。更新は `node e2e/golden.cjs --update`

## 共有リンクのプレビュー

共有リンク（`/c?d=...`）をXやLINEに貼ると、そのカードの見出し（「ひなたの誕生日まで、あと13日！」）とカード画像が出る。

- `worker/index.ts` が `/c?d=` のHTMLの `og:title` などを書き換える（HTMLRewriter）。見出しの文は `src/meta.ts`（Xの投稿文の1行目と同じ）
- 画像は `/og/card.jpg?d=...&t=YYYYMMDD`（t は日本時間の今日）。`og.html`（`src/og.ts`）を Cloudflare の Browser Rendering で開き、編集画面と同じ `card.ts` で描いた絵を受け取る
- 同じカード・同じ日の画像は Cloudflare のキャッシュから返す（最長2日）。今日から1日より離れた t、読めないリンク、作るのに失敗・20秒超えのときは共通の `og.png` を返す
- Browser Rendering には1日に使える時間の上限がある。上限を超えると共通画像になるだけで、ページは壊れない
- 手元の `npx wrangler dev` では Browser Rendering の代わりに手元の Chrome が起動する（root では起動できない）。描く元のページは本番ドメインを見に行くので、手元では共通画像になる

## デプロイについて

本番は https://machi-dooshi.tenohira-kobo.com （Workerのカスタムドメイン。`wrangler.jsonc` の `routes`）。

`main` にプッシュすると、Cloudflare の Workers Builds が `npm run build` → `npx wrangler deploy` を実行して公開する
（GitHub とのつなぎ込み・ビルドの設定は Cloudflare のダッシュボードの Worker「machi-dooshi」の Settings → Builds）。
`main` 以外のブランチはビルドしない。
プッシュでビルドが始まるには、GitHub の Cloudflare のアプリ（Installed GitHub Apps）にこのリポジトリへのアクセスが必要。

`worker/index.ts` は、試作中に配った `machi-dooshi.halftone0801.workers.dev` のリンクを本番ドメインの同じページへ301で転送する入口でもある（ほかに共有リンクのプレビューを受け持つ）。
ほかはすべて `dist/` の静的ファイル。workers.dev のURLを閉じてよくなったら、`wrangler.jsonc` を `"workers_dev": false` にする。

## 公開前にやること

- [x] `machi-dooshi.tenohira-kobo.com` を割り当てる
- [x] 工房TOP（tenohira-kobo）に、まちどおしのカードを追加する
- [ ] Workers Builds をダッシュボードでつなぎ直し、プッシュで自動デプロイされるようにする（いまは手動ビルドのみ。手順は tenohira-kobo の TODO.md）
- [ ] 実機（iPhone / Android）で、画像の保存（共有シート）・カレンダーへの追加・Xへの投稿を確認
