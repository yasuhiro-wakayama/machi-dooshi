import { describe, expect, it } from "vitest";
import { addDays, diffDays, formatDotted, nextOccurrence, parseYmd, todayYmd } from "./dates";

const ymd = (s: string) => parseYmd(s)!;

describe("parseYmd", () => {
  it("正しい日付を読む", () => {
    expect(parseYmd("2026-12-24")).toEqual({ y: 2026, m: 12, d: 24 });
    expect(parseYmd("2028-02-29")).toEqual({ y: 2028, m: 2, d: 29 });
  });
  it("存在しない日付や形の違うものは null", () => {
    expect(parseYmd("2026-02-29")).toBeNull();
    expect(parseYmd("2026-13-01")).toBeNull();
    expect(parseYmd("2026-1-1")).toBeNull();
    expect(parseYmd("")).toBeNull();
  });
});

describe("diffDays", () => {
  it("年またぎ・うるう年をまたいでも数えられる", () => {
    expect(diffDays(ymd("2026-12-11"), ymd("2026-12-24"))).toBe(13);
    expect(diffDays(ymd("2026-12-31"), ymd("2027-01-01"))).toBe(1);
    expect(diffDays(ymd("2027-12-11"), ymd("2028-12-11"))).toBe(366);
    expect(diffDays(ymd("2026-12-24"), ymd("2026-12-11"))).toBe(-13);
  });
  it("夏時間のある地域の時刻に左右されない", () => {
    expect(diffDays(ymd("2026-03-01"), ymd("2026-04-01"))).toBe(31);
  });
});

describe("nextOccurrence", () => {
  it("今年まだ来ていなければ今年、過ぎていれば来年", () => {
    expect(nextOccurrence(ymd("2001-12-24"), ymd("2026-12-11"))).toEqual(ymd("2026-12-24"));
    expect(nextOccurrence(ymd("2001-03-03"), ymd("2026-12-11"))).toEqual(ymd("2027-03-03"));
  });
  it("当日はその日", () => {
    expect(nextOccurrence(ymd("2001-12-11"), ymd("2026-12-11"))).toEqual(ymd("2026-12-11"));
  });
  it("2月29日は、うるう年でない年は2月28日", () => {
    expect(nextOccurrence(ymd("2004-02-29"), ymd("2026-12-11"))).toEqual(ymd("2027-02-28"));
    expect(nextOccurrence(ymd("2004-02-29"), ymd("2027-12-11"))).toEqual(ymd("2028-02-29"));
  });
});

describe("そのほか", () => {
  it("曜日つきの表記", () => {
    expect(formatDotted(ymd("2026-12-24"))).toBe("2026.12.24（木）");
  });
  it("addDays で月をまたぐ", () => {
    expect(addDays(ymd("2026-12-30"), 3)).toEqual(ymd("2027-01-02"));
  });
  it("todayYmd は端末の日付", () => {
    expect(todayYmd(new Date(2026, 11, 13, 23, 59))).toEqual(ymd("2026-12-13"));
  });
});
