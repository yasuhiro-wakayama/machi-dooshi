// ブラウザ内（localStorage）への保存：マイリストと、編集中のカウントダウン。
// サーバには何も送らない。

import { sameCountdown, validateCountdown, type Countdown } from "./countdown";

const KEY = {
  list: "machi.list.v1",
  draft: "machi.draft.v1",
};

export interface SavedItem {
  id: string;
  c: Countdown;
  savedAt: number;
}

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 容量オーバーやプライベートモードでは保存できないが、使用は続けられる
  }
}

function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function loadList(): SavedItem[] {
  const raw = read(KEY.list);
  if (!Array.isArray(raw)) return [];
  const out: SavedItem[] = [];
  for (const item of raw) {
    const r = item as Partial<SavedItem>;
    const c = validateCountdown(r?.c);
    if (c && typeof r.id === "string") out.push({ id: r.id, c, savedAt: Number(r.savedAt) || 0 });
  }
  return out;
}

/** 保存して id を返す。id を渡せば上書き。同じ内容がすでにあればその id を返す。 */
export function saveItem(c: Countdown, id?: string): string {
  const list = loadList();
  if (id) {
    const i = list.findIndex((s) => s.id === id);
    if (i >= 0) {
      list[i] = { id, c, savedAt: Date.now() };
      write(KEY.list, list);
      return id;
    }
  }
  const dup = list.find((s) => sameCountdown(s.c, c));
  if (dup) return dup.id;
  const item = { id: newId(), c, savedAt: Date.now() };
  write(KEY.list, [item, ...list]);
  return item.id;
}

export function deleteItem(id: string) {
  write(KEY.list, loadList().filter((s) => s.id !== id));
}

export interface Draft {
  c: Countdown;
  id?: string;
}

export function loadDraft(): Draft | null {
  const raw = read(KEY.draft) as Partial<Draft> | null;
  const c = validateCountdown(raw?.c);
  if (!c) return null;
  return { c, id: typeof raw?.id === "string" ? raw.id : undefined };
}

export function saveDraft(d: Draft) {
  write(KEY.draft, d);
}
