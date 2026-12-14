import { describe, expect, it } from "vitest";
import { DECOS, FALLBACK_DESIGN, FONTS, LAYOUTS, OSHI_COLORS, THEMES, backgroundCss, contrastRatio, ensureContrast, hueShift, palette, randomDesign, selectable, validateDesign } from "./design";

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
        // グラデーションの両端・柄のいちばん濃い所のどちらでも読める
        for (const bg of [p.bg, p.bg2]) {
          expect(contrastRatio(p.accent, bg), `${t.id} ${o.label}`).toBeGreaterThanOrEqual(3);
          expect(contrastRatio(p.fg, bg), `${t.id} ${o.label}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});

describe("hueShift", () => {
  it("赤を120度まわすと緑", () => {
    expect(hueShift("#ff0000", 120)).toBe("#00ff00");
  });
  it("灰色はそのまま", () => {
    expect(hueShift("#3a3a3a", 45)).toBe("#3a3a3a");
  });
});

describe("backgroundCss", () => {
  it("グラデーションと柄はCSSにする", () => {
    const d = { layout: "big", color: "#d9467f", font: "dela", deco: "none" } as const;
    expect(backgroundCss(palette({ ...d, theme: "grad" }))).toMatch(/^linear-gradient\(135deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/);
    expect(backgroundCss(palette({ ...d, theme: "check" }))).toContain("repeating-linear-gradient");
    expect(backgroundCss(palette({ ...d, theme: "shiro" }))).toBe("#ffffff");
  });
});

describe("validateDesign", () => {
  it("前の版の配色・書体は、近いものに読み替える", () => {
    const d = validateDesign({ layout: "cal", theme: "kinari", color: "#d9467f", font: "tegaki", deco: "heart" });
    expect(d).toEqual({ layout: "cal", theme: "shiro", color: "#d9467f", font: "yusei", deco: "heart" });
    expect(validateDesign({ theme: "sumi", font: "kaku" })).toMatchObject({ theme: "ai", font: "maru" });
  });
  it("知らない値は初期値に置き換える", () => {
    const d = validateDesign({ layout: "<script>", theme: "beta", color: "red", font: "maru", deco: 1 });
    expect(d).toEqual({ ...FALLBACK_DESIGN, theme: "beta", font: "maru" });
  });
  it("知らない値の行き先は、初期設定とは別に決まっている", () => {
    expect(validateDesign({})).toEqual(FALLBACK_DESIGN);
    expect(FALLBACK_DESIGN).toEqual({ layout: "center", theme: "shiro", color: "#d9467f", font: "maru", deco: "none" });
  });
  it("大文字の色も受け付ける", () => {
    expect(validateDesign({ color: "#ABCDEF" }).color).toBe("#abcdef");
  });
});

describe("selectable", () => {
  it("引退したものは選択肢に出さない", () => {
    const list = [{ id: "a", label: "A" }, { id: "b", label: "B", retired: true }];
    expect(selectable(list).map((o) => o.id)).toEqual(["a"]);
  });
  it("引退していても、共有リンクの値としては受け付ける", () => {
    // validateDesign は選択肢の全体（引退したものを含む）で確かめる
    for (const t of THEMES) expect(validateDesign({ theme: t.id }).theme).toBe(t.id);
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
