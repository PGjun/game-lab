import { drawBaked } from "./bake";
import type { Vec } from "./types";

/** 섬에 놓는 벤치 · 등불 (decoart.ts) */
/** 벤치 반 너비 */
export const BENCH_HALF = 28;
const TAU = Math.PI * 2;

/** 등받이 있는 나무 벤치 */
export function drawBench(ctx: CanvasRenderingContext2D, b: Vec): void {
  const R = BENCH_HALF + 26;
  drawBaked(ctx, `bench${b.x},${b.y}`, { x: b.x - R, y: b.y - R, w: R * 2, h: R * 2 }, (c) => benchBody(c, b));
}

function benchBody(ctx: CanvasRenderingContext2D, b: Vec): void {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(3, 9, BENCH_HALF + 8, 9, 0, 0, TAU);
  ctx.fill();
  const L = BENCH_HALF + 6;
  // 등받이 (뒤) + 앉는 판 + 다리
  ctx.fillStyle = "#7a4f2c";
  for (const sx of [-1, 1]) ctx.fillRect(sx * (L - 8) - 3, -4, 6, 14);
  ctx.fillStyle = "#c48b55";
  ctx.beginPath();
  ctx.roundRect(-L, -6, L * 2, 14, 4);
  ctx.fill();
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-L + 2, 1);
  ctx.lineTo(L - 2, 1);
  ctx.stroke();
  ctx.fillStyle = "#a8703f";
  ctx.beginPath();
  ctx.roundRect(-L + 2, -15, L * 2 - 4, 7, 3);
  ctx.fill();
  ctx.restore();
}

/** 등불: 나무 기둥 + 등 (밤엔 불빛은 따로 덧그린다) */
export function drawLantern(ctx: CanvasRenderingContext2D, p: Vec, night: number): void {
  // 등불은 모두 같은 그림: 제자리(0,0)에서 구워 옮겨 붙인다 (밤낮 두 장)
  const on = night > 0.2 ? 1 : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawBaked(ctx, `lantern${on}`, { x: -12, y: -42, w: 30, h: 50 }, (c) => lanternBody(c, { x: 0, y: 0 }, on));
  ctx.restore();
}

function lanternBody(ctx: CanvasRenderingContext2D, p: Vec, night: number): void {
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 3, 9, 4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(p.x - 2.5, p.y - 34, 5, 36);
  ctx.fillRect(p.x - 2.5, p.y - 36, 12, 4);
  const lx = p.x + 8;
  const ly = p.y - 26;
  ctx.strokeStyle = "#7a4f2c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lx, p.y - 32);
  ctx.lineTo(lx, ly - 7);
  ctx.stroke();
  ctx.fillStyle = night > 0.2 ? "#ffd86b" : "#fff3d1";
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(lx - 6, ly - 7, 12, 15, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#a8703f";
  ctx.fillRect(lx - 7, ly - 9, 14, 3);
}
/** 등불의 불빛 자리 */
export const lanternLight = (p: Vec): Vec => ({ x: p.x + 8, y: p.y - 26 });
