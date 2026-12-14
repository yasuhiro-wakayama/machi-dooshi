// 共有URL（/c?d=...）を開いた人に見せる、動くカードのページ。
// カードの中身は共有URLから読み、見る人の端末の「今日」で数える。
// 動きはすべてCSSのアニメーション（view.css）。ここでは要素を組み立てるだけ。

import "./style.css";
import "./view.css";
import { FONT_DEFS, decoColors } from "./card";
import { computeView, encodeCountdown, readSharedFromLocation, viewSentence, type View } from "./countdown";
import { formatYmd, todayYmd } from "./dates";
import { backgroundCss, palette, type DecoId, type Design, type Palette } from "./design";
import { DECO_PATHS } from "./shapes";
import { download } from "./download";
import { buildIcs } from "./ics";
import { postText, xIntentUrl } from "./share";
import { saveItem } from "./storage";

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

interface Face {
  pre: string;
  big: string;
  unit: string;
}

/** 大きな字の、横幅（字の大きさを1としたとき）のおおよそ */
function faceWidth(f: Face, withPre: boolean): number {
  const word = !/^\d+$/.test(f.big);
  const w = word ? f.big.length * 1.0 : f.big.length * 0.6;
  return w + (withPre && f.pre ? f.pre.length * 0.24 + 0.1 : 0) + (f.unit ? 0.36 : 0);
}

/** 数字の並び（あと／13／日）。size は大きな字の font-size（CSSの値） */
function numRow(f: Face, size: string, withPre = true): HTMLElement {
  const row = h("div", "v-num-row");
  row.style.fontSize = size;
  if (withPre && f.pre) row.append(h("span", "v-pre", f.pre));
  const n = h("span", "v-num", f.big);
  if (!/^\d+$/.test(f.big) && f.big.length >= 2) n.classList.add("is-word");
  row.append(n);
  if (f.unit) row.append(h("span", "v-unit", f.unit));
  return row;
}

function captionBlock(lines: string[], cls: string): HTMLElement {
  const box = h("div", cls);
  for (const l of lines) box.append(h("span", "v-line", l));
  return box;
}

/** 日めくりの、めくられる前の1枚（前の日） */
function previousFace(v: View): Face | null {
  if (v.mode === "down") return { pre: "あと", big: String(v.days + 1), unit: "日" };
  if (v.mode === "today") return { pre: "あと", big: "1", unit: "日" };
  return v.days > 0 ? { pre: "", big: String(v.days - 1), unit: "日" } : null;
}

function oneLine(caption: string[]): string {
  return caption.reduce((acc, l) => (acc ? (acc.endsWith("を") ? acc + l : `${acc} ${l}`) : l), "");
}

function buildBig(v: View): HTMLElement {
  const box = h("div", "v-layout v-big");
  const cap = h("div", "v-cap-col");
  cap.append(captionBlock(v.caption, "v-caption rise"), h("div", "v-bar"));
  box.append(cap, numRow(v, `min(320px, calc(86vw / ${faceWidth(v, true).toFixed(2)}))`));
  return box;
}

function buildCenter(v: View): HTMLElement {
  const box = h("div", "v-layout v-center");
  box.append(h("p", "v-caption-one rise", oneLine(v.caption)), numRow(v, `min(300px, calc(86vw / ${faceWidth(v, true).toFixed(2)}))`));
  return box;
}

function sheet(f: Face, cls: string): HTMLElement {
  const s = h("div", `v-sheet ${cls}`);
  s.append(h("span", "v-sheet-pre", f.pre || " "), numRow(f, `min(calc(var(--calw) * 0.82 / ${faceWidth(f, false).toFixed(2)}), calc(var(--calw) * 0.5))`, false));
  return s;
}

function buildCal(v: View): HTMLElement {
  const box = h("div", "v-layout v-cal");
  box.append(captionBlock(v.caption, "v-vertical rise"));
  const cal = h("div", "v-calendar");
  const strip = h("div", "v-cal-strip");
  strip.append(h("i"), h("i"));
  const sheets = h("div", "v-cal-sheets");
  sheets.append(sheet(v, "v-sheet-back"));
  const prev = previousFace(v);
  if (prev) sheets.append(sheet(prev, "v-sheet-front"));
  cal.append(strip, sheets);
  box.append(cal);
  return box;
}

