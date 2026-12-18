// 게임 그림(fishart.ts)을 그대로 불러 어종마다 보통 + 색 묶음 전부를 늘어놓는다
import { fishCanvas } from "../../games/fish/src/fishart";
import { COLOR_PALETTES, SPECIES } from "../../games/fish/src/fishes";

/** 칸 머리 이름 (fishart.ts 의 PALETTES 순서) */
const NAMES = ["노을", "얼음", "보라", "숲", "벚꽃", "깊은 바다", "흑요", "백금"];

const grid = document.querySelector<HTMLElement>(".variant-grid")!;
grid.style.gridTemplateColumns = `auto repeat(${COLOR_PALETTES + 1}, 1fr)`;

const cell = (text: string) => {
  const el = document.createElement("span");
  el.textContent = text;
  return el;
};
grid.append(cell(""), cell("보통"));
for (let v = 1; v <= COLOR_PALETTES; v++) grid.append(cell(NAMES[v - 1] ?? String(v)));
SPECIES.forEach((s, sp) => {
  grid.append(cell(s.name.ko));
  for (let v = 0; v <= COLOR_PALETTES; v++) grid.append(fishCanvas(sp, 96, 52, false, v));
});
