import { describe, expect, it } from "vitest";
import { parseYmd } from "./dates";
import { computeView, newCountdown, type Countdown } from "./countdown";
import { postText } from "./share";

const today = parseYmd("2026-12-11")!;
const text = (p: Partial<Countdown>) => {
  const c = { ...newCountdown("2001-12-24"), name: "ひなた", ...p };
  return postText(c, computeView(c, today));
};

describe("postText", () => {
  it("カウントダウン", () => {
    expect(text({})).toBe("ひなたの誕生日まで、あと13日！\n#ひなた生誕祭2026 #まちどおし");
  });
  it("当日", () => {
    expect(text({ date: "2001-12-11" })).toBe("今日はひなたの誕生日！\n#ひなた生誕祭2026 #まちどおし");
  });
  it("推し始めた日（名前なし）でハッシュタグが重ならない", () => {
    expect(text({ name: "", event: "oshi", dir: "up", yearly: false, date: "2026-12-01" })).toBe("推して10日！\n#まちどおし");
  });
});