function buildHanko(v: View): HTMLElement {
  const box = h("div", "v-layout v-hanko");
  const ring = h("div", "v-ring");
  ring.append(numRow(v, `calc(var(--ring) * 0.62 / ${faceWidth(v, false).toFixed(2)})`, false));
  const text = h("div", "v-hanko-text rise");
  if (v.pre) text.append(h("p", "v-pre-line", v.pre));
  text.append(captionBlock(v.caption, "v-caption"));
  box.append(ring, text);
  return box;
}

// ---- 数字の並びを、枠に収める ----
// 字の幅は書体によって大きく違う（極太や立体は数字の幅が広い）。CSSの見積もりで大きさを決めたあと、
// 書体が届いてから実際の幅を測り、はみ出すときだけ縮める。

/** 並びの実際の幅。アニメーションの拡大・縮小に左右されないよう offsetWidth で測る */
function rowWidth(row: HTMLElement): number {
  const kids = [...row.children] as HTMLElement[];
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  return kids.reduce((sum, k) => {
    const cs = getComputedStyle(k);
    return sum + k.offsetWidth + (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0);
  }, gap * Math.max(0, kids.length - 1));
}

/** 並びが使ってよい幅 */
function roomFor(row: HTMLElement): number {
  const sheet = row.closest<HTMLElement>(".v-sheet");
  if (sheet) return sheet.clientWidth * 0.86;
  const ring = row.closest<HTMLElement>(".v-ring");
  if (ring) return ring.clientWidth * 0.78;
  // ふち・影の分だけ少し余らせる
  return $("#v-main").clientWidth * 0.96;
}

