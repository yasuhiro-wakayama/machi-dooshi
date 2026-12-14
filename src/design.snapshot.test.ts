// 公開したデザインの見た目を記録しておくテスト。
// 共有リンクは名前（id）だけを持ち、見た目は開くたびにコードで描き直すので、ここが変わると過去のカードも変わる。
// 失敗したら：意図しない変更なら直す。新しい名前を足した・引退させたなど、意図した変更なら npx vitest -u で記録を更新する。
// （決まりは design.ts の先頭を参照）

import { describe, expect, it } from "vitest";
import { DECO_POINTS, FONT_DEFS, decoColors } from "./card";
import { CHECK_ALPHA, CHECK_STEP, DECOS, FONTS, LAYOUTS, OSHI_COLORS, THEMES, backgroundCss, palette } from "./design";
import { DECO_PATHS } from "./shapes";

/** 選択肢の推し色に、極端な色をいくつか足したもの */
const COLORS = [...OSHI_COLORS.map((o) => o.color), "#ffffff", "#000000", "#ff00ff", "#00ffcc", "#808080"];

describe("公開したデザインの見た目（変わったら過去のカードも変わる）", () => {
  it("選択肢の名前", () => {
    expect({
      layouts: LAYOUTS.map((o) => o.id),
      themes: THEMES.map((o) => o.id),
      fonts: FONTS.map((o) => o.id),
      decos: DECOS.map((o) => o.id),
    }).toMatchSnapshot();
  });

  for (const t of THEMES) {
    it(`配色：${t.id}（${t.label}）`, () => {
      const out: Record<string, unknown> = {};
      for (const color of COLORS) {
        const design = { layout: "center", theme: t.id, color, font: "maru", deco: "confetti" } as const;
        const p = palette(design);
        out[color] = { ...p, css: backgroundCss(p), confetti: decoColors(design, p) };
      }
      expect(out).toMatchSnapshot();
    });
  }

  it("書体", () => {
    expect(FONT_DEFS).toMatchSnapshot();
  });

  it("飾りの形と置き場所", () => {
    expect({ paths: DECO_PATHS, points: DECO_POINTS, check: { alpha: CHECK_ALPHA, step: CHECK_STEP } }).toMatchSnapshot();
  });
});
