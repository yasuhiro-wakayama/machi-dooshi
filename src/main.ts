import "./style.css";
import { CARD_H, CARD_W, FONT_DEFS, canvasToPng, drawCard, ensureFonts } from "./card";
import { DECO_PATHS } from "./shapes";
import {
  EVENTS, LIMITS, buildShareUrl, newYearDate, encodeCountdown, cleanText, computeView, eventDef, eventLabel, newCountdown, readSharedFromLocation, viewSentence,
  type Countdown, type Direction, type EventKind, type View,
} from "./countdown";
import { addDays, formatYmd, parseYmd, todayYmd } from "./dates";
import { DECOS, FONTS, LAYOUTS, OSHI_COLORS, PRESETS, THEMES, isHexColor, selectable, randomDesign, type DecoId, type Design, type FontId } from "./design";
import { download } from "./download";
import { buildIcs } from "./ics";
import { postText, xIntentUrl } from "./share";
import { deleteItem, loadDraft, loadList, saveDraft, saveItem } from "./storage";

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const els = {
  canvas: $<HTMLCanvasElement>("#card"),
  sharedNote: $("#shared-note"),
  seasonBtn: $("#season-btn"),
  name: $<HTMLInputElement>("#f-name"),
  events: $("#f-event"),
  labelWrap: $("#f-label-wrap"),
  label: $<HTMLInputElement>("#f-label"),
  date: $<HTMLInputElement>("#f-date"),
  dateError: $("#e-date"),
  dirs: $("#f-dir"),
  yearly: $<HTMLInputElement>("#f-yearly"),
  colors: $("#f-colors"),
  color: $<HTMLInputElement>("#f-color"),
  presets: $("#f-presets"),
  detail: $("#f-detail"),
  listDialog: $<HTMLDialogElement>("#list-dialog"),
  motionDialog: $<HTMLDialogElement>("#motion-dialog"),
  motionView: $("#motion-view"),
  motionDevice: $("#motion-device"),
  motionFrame: $<HTMLIFrameElement>("#motion-frame"),
  list: $<HTMLUListElement>("#list"),
  listEmpty: $("#list-empty"),
  toast: $("#toast"),
};

// ---- 状態 ----

const state: { c: Countdown; id?: string; fromShare: boolean } = (() => {
  const shared = readSharedFromLocation(location.search);
  if (shared) return { c: shared, fromShare: true };
  const draft = loadDraft();
  if (draft) return { c: draft.c, id: draft.id, fromShare: false };
  return { c: newCountdown(formatYmd(addDays(todayYmd(), 30))), fromShare: false };
})();

function currentView(): View {
  return computeView(state.c, todayYmd());
}

function shareUrl(): string {
  return buildShareUrl(state.c, location.origin);
}

// ---- フォームの部品をつくる ----

function radioChip(name: string, value: string, text: string): HTMLLabelElement {
  const label = document.createElement("label");
  label.className = "chip";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = name;
  input.value = value;
  const span = document.createElement("span");
  span.textContent = text;
  label.append(input, span);
  return label;
}

function chipGroup(container: HTMLElement, name: string, options: { id: string; label: string }[]) {
  for (const o of options) container.append(radioChip(name, o.id, o.label));
}

chipGroup(els.events, "event", EVENTS);
chipGroup(els.dirs, "dir", [
  { id: "down", label: "その日まで" },
  { id: "up", label: "その日から" },
]);

for (const o of OSHI_COLORS) {
  const label = document.createElement("label");
  label.className = "swatch";
  label.title = o.label;
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "color";
  input.value = o.color;
  input.setAttribute("aria-label", o.label);
  const dot = document.createElement("span");
  dot.style.background = o.color;
  label.append(input, dot);
  els.colors.append(label);
}

const DETAIL_GROUPS: { key: keyof Omit<Design, "color">; title: string; options: { id: string; label: string }[] }[] = [
  { key: "layout", title: "型", options: selectable(LAYOUTS) },
  { key: "theme", title: "配色", options: selectable(THEMES) },
  { key: "font", title: "書体", options: selectable(FONTS) },
  { key: "deco", title: "飾り", options: selectable(DECOS) },
];

