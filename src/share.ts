// Xへの投稿文と投稿用URL

import { SITE } from "./config";
import { eventLabel, type Countdown, type View } from "./countdown";

/** 投稿文の1行目。共有リンクのプレビューの見出しにも使う（src/meta.ts） */
export function postHead(c: Countdown, v: View): string {
  const label = eventLabel(c);
  const who = c.name ? `${c.name}の` : "";
  let head: string;
  if (c.event === "newyear" && v.mode === "down") head = `お正月まで、あと${v.days}日！`;
  else if (c.event === "newyear" && v.mode === "today") head = "あけましておめでとう！";
  else if (v.mode === "down") head = `${who}${label}まで、あと${v.days}日！`;
  else if (v.mode === "today") head = `今日は${who}${v.caption.at(-1)}！`;
  else if (c.event === "oshi") head = c.name ? `${c.name}を推して${v.days}日！` : `推して${v.days}日！`;
  else head = `${who}${label}から${v.days}日`;
  return head;
}

export function postText(c: Countdown, v: View): string {
  const head = postHead(c, v);
  const tags = [v.hashtag, `#${SITE.hashtag}`].filter((t, i, a) => a.indexOf(t) === i);
  return `${head}\n${tags.join(" ")}`;
}

export function xIntentUrl(text: string, url: string): string {
  const p = new URLSearchParams({ text, url });
  return `https://twitter.com/intent/tweet?${p.toString()}`;
}
