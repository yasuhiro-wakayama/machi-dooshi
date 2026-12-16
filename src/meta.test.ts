import { describe, expect, it } from "vitest";
import { computeView, decodeCountdown, newCountdown, newYearDate } from "./countdown";
import { ogImagePath, parseDayParam, shareMeta, todayJst } from "./meta";

const today = { y: 2026, m: 12, d: 15 };

describe("共有リンクのプレビュー", () => {
  it("見出しはカードの中身と今日の日付から決まる", () => {
    const c = { ...newCountdown("2026-12-28"), name: "ひなた", event: "birthday" as const, yearly: true };
    const m = shareMeta(c, today);
    expect(m.title).toBe("ひなたの誕生日まで、あと13日！");
    expect(m.description).toContain("2026.12.28");
  });

  it("当日・過ぎた日も見出しになる", () => {
    const c = { ...newCountdown("2026-12-15"), name: "ひなた", event: "live" as const, yearly: false };
    expect(shareMeta(c, today).title).toContain("今日は");
    expect(shareMeta(c, { y: 2026, m: 12, d: 20 }).title).toBe("ひなたのライブから5日");
  });

  it("画像のURLは同じカード・同じ日なら同じで、日付が入る", () => {
    const c = newCountdown("2026-12-28");
    const a = ogImagePath(c, today);
    expect(a).toBe(ogImagePath(structuredClone(c), today));
    expect(a).toMatch(/^\/og\/card\.jpg\?d=[A-Za-z0-9_-]+&t=20261215$/);
    const d = new URLSearchParams(a.split("?")[1]).get("d")!;
    expect(decodeCountdown(d)).toEqual(c);
  });

  it("日付の t を読む", () => {
    expect(parseDayParam("20261215")).toEqual(today);
    expect(parseDayParam("20260230")).toBeNull();
    expect(parseDayParam("2026-12-15")).toBeNull();
    expect(parseDayParam(null)).toBeNull();
  });

  it("日本時間の今日", () => {
    // 2026-12-14 15:00 UTC は日本時間の 12/15 0:00
    expect(todayJst(Date.UTC(2026, 11, 14, 15, 0))).toEqual(today);
    expect(todayJst(Date.UTC(2026, 11, 14, 14, 59))).toEqual({ y: 2026, m: 12, d: 14 });
  });
});

describe("お正月", () => {
  const ny = { ...newCountdown("2027-01-01"), event: "newyear" as const, yearly: true };
  it("見出しと投稿文", () => {
    expect(shareMeta(ny, today).title).toBe("お正月まで、あと17日！");
    expect(shareMeta(ny, { y: 2027, m: 1, d: 1 }).title).toBe("あけましておめでとう！");
  });
  it("元日は「あけまして おめでとう」と「賀」、翌日からは次のお正月まで", () => {
    const v = computeView(ny, { y: 2027, m: 1, d: 1 });
    expect(v.caption).toEqual(["あけまして", "おめでとう"]);
    expect(v.big).toBe("賀");
    expect(v.hashtag).toBe("#謹賀新年");
    const next = computeView(ny, { y: 2027, m: 1, d: 2 });
    expect(next.mode).toBe("down");
    expect(next.days).toBe(364);
    expect(computeView(ny, today).hashtag).toBe("#年越しカウントダウン");
  });
  it("次の1月1日", () => {
    expect(newYearDate(today)).toBe("2027-01-01");
    expect(newYearDate({ y: 2027, m: 1, d: 1 })).toBe("2027-01-01");
    expect(newYearDate({ y: 2027, m: 1, d: 2 })).toBe("2028-01-01");
  });
});
