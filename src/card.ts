// カードを canvas に描く。画面のプレビューも、保存するPNGも同じこの絵を使う。
// 写真やイラストは使わず、文字・推し色・図形だけで組み立てる（権利の問題を起こさないため）。

import type { View } from "./countdown";
import { CHECK_ALPHA, CHECK_STEP, SEIGAIHA_R, palette, rgba, seigaihaCircles, seigaihaStyle, type Design, type FontId, type NumFx, type Palette } from "./design";
import { DECO_PATHS } from "./shapes";

export const CARD_W = 1200;
export const CARD_H = 630;

const PAD_X = 72;
const CONTENT_W = CARD_W - PAD_X * 2;
const MID_Y = 322;

interface FontDef {
  family: string;
  heavy: number;
  light: number;
  /** 小さな字（日付・ハッシュタグなど）だけ別の書体にするとき。飾りの強い書体は小さいと読みにくい */
  small?: { family: string; weight: number };
}

export const FONT_DEFS: Record<FontId, FontDef> = {
  dela: { family: '"Dela Gothic One", sans-serif', heavy: 400, light: 400 },
  mochiy: { family: '"Mochiy Pop One", sans-serif', heavy: 400, light: 400 },
  hachi: { family: '"Hachi Maru Pop", cursive', heavy: 400, light: 400 },
  rampart: { family: '"Rampart One", sans-serif', heavy: 400, light: 400, small: { family: '"Zen Maru Gothic", sans-serif', weight: 900 } },
  yusei: { family: '"Yusei Magic", sans-serif', heavy: 400, light: 400 },
  dot: { family: '"DotGothic16", monospace', heavy: 400, light: 400 },
  maru: { family: '"Zen Maru Gothic", sans-serif', heavy: 900, light: 500 },
  mincho: { family: '"Zen Old Mincho", serif', heavy: 900, light: 700 },
};

const FOOTER_RIGHT = "てのひら工房";
const HEADER_LEFT = "まちどおし";

/** カードに出る字を全部集める（フォントの読み込み用） */
export function cardText(v: View): string {
  return [HEADER_LEFT, FOOTER_RIGHT, v.dateText, v.hashtag, v.pre, v.big, v.unit, ...v.caption, "0123456789"].join("");
}

/** 使う書体の、使う字の分だけを読み込む。遅いときは待ちすぎずに描く（あとで描き直す）。 */
export async function ensureFonts(design: Design, v: View, timeoutMs = 4000): Promise<void> {
  if (!("fonts" in document)) return;
  const f = FONT_DEFS[design.font];
  const text = cardText(v);
  const specs = [`${f.heavy} 64px ${f.family}`, `${f.light} 64px ${f.family}`];
  if (f.small) specs.push(`${f.small.weight} 64px ${f.small.family}`);
  const loads = specs.map((spec) => document.fonts.load(spec, text).catch(() => []));
  await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, timeoutMs))]);
}

type Ctx = CanvasRenderingContext2D;

interface Run {
  text: string;
  size: number;
  color: string;
  /** 数字の飾り（影・ふち・光） */
  fx?: NumFx;
  fxColor?: string;
}

function setFont(ctx: Ctx, f: FontDef, size: number, heavy = true) {
  ctx.font = !heavy && f.small ? `${f.small.weight} ${size}px ${f.small.family}` : `${heavy ? f.heavy : f.light} ${size}px ${f.family}`;
}

function textWidth(ctx: Ctx, f: FontDef, text: string, size: number, heavy = true): number {
  setFont(ctx, f, size, heavy);
  return ctx.measureText(text).width;
}

/** 字の大きさを、幅 maxW に収まるまで小さくする */
function fitSize(ctx: Ctx, f: FontDef, lines: string[], size: number, maxW: number, heavy = true): number {
  const w = Math.max(0, ...lines.map((l) => textWidth(ctx, f, l, size, heavy)));
  return w > maxW ? Math.floor((size * maxW) / w) : size;
}

const RUN_GAP = 0.04; // 字の大きさに対するすき間

function runsWidth(ctx: Ctx, f: FontDef, runs: Run[]): number {
  const shown = runs.filter((r) => r.text);
  return shown.reduce((sum, r, i) => sum + textWidth(ctx, f, r.text, r.size) + (i ? r.size * RUN_GAP + 8 : 0), 0);
}

