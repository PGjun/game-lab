import { drawBaked } from "./bake";
import { THEMES, type Prize } from "./gacha";
import { box, type Ctx, oval, TAU } from "./paint";
import { GRADES } from "./prizeart";

/** 뽑기 기계와 찌 모양 캡슐 (창 장면 gachascene.ts 와 광장 기계가 같은 그림). 어항 속에 캡슐이 남은 수만큼 떠 있다 */
/** 어항 가운데 (기계 발밑 기준) · 반지름 */
const BOWL = { y: -160, r: 66 };
/** 캡슐이 나오는 구멍 · 떨어지는 자리 */
export const HOLE = { x: 24, y: -52 };
export const TRAY = { x: 38, y: -9 };
/** 캡슐 떠 있는 자리 (어항 가운데 기준, 상품 번호 순서) */
const FLOATS = [[-41, 15], [-14, 15], [27, -8], [0, 38], [14, 15], [-27, -8], [27, 38], [-27, 38], [0, -8], [41, 15]];

/** 찌 모양 캡슐: 위는 등급 색, 아래는 흰색. open 0~1 이면 위아래로 벌어진다 */
export function capsule(c: Ctx, x: number, y: number, r: number, grade: number, angle: number, open = 0) {
  const { main, dark } = GRADES[grade];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const top of [false, true]) {
    c.save();
    c.translate(0, (top ? -1 : 1) * open * r * 2.4);
    c.rotate((top ? -1 : 1) * open * 0.5);
    if (top) box(c, -r * 0.17, -r * 1.3, r * 0.34, r * 0.5, r * 0.12, dark);
    c.fillStyle = top ? main : "#fffaf0";
    c.beginPath();
    c.arc(0, 0, r, top ? Math.PI : 0, top ? TAU : Math.PI);
    c.fill();
    if (top) box(c, -r, -r * 0.16, r * 2, r * 0.2, r * 0.06, dark);
    if (top) oval(c, -r * 0.42, -r * 0.52, r * 0.24, r * 0.14, "rgba(255,255,255,0.8)");
    c.restore();
  }
  c.restore();
}

/** 어항 기계 (0, 0 = 발밑). left: 남은 상품 번호, swirl: 물이 돈 각도, turn: 손잡이 각도 */
export function machine(c: Ctx, t: number, prizes: readonly Prize[], left: readonly number[], swirl: number, turn: number) {
  oval(c, 0, 0, 76, 10, "rgba(120,80,40,0.22)");
  // 몸통 · 앞판
  box(c, -60, -98, 120, 96, 18, "#e0864c");
  box(c, -60, -98, 120, 88, 18, "#ffb27d");
  box(c, -47, -86, 94, 66, 14, "#fff8e6");
  // 나오는 구멍
  oval(c, HOLE.x, HOLE.y, 18, 18, "#e6d3ab");
  oval(c, HOLE.x, HOLE.y, 14.5, 14.5, "#7a5238");
  // 손잡이
  c.save();
  c.translate(-22, -53);
  oval(c, 0, 0, 17, 17, "#e6d3ab");
  c.rotate(turn);
  box(c, -15, -4.5, 30, 9, 4.5, "#e85d6a");
  oval(c, 0, 0, 5, 5, "#fffaf0");
  c.restore();

  // 어항: 유리 · 물 · 캡슐 · 비친 빛
  c.save();
  c.translate(0, BOWL.y);
  oval(c, 0, 0, BOWL.r, BOWL.r, "#eefafd");
  c.save();
  c.beginPath();
  c.arc(0, 0, BOWL.r - 3, 0, TAU);
  c.clip();
  c.fillStyle = "#a5def0";
  c.beginPath();
  c.moveTo(-BOWL.r, -4);
  for (let x = -BOWL.r; x < BOWL.r; x += 22) c.quadraticCurveTo(x + 11, -10 + Math.sin(t * 2 + x) * 3, x + 22, -4);
  c.lineTo(BOWL.r, BOWL.r);
  c.lineTo(-BOWL.r, BOWL.r);
  c.fill();
  c.restore();
  const cos = Math.cos(swirl);
  const sin = Math.sin(swirl);
  for (const i of left) {
    const [fx, fy] = FLOATS[i];
    // 소용돌이 가운데는 물속 (0, 14)
    const x = fx * cos - (fy - 14) * sin;
    const y = fx * sin + (fy - 14) * cos + 14 + Math.sin(t * 2.1 + i * 1.7) * 2;
    capsule(c, x, y, 12.5, prizes[i].grade, Math.sin(t * 1.3 + i * 2) * 0.22 + swirl);
  }
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = 5;
  c.lineCap = "round";
  c.beginPath();
  c.arc(0, 0, BOWL.r - 11, Math.PI * 1.1, Math.PI * 1.36);
  c.stroke();
  c.restore();
  // 받침 테 · 뚜껑
  box(c, -52, -106, 104, 14, 7, "#b98250");
  box(c, -34, BOWL.y - BOWL.r - 5, 68, 13, 6.5, "#b98250");
  oval(c, 0, BOWL.y - BOWL.r - 10, 8, 8, "#e85d6a");
}

/** 광장 기계 (발밑 가운데 x, y): 창의 기계를 줄여 한 번 굽는다. 캡슐은 첫 테마가 다 든 모습 */
const WORLD_SCALE = 0.42;
export function drawWorldGacha(ctx: Ctx, x: number, y: number) {
  drawBaked(ctx, "gacha", { x: x - 34, y: y - 106, w: 68, h: 112 }, (c) => {
    c.save();
    c.translate(x, y);
    c.scale(WORLD_SCALE, WORLD_SCALE);
    const { prizes } = THEMES[0];
    machine(c, 0, prizes, [...prizes.keys()], 0, 0);
    c.restore();
  });
}
