import { drawBaked } from "@party/fish/bake";
import { crayon, seeded } from "./crayon";
import type { Spot } from "./house";
import { SWITCHES } from "./coop-run";

/** 같이 하는 공포 방탈출에만 있는 그림: 못 박힌 옷장 · 촛불 그림 · 두꺼비집 손잡이 · 열린 현관 */
type C = CanvasRenderingContext2D;
const rect = (c: C, x: number, y: number, w: number, h: number, f: string, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const line = (c: C, col: string, w: number, ...p: number[]) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};

/** 갇힌 옷장: 판자를 엇갈려 못 박았다 */
export function drawPlanks(ctx: C, s: Spot): void {
  const x = s.x, y = s.y - 46;
  drawBaked(ctx, `horror-planks-${s.id}`, { x: x - 34, y: y - 36, w: 68, h: 76 }, (c) => {
    const rnd = seeded(s.x);
    for (const [dy, a] of [[-18, 0.2], [2, -0.17], [20, 0.1]]) {
      c.save();
      c.translate(x, y + dy);
      c.rotate(a);
      rect(c, -31, -5, 62, 11, "rgba(0,0,0,0.45)", 1);
      rect(c, -31, -6.5, 62, 11, "#8f7657", 1);
      for (let i = 0; i < 3; i++) line(c, "rgba(50,34,20,0.5)", 0.8, -28, -3 + i * 3, 20 + rnd() * 8, -3 + i * 3 + rnd());
      for (const n of [-25, 25]) { c.fillStyle = "#2b2b2c"; c.beginPath(); c.arc(n, -1, 1.7, 0, 7); c.fill(); }
      c.restore();
    }
  });
}

export const PLAN = { w: 320, h: 190 };
/** 아이 방 그림: 초 다섯 자루, 불이 붙은 것과 꺼진 것 */
export function paintPlan(c: C, candles: readonly boolean[]): void {
  const rnd = seeded(91);
  c.fillStyle = "#d8ceb4";
  c.fillRect(0, 0, PLAN.w, PLAN.h);
  c.fillStyle = "rgba(96,74,44,0.16)";
  for (let i = 0; i < 20; i++) { c.beginPath(); c.ellipse(rnd() * PLAN.w, rnd() * PLAN.h, 4 + rnd() * 30, 3 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); }
  crayon(c, "#6b4a2e", 5, rnd, (j) => { for (let x = 16; x <= PLAN.w - 16; x += 24) c.lineTo(x, 166 + j()); });
  candles.forEach((on, i) => {
    const x = 44 + i * 58, h = 62 + rnd() * 14;
    crayon(c, "#8d8a86", 4, rnd, (j) => { c.moveTo(x - 9, 164); c.lineTo(x - 9 + j(), 164 - h); c.lineTo(x + 9, 164 - h + j()); c.lineTo(x + 9, 164); });
    crayon(c, "#2a2220", 3, rnd, () => { c.moveTo(x, 164 - h); c.lineTo(x + 1, 155 - h); });
    if (on) {
      const y = 134 - h;
      crayon(c, "#d9a21f", 7, rnd, (j) => { c.moveTo(x, y + 20); c.quadraticCurveTo(x - 13 + j(), y + 6, x, y - 14); c.quadraticCurveTo(x + 13 + j(), y + 6, x, y + 20); });
      crayon(c, "#c2413b", 4, rnd, () => { c.moveTo(x, y + 16); c.lineTo(x, y + 2); });
    } else crayon(c, "#5c5854", 2.4, rnd, (j) => { for (let k = 0; k < 5; k++) c.lineTo(x + (k % 2 ? 5 : -4) + j(), 150 - h - k * 8); });
  });
}
/** 책상 위 벽에 붙은 촛불 그림 */
export function drawPlan(ctx: C, candles: readonly boolean[]): void {
  drawBaked(ctx, `horror-plan-${candles.map(Number).join("")}`, { x: 170, y: 24, w: 36, h: 22 }, (c) => {
    c.translate(170, 24);
    c.scale(36 / PLAN.w, 21.4 / PLAN.h);
    paintPlan(c, candles);
  });
}

/** 두꺼비집: 스위치 다섯 · 옆 구멍에 끼운 손잡이 (down: 내리고 있다) */
export function drawBreaker(ctx: C, fuses: readonly boolean[], handle: boolean, down: boolean): void {
  drawBaked(ctx, `horror-breaker-${fuses.map(Number).join("")}${handle ? 1 : 0}${down ? 1 : 0}`, { x: 930, y: 462, w: 54, h: 50 }, (c) => {
    rect(c, 936, 470, 34, 32, "#6a6d69", 2); rect(c, 939, 473, 28, 26, "#2b2d2b", 1);
    for (let i = 0; i < SWITCHES; i++) { rect(c, 941 + i * 5, 479, 3.6, 13, "#11120f"); rect(c, 941 + i * 5, fuses[i] ? 479 : 486, 3.6, 6, fuses[i] ? "#8fd3a0" : "#a5584a"); }
    rect(c, 970, 480, 6, 12, "#3b3d3b", 1);
    if (!handle) { c.fillStyle = "#090909"; c.beginPath(); c.arc(973, 486, 2, 0, 7); c.fill(); return; }
    line(c, "#a9aca6", 3.4, 973, 486, 978, down ? 501 : 469);
    c.fillStyle = "#9c3a32"; c.beginPath(); c.arc(978, down ? 502 : 468, 4, 0, 7); c.fill();
  });
}

/** 열린 현관문: 밖은 새벽 */
export function drawOpenDoor(ctx: C): void {
  drawBaked(ctx, "horror-open-door", { x: 384, y: 12, w: 80, h: 72 }, (c) => {
    const g = c.createLinearGradient(0, 19, 0, 80);
    g.addColorStop(0, "#7f97b4"); g.addColorStop(0.6, "#b9c6cf"); g.addColorStop(1, "#dcd9c9");
    c.fillStyle = g; c.fillRect(391, 19, 50, 62);
    c.fillStyle = "#26303a";
    for (const [x, h] of [[396, 26], [405, 34], [427, 30], [436, 22]]) { c.beginPath(); c.moveTo(x - 6, 74); c.lineTo(x, 74 - h); c.lineTo(x + 6, 74); c.fill(); }
    c.fillStyle = "#3f2320"; c.beginPath(); c.moveTo(441, 19); c.lineTo(455, 14); c.lineTo(455, 84); c.lineTo(441, 81); c.fill();
  });
}
