import { resolve } from "node:path";
import { defineConfig } from "vite";

// 複数ページ構成。Workers の静的アセットでは /privacy.html が /privacy で表示される。
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        privacy: resolve(import.meta.dirname, "privacy.html"),
        about: resolve(import.meta.dirname, "about.html"),
      },
    },
  },
});
