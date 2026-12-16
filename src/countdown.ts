// カウントダウン1件分のデータと、共有URL・保存に使う形への変換。
// 「今日から見てどう表示するか」（View）もここで決める。

import { formatDotted, nextOccurrence, parseYmd, diffDays, sameDayInYear, type Ymd } from "./dates";
import { DEFAULT_DESIGN, validateDesign, type Design } from "./design";

export const COUNTDOWN_VERSION = 1;

export type EventKind = "birthday" | "debut" | "live" | "release" | "oshi" | "newyear" | "other";
export type Direction = "down" | "up";

export interface Countdown {
  v: number;
  /** 推しの名前（空でもよい） */
  name: string;
  event: EventKind;
  /** event が other のときの、イベントの名前 */
  label: string;
  /** YYYY-MM-DD */
  date: string;
  /** 毎年くり返す（誕生日・記念日） */
  yearly: boolean;
  /** down: その日まで（カウントダウン） / up: その日から（カウントアップ） */
  dir: Direction;
  design: Design;
}

export const LIMITS = { nameMax: 20, labelMax: 16 } as const;

interface EventDef {
  id: EventKind;
  label: string;
  yearly: boolean;
  dir: Direction;
  /** 当日にカードの真ん中に出す字 */
  todayMark: string;
  /** 何周年かを出すか */
  anniversary: boolean;
}

export const EVENTS: EventDef[] = [
  { id: "birthday", label: "誕生日", yearly: true, dir: "down", todayMark: "祝", anniversary: false },
  { id: "debut", label: "デビュー記念日", yearly: true, dir: "down", todayMark: "祝", anniversary: true },
  { id: "live", label: "ライブ", yearly: false, dir: "down", todayMark: "本番", anniversary: false },
  { id: "release", label: "発売日", yearly: false, dir: "down", todayMark: "発売", anniversary: false },
  { id: "oshi", label: "推し始めた日", yearly: false, dir: "up", todayMark: "祝", anniversary: true },
  // 日付はいつも1月1日（作成画面で選ぶと、次の1月1日が入る）
  { id: "newyear", label: "お正月", yearly: true, dir: "down", todayMark: "賀", anniversary: false },
  { id: "other", label: "その他", yearly: false, dir: "down", todayMark: "当日", anniversary: false },
];

export function eventDef(id: EventKind): EventDef {
  return EVENTS.find((e) => e.id === id) ?? EVENTS[0];
}

/** カードに出すイベントの名前 */
export function eventLabel(c: Pick<Countdown, "event" | "label">): string {
  if (c.event === "other") return c.label || "その日";
  return eventDef(c.event).label;
}

/** 名前・自由入力の文字を整える：改行や連続する空白をまとめ、長さを切る */
export function cleanText(s: string, max: number): string {
  return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/** お正月の日付：今日が1月1日なら今日、それ以外は次の1月1日 */
export function newYearDate(today: Ymd): string {
  return `${today.m === 1 && today.d === 1 ? today.y : today.y + 1}-01-01`;
}

export function newCountdown(date: string, design: Design = DEFAULT_DESIGN): Countdown {
  return { v: COUNTDOWN_VERSION, name: "", event: "birthday", label: "", date, yearly: true, dir: "down", design };
}

/** 外から来たデータ（共有URL・保存データ）を検証する。必須の値がおかしければ null。 */
export function validateCountdown(raw: unknown): Countdown | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== COUNTDOWN_VERSION) return null;
  if (typeof r.date !== "string" || !parseYmd(r.date)) return null;
  const event = EVENTS.some((e) => e.id === r.event) ? (r.event as EventKind) : null;
  if (!event) return null;
  return {
    v: COUNTDOWN_VERSION,
    name: typeof r.name === "string" ? cleanText(r.name, LIMITS.nameMax) : "",
    event,
    label: event === "other" && typeof r.label === "string" ? cleanText(r.label, LIMITS.labelMax) : "",
    date: r.date,
    yearly: r.yearly === true,
    dir: r.dir === "up" ? "up" : "down",
    design: validateDesign(r.design),
  };
}

// ---- 共有URL ----
// JSON → UTF-8 → base64url。推しポモの共有URLと同じ方式。短くするため、キーは1文字にする。

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

export function encodeCountdown(c: Countdown): string {
  const d = c.design;
  const compact = {
    v: c.v,
    n: c.name,
    e: c.event,
    ...(c.event === "other" ? { l: c.label } : {}),
    t: c.date,
    y: c.yearly ? 1 : 0,
    r: c.dir,
    d: [d.layout, d.theme, d.color.slice(1), d.font, d.deco],
  };
  return toBase64Url(new TextEncoder().encode(JSON.stringify(compact)));
}

