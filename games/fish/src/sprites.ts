import { drawFish } from "./fishart";
import type { Shadow, Vec } from "./types";

const TAU = Math.PI * 2;

/** 크기(cm) → 그림자 길이 */
export const shadowLen = (size: number) => Math.min(62, 14 + Math.sqrt(size) * 3.4);

/** 물속 물고기 그림자 (헤엄치는 쪽을 본다) */
export function drawShadow(ctx: CanvasRenderingContext2D, f: Shadow, t: number): void {
  const len = shadowLen(f.size);
  const a = f.biting ? -Math.PI / 2 : Math.atan2(f.ty - f.y, f.tx - f.x);
  const wig = Math.sin(t * (f.biting ? 18 : 6) + f.id) * 0.12;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(a + wig);
  ctx.fillStyle = "rgba(30,60,90,0.38)";
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, len / 5, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 2, 0);
  ctx.lineTo(-len / 2 - len / 5, -len / 6);
  ctx.lineTo(-len / 2 - len / 5, len / 6);
  ctx.fill();
  ctx.restore();
}

/** 낚싯줄 + 찌. dip: 찌가 잠긴 정도 (0~1) */
export function drawLine(ctx: CanvasRenderingContext2D, from: Vec, bob: Vec, t: number, dip: number): void {
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(from.x + 10, from.y - 22);
  ctx.quadraticCurveTo((from.x + bob.x) / 2, Math.min(from.y, bob.y) - 40, bob.x, bob.y);
  ctx.stroke();
  // 낚싯대
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x + 4, from.y);
  ctx.lineTo(from.x + 10, from.y - 22);
  ctx.stroke();

  // 물결
  const k = (t * 0.7) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bob.x, bob.y + 2, 8 + k * 14 + dip * 10, 3 + k * 5 + dip * 4, 0, 0, TAU);
  ctx.stroke();
  // 찌 (빨강·하양), 잠기면 아래로 작게
  const y = bob.y + Math.sin(t * 3) * 1.5 + dip * 4;
  const r = 6 * (1 - dip * 0.55);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#e85d6a";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, Math.PI, TAU);
  ctx.fill();
}

/** 머리 위 말풍선 */
export function drawBubble(ctx: CanvasRenderingContext2D, p: Vec, text: string, color: string, font: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `16px ${font}`;
  const w = ctx.measureText(text).width + 20;
  const x = p.x - w / 2;
  const y = p.y - 62;
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 13);
  ctx.moveTo(p.x - 6, y + 26);
  ctx.lineTo(p.x, y + 33);
  ctx.lineTo(p.x + 6, y + 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5c3f24";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, p.x, y + 14);
  ctx.restore();
}

/** 던질 자리 표시 (물 위 점선 동그라미) */
export function drawAim(ctx: CanvasRenderingContext2D, p: Vec, t: number): void {
  const r = 11 + Math.sin(t * 4) * 2;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -t * 10;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** 낚은 물고기를 머리 위로 번쩍 (k: 0~1 날아오는 중 → 1 들고 있음) */
export function drawHeld(ctx: CanvasRenderingContext2D, from: Vec, p: Vec, sp: number, size: number, k: number, t: number): void {
  const len = Math.min(64, 18 + Math.sqrt(size) * 3.6);
  const top = { x: p.x, y: p.y - 46 - len * 0.2 };
  const e = Math.min(1, k);
  const x = from.x + (top.x - from.x) * e;
  const y = from.y + (top.y - from.y) * e - Math.sin(e * Math.PI) * 60;
  if (e >= 1) {
    ctx.fillStyle = "rgba(255,241,166,0.55)";
    ctx.beginPath();
    ctx.arc(x, y, len * 0.62 + Math.sin(t * 6) * 3, 0, TAU);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(e < 1 ? e * TAU : Math.sin(t * 9) * 0.12);
  drawFish(ctx, sp, 0, 0, len);
  ctx.restore();
}