function fitRows() {
  for (const row of document.querySelectorAll<HTMLElement>(".v-num-row")) {
    row.dataset.size ??= row.style.fontSize;
    row.style.fontSize = row.dataset.size;
    const w = rowWidth(row);
    const room = roomFor(row);
    if (w > room) row.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(row).fontSize) * (room / w))}px`;
  }
}

// ---- 降ってくる飾り ----

/** 毎回同じ並びになる乱数（ページを開くたびに配置が変わってもよいが、確認しやすいよう固定） */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function particle(kind: Exclude<DecoId, "none">, color: string, rand: () => number, burst: boolean): HTMLElement {
  const p = h("span", `v-p is-${kind}${burst ? " is-burst" : ""}`);
  const size = burst ? 10 + rand() * 12 : kind === "dot" ? 10 + rand() * 26 : 12 + rand() * 22;
  const dur = burst ? 2.4 + rand() * 1.6 : 8 + rand() * 8;
  p.style.setProperty("--x", `${(rand() * 100).toFixed(1)}%`);
  p.style.setProperty("--y", `${(rand() * 100).toFixed(1)}%`);
  p.style.setProperty("--s", `${size.toFixed(0)}px`);
  p.style.setProperty("--d", `${dur.toFixed(1)}s`);
  p.style.setProperty("--delay", burst ? `${(rand() * 0.8).toFixed(2)}s` : `${(-rand() * dur).toFixed(1)}s`);
  p.style.setProperty("--r", `${((rand() - 0.5) * 720).toFixed(0)}deg`);
  p.style.setProperty("--sway", `${(10 + rand() * 30).toFixed(0)}px`);
  p.style.setProperty("--o", (burst ? 0.95 : 0.35 + rand() * 0.45).toFixed(2));
  const sway = h("span", "v-sway");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "v-shape");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", DECO_PATHS[kind]);
  path.setAttribute("fill", color);
  svg.append(path);
  sway.append(svg);
  p.append(sway);
  return p;
}

function buildParticles(design: Design, v: View, p: Palette) {
  const box = $("#particles");
  const rand = seeded(7);
  const deco = design.deco;
  if (deco !== "none") {
    const colors = decoColors(design, p);
    for (let i = 0; i < 30; i++) box.append(particle(deco, colors[i % colors.length], rand, false));
  }
  // 当日は、飾りの種類にかかわらず紙吹雪を一度降らせる
  if (v.mode === "today") {
    const colors = decoColors({ ...design, deco: "confetti" }, p);
    for (let i = 0; i < 60; i++) box.append(particle("confetti", colors[i % colors.length], rand, true));
  }
}

// ---- はじめ ----

function showError() {
  const main = $("#v-main");
  const box = h("div", "v-error");
  box.append(h("p", "", "このリンクは読み込めませんでした。リンクが途中で切れていないか確かめてください。"));
  const a = h("a", "btn primary", "カードをつくる");
  a.href = "/";
  box.append(a);
  main.append(box);
  $("#v-actions").classList.add("is-hidden");
}

function start() {
  // 作成画面の「動きを見る」から、枠の中に見本として開かれたとき
  if (new URLSearchParams(location.search).has("embed")) document.body.classList.add("is-embed");
  const c = readSharedFromLocation(location.search);
  if (!c) return showError();
  const v = computeView(c, todayYmd());
  const p = palette(c.design);
  const f = FONT_DEFS[c.design.font];

  const stage = $("#stage");
  const vars: Record<string, string> = {
    "--bg": p.bg, "--bgimg": backgroundCss(p), "--fg": p.fg, "--sub": p.sub, "--accent": p.accent, "--raw": p.raw, "--fx": p.fxColor,
    "--font": f.family, "--heavy": String(f.heavy), "--light": String(f.light),
    "--font-small": f.small?.family ?? f.family, "--small-weight": String(f.small?.weight ?? f.light),
  };
  for (const [k, val] of Object.entries(vars)) stage.style.setProperty(k, val);
  document.body.style.background = p.bg;
  stage.classList.add(`is-${v.mode}`, `fx-${p.fx}`);
  document.querySelector('meta[name="theme-color"]')?.remove();
  const meta = h("meta");
  meta.name = "theme-color";
  meta.content = p.bg;
  document.head.append(meta);

  $("#v-date").textContent = v.dateText;
  $("#v-tag").textContent = v.hashtag;
  const builders = { big: buildBig, center: buildCenter, cal: buildCal, hanko: buildHanko };
  const card = builders[c.design.layout](v);
  card.setAttribute("role", "img");
  card.setAttribute("aria-label", viewSentence(v));
  $("#v-main").append(card);
  buildParticles(c.design, v, p);

  // 書体が届いたら測り直す。画面の大きさが変わったときも
  fitRows();
  const text = [v.pre, v.big, v.unit, "0123456789日"].join("");
  Promise.all([f.heavy, f.light].map((w) => document.fonts.load(`${w} 100px ${f.family}`, text).catch(() => [])))
    .then(() => document.fonts.ready)
    .then(fitRows);
  // 幅が変わったときだけ（高さの変化で測り直すと、縮めた結果でまた呼ばれてしまう）
  let lastW = 0;
  new ResizeObserver(([e]) => {
    if (Math.abs(e.contentRect.width - lastW) < 1) return;
    lastW = e.contentRect.width;
    fitRows();
  }).observe($("#v-main"));
  document.title = `${viewSentence(v)}｜まちどおし`;

  // 自分でつくる：エディタに今の内容を渡す
  $<HTMLAnchorElement>("#v-remix").href = `/?d=${encodeCountdown(c)}`;

  const toastEl = $("#toast");
  let timer = 0;
  const toast = (msg: string) => {
    toastEl.textContent = msg;
    toastEl.classList.add("is-shown");
    clearTimeout(timer);
    timer = window.setTimeout(() => toastEl.classList.remove("is-shown"), 2600);
  };

  const actions: Record<string, () => void> = {
    "post-x": () => window.open(xIntentUrl(postText(c, v), location.href), "_blank", "noopener"),
    "add-calendar": () => {
      download(new Blob([buildIcs(c, location.href)], { type: "text/calendar;charset=utf-8" }), `machidooshi-${formatYmd(v.target)}.ics`);
      toast("カレンダー用のファイルを保存しました");
    },
    "save-list": () => {
      saveItem(c);
      toast("マイリストに保存しました");
    },
  };
  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    const fn = el && actions[el.dataset.action!];
    if (fn) fn();
  });
}

start();
