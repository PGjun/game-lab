import { SPECIES } from "../../games/fish/src/fishes";
import { drawOctopus, drawSquid } from "../../games/fish/src/cephalopodart";

const TAU = Math.PI * 2;

function drawEel(ctx: CanvasRenderingContext2D, body: string, fin: string, dark: boolean) {
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-0.5, 0.06);
  ctx.bezierCurveTo(-0.39, -0.18, -0.19, -0.18, 0.04, -0.11);
  ctx.quadraticCurveTo(0.18, -0.06, 0.27, -0.08);
  ctx.lineTo(0.22, 0.04);
  ctx.quadraticCurveTo(-0.19, -0.03, -0.5, 0.06);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-0.5, 0.06);
  ctx.bezierCurveTo(-0.28, -0.17, 0.02, 0.03, 0.23, -0.06);
  ctx.bezierCurveTo(0.45, -0.16, 0.52, -0.05, 0.47, 0.02);
  ctx.bezierCurveTo(0.31, 0.15, 0.02, 0.16, -0.21, 0.055);
  ctx.quadraticCurveTo(-0.36, 0.016, -0.5, 0.06);
  ctx.fill();
  if (!dark) {
    ctx.fillStyle = "#432f27";
    ctx.beginPath();
    ctx.arc(0.36, -0.05, 0.023, 0, TAU);
    ctx.fill();
  }
}

/** 물고기 그림 (오른쪽을 본다). len: 몸길이 */
export function drawOriginalFish(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, dark = false): void {
  const s = SPECIES[sp];
  const body = dark ? "#8a8f96" : s.color;
  const fin = dark ? "#6f747a" : s.fin;
  const h = len * (s.shape === "round" ? 0.62 : s.shape === "flat" ? 0.5 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  if (s.shape === "eel" || s.shape === "squid" || s.shape === "octopus") {
    ctx.scale(len, len);
    if (s.shape === "eel") drawEel(ctx, body, fin, dark);
    else if (s.shape === "squid") drawSquid(ctx, body, fin, dark);
    else drawOctopus(ctx, body, fin, dark);
    ctx.restore();
    return;
  }
  // 꼬리
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.56, -h * 0.55);
  ctx.lineTo(-len * 0.5, 0);
  ctx.lineTo(-len * 0.56, h * 0.55);
  ctx.closePath();
  ctx.fill();
  // 등지느러미
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(0, -h * 0.85, len * 0.12, -h * 0.42);
  ctx.fill();
  // 몸
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, body);
  g.addColorStop(1, dark ? body : "#ffffff");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.42, h / 2, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(92,63,36,0.35)";
  ctx.lineWidth = Math.max(1.5, len * 0.025);
  ctx.stroke();
  // 아가미 · 눈
  ctx.beginPath();
  ctx.arc(len * 0.16, 0, h * 0.32, -0.9, 0.9);
  ctx.stroke();
  if (!dark) {
    ctx.fillStyle = "#3b2614";
    ctx.beginPath();
    ctx.arc(len * 0.28, -h * 0.1, Math.max(1.5, len * 0.035), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
