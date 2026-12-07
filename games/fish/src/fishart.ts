import { SPECIES } from "./fishes";

const TAU = Math.PI * 2;

/** 물고기 그림 (오른쪽을 본다). len: 몸길이 */
export function drawFish(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, dark = false): void {
  const s = SPECIES[sp];
  const body = dark ? "#8a8f96" : s.color;
  const fin = dark ? "#6f747a" : s.fin;
  const h = len * (s.shape === "round" ? 0.62 : s.shape === "flat" ? 0.5 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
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

/** 작은 캔버스에 물고기 하나 (카드·도감용) */
export function fishCanvas(sp: number, w: number, h: number, dark = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  drawFish(ctx, sp, w / 2 + w * 0.04, h / 2, w * 0.82, dark);
  return c;
}
