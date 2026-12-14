// 飾りの形（24×24 の中に描くSVGのパス）。カードの canvas と、動くページの SVG の両方で使う。
// 絵やイラストは使わず、単純な図形だけにする。

import type { DecoId } from "./design";

const circle = (cx: number, cy: number, r: number) =>
  `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** 5枚の花びら（円を5つ重ねる） */
const flower = Array.from({ length: 5 }, (_, i) => {
  const a = (i * 72 - 90) * (Math.PI / 180);
  return circle(12 + Math.cos(a) * 5.4, 12 + Math.sin(a) * 5.4, 4.8);
}).join("");

export const DECO_PATHS: Record<Exclude<DecoId, "none">, string> = {
  kira: "M12 1c.7 5.5 4.5 9.3 10 10-5.5.7-9.3 4.5-10 10-.7-5.5-4.5-9.3-10-10 5.5-.7 9.3-4.5 10-10z",
  heart: "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.1-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z",
  star: "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z",
  confetti: "M3 9h18v6H3z",
  note: "M8 4.5 20 2v13.5a3.5 3.5 0 1 1-2-3.16V6.6l-8 1.6v9.3a3.5 3.5 0 1 1-2-3.16z",
  flower,
  dot: circle(12, 12, 8),
};
