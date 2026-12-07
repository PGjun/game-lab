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
             background: radial-gradient(circle at 50% 30%, #2a2168, #0c0a24); font-family: system-ui, sans-serif; }
      a { padding: 18px 32px; border-radius: 16px; background: #ff8fc7; color: #2b1037; font-size: 22px; font-weight: bold;
          text-decoration: none; box-shadow: 0 6px 0 #c4588f; }
    </style>
  </head>
  <body>
    ${links}
  </body>
</html>
`,
);
console.log("dist/ 준비됨:", GAMES.map((g) => g.dir).join(", "));