/** いくつかの大きさの字を、ベースラインをそろえて横に並べる。幅に収まるよう全体を縮める。 */
function fitRuns(ctx: Ctx, f: FontDef, runs: Run[], maxW: number): Run[] {
  const w = runsWidth(ctx, f, runs);
  if (w <= maxW) return runs;
  const k = maxW / w;
  return runs.map((r) => ({ ...r, size: Math.floor(r.size * k) }));
}

function drawRuns(ctx: Ctx, f: FontDef, runs: Run[], x: number, baseline: number) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let cx = x;
  runs
    .filter((r) => r.text)
    .forEach((r, i) => {
      if (i) cx += r.size * RUN_GAP + 8;
      setFont(ctx, f, r.size);
      fancyText(ctx, r.text, cx, baseline, r.size, r.color, r.fx ?? "plain", r.fxColor ?? r.color);
      cx += ctx.measureText(r.text).width;
    });
}

/** 字を、影・ふち・光をつけて描く（font は設定ずみ） */
function fancyText(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, fx: NumFx, fxColor: string) {
  ctx.save();
  ctx.lineJoin = "round";
  if (fx === "shadow" || fx === "comic") {
    const d = Math.max(3, size * 0.045);
    ctx.fillStyle = fxColor;
    if (fx === "comic") {
      ctx.strokeStyle = fxColor;
      ctx.lineWidth = Math.max(4, size * 0.09);
      ctx.strokeText(text, x + d, y + d);
    }
    ctx.fillText(text, x + d, y + d);
  }
  if (fx === "sticker" || fx === "comic") {
    ctx.strokeStyle = fxColor;
    ctx.lineWidth = Math.max(4, size * (fx === "sticker" ? 0.12 : 0.09));
    if (fx === "sticker") {
      ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
      ctx.shadowBlur = size * 0.08;
      ctx.shadowOffsetY = size * 0.02;
    }
    ctx.strokeText(text, x, y);
    ctx.shadowColor = "transparent";
  }
  if (fx === "glow") {
    ctx.shadowColor = fxColor;
    ctx.shadowBlur = size * 0.2;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = size * 0.06;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function numberRuns(v: View, p: Palette, sizes: [number, number, number], numColor = p.accent, fg = p.fg, withFx = true): Run[] {
  const fx = withFx ? p.fx : "plain";
  // 白いふちだけは、小さな字にもつけるとまとまる
  const small = withFx && p.fx === "sticker" ? p.fx : "plain";
  return [
    { text: v.pre, size: sizes[0], color: fg, fx: small, fxColor: p.fxColor },
    { text: v.big, size: v.big.length >= 2 && !/^\d+$/.test(v.big) ? Math.round(sizes[1] * 0.62) : sizes[1], color: numColor, fx, fxColor: p.fxColor },
    { text: v.unit, size: sizes[2], color: fg, fx: small, fxColor: p.fxColor },
  ];
}

// ---- 飾り ----

/** 文字にかからない位置（余白）だけに置く。[x, y, 大きさ, 回転] */
export const DECO_POINTS: [number, number, number, number][] = [
  [60, 110, 30, 15], [150, 30, 22, -30], [400, 598, 20, 15], [330, 64, 26, 40], [22, 330, 24, -10],
  [36, 470, 30, 25], [560, 24, 18, -20], [700, 584, 22, 35], [1000, 14, 26, -35], [1110, 126, 34, 20],
  [1144, 300, 22, -15], [1150, 436, 30, 30], [1150, 590, 18, -25], [880, 588, 20, 15], [24, 214, 18, 45],
];

function drawDeco(ctx: Ctx, design: Design, p: Palette) {
  if (design.deco === "none") return;
  const path = new Path2D(DECO_PATHS[design.deco]);
  const colors = decoColors(design, p);
  ctx.save();
  ctx.globalAlpha = 0.9;
  DECO_POINTS.forEach(([x, y, s0, r], i) => {
    const s = s0 * 1.8;
    ctx.save();
    ctx.translate(x + s0 / 2, y + s0 / 2); // 位置は元の中心のまま、大きさだけ変える
    ctx.rotate((r * Math.PI) / 180);
    ctx.scale(s / 24, s / 24);
    ctx.translate(-12, -12);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill(path);
    ctx.restore();
  });
  ctx.restore();
}

/** 飾りの色。紙吹雪だけはにぎやかに */
export function decoColors(design: Design, p: Palette): string[] {
  return design.deco === "confetti" ? [p.deco[0], "#ff5a7a", "#ffd23f", "#3ec7ff", p.deco[1]] : p.deco;
}

function drawBackground(ctx: Ctx, p: Palette) {
  if (p.pattern === "grad" || p.pattern === "neon") {
    const g = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    g.addColorStop(0, p.bg);
    g.addColorStop(1, p.bg2);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = p.bg;
  }
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  if (p.pattern === "check") {
    ctx.fillStyle = rgba(p.raw, CHECK_ALPHA);
    for (let x = 0; x < CARD_W; x += CHECK_STEP * 2) ctx.fillRect(x, 0, CHECK_STEP, CARD_H);
    for (let y = 0; y < CARD_H; y += CHECK_STEP * 2) ctx.fillRect(0, y, CARD_W, CHECK_STEP);
  } else if (p.pattern === "comic") {
    // 網点：右上と左下にだけ、外側ほど大きく
    ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
    const step = 22;
    for (let y = 0; y <= CARD_H; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x <= CARD_W; x += step) {
        const k = Math.max(1 - Math.hypot(CARD_W - x, y) / 520, 1 - Math.hypot(x, CARD_H - y) / 520);
        if (k <= 0) continue;
        ctx.beginPath();
        ctx.arc(x, y, step * 0.42 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (p.pattern === "seigaiha") {
    const st = seigaihaStyle(p);
    ctx.lineWidth = st.width;
    ctx.strokeStyle = st.line;
    for (const [x, y] of seigaihaCircles(0, 0, CARD_W, CARD_H)) {
      ctx.beginPath();
      ctx.arc(x, y, SEIGAIHA_R, 0, Math.PI * 2);
      ctx.fillStyle = st.fill;
      ctx.fill();
      for (const k of st.rings) {
        ctx.beginPath();
        ctx.arc(x, y, SEIGAIHA_R * k, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (p.pattern === "neon") {
    ctx.strokeStyle = rgba(p.accent, 0.1);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= CARD_W; x += 48) ctx.moveTo(x, 0), ctx.lineTo(x, CARD_H);
    for (let y = 0; y <= CARD_H; y += 48) ctx.moveTo(0, y), ctx.lineTo(CARD_W, y);
    ctx.stroke();
  }
}

// ---- 型ごとの描き方 ----

function oneLine(caption: string[]): string {
  return caption.reduce((acc, l) => (acc ? (acc.endsWith("を") ? acc + l : `${acc} ${l}`) : l), "");
}

function drawBig(ctx: Ctx, f: FontDef, v: View, p: Palette) {
  const capSize = fitSize(ctx, f, v.caption, 56, 460);
  const capW = Math.max(...v.caption.map((l) => textWidth(ctx, f, l, capSize)));
  const runs = fitRuns(ctx, f, numberRuns(v, p, [64, 300, 96]), CONTENT_W - capW - 48);
  const baseline = 500;
  drawRuns(ctx, f, runs, CARD_W - PAD_X - runsWidth(ctx, f, runs), baseline);

  ctx.fillStyle = p.accent;
  ctx.fillRect(PAD_X, baseline - 6, 120, 6);
  setFont(ctx, f, capSize);
  ctx.fillStyle = p.fg;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const step = capSize * 1.3;
  v.caption
    .slice()
    .reverse()
    .forEach((line, i) => ctx.fillText(line, PAD_X, baseline - 30 - step * i));
}

function drawCenter(ctx: Ctx, f: FontDef, v: View, p: Palette) {
  const line = oneLine(v.caption);
  const capSize = fitSize(ctx, f, [line], 60, CONTENT_W);
  setFont(ctx, f, capSize);
  ctx.fillStyle = p.fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(line, CARD_W / 2, 205);

  const runs = fitRuns(ctx, f, numberRuns(v, p, [64, 290, 96]), CONTENT_W);
  drawRuns(ctx, f, runs, (CARD_W - runsWidth(ctx, f, runs)) / 2, 492);
}

const ROTATE_IN_VERTICAL = /[ー－〜～…―‐\-]/;

function drawVertical(ctx: Ctx, f: FontDef, lines: string[], right: number, top: number, size: number, color: string) {
  const colW = size * 1.45;
  const step = size * 1.08;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setFont(ctx, f, size);
  lines.forEach((line, col) => {
    const cx = right - colW * col - colW / 2;
    [...line].forEach((ch, i) => {
      const cy = top + step * (i + 0.5);
      if (ROTATE_IN_VERTICAL.test(ch)) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 2);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(ch, cx, cy);
      }
    });
  });
}

function drawCal(ctx: Ctx, f: FontDef, v: View, p: Palette) {
  const maxChars = Math.max(...v.caption.map((l) => [...l].length));
  const size = Math.min(56, Math.floor(390 / (maxChars * 1.08)));
  const capW = v.caption.length * size * 1.45;
  const BW = 420;
  const BH = 400;
  const gap = 88;
  const startX = (CARD_W - (capW + gap + BW)) / 2;
  const top = MID_Y - (maxChars * size * 1.08) / 2;
  drawVertical(ctx, f, v.caption, startX + capW, top, size, p.fg);

  const bx = startX + capW + gap;
  const by = MID_Y - BH / 2;
  ctx.fillStyle = "#ddd4c4";
  ctx.fillRect(bx, by + 6, BW, BH);
  ctx.fillStyle = "#fbf8f1";
  ctx.fillRect(bx, by, BW, BH);
  ctx.fillStyle = p.raw;
  ctx.fillRect(bx, by, BW, 52);
  ctx.fillStyle = "#f5efe3";
  for (const dx of [-100, 100]) {
    ctx.beginPath();
    ctx.arc(bx + BW / 2 + dx, by + 26, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  if (v.pre) {
    setFont(ctx, f, 36);
    ctx.fillStyle = "#6e6a63";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(v.pre, bx + BW / 2, by + 118);
  }
  const runs = fitRuns(ctx, f, numberRuns(v, p, [0, 220, 60], "#22201d", "#22201d", false).slice(1), BW - 40);
  drawRuns(ctx, f, runs, bx + (BW - runsWidth(ctx, f, runs)) / 2, by + (v.pre ? 352 : 320));
}

function drawHanko(ctx: Ctx, f: FontDef, v: View, p: Palette) {
  const D = 330;
  const preSize = 44;
  const capSize = fitSize(ctx, f, v.caption, 72, CONTENT_W - D - 64);
  const preW = v.pre ? textWidth(ctx, f, v.pre, preSize) : 0;
  const colW = Math.max(preW, ...v.caption.map((l) => textWidth(ctx, f, l, capSize)));
  const startX = (CARD_W - (D + 64 + colW)) / 2;

  // 判子
  const cx = startX + D / 2;
  ctx.save();
  ctx.translate(cx, MID_Y);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, D / 2 - 5, 0, Math.PI * 2);
  ctx.stroke();
  const runs = fitRuns(ctx, f, numberRuns(v, p, [0, 150, 48], p.accent, p.accent).slice(1), D - 80);
  const numSize = runs[0].size;
  drawRuns(ctx, f, runs, -runsWidth(ctx, f, runs) / 2, numSize * 0.36);
  ctx.restore();

  // 見出し
  const x = startX + D + 64;
  const preH = v.pre ? preSize * 1.5 : 0;
  const lineH = capSize * 1.25;
  const top = MID_Y - (preH + v.caption.length * lineH) / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  if (v.pre) {
    setFont(ctx, f, preSize);
    ctx.fillStyle = p.accent;
    ctx.fillText(v.pre, x, top + preSize * 1.1);
  }
  setFont(ctx, f, capSize);
  ctx.fillStyle = p.fg;
  v.caption.forEach((line, i) => ctx.fillText(line, x, top + preH + lineH * (i + 0.85)));
}

export function drawCard(ctx: Ctx, v: View, design: Design) {
  const p = palette(design);
  const f = FONT_DEFS[design.font];
  ctx.save();
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  drawBackground(ctx, p);
  drawDeco(ctx, design, p);

  // 上の段：アプリ名と日付
  ctx.textBaseline = "middle";
  setFont(ctx, f, 26, false);
  ctx.fillStyle = p.fg;
  ctx.textAlign = "left";
  ctx.fillText(HEADER_LEFT, PAD_X, 70);
  setFont(ctx, f, 24, false);
  ctx.fillStyle = p.sub;
  ctx.textAlign = "right";
  ctx.fillText(v.dateText, CARD_W - PAD_X, 70);

  // 下の段：ハッシュタグと工房名
  const tagSize = fitSize(ctx, f, [v.hashtag], 26, 760, false);
  setFont(ctx, f, tagSize, false);
  ctx.fillStyle = p.accent;
  ctx.textAlign = "left";
  ctx.fillText(v.hashtag, PAD_X, 574);
  setFont(ctx, f, 24, false);
  ctx.fillStyle = p.sub;
  ctx.textAlign = "right";
  ctx.fillText(FOOTER_RIGHT, CARD_W - PAD_X, 574);

  if (design.layout === "big") drawBig(ctx, f, v, p);
  else if (design.layout === "center") drawCenter(ctx, f, v, p);
  else if (design.layout === "cal") drawCal(ctx, f, v, p);
  else drawHanko(ctx, f, v, p);
  ctx.restore();
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
