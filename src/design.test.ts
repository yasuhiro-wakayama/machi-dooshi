import { describe, expect, it } from "vitest";
import { DECOS, FONTS, LAYOUTS, OSHI_COLORS, THEMES, contrastRatio, ensureContrast, palette, randomDesign, validateDesign } from "./design";

describe("ensureContrast", () => {
  it("十分に差があればそのまま", () => {
    expect(ensureContrast("#1d2740", "#ffffff", 3)).toBe("#1d2740");
  });
  it("白地に黄色は、読める濃さまで暗くする", () => {
    const c = ensureContrast("#e8b80c", "#ffffff", 3);
    expect(c).not.toBe("#e8b80c");
    expect(contrastRatio(c, "#ffffff")).toBeGreaterThanOrEqual(3);
  });
  it("暗い背景に黒は明るくする", () => {
    expect(contrastRatio(ensureContrast("#3a3a3a", "#1d2740", 3), "#1d2740")).toBeGreaterThanOrEqual(3);
  });
});

describe("palette", () => {
  it("すべての配色×推し色で、推し色の文字が背景に対して読める", () => {
    for (const t of THEMES) {
      for (const o of OSHI_COLORS) {
        const p = palette({ layout: "big", theme: t.id, color: o.color, font: "mincho", deco: "none" });
        expect(contrastRatio(p.accent, p.bg), `${t.id} ${o.label}`).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(p.fg, p.bg), `${t.id} ${o.label}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe("validateDesign", () => {
  it("知らない値は初期値に置き換える", () => {
    const d = validateDesign({ layout: "<script>", theme: "beta", color: "red", font: "maru", deco: 1 });
    expect(d).toEqual({ layout: "big", theme: "beta", color: "#d9467f", font: "maru", deco: "none" });
  });
  it("大文字の色も受け付ける", () => {
    expect(validateDesign({ color: "#ABCDEF" }).color).toBe("#abcdef");
  });
});

describe("randomDesign", () => {
  it("推し色はそのままで、ほかは選択肢の中から選ぶ", () => {
    const d = randomDesign("#123456", () => 0.999);
    expect(d.color).toBe("#123456");
    expect(d.layout).toBe(LAYOUTS.at(-1)!.id);
    expect(d.theme).toBe(THEMES.at(-1)!.id);
    expect(d.font).toBe(FONTS.at(-1)!.id);
    expect(d.deco).toBe(DECOS.at(-1)!.id);
  });
});
