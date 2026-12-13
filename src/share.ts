// Xへの投稿文と投稿用URL

import { SITE } from "./config";
import { eventLabel, type Countdown, type View } from "./countdown";

export function postText(c: Countdown, v: View): string {
  const label = eventLabel(c);
  const who = c.name ? `${c.name}の` : "";
  let head: string;
  if (v.mode === "down") head = `${who}${label}まで、あと${v.days}日！`;
  else if (v.mode === "today") head = `今日は${who}${v.caption.at(-1)}！`;
  else if (c.event === "oshi") head = c.name ? `${c.name}を推して${v.days}日！` : `推して${v.days}日！`;
  else head = `${who}${label}から${v.days}日`;
  const tags = [v.hashtag, `#${SITE.hashtag}`].filter((t, i, a) => a.indexOf(t) === i);
  return `${head}\n${tags.join(" ")}`;
}

export function xIntentUrl(text: string, url: string): string {
  const p = new URLSearchParams({ text, url });
  return `https://twitter.com/intent/tweet?${p.toString()}`;
}