export function decodeCountdown(param: string): Countdown | null {
  if (!param || param.length > 2000 || !/^[A-Za-z0-9_-]+$/.test(param)) return null;
  try {
    const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromBase64Url(param)));
    const d = Array.isArray(raw.d) ? raw.d : [];
    return validateCountdown({
      v: raw.v,
      name: raw.n,
      event: raw.e,
      label: raw.l,
      date: raw.t,
      yearly: raw.y === 1,
      dir: raw.r,
      design: { layout: d[0], theme: d[1], color: typeof d[2] === "string" ? `#${d[2]}` : undefined, font: d[3], deco: d[4] },
    });
  } catch {
    return null;
  }
}

export function buildShareUrl(c: Countdown, origin: string): string {
  return `${origin}/c?d=${encodeCountdown(c)}`;
}

export function readSharedFromLocation(search: string): Countdown | null {
  const d = new URLSearchParams(search).get("d");
  return d ? decodeCountdown(d) : null;
}

export function sameCountdown(a: Countdown, b: Countdown): boolean {
  return encodeCountdown(a) === encodeCountdown(b);
}

// ---- 表示 ----

export type Mode = "down" | "today" | "up";

export interface View {
  mode: Mode;
  /** 残り日数（down）・経過日数（up）。today は 0 */
  days: number;
  /** カードの見出し（2行まで） */
  caption: string[];
  /** 数字の前の小さな字（あと／本日） */
  pre: string;
  /** 大きく出す字（日数、または当日の「祝」など） */
  big: string;
  /** 数字のあとの字（日） */
  unit: string;
  /** 右上に出す日付 */
  dateText: string;
  hashtag: string;
  /** 次に来る（または今日の）その日。カウントアップでは起点の日 */
  target: Ymd;
}

/** ハッシュタグに使えない文字（空白・記号）を取り除く */
export function hashtagSafe(s: string): string {
  return s.replace(/[^\p{L}\p{N}_ー]/gu, "");
}

export function computeView(c: Countdown, today: Ymd): View {
  const base = parseYmd(c.date)!;
  const ev = eventDef(c.event);
  const label = eventLabel(c);
  const name = c.name;
  const tagName = hashtagSafe(name);

  let mode: Mode;
  let target: Ymd;
  let days: number;

  if (c.dir === "down") {
    target = c.yearly ? nextOccurrence(base, today) : base;
    const d = diffDays(today, target);
    // 毎年くり返さない日付が過ぎたら、その日からの日数を数える
    mode = d > 0 ? "down" : d === 0 ? "today" : "up";
    days = Math.abs(d);
  } else {
    target = base;
    const d = diffDays(base, today);
    const anniv = sameDayInYear(base, today.y);
    if (d < 0) {
      mode = "down";
      days = -d;
    } else if (d === 0 || (c.yearly && diffDays(anniv, today) === 0)) {
      mode = "today";
      days = 0;
      target = anniv;
    } else {
      mode = "up";
      days = d;
    }
  }

  const years = target.y - base.y;
  const withName = (line: string) => (name ? [name, line] : [line]);

  let caption: string[];
  let pre = "";
  let big = String(days);
  let unit = "日";
  let dateText = formatDotted(target);

  if (mode === "down") {
    caption = withName(`${label}まで`);
    pre = "あと";
  } else if (mode === "today" && c.event === "newyear") {
    caption = ["あけまして", "おめでとう"];
    pre = "本日";
    big = ev.todayMark;
    unit = "";
  } else if (mode === "today") {
    const title =
      ev.anniversary && years > 0 ? (c.event === "oshi" ? `推して${years}周年` : `${label.replace(/記念日$/, "")}${years}周年`) : label;
    caption = withName(title);
    pre = "本日";
    big = ev.todayMark;
    unit = "";
  } else {
    caption = c.event === "oshi" && name ? [`${name}を`, "推して"] : c.event === "oshi" ? ["推して"] : withName(`${label}から`);
    dateText = `${formatDotted(target, false)} から`;
  }

  let hashtag = "#まちどおし";
  if (tagName) hashtag = c.event === "birthday" ? `#${tagName}生誕祭${target.y}` : `#${tagName}`;
  else if (c.event === "newyear") hashtag = mode === "today" ? "#謹賀新年" : "#年越しカウントダウン";

  return { mode, days, caption, pre, big, unit, dateText, hashtag, target };
}

/** カード画像の代わりに読み上げる文（canvas の aria-label・画像の説明） */
export function viewSentence(v: View): string {
  const head = v.caption.join("");
  if (v.mode === "down") return `${head} あと${v.days}日（${v.dateText}）`;
  if (v.mode === "today") return `本日 ${head}（${v.dateText}）`;
  return `${head} ${v.days}日（${v.dateText}）`;
}

