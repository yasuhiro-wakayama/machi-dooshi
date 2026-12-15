// og.html：共有リンクのプレビュー画像を、編集画面と同じ描き方（card.ts）で描く。
// サーバ（worker/index.ts）がブラウザで開き、できあがった画像（window.__og）を受け取る。
// 日付は URL の t（日本時間の「今日」）で決める。端末の時計は使わない。

import { drawCard, ensureFonts } from "./card";
import { computeView, readSharedFromLocation } from "./countdown";
import { parseDayParam } from "./meta";

declare global {
  interface Window {
    /** 描き終わった画像（data:image/jpeg;base64,...）。プレビュー画像は小さいほど早く届くので JPEG。読めないリンクなら "error" */
    __og?: string;
  }
}

async function render() {
  const params = new URLSearchParams(location.search);
  const c = readSharedFromLocation(location.search);
  const today = parseDayParam(params.get("t"));
  if (!c || !today) {
    window.__og = "error";
    return;
  }
  const v = computeView(c, today);
  await ensureFonts(c.design, v, 6000);
  const canvas = document.getElementById("og") as HTMLCanvasElement;
  drawCard(canvas.getContext("2d")!, v, c.design);
  window.__og = canvas.toDataURL("image/jpeg", 0.92);
}

render().catch(() => {
  window.__og = "error";
});
