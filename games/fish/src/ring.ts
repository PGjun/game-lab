import type { Ring } from "./fishing";
import { canvasDpr } from "@party/art";

const TAU = Math.PI * 2;
const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;

/** 원 맞추기 (화면 좌표, 아래 가운데). left: 남은 횟수, flash: 방금 맞춘 결과 */
export function drawRing(ctx: CanvasRenderingContext2D, ring: Ring, left: number, flash: { kind: string; t: number } | null): void {
  const dpr = canvasDpr(ctx.canvas);
  const cw = ctx.canvas.width / dpr;
  const ch = ctx.canvas.height / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = Math.min(78, cw * 0.2);
  const cx = cw / 2;
  const cy = ch - R - 74;

  ctx.fillStyle = "rgba(255,248,230,0.95)";
  ctx.beginPath();
  ctx.arc(cx, cy, R + 14, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#e6d3ab";
  ctx.lineWidth = 4;
  ctx.stroke();

  // 길
  ctx.strokeStyle = "#f1e3c3";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
  // 칸 + 가운데 금색
  ctx.lineCap = "butt";
  ctx.strokeStyle = "#86dbad";
  ctx.beginPath();
  ctx.arc(cx, cy, R, rad(ring.from), rad(ring.from + ring.size));
  ctx.stroke();
  ctx.strokeStyle = "#f2b53a";
  const mid = ring.from + ring.size / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, rad(mid - ring.size * 0.15), rad(mid + ring.size * 0.15));
  ctx.stroke();

  // 바늘
  const a = rad(ring.needle);
  ctx.strokeStyle = "#e85d6a";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8));
  ctx.stroke();
  ctx.fillStyle = "#e85d6a";
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, TAU);
  ctx.fill();

  // 남은 횟수 (점)
  for (let i = 0; i < left; i++) {
    ctx.fillStyle = "#e0864c";
    ctx.beginPath();
    ctx.arc(cx + (i - (left - 1) / 2) * 16, cy + R + 28, 5, 0, TAU);
    ctx.fill();
  }

  if (flash && flash.t > 0) {
    ctx.globalAlpha = Math.min(1, flash.t * 3);
    ctx.strokeStyle = flash.kind === "miss" ? "#e85d6a" : flash.kind === "great" ? "#f2b53a" : "#86dbad";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 14 + (0.4 - flash.t) * 30, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
