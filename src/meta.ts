// 共有リンク（/c?d=...）をXやLINEに貼ったときに出る、カードごとのプレビュー（タイトル・説明・画像）。
// worker/index.ts（サーバ側）と og.html（プレビュー画像を描くページ）の両方から使う。

import { computeView, encodeCountdown, type Countdown } from "./countdown";
import { formatYmd, parseYmd, type Ymd } from "./dates";
import { postHead } from "./share";

/** プレビュー画像のパス（worker/index.ts が受け持つ） */
export const OG_IMAGE_PATH = "/og/card.jpg";

/** 日本時間の今日（サーバでも利用者の端末の時計に頼らずに決める） */
export function todayJst(now: number = Date.now()): Ymd {
  const d = new Date(now + 9 * 60 * 60 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

/** プレビューの見出しと説明。「ひなたの誕生日まで、あと13日！」 */
export function shareMeta(c: Countdown, today: Ymd): { title: string; description: string } {
  const v = computeView(c, today);
  const title = postHead(c, v);
  const description = `${v.dateText}｜推しの「その日」まで数える、カウントダウンカード`;
  return { title, description };
}

/**
 * プレビュー画像のURL（パス）。日数は日ごとに変わるので、日付（t）を入れて別の画像として扱う。
 * 同じカード・同じ日なら同じURLになり、作った画像を使い回せる。
 */
export function ogImagePath(c: Countdown, today: Ymd): string {
  return `${OG_IMAGE_PATH}?d=${encodeCountdown(c)}&t=${formatYmd(today).replaceAll("-", "")}`;
}

/** ogImagePath の t（20261215）を読む。おかしな値は null */
export function parseDayParam(t: string | null): Ymd | null {
  if (!t || !/^\d{8}$/.test(t)) return null;
  return parseYmd(`${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}`);
}
