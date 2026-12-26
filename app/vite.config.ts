import { createHash } from "node:crypto";
import { defineConfig, type Plugin } from "vite";

/**
 * 버전 표시: 나가는 파일들로 정한 이름표를 index.html 의 <meta name="version"> 과 version.json 에 같이 적는다.
 * 켜 둔 게임이 version.json 을 보고 새 버전이 나왔는지 안다 (src/update.ts). 화면 파일이 그대로면 이름표도 그대로다
 */
const version = (): Plugin => ({
  name: "version",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const page = bundle["index.html"];
    if (page?.type !== "asset") return this.error("index.html 이 없어 버전을 못 적는다");
    const html = String(page.source);
    // 파일 이름에 내용 해시가 들어 있으니 이름만 모아도 내용이 바뀐 것을 안다
    const v = createHash("sha256").update([html, ...Object.keys(bundle).sort()].join("\n")).digest("hex").slice(0, 16);
    page.source = html.replace("<head>", `<head>\n    <meta name="version" content="${v}" />`);
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v }) });
  },
});

export default defineConfig({
  base: "./",
  // host: 같은 와이파이의 폰에서도 개발 화면 접속
  server: { host: true },
  plugins: [version()],
  // 배포용: 저장소 루트의 dist/ (wrangler.jsonc 의 assets)
  build: { outDir: "../dist", emptyOutDir: true },
});
