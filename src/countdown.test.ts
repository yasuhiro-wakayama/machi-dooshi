import { describe, expect, it } from "vitest";
import { parseYmd } from "./dates";
import {
  buildShareUrl, computeView, decodeCountdown, encodeCountdown, hashtagSafe, newCountdown, readSharedFromLocation, validateCountdown,
  type Countdown,
} from "./countdown";

const today = parseYmd("2026-12-11")!;
const make = (p: Partial<Countdown>): Countdown => ({ ...newCountdown("2001-12-24"), name: "ひなた", ...p });

describe("computeView", () => {
  it("誕生日：今年の誕生日までの日数", () => {
    const v = computeView(make({}), today);
    expect(v.mode).toBe("down");
    expect(v.days).toBe(13);
    expect(v.caption).toEqual(["ひなた", "誕生日まで"]);
    expect(v.pre).toBe("あと");
    expect(v.big).toBe("13");
    expect(v.dateText).toBe("2026.12.24（木）");
    expect(v.hashtag).toBe("#ひなた生誕祭2026");
  });
  it("誕生日が過ぎていれば来年の分", () => {
    const v = computeView(make({ date: "2001-03-03" }), today);
    expect(v.days).toBe(82);
    expect(v.hashtag).toBe("#ひなた生誕祭2027");
  });
  it("当日は「祝」", () => {
    const v = computeView(make({ date: "2001-12-11" }), today);
    expect(v.mode).toBe("today");
    expect(v.big).toBe("祝");
    expect(v.caption).toEqual(["ひなた", "誕生日"]);
  });
  it("デビュー記念日の当日は何周年かを出す", () => {
    const v = computeView(make({ event: "debut", date: "2023-12-11" }), today);
    expect(v.caption).toEqual(["ひなた", "デビュー3周年"]);
  });
  it("ライブ：くり返さない日付が過ぎたら、その日からの日数", () => {
    const v = computeView(make({ event: "live", yearly: false, date: "2026-12-01" }), today);
    expect(v.mode).toBe("up");
    expect(v.days).toBe(10);
    expect(v.caption).toEqual(["ひなた", "ライブから"]);
    expect(v.dateText).toBe("2026.12.01 から");
  });
  it("ライブ当日は「本番」", () => {
    expect(computeView(make({ event: "live", yearly: false, date: "2026-12-11" }), today).big).toBe("本番");
  });
  it("推し始めた日：カウントアップ", () => {
    const v = computeView(make({ event: "oshi", dir: "up", yearly: false, date: "2025-12-11" }), parseYmd("2026-12-10")!);
    expect(v.mode).toBe("up");
    expect(v.days).toBe(364);
    expect(v.caption).toEqual(["ひなたを", "推して"]);
  });
  it("推し始めた日：毎年くり返すなら、その日に何周年", () => {
    const v = computeView(make({ event: "oshi", dir: "up", yearly: true, date: "2024-12-11" }), today);
    expect(v.mode).toBe("today");
    expect(v.caption).toEqual(["ひなた", "推して2周年"]);
  });
  it("カウントアップで未来の日付なら、その日まで数える", () => {
    const v = computeView(make({ event: "other", label: "初ライブ", dir: "up", yearly: false, date: "2026-12-20" }), today);
    expect(v.mode).toBe("down");
    expect(v.days).toBe(9);
    expect(v.caption).toEqual(["ひなた", "初ライブまで"]);
  });
  it("名前が空なら見出しは1行、ハッシュタグはアプリ名", () => {
    const v = computeView(make({ name: "" }), today);
    expect(v.caption).toEqual(["誕生日まで"]);
    expect(v.hashtag).toBe("#まちどおし");
  });
  it("ハッシュタグから空白や記号を取り除く", () => {
    expect(hashtagSafe("星街 すいせい☆")).toBe("星街すいせい");
    expect(hashtagSafe("A・B")).toBe("AB");
  });
});

describe("共有URL", () => {
  it("往復で同じ内容に戻る", () => {
    const c = make({ event: "other", label: "初ライブ", yearly: false, dir: "down", date: "2027-01-05" });
    c.design = { layout: "cal", theme: "beta", color: "#7a4cc2", font: "tegaki", deco: "heart" };
    const back = decodeCountdown(encodeCountdown(c));
    expect(back).toEqual(c);
  });
  it("URLから読み取る", () => {
    const c = make({});
    const url = new URL(buildShareUrl(c, "https://example.com"));
    expect(url.pathname).toBe("/c");
    expect(readSharedFromLocation(url.search)).toEqual(c);
  });
  it("壊れたデータは null", () => {
    expect(decodeCountdown("abc")).toBeNull();
    expect(decodeCountdown("!!!")).toBeNull();
    expect(decodeCountdown("")).toBeNull();
  });
  it("長すぎる名前や改行は整える", () => {
    const c = validateCountdown({ ...make({}), name: "あ\nい".padEnd(40, "う") })!;
    expect(c.name.length).toBe(20);
    expect(c.name.startsWith("あ い")).toBe(true);
  });
  it("存在しない日付やイベントは受け付けない", () => {
    expect(validateCountdown({ ...make({}), date: "2026-02-30" })).toBeNull();
    expect(validateCountdown({ ...make({}), event: "hack" })).toBeNull();
  });
});
