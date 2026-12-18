import { drawBaked } from "./bake";
import type { Vec } from "./types";
import { BENCH_HALF, CAMPFIRE, type Bench } from "./world";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 불꽃 한 겹 (아래 둥글고 위로 뾰족, 흔들흔들) */
function flame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lean: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.bezierCurveTo(x - w, y - h * 0.5, x + lean - w * 0.3, y - h * 0.7, x + lean, y - h);
  ctx.bezierCurveTo(x + lean + w * 0.3, y - h * 0.7, x + w, y - h * 0.5, x + w, y);
  ctx.arc(x, y, w, 0, Math.PI);
  ctx.fill();
}

/** 모닥불 땅에 비친 불빛 (가로 120 × 세로 80, 굽는 배율 FIRE_RES) */
const FIRE_RES = 3;
let fireGround: HTMLCanvasElement | undefined;
function bakeFireGround(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 120 * FIRE_RES;
  c.height = 80 * FIRE_RES;
  const x = c.getContext("2d")!;
  x.scale(FIRE_RES, FIRE_RES);
  const g = x.createRadialGradient(60, 40, 4, 60, 40, 60);
  g.addColorStop(0, "rgba(255,190,110,0.45)");
  g.addColorStop(1, "rgba(255,190,110,0)");
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(60, 40, 60, 40, 0, 0, TAU);
  x.fill();
  return c;
}

/** 모닥불: 돌 둘레, 엇갈린 장작, 일렁이는 불꽃, 올라가는 불티 */
export function drawCampfire(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y } = CAMPFIRE;
  // 땅에 비친 불빛 (안 바뀌니 한 번 구워 붙인다)
  ctx.drawImage((fireGround ??= bakeFireGround()), x - 60, y + 4 - 40, 120, 80);
  // 돌 둘레
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    const sx = x + Math.cos(a) * 24;
    const sy = y + 6 + Math.sin(a) * 15;
    ctx.fillStyle = k % 2 ? "#a9a196" : "#bdb6aa";
    ctx.beginPath();
    ctx.ellipse(sx, sy, 8, 6, a, 0, TAU);
    ctx.fill();
  }
  // 장작
  ctx.lineCap = "round";
  for (const [a, c] of [[0.5, "#8f5f35"], [-0.5, "#7a4f2c"]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 18, y + 8 - Math.sin(a) * 8);
    ctx.lineTo(x + Math.cos(a) * 18, y + 8 + Math.sin(a) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = "#e8834f";
  circle(ctx, x, y + 8, 6);
  // 불꽃 (세 겹, 따로 일렁)
  const f = (k: number) => Math.sin(t * 9 + k) * 0.5 + Math.sin(t * 13 + k * 2) * 0.5;
  flame(ctx, x, y + 6, 15, 40 + f(0) * 5, f(1) * 4, "#ff8a3d");
  flame(ctx, x - 1, y + 6, 10, 30 + f(2) * 4, f(3) * 3, "#ffb347");
  flame(ctx, x, y + 6, 6, 18 + f(4) * 3, f(5) * 2, "#fff1a6");
  // 불티
  for (let k = 0; k < 7; k++) {
    const ph = (t * 0.8 + k / 7) % 1;
    ctx.globalAlpha = 1 - ph;
    ctx.fillStyle = k % 2 ? "#ffd84d" : "#ff9a5a";
    circle(ctx, x + Math.sin(k * 12.9 + t * 2) * 10 * ph + (k - 3) * 2, y - 24 - ph * 56, 2 - ph);
  }
  ctx.globalAlpha = 1;
}

/** 의자: 통나무 (모닥불 둘레) 또는 등받이 있는 나무 벤치. 앉으면 face 쪽을 본다 */
export function drawBench(ctx: CanvasRenderingContext2D, b: Bench): void {
  const R = BENCH_HALF + 26;
  drawBaked(ctx, `bench${b.x},${b.y}`, { x: b.x - R, y: b.y - R, w: R * 2, h: R * 2 }, (c) => benchBody(c, b));
}

function benchBody(ctx: CanvasRenderingContext2D, b: Bench): void {
  // 등받이(위쪽)가 보는 쪽 반대로 가게 돌린다
  const a = Math.atan2(-b.face.x, b.face.y);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(3, 9, BENCH_HALF + 8, 9, 0, 0, TAU);
  ctx.fill();
  ctx.rotate(a);
  const L = BENCH_HALF + 6;
  if (b.log) {
    ctx.fillStyle = "#a8703f";
    ctx.beginPath();
    ctx.roundRect(-L, -9, L * 2, 18, 9);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,55,25,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-L + 10, -2);
    ctx.lineTo(L - 14, -3);
    ctx.moveTo(-L + 18, 4);
    ctx.lineTo(L - 8, 3);
    ctx.stroke();
    // 나이테 (양 끝)
    for (const sx of [-1, 1]) {
      ctx.fillStyle = "#e3c08c";
      ctx.beginPath();
      ctx.ellipse(sx * (L - 2), 0, 5, 9, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#c49a62";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx * (L - 2), 0, 2.5, 5, 0, 0, TAU);
      ctx.stroke();
    }
  } else {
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
  }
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
