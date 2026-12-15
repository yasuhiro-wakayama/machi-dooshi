import { resolve } from "node:path";
import { defineConfig } from "vite";

// 複数ページ構成。Workers の静的アセットでは /privacy.html が /privacy で表示される。
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        // 共有URL（/c?d=...）で開く、見る人向けの動くカードのページ
        view: resolve(import.meta.dirname, "c.html"),
        privacy: resolve(import.meta.dirname, "privacy.html"),
        about: resolve(import.meta.dirname, "about.html"),
        // 共有リンクのプレビュー画像を描くページ（worker/index.ts が裏で開く）
        og: resolve(import.meta.dirname, "og.html"),
      },
    },
  },
});
