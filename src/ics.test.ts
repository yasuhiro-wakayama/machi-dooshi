import { describe, expect, it } from "vitest";
import { buildIcs, foldLine } from "./ics";
import { newCountdown } from "./countdown";

describe("buildIcs", () => {
  it("終日の予定、毎年くり返す", () => {
    const c = { ...newCountdown("2001-12-24"), name: "ひなた" };
    const ics = buildIcs(c, "https://example.com/c?d=x", new Date("2026-12-13T00:00:00Z"), "u1");
    expect(ics).toContain("DTSTART;VALUE=DATE:20011224\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20011225\r\n");
    expect(ics).toContain("RRULE:FREQ=YEARLY\r\n");
    expect(ics).toContain("SUMMARY:ひなた 誕生日\r\n");
    expect(ics).toContain("DTSTAMP:20261213T000000Z\r\n");
  });
  it("くり返さない予定には RRULE を付けず、記号を逃がす", () => {
    const c = { ...newCountdown("2027-01-05"), name: "A,B;C", event: "live" as const, yearly: false };
    const ics = buildIcs(c, "https://example.com", new Date(), "u2");
    expect(ics).not.toContain("RRULE");
    expect(ics).toContain("SUMMARY:A\\,B\;C ライブ");
  });
});

describe("foldLine", () => {
  it("75バイトを超える行を、文字の途中で切らずに折り返す", () => {
    const folded = foldLine("DESCRIPTION:" + "あ".repeat(40));
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe("DESCRIPTION:" + "あ".repeat(40));
  });
});
