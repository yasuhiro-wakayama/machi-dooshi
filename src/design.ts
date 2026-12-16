// カードのデザイン：型・配色・推し色・書体・飾りの組み合わせ。
// 推し色はどんな色でも選べるので、背景に対して読める濃さに自動で調整する。
//
// 【デザインを変えるときの決まり】
// 共有リンクには型・配色・書体・飾りの「名前（id）」だけが入り、見た目は開いたときにこのコードで描き直す。
// だから、公開した名前の見た目を変えると、過去のカードもすべて変わってしまう。
//   - 追加：新しい名前で足す。どこに足してもよい（並び順は共有リンクに関係しない）
//   - 変更：見た目を変えたいときは、新しい名前（例：grad2）で足し、古いほうに retired: true をつける
//   - 削除：しない。retired: true で選択肢から外すだけにして、描き方は残す
//   - 名前の付け替え：しない
// 見た目が変わると design.snapshot.test.ts と e2e/golden.cjs が失敗する。意図した変更（新しい名前の追加など）なら
// 記録を更新する（npx vitest -u ／ node e2e/golden.cjs --update）。

export type LayoutId = "big" | "center" | "cal" | "hanko";
export type ThemeId = "grad" | "yume" | "neon" | "comic" | "check" | "beta" | "shiro" | "ai" | "shogatsu";
export type FontId = "dela" | "mochiy" | "hachi" | "rampart" | "yusei" | "dot" | "maru" | "mincho";
export type DecoId = "none" | "kira" | "heart" | "star" | "confetti" | "note" | "flower" | "dot" | "sensu";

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
  /** 引退：作成画面の選択肢と「おまかせ」には出さないが、過去のカードのために描き方は残す */
  retired?: boolean;
}

/** 作成画面に出す選択肢（引退したものを除く） */
export const selectable = <T>(list: Option<T>[]): Option<T>[] => list.filter((o) => !o.retired);

export const LAYOUTS: Option<LayoutId>[] = [
  { id: "big", label: "大数字" },
  { id: "center", label: "中央" },
  { id: "cal", label: "日めくり" },
  { id: "hanko", label: "判子" },
];

export const THEMES: Option<ThemeId>[] = [
  { id: "grad", label: "グラデ" },
  { id: "yume", label: "ゆめかわ" },
  { id: "neon", label: "ネオン" },
  { id: "comic", label: "コミック" },
  { id: "check", label: "ギンガム" },
  { id: "beta", label: "推し色ベタ" },
  { id: "shiro", label: "白" },
  { id: "ai", label: "藍" },
  // 紅に金の青海波。推し色は日めくりの綴じなど、飾りの部分にだけ使う
  { id: "shogatsu", label: "お正月" },
];

export const FONTS: Option<FontId>[] = [
  { id: "dela", label: "極太" },
  { id: "mochiy", label: "ポップ" },
  { id: "hachi", label: "ゆるかわ" },
  { id: "rampart", label: "立体" },
  { id: "yusei", label: "マーカー" },
  { id: "dot", label: "ドット" },
  { id: "maru", label: "丸ゴシック" },
  { id: "mincho", label: "明朝" },
];

