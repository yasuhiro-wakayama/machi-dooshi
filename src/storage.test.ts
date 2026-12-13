import { beforeEach, describe, expect, it } from "vitest";
import { newCountdown } from "./countdown";
import { deleteItem, loadDraft, loadList, saveDraft, saveItem } from "./storage";

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

beforeEach(() => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
});

describe("マイリスト", () => {
  it("保存・上書き・重複・削除", () => {
    const a = { ...newCountdown("2001-12-24"), name: "ひなた" };
    const id = saveItem(a);
    expect(saveItem({ ...a })).toBe(id);
    expect(loadList()).toHaveLength(1);
    saveItem({ ...a, name: "ひなた2" }, id);
    expect(loadList()[0].c.name).toBe("ひなた2");
    saveItem({ ...a, name: "べつ" });
    expect(loadList()).toHaveLength(2);
    deleteItem(id);
    expect(loadList().map((s) => s.c.name)).toEqual(["べつ"]);
  });
  it("壊れたデータは読み飛ばす", () => {
    localStorage.setItem("machi.list.v1", JSON.stringify([{ id: "x", c: { v: 99 } }, "?"]));
    expect(loadList()).toEqual([]);
    localStorage.setItem("machi.list.v1", "{");
    expect(loadList()).toEqual([]);
  });
});

describe("編集中のデータ", () => {
  it("保存して読み戻す", () => {
    const c = { ...newCountdown("2001-12-24"), name: "ひなた" };
    saveDraft({ c, id: "abc" });
    expect(loadDraft()).toEqual({ c, id: "abc" });
  });
});
