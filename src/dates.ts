// 日付の計算。時刻を持たない「暦の上の日付」だけを扱う（タイムゾーンや夏時間の影響を受けない）。

export interface Ymd {
  y: number;
  m: number;
  d: number;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

/** "2026-12-24" を読む。存在しない日付（2月30日など）は null。 */
export function parseYmd(text: string): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function formatYmd(a: Ymd): string {
  return `${a.y}-${pad(a.m)}-${pad(a.d)}`;
}

/** カードに出す形：2026.12.24（木） */
export function formatDotted(a: Ymd, withWeekday = true): string {
  const base = `${a.y}.${pad(a.m)}.${pad(a.d)}`;
  return withWeekday ? `${base}（${weekdayJa(a)}）` : base;
}

/** 利用者の端末の時計での「今日」 */
export function todayYmd(now: Date = new Date()): Ymd {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

function dayNumber(a: Ymd): number {
  return Math.round(Date.UTC(a.y, a.m - 1, a.d) / 86_400_000);
}

/** from から to まで何日か（to が先なら正） */
export function diffDays(from: Ymd, to: Ymd): number {
  return dayNumber(to) - dayNumber(from);
}

export function addDays(a: Ymd, days: number): Ymd {
  const t = new Date(Date.UTC(a.y, a.m - 1, a.d + days));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export function weekdayJa(a: Ymd): string {
  return WEEKDAYS[new Date(Date.UTC(a.y, a.m - 1, a.d)).getUTCDay()];
}

/** その年の「同じ月日」。2月29日は、うるう年でなければ2月28日にする。 */
export function sameDayInYear(base: Ymd, y: number): Ymd {
  const d = base.m === 2 && base.d === 29 && !isLeapYear(y) ? 28 : base.d;
  return { y, m: base.m, d };
}

/** 毎年くり返す日付の、今日以降でいちばん近い日（今日なら今日） */
export function nextOccurrence(base: Ymd, today: Ymd): Ymd {
  const thisYear = sameDayInYear(base, today.y);
  return diffDays(today, thisYear) >= 0 ? thisYear : sameDayInYear(base, today.y + 1);
}
