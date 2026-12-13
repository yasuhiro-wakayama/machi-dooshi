// カレンダーに追加するための .ics ファイル（終日の予定）

import { addDays, parseYmd, type Ymd } from "./dates";
import { eventLabel, type Countdown } from "./countdown";
import { SITE } from "./config";

const pad = (n: number) => String(n).padStart(2, "0");
const ymdBasic = (a: Ymd) => `${a.y}${pad(a.m)}${pad(a.d)}`;

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** 1行75バイトまで（文字の途中では切らない）。続きの行は空白で始める。 */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + b > limit) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(c: Countdown, shareUrl: string, now: Date = new Date(), uid: string = crypto.randomUUID()): string {
  const start = parseYmd(c.date)!;
  const summary = [c.name, eventLabel(c)].filter(Boolean).join(" ");
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//tenohira-kobo//${SITE.name}//JA`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}@${SITE.host}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymdBasic(start)}`,
    `DTEND;VALUE=DATE:${ymdBasic(addDays(start, 1))}`,
    ...(c.yearly ? ["RRULE:FREQ=YEARLY"] : []),
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(`${SITE.name}でつくったカウントダウン\n${shareUrl}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