for (const g of DETAIL_GROUPS) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  const title = document.createElement("span");
  title.className = "field-label";
  title.id = `l-${g.key}`;
  title.textContent = g.title;
  const chips = document.createElement("div");
  chips.className = "chips";
  chips.setAttribute("role", "radiogroup");
  chips.setAttribute("aria-labelledby", title.id);
  chipGroup(chips, g.key, g.options);
  // 書体は、その書体で見せる。飾りは、形も添える
  chips.querySelectorAll<HTMLSpanElement>(".chip span").forEach((span, i) => {
    const id = g.options[i].id;
    if (g.key === "font") span.style.fontFamily = FONT_DEFS[id as FontId].family;
    if (g.key === "deco" && id !== "none") {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", "chip-icon");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", DECO_PATHS[id as Exclude<DecoId, "none">]);
      svg.append(path);
      span.prepend(svg);
    }
  });
  wrap.append(title, chips);
  els.detail.append(wrap);
}

const presetCanvases: HTMLCanvasElement[] = [];
PRESETS.forEach((p, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "preset";
  btn.dataset.preset = String(i);
  const cv = document.createElement("canvas");
  cv.width = 360;
  cv.height = 189;
  cv.setAttribute("aria-hidden", "true");
  const name = document.createElement("span");
  name.textContent = p.name;
  btn.append(cv, name);
  els.presets.append(btn);
  presetCanvases.push(cv);
});

// ---- 状態 → フォーム ----

function setRadio(name: string, value: string) {
  for (const el of document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${name}"]`)) el.checked = el.value === value;
}

function syncForm() {
  const c = state.c;
  els.name.value = c.name;
  setRadio("event", c.event);
  els.label.value = c.label;
  els.labelWrap.classList.toggle("is-hidden", c.event !== "other");
  els.date.value = c.date;
  setRadio("dir", c.dir);
  els.yearly.checked = c.yearly;
  syncDesignForm();
}

function syncDesignForm() {
  const d = state.c.design;
  setRadio("color", d.color);
  els.color.value = d.color;
  for (const g of DETAIL_GROUPS) setRadio(g.key, d[g.key]);
  document.querySelectorAll<HTMLButtonElement>(".preset").forEach((btn) => {
    const p = PRESETS[Number(btn.dataset.preset)].design;
    const on = p.layout === d.layout && p.theme === d.theme && p.font === d.font && p.deco === d.deco;
    btn.setAttribute("aria-pressed", String(on));
  });
}

// ---- フォーム → 状態 ----

function checked(name: string): string | undefined {
  return document.querySelector<HTMLInputElement>(`input[type=radio][name="${name}"]:checked`)?.value;
}

function readForm(changed: EventTarget | null) {
  const c = { ...state.c, design: { ...state.c.design } };
  c.name = cleanText(els.name.value, LIMITS.nameMax);
  const ev = (checked("event") as EventKind) ?? c.event;
  if (ev !== c.event) {
    // イベントを変えたら、くり返し・数え方をそのイベントの普通の設定にする
    const def = eventDef(ev);
    // お正月は日付が決まっているので、次の1月1日を入れる
    if (ev === "newyear") els.date.value = newYearDate(todayYmd());
    c.yearly = def.yearly;
    c.dir = def.dir;
    els.yearly.checked = def.yearly;
    setRadio("dir", def.dir);
  } else {
    c.yearly = els.yearly.checked;
    c.dir = (checked("dir") as Direction) ?? c.dir;
  }
  c.event = ev;
  els.labelWrap.classList.toggle("is-hidden", ev !== "other");
  c.label = ev === "other" ? cleanText(els.label.value, LIMITS.labelMax) : "";

  const okDate = parseYmd(els.date.value);
  els.dateError.classList.toggle("is-hidden", !!okDate);
  els.date.setAttribute("aria-invalid", String(!okDate));
  if (okDate) c.date = els.date.value;

  if (changed === els.color && isHexColor(els.color.value)) {
    c.design.color = els.color.value.toLowerCase();
  } else {
    const col = checked("color");
    if (col) c.design.color = col;
  }
  for (const g of DETAIL_GROUPS) {
    const v = checked(g.key);
    if (v) (c.design as unknown as Record<string, string>)[g.key] = v;
  }
  update(c);
}

function update(c: Countdown) {
  state.c = c;
  if (state.fromShare) {
    // 共有URLの内容を自分で変えはじめたら、アドレスバーを元のページに戻す
    state.fromShare = false;
    history.replaceState(null, "", "/");
  }
  saveDraft({ c, id: state.id });
  syncDesignForm();
  render();
}

// ---- 描画 ----

let renderToken = 0;
let thumbTimer = 0;

function render() {
  const v = currentView();
  const ctx = els.canvas.getContext("2d")!;
  drawCard(ctx, v, state.c.design);
  els.canvas.setAttribute("aria-label", `カードの見本：${viewSentence(v)}`);
  const token = ++renderToken;
  // フォントが届いたら描き直す
  ensureFonts(state.c.design, v).then(() => {
    if (token === renderToken) drawCard(ctx, v, state.c.design);
  });
  clearTimeout(thumbTimer);
  thumbTimer = window.setTimeout(() => renderThumbs(v), 150);
}

async function renderThumbs(v: View) {
  const color = state.c.design.color;
  for (let i = 0; i < PRESETS.length; i++) {
    const design = { ...PRESETS[i].design, color };
    await ensureFonts(design, v, 1500);
    const ctx = presetCanvases[i].getContext("2d")!;
    ctx.save();
    ctx.scale(presetCanvases[i].width / CARD_W, presetCanvases[i].height / CARD_H);
    drawCard(ctx, v, design);
    ctx.restore();
  }
}

// ---- お知らせ ----

let toastTimer = 0;
function toast(msg: string) {
  els.toast.textContent = msg;
  els.toast.classList.add("is-shown");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove("is-shown"), 2600);
}

