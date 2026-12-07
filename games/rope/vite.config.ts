import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  // host: 같은 와이파이의 폰·다른 컴퓨터에서 접속 가능하게
  server: { host: true },
});
