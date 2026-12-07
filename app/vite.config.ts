import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  // host: 같은 와이파이의 폰에서도 개발 화면 접속
  server: { host: true },
  // 배포용: 저장소 루트의 dist/ (wrangler.jsonc 의 assets)
  build: { outDir: "../dist", emptyOutDir: true },
});
