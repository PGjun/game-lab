// 배포용 dist/ 만들기: 각 게임의 dist → dist/<폴더>/ , 첫 화면 dist/index.html
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";

/** 배포할 게임 (games/<dir>) */
const GAMES = [{ dir: "rope", title: "한 줄 · ひとすじ" }];

rmSync("dist", { recursive: true, force: true });
for (const g of GAMES) {
  const from = `games/${g.dir}/dist`;
  if (!existsSync(from)) throw new Error(`${from} 없음: 먼저 게임을 빌드하세요`);
  cpSync(from, `dist/${g.dir}`, { recursive: true });
}

const links = GAMES.map((g) => `<a href="./${g.dir}/">${g.title}</a>`).join("\n    ");
writeFileSync(
  "dist/index.html",
  `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>game-lab</title>
    <style>
      body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;
             background: repeating-linear-gradient(45deg, #b4e08c 0 28px, #a7d97e 28px 56px); font-family: system-ui, sans-serif; }
      a { padding: 18px 32px; border-radius: 999px; background: #ffb27d; color: #fff; font-size: 22px; font-weight: bold;
          text-decoration: none; text-shadow: 0 2px 0 rgba(140, 70, 20, 0.35); box-shadow: 0 6px 0 #e0864c; }
    </style>
  </head>
  <body>
    ${links}
  </body>
</html>
`,
);
console.log("dist/ 준비됨:", GAMES.map((g) => g.dir).join(", "));