// ---- 操作 ----

/** 保存するファイルの名前。日本語のファイル名を扱えない環境があるので、英数字だけにする。 */
function fileBase(): string {
  return `machidooshi-${formatYmd(currentView().target)}`;
}

async function saveImage() {
  const v = currentView();
  await ensureFonts(state.c.design, v);
  drawCard(els.canvas.getContext("2d")!, v, state.c.design);
  const blob = await canvasToPng(els.canvas);
  const file = new File([blob], `${fileBase()}.png`, { type: "image/png" });
  // スマホでは共有シートから写真に保存・Xに添付できる
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: postText(state.c, v) });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  download(blob, file.name);
  toast("画像を保存しました");
}

function postX() {
  const url = xIntentUrl(postText(state.c, currentView()), shareUrl());
  window.open(url, "_blank", "noopener");
}

async function copyLink() {
  const url = shareUrl();
  try {
    await navigator.clipboard.writeText(url);
    toast("リンクをコピーしました");
  } catch {
    window.prompt("このリンクをコピーしてください", url);
  }
}

function addCalendar() {
  const ics = buildIcs(state.c, shareUrl());
  download(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `${fileBase()}.ics`);
  toast("カレンダー用のファイルを保存しました");
}

function saveToList() {
  state.id = saveItem(state.c, state.id);
  saveDraft({ c: state.c, id: state.id });
  toast("マイリストに保存しました");
}

function itemSummary(c: Countdown): { title: string; count: string; order: number } {
  const v = computeView(c, todayYmd());
  const title = [c.name, eventLabel(c)].filter(Boolean).join(" ");
  if (v.mode === "today") return { title, count: "今日！", order: -1 };
  if (v.mode === "down") return { title, count: `あと${v.days}日`, order: v.days };
  return { title, count: `${v.days}日目`, order: 100000 + v.days };
}

function openList() {
  renderList();
  els.listDialog.showModal();
}

function renderList() {
  const items = loadList()
    .map((s) => ({ s, sum: itemSummary(s.c) }))
    .sort((a, b) => a.sum.order - b.sum.order);
  els.list.replaceChildren();
  els.listEmpty.classList.toggle("is-hidden", items.length > 0);
  for (const { s, sum } of items) {
    const li = document.createElement("li");
    li.className = "list-item";
    const sw = document.createElement("span");
    sw.className = "list-color";
    sw.style.background = s.c.design.color;
    const open = document.createElement("button");
    open.type = "button";
    open.className = "list-open";
    const t = document.createElement("span");
    t.className = "list-title";
    t.textContent = sum.title;
    const n = document.createElement("span");
    n.className = "list-count";
    n.textContent = sum.count;
    open.append(t, n);
    open.addEventListener("click", () => {
      state.c = s.c;
      state.id = s.id;
      state.fromShare = false;
      els.sharedNote.classList.add("is-hidden");
      history.replaceState(null, "", "/");
      saveDraft({ c: s.c, id: s.id });
      syncForm();
      render();
      els.listDialog.close();
    });
    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn small ghost";
    del.textContent = "削除";
    del.setAttribute("aria-label", `${sum.title}を削除`);
    del.addEventListener("click", () => {
      if (!confirm(`「${sum.title}」をマイリストから削除しますか？`)) return;
      deleteItem(s.id);
      if (state.id === s.id) state.id = undefined;
      renderList();
    });
    li.append(sw, open, del);
    els.list.append(li);
  }
}

