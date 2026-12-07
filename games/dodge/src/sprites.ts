import { drawBurr } from "@party/art";
import { RAIL, type Ball, type Star, type Vec } from "./types";

const TAU = Math.PI * 2;

/** 던지는 쪽이 다니는 모래길 */
export function drawPath(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(RAIL.x, RAIL.y, RAIL.w, RAIL.h, 30);
  ctx.strokeStyle = "#d9b77a";
  ctx.lineWidth = 50;
  ctx.stroke();
  ctx.strokeStyle = "#f0d9a6";
  ctx.lineWidth = 42;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 22]);
  ctx.stroke();
  ctx.restore();
}

/** 도토리 (날아가는 쪽으로 빙글) */
function drawNut(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(-r * 0.3, 0, r * 0.1, 0, r * 0.2, r * 1.2);
  g.addColorStop(0, "#f0b878");
  g.addColorStop(1, "#a8652e");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.2, r * 0.85, r, 0, 0, TAU);
  ctx.fill();
  // 모자
  ctx.fillStyle = "#7a5230";
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.35, r, r * 0.55, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.25);
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.lineTo(r * 0.15, -r * 1.2);
  ctx.stroke();
  ctx.restore();
}

/** 날아가는 공 (그림자 + 도토리/밤송이) */
export function drawBall(ctx: CanvasRenderingContext2D, b: Ball, t: number): void {
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + b.r + 6, b.r * 0.8, b.r * 0.3, 0, 0, TAU);
  ctx.fill();
  const spin = t * 12 + b.id;
  if (b.kind === "big") drawBurr(ctx, b.x, b.y, b.r, spin * 0.4);
  else drawNut(ctx, b.x, b.y, b.r, spin);
}

/** 남은 도토리 (던지는 쪽 발밑) */
export function drawAmmo(ctx: CanvasRenderingContext2D, p: Vec, ammo: number, max: number): void {
  for (let i = 0; i < max; i++) {
    ctx.globalAlpha = i < ammo ? 1 : 0.25;
    drawNut(ctx, p.x + (i - (max - 1) / 2) * 14, p.y + 32, 5, 0);
  }
  ctx.globalAlpha = 1;
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** 반짝이는 별 (사라지기 2초 전부터 깜빡) */
export function drawStar(ctx: CanvasRenderingContext2D, st: Star, r: number, t: number): void {
  if (st.life < 2 && Math.floor(t * 8) % 2 === 0) return;
  const y = st.y + Math.sin(t * 3 + st.id) * 3;
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(st.x, y, r + 8 + Math.sin(t * 5 + st.id) * 3, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineJoin = "round";
  starPath(ctx, st.x, y, r);
  ctx.fillStyle = "#f2b53a";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** 조준선 (점선) */
export function drawAim(ctx: CanvasRenderingContext2D, p: Vec, dir: Vec): void {
  const d = Math.hypot(dir.x, dir.y);
  if (d < 0.01) return;
  const L = 150;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.setLineDash([2, 12]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + (dir.x / d) * L, p.y + (dir.y / d) * L);
  ctx.stroke();
  ctx.restore();
}