export const DECOS: Option<DecoId>[] = [
  { id: "none", label: "なし" },
  { id: "kira", label: "キラキラ" },
  { id: "heart", label: "ハート" },
  { id: "star", label: "星" },
  { id: "confetti", label: "紙吹雪" },
  { id: "note", label: "音符" },
  { id: "flower", label: "花" },
  { id: "dot", label: "水玉" },
  { id: "sensu", label: "扇" },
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

export const DEFAULT_DESIGN: Design = { layout: "center", theme: "grad", color: "#d9467f", font: "dela", deco: "kira" };

/** おすすめの組み合わせ。推し色は利用者が選んだものをそのまま使う。 */
export const PRESETS: { name: string; design: Omit<Design, "color"> }[] = [
  { name: "グラデ×キラキラ", design: { layout: "center", theme: "grad", font: "dela", deco: "kira" } },
  { name: "ゆめかわ", design: { layout: "center", theme: "yume", font: "hachi", deco: "heart" } },
  { name: "ネオン", design: { layout: "big", theme: "neon", font: "dela", deco: "star" } },
  { name: "コミック", design: { layout: "hanko", theme: "comic", font: "mochiy", deco: "confetti" } },
  { name: "ギンガムの日めくり", design: { layout: "cal", theme: "check", font: "mochiy", deco: "flower" } },
  { name: "推し色ベタ", design: { layout: "big", theme: "beta", font: "rampart", deco: "note" } },
  { name: "レトロゲーム", design: { layout: "center", theme: "ai", font: "dot", deco: "star" } },
  { name: "大人っぽく", design: { layout: "cal", theme: "shiro", font: "mincho", deco: "none" } },
  { name: "お正月", design: { layout: "cal", theme: "shogatsu", font: "mincho", deco: "sensu" } },
];

/**
 * 知らない値が来たときの行き先。初期設定（DEFAULT_DESIGN）とは分けておき、ここは変えない。
 * 初期設定を変えても、壊れたリンクや古いデータの見え方が変わらないようにするため。
 */
export const FALLBACK_DESIGN: Readonly<Design> = Object.freeze({ layout: "center", theme: "shiro", color: "#d9467f", font: "maru", deco: "none" });

/** 公開前の版の値（試作で作った共有URLやマイリストに残っているもの）を、近いものに読み替える */
const LEGACY: Record<string, string> = { kinari: "shiro", sumi: "ai", kaku: "maru", tegaki: "yusei" };

const pick = <T>(list: Option<T>[], rand: () => number) => {
  const shown = selectable(list);
  return shown[Math.floor(rand() * shown.length)].id;
};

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
  const r0 = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const r: Record<string, unknown> = { ...r0 };
  for (const k of ["theme", "font"]) if (typeof r[k] === "string" && LEGACY[r[k] as string]) r[k] = LEGACY[r[k] as string];
  const color = typeof r.color === "string" ? r.color.toLowerCase() : "";
  return {
    layout: has(LAYOUTS, r.layout) ? r.layout : FALLBACK_DESIGN.layout,
    theme: has(THEMES, r.theme) ? r.theme : FALLBACK_DESIGN.theme,
    color: isHexColor(color) ? color : FALLBACK_DESIGN.color,
    font: has(FONTS, r.font) ? r.font : FALLBACK_DESIGN.font,
    deco: has(DECOS, r.deco) ? r.deco : FALLBACK_DESIGN.deco,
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

export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t) as Rgb);
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 色相を deg 度まわす（明るさ・鮮やかさは保つ） */
export function hueShift(hex: string, deg: number): string {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return hex;
  const sat = d / (1 - Math.abs(2 * l - 1));
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (((hue * 60 + deg) % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex([(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255]);
}

function hueOf(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return -1;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h * 60) + 360) % 360;
}

/** 背景の描き方 */
export type Pattern = "solid" | "grad" | "check" | "comic" | "neon" | "seigaiha";
/** 数字の飾り方。shadow=ずらした影、sticker=白いふち、comic=黒いふちと影、glow=光る */
export type NumFx = "plain" | "shadow" | "sticker" | "comic" | "glow";

export interface Palette {
  /** 背景（代表の色。グラデーションなら始まりの色） */
  bg: string;
  /** グラデーションの終わりの色、柄のいちばん濃い所。無地なら bg と同じ */
  bg2: string;
  pattern: Pattern;
  /** 文字 */
  fg: string;
  /** 日付・工房名などの控えめな文字 */
  sub: string;
  /** 数字・ハッシュタグ・線（推し色を読める濃さにしたもの） */
  accent: string;
  /** 日めくりの綴じ部分など、飾りとして推し色をそのまま使う所 */
  raw: string;
  fx: NumFx;
  /** 数字の影・ふち・光の色 */
  fxColor: string;
  /** 飾りの色（順に使う） */
  deco: string[];
}

/** 大きな文字（数字など）で読める差。小さな文字はテーマの fg / sub を使うので、こちらで足りる。 */
const ACCENT_CONTRAST = 3;
const WHITE = "#ffffff";
const BLACK = "#000000";

/** 明るい推し色の上に置く、濃い字の色 */
const INK = "#1f1a2e";

/**
 * 推し色を背景にするときの、背景と字の色。
 * 白い字が読めればそのまま。黄色など明るい色は、背景を暗くせず（くすむので）濃い字にする。
 */
function onColor(c: string): { bg: string; ink: string } {
  if (contrastRatio(c, WHITE) >= ACCENT_CONTRAST) return { bg: c, ink: WHITE };
  if (contrastRatio(c, INK) >= 4.5) return { bg: c, ink: INK };
  return { bg: ensureContrast(c, WHITE, ACCENT_CONTRAST), ink: WHITE };
}

/** 2色の背景のどちらに対しても読めるようにする */
const readableOn = (c: string, a: string, b: string) => ensureContrast(ensureContrast(c, a, ACCENT_CONTRAST), b, ACCENT_CONTRAST);

export function palette(design: Design): Palette {
  const c = design.color;
  const solid = (bg: string, fg: string, sub: string, deco2: string, fx: NumFx = "plain"): Palette => {
    const accent = ensureContrast(c, bg, ACCENT_CONTRAST);
    return { bg, bg2: bg, pattern: "solid", fg, sub, accent, raw: c, fx, fxColor: accent, deco: [accent, deco2] };
  };
  switch (design.theme) {
    case "grad": {
      // 推し色から、色相を少しずらした色へ。両端とも同じ字の色で読めるようにそろえる
      const { bg, ink } = onColor(c);
      // 緑系は青緑へ、ほかは赤紫寄りへずらす（緑から黄土色に向かうとくすむため）
      const h = hueOf(c);
      const bg2 = ensureContrast(hueShift(bg, h >= 60 && h <= 170 ? 45 : -45), ink, ink === WHITE ? ACCENT_CONTRAST : 4.5);
      const light = ink !== WHITE;
      return {
        bg, bg2, pattern: "grad", fg: ink, sub: mix(ink, bg, 0.15), accent: ink, raw: c,
        fx: "shadow", fxColor: light ? WHITE : mix(bg, BLACK, 0.5), deco: light ? [WHITE, "#ff5a8a"] : [WHITE, "#ffe45c"],
      };
    }
    case "yume": {
      const bg = mix(c, WHITE, 0.84);
      const bg2 = mix(hueShift(c, -60), WHITE, 0.8);
      const accent = readableOn(c, bg, bg2);
      return { bg, bg2, pattern: "grad", fg: "#3a2c4d", sub: "#6f6082", accent, raw: c, fx: "sticker", fxColor: WHITE, deco: [c, hueShift(c, -60), WHITE] };
    }
    case "neon": {
      const bg = "#0d0b1e";
      const bg2 = "#1d1038";
      const accent = readableOn(mix(c, WHITE, 0.2), bg, bg2);
      return { bg, bg2, pattern: "neon", fg: WHITE, sub: "#b8b2d8", accent, raw: c, fx: "glow", fxColor: accent, deco: [accent, hueShift(accent, 150)] };
    }
    case "comic": {
      // 黄色系の推し色のときは、背景を水色にして埋もれないようにする
      const h = hueOf(c);
      const bg = h >= 35 && h <= 75 ? "#d6f1ff" : "#fff1a8";
      const accent = ensureContrast(c, bg, ACCENT_CONTRAST);
      return { bg, bg2: bg, pattern: "comic", fg: "#16161a", sub: "#3d3d45", accent, raw: c, fx: "comic", fxColor: "#16161a", deco: [accent, "#16161a"] };
    }
    case "check": {
      // ギンガム：薄い推し色の線が重なる所（bg2）がいちばん濃い
      const bg = mix(c, WHITE, 0.9);
      const bg2 = mix(bg, c, 1 - (1 - CHECK_ALPHA) ** 2);
      const accent = readableOn(c, bg, bg2);
      return { bg, bg2, pattern: "check", fg: "#2b2230", sub: "#5c5263", accent, raw: c, fx: "sticker", fxColor: WHITE, deco: [accent, WHITE, hueShift(c, -60)] };
    }
    case "beta": {
      // 背景が推し色
      const { bg, ink } = onColor(c);
      const light = ink !== WHITE;
      return {
        bg, bg2: bg, pattern: "solid", fg: ink, sub: ink, accent: ink, raw: c,
        fx: "shadow", fxColor: light ? WHITE : mix(bg, BLACK, 0.5), deco: light ? [WHITE, INK] : [WHITE, mix(bg, WHITE, 0.5)],
      };
    }
    case "shiro":
      return solid(WHITE, "#22201d", "#6e6a63", mix(c, WHITE, 0.55));
    case "ai":
      return solid("#1d2740", "#f5efe3", "#c9c3b6", "#f5efe3");
    case "shogatsu": {
      const bg = "#c3162f";
      const gold = "#f7cf63";
      return {
        bg, bg2: bg, pattern: "seigaiha", fg: "#fffaf0", sub: "#f8dcae", accent: gold, raw: c,
        fx: "shadow", fxColor: mix(bg, BLACK, 0.5), deco: [gold, WHITE],
      };
    }
  }
}

/** 青海波の波ひとつの半径（カードの上で） */
export const SEIGAIHA_R = 36;
/** 青海波の線の濃さ */
const SEIGAIHA_ALPHA = 0.26;
/** 波の中の線（半径に対する割合） */
const SEIGAIHA_RINGS = [0.9, 0.64, 0.38, 0.12];

/**
 * 青海波：幅 w・高さ h を埋める波（円）の中心を、上の段から描く順に返す。
 * 段の間は半径の半分、1段おきに半径ぶん横にずらす。下の段が上の段の下半分を隠して、波の形になる。
 * x0・y0 は描き始め（左上）。カード（canvas）と動くページ（SVGの柄）で同じ並びにするための共通の決まり。
 */
export function seigaihaCircles(x0: number, y0: number, w: number, h: number, r = SEIGAIHA_R): [number, number][] {
  const out: [number, number][] = [];
  for (let k = Math.floor((y0 - r) / (r / 2)); k * (r / 2) <= y0 + h + r; k++) {
    const y = k * (r / 2);
    const off = ((k % 2) + 2) % 2 ? r : 0;
    for (let j = Math.floor((x0 - r - off) / (2 * r)); off + j * 2 * r <= x0 + w + r; j++) out.push([off + j * 2 * r, y]);
  }
  return out;
}

/** 青海波の波ひとつ：地の色でぬって、金の線を重ねる */
export function seigaihaStyle(p: Palette) {
  return { fill: p.bg, line: rgba(p.accent, SEIGAIHA_ALPHA), rings: SEIGAIHA_RINGS, width: 2.5 };
}

/** 動くページ用：青海波を、くり返し貼る SVG（幅は半径の2倍、高さは半径） */
function seigaihaTile(p: Palette): string {
  const r = SEIGAIHA_R;
  const st = seigaihaStyle(p);
  const parts = seigaihaCircles(0, 0, 2 * r, r).map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${st.fill}"/>` +
    st.rings.map((k) => `<circle cx="${x}" cy="${y}" r="${(r * k).toFixed(2)}" fill="none" stroke="${st.line}" stroke-width="${st.width}"/>`).join(""),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * r}" height="${r}">${parts.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${2 * r}px ${r}px`;
}