// ---- イベントの登録 ----

const form = $<HTMLFormElement>("#form");
form.addEventListener("input", (e) => readForm(e.target));
form.addEventListener("change", (e) => readForm(e.target));
form.addEventListener("submit", (e) => e.preventDefault());

els.presets.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".preset");
  if (!btn) return;
  const p = PRESETS[Number(btn.dataset.preset)];
  update({ ...state.c, design: { ...p.design, color: state.c.design.color } });
});

// ---- 動きを見る：共有リンクのページを、枠の中に縮めて見せる ----

const MOTION_SIZES = { phone: { w: 390, h: 760 }, pc: { w: 1280, h: 720 } } as const;
type MotionSize = keyof typeof MOTION_SIZES;

function motionSize(): MotionSize {
  return (document.querySelector<HTMLInputElement>('input[name="motion-size"]:checked')?.value as MotionSize) ?? "phone";
}

function fitMotion() {
  const { w, h } = MOTION_SIZES[motionSize()];
  const box = els.motionView.getBoundingClientRect();
  const scale = Math.min(1, box.width / w, box.height / h);
  els.motionDevice.style.width = `${Math.floor(w * scale)}px`;
  els.motionDevice.style.height = `${Math.floor(h * scale)}px`;
  Object.assign(els.motionFrame.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${scale})` });
}

function playMotion() {
  // 開発中は /c.html、公開後は /c が動くページ
  const page = import.meta.env.DEV ? "/c.html" : "/c";
  els.motionFrame.src = `${page}?d=${encodeCountdown(state.c)}&embed=1&t=${Date.now()}`;
}

function openMotion() {
  els.motionDialog.showModal();
  fitMotion();
  playMotion();
}

new ResizeObserver(() => els.motionDialog.open && fitMotion()).observe(els.motionView);
els.motionDialog.addEventListener("change", (e) => {
  if ((e.target as HTMLInputElement).name === "motion-size") {
    fitMotion();
    playMotion();
  }
});
els.motionDialog.addEventListener("close", () => (els.motionFrame.src = "about:blank"));

const actions: Record<string, () => void> = {
  "save-image": () => void saveImage(),
  "post-x": postX,
  "copy-link": () => void copyLink(),
  "add-calendar": addCalendar,
  "save-list": saveToList,
  "open-list": openList,
  "close-list": () => els.listDialog.close(),
  "open-motion": openMotion,
  "close-motion": () => els.motionDialog.close(),
  "replay-motion": playMotion,
  shuffle: () => update({ ...state.c, design: randomDesign(state.c.design.color) }),
  season: makeNewYearCard,
};

// ---- 季節のカード：12月〜元日は「お正月まで」をワンタップで ----

function isNewYearSeason(t = todayYmd()): boolean {
  return t.m === 12 || (t.m === 1 && t.d === 1);
}

function makeNewYearCard() {
  const preset = PRESETS.find((p) => p.design.theme === "shogatsu")!;
  update({
    ...state.c,
    name: "",
    event: "newyear",
    label: "",
    date: newYearDate(todayYmd()),
    yearly: true,
    dir: "down",
    design: { ...preset.design, color: state.c.design.color },
  });
  syncForm();
}

document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  const fn = el && actions[el.dataset.action!];
  if (fn) fn();
});

// 日付が変わったら数え直す
let lastDay = formatYmd(todayYmd());
function checkDay() {
  const now = formatYmd(todayYmd());
  if (now !== lastDay) {
    lastDay = now;
    render();
  }
}
setInterval(checkDay, 60_000);
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && checkDay());

// ---- はじめ ----

if (state.fromShare) els.sharedNote.classList.remove("is-hidden");
els.seasonBtn.classList.toggle("is-hidden", !isNewYearSeason());
syncForm();
render();

