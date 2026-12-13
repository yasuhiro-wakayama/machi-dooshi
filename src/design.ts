// カードのデザイン：型・配色・推し色・書体・飾りの組み合わせ。
// 推し色はどんな色でも選べるので、背景に対して読める濃さに自動で調整する。

export type LayoutId = "big" | "center" | "cal" | "hanko";
export type ThemeId = "ai" | "kinari" | "shiro" | "sumi" | "beta";
export type FontId = "mincho" | "kaku" | "maru" | "tegaki";
export type DecoId = "none" | "star" | "heart" | "confetti" | "dot";

export interface Design {
  layout: LayoutId;
  theme: ThemeId;
  /** 推し色（#rrggbb） */
  color: string;
  font: FontId;
  deco: DecoId;
}

interface Option<T> {
  id: T;
  label: string;
}

export const LAYOUTS: Option<LayoutId>[] = [
  { id: "big", label: "大数字" },
  { id: "center", label: "中央" },
  { id: "cal", label: "日めくり" },
  { id: "hanko", label: "判子" },
];

export const THEMES: Option<ThemeId>[] = [
  { id: "ai", label: "藍" },
  { id: "kinari", label: "生成り" },
  { id: "shiro", label: "白" },
  { id: "sumi", label: "墨" },
  { id: "beta", label: "推し色ベタ" },
];

export const FONTS: Option<FontId>[] = [
  { id: "mincho", label: "明朝" },
  { id: "kaku", label: "角ゴシック" },
  { id: "maru", label: "丸ゴシック" },
  { id: "tegaki", label: "手書き風" },
];

export const DECOS: Option<DecoId>[] = [
  { id: "none", label: "なし" },
  { id: "star", label: "星" },
  { id: "heart", label: "ハート" },
  { id: "confetti", label: "紙吹雪" },
  { id: "dot", label: "水玉" },
];

export const OSHI_COLORS: { color: string; label: string }[] = [
  { color: "#d9467f", label: "ピンク" },
  { color: "#cf3a3a", label: "赤" },
  { color: "#e0791f", label: "オレンジ" },
  { color: "#e8b80c", label: "黄" },
  { color: "#7cb82f", label: "黄緑" },
  { color: "#23885f", label: "緑" },
  { color: "#1f9fc9", label: "水色" },
  { color: "#2f62c0", label: "青" },
  { color: "#7a4cc2", label: "紫" },
  { color: "#3a3a3a", label: "黒" },
];

export const DEFAULT_DESIGN: Design = { layout: "big", theme: "ai", color: "#d9467f", font: "mincho", deco: "none" };

/** おすすめの組み合わせ。推し色は利用者が選んだものをそのまま使う。 */
export const PRESETS: { name: string; design: Omit<Design, "color"> }[] = [
  { name: "藍の大数字", design: { layout: "big", theme: "ai", font: "mincho", deco: "none" } },
  { name: "日めくり", design: { layout: "cal", theme: "kinari", font: "mincho", deco: "none" } },
  { name: "推し色ポップ", design: { layout: "center", theme: "beta", font: "maru", deco: "star" } },
  { name: "墨に判子", design: { layout: "hanko", theme: "sumi", font: "mincho", deco: "none" } },
  { name: "白とハート", design: { layout: "center", theme: "shiro", font: "maru", deco: "heart" } },
  { name: "手書きの日めくり", design: { layout: "cal", theme: "beta", font: "tegaki", deco: "dot" } },
  { name: "お祝い", design: { layout: "hanko", theme: "kinari", font: "mincho", deco: "confetti" } },
  { name: "すっきり", design: { layout: "big", theme: "shiro", font: "kaku", deco: "none" } },
];

const pick = <T>(list: Option<T>[], rand: () => number) => list[Math.floor(rand() * list.length)].id;

/** おまかせ：推し色以外をランダムに選ぶ */
export function randomDesign(color: string, rand: () => number = Math.random): Design {
  return { layout: pick(LAYOUTS, rand), theme: pick(THEMES, rand), font: pick(FONTS, rand), deco: pick(DECOS, rand), color };
}

const HEX_RE = /^#[0-9a-f]{6}$/;

export function isHexColor(s: unknown): s is string {
  return typeof s === "string" && HEX_RE.test(s);
}

const has = <T>(list: Option<T>[], v: unknown): v is T => list.some((o) => o.id === v);

/** 外から来たデザイン（共有URL・保存データ）を検証する。おかしな値は初期値に置き換える。 */
export function validateDesign(raw: unknown): Design {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const color = typeof r.color === "string" ? r.color.toLowerCase() : "";
  return {
    layout: has(LAYOUTS, r.layout) ? r.layout : DEFAULT_DESIGN.layout,
    theme: has(THEMES, r.theme) ? r.theme : DEFAULT_DESIGN.theme,
    color: isHexColor(color) ? color : DEFAULT_DESIGN.color,
    font: has(FONTS, r.font) ? r.font : DEFAULT_DESIGN.font,
    deco: has(DECOS, r.deco) ? r.deco : DEFAULT_DESIGN.deco,
  };
}

// ---- 色 ----

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * color を背景 bg に対して contrast 以上の差がつくまで、少しずつ暗く（明るい背景のとき）
 * または明るく（暗い背景のとき）する。色味はなるべく保つ。
 */
export function ensureContrast(color: string, bg: string, contrast: number): string {
  if (contrastRatio(color, bg) >= contrast) return color;
  const toward: Rgb = luminance(bg) > 0.5 ? [0, 0, 0] : [255, 255, 255];
  const from = hexToRgb(color);
  for (let t = 0.05; t <= 1; t += 0.05) {
    const mixed = rgbToHex(from.map((v, i) => v + (toward[i] - v) * t) as Rgb);
    if (contrastRatio(mixed, bg) >= contrast) return mixed;
  }
  return rgbToHex(toward);
}

export interface Palette {
  bg: string;
  /** 文字 */
  fg: string;
  /** 日付・工房名などの控えめな文字 */
  sub: string;
  /** 数字・ハッシュタグ・線（推し色を読める濃さにしたもの） */
  accent: string;
  /** 日めくりの綴じ部分など、飾りとして推し色をそのまま使う所 */
  raw: string;
}

/** 大きな文字（数字など）で読める差。小さな文字はテーマの fg / sub を使うので、こちらで足りる。 */
const ACCENT_CONTRAST = 3;

export function palette(design: Design): Palette {
  const c = design.color;
  switch (design.theme) {
    case "ai":
      return { bg: "#1d2740", fg: "#f5efe3", sub: "#c9c3b6", accent: ensureContrast(c, "#1d2740", ACCENT_CONTRAST), raw: c };
    case "kinari":
      return { bg: "#f5efe3", fg: "#22201d", sub: "#6e6a63", accent: ensureContrast(c, "#f5efe3", ACCENT_CONTRAST), raw: c };
    case "shiro":
      return { bg: "#ffffff", fg: "#22201d", sub: "#6e6a63", accent: ensureContrast(c, "#ffffff", ACCENT_CONTRAST), raw: c };
    case "sumi":
      return { bg: "#22201d", fg: "#fbf8f1", sub: "#b5afa5", accent: ensureContrast(c, "#22201d", ACCENT_CONTRAST), raw: c };
    case "beta": {
      // 背景が推し色。白い文字が読めるように、背景のほうを濃くする
      const bg = ensureContrast(c, "#ffffff", ACCENT_CONTRAST);
      return { bg, fg: "#ffffff", sub: "#ffffff", accent: "#ffffff", raw: c };
    }
  }
}