/** ギンガムの線の濃さ */
export const CHECK_ALPHA = 0.16;
/** ギンガムの線の幅（カードの上で。線と線の間も同じ幅） */
export const CHECK_STEP = 56;

/** 動くページ用：背景をCSSで書く */
export function backgroundCss(p: Palette): string {
  switch (p.pattern) {
    case "solid":
      return p.bg;
    case "grad":
      return `linear-gradient(135deg, ${p.bg}, ${p.bg2})`;
    case "check": {
      const line = rgba(p.raw, CHECK_ALPHA);
      const s = CHECK_STEP;
      return `repeating-linear-gradient(90deg, ${line} 0 ${s}px, transparent ${s}px ${s * 2}px), repeating-linear-gradient(0deg, ${line} 0 ${s}px, transparent ${s}px ${s * 2}px), ${p.bg}`;
    }
    case "comic":
      return `radial-gradient(circle, rgba(0, 0, 0, 0.1) 26%, transparent 28%) 0 0 / 18px 18px, ${p.bg}`;
    case "neon": {
      const line = rgba(p.accent, 0.1);
      return `linear-gradient(${line} 1px, transparent 1px) 0 0 / 48px 48px, linear-gradient(90deg, ${line} 1px, transparent 1px) 0 0 / 48px 48px, linear-gradient(160deg, ${p.bg}, ${p.bg2})`;
    }
    case "seigaiha":
      return `${seigaihaTile(p)}, ${p.bg}`;
  }
}
