# AGENTS.md（まちどおし）

まちどおし（https://machi-dooshi.tenohira-kobo.com）。推しの「その日」（誕生日・ライブ・記念日など）まで数えるカウントダウンカードをつくって、
Xにシェアできる。登録不要・無料・ブラウザだけで動く。てのひら工房の其の二。

作りの全体は [README.md](./README.md)。工房全体の経緯・運営の情報・やり残しは、非公開リポジトリ `yasuhiro-wakayama/tenohira-kobo` の
`HANDOFF.md` と `TODO.md` にある（このリポジトリは公開なので、運営の内部情報はここに書かない）。

## 動かす・確かめる

```bash
npm install
npm run dev          # http://localhost:5173 （動くページは開発中は /c.html?d=... で開く）
npm test             # 単体テスト（vitest）。デザインの見た目の記録テストを含む
npm run build        # tsc の型チェック → dist/

# ブラウザでの確認（別のターミナルで npm run build && npx vite preview --port 4173）
node e2e/check.cjs   # 作成画面
node e2e/viewer.cjs  # 共有リンクで開く動くページ
node e2e/fit.cjs     # スマホ幅で、どの書体・型でも数字が枠からはみ出さないか

# デザインの見た目が変わっていないか（別のターミナルで npx vite --port 5173）
node e2e/golden.cjs  # 記録したカード画像（e2e/golden/）と比べる
```

Playwright と Chromium を使う。変更したら、関係するテストを回してから報告する。

## 守ること

- **カードに写真やイラストを使わない。** 文字・推し色・図形だけで作る（肖像権・著作権の問題を避けるため）。公式のロゴやマークも入れられないようにする。
- **公開したデザインの名前（id）の見た目は変えない。** 共有リンクには名前だけが入り、見た目は開くたびに描き直すので、変えると過去のカードも変わる。
  新しい名前で足し、古いものは `retired: true`。消さない・付け替えない。決まりは README の「デザインを変えるときの決まり」と `src/design.ts` の先頭。
  `src/design.snapshot.test.ts` や `e2e/golden.cjs` が失敗したら、まず意図しない変更でないか疑う。意図した変更のときだけ記録を更新する。
- 知らない値は `FALLBACK_DESIGN` に置き換える。初期設定 `DEFAULT_DESIGN` とは別で、`FALLBACK_DESIGN` は変えない。
- 共有URL（`/c?d=`、base64url のJSON）の形は過去のリンクのために保つ。変えるなら版（`v`）を上げて、古い形も読めるようにする。
- localStorage のキー（`machi.list.v1` マイリスト、`machi.draft.v1` 作りかけ）は変えない。変えるなら古いデータを読み替える。
- アクセス解析は Cloudflare Web Analytics（Cookieなし・Cloudflare側の自動挿入）だけ。Cookie は使わない。解析やサーバでの扱いを変えるなら、プライバシーポリシーとあわせて運営者に確認する。
- 推し色は背景に対して読める濃さ（大きな文字で 3:1 以上）に自動調整する。新しい配色を足すときもこのテストを通す。

## 知っておくと迷わないこと

- 画面のプレビューも保存するPNGも、同じ canvas の描画（`src/card.ts`）。動くページ（`src/view.ts` / `src/view.css`）はCSSで組み立て直したもの。
  見た目を変えるときは両方をそろえる。
- 動くページの数字は、書体が届いてから実際の幅を測って枠に収める（`fitRows`）。幅の広い書体で見切れないようにするため。
- 保存するファイル名はASCII（`machidooshi-YYYY-MM-DD.png`）。日本語のファイル名は一部のブラウザで「download」に置き換わるため。
- e2e では X の投稿画面を開かず、`ctx.route` で差し替えて URL だけ確かめている。
- 作成画面の「動きの見本」は、動くページを `?embed=1` で iframe に入れたもの（ボタン類を隠す）。
- 配信は Cloudflare Workers。`worker/index.ts` は workers.dev から本番ドメインへの転送と、共有リンクのプレビュー（見出しの書き換え・Browser Rendering での画像づくり。README の「共有リンクのプレビュー」）。ほかはすべて `dist/` の静的ファイル。カードの内容をサーバに保存しない。
  `main` へのプッシュで自動デプロイする設定にしているが、引き継ぎ時点ではつなぎ直しが保留中（tenohira-kobo の TODO.md）。

## 書き方の約束

- 運営者とのやりとり、UIの文言、コードのコメント、コミットメッセージは日本語。専門用語を避け、やさしい言葉で。
- APIトークンなどの秘密は、リポジトリにも会話にも書かない。
