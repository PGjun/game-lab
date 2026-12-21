import { drawBaked } from "./bake";
import { drawDig } from "./digart";
import { drawKid, type KidLook } from "./kid";
import { DIGSHOP } from "./world";

const TAU = Math.PI * 2;

/**
 * 유물가게 (서쪽 큰길가, 펫샵 옆): 냥이 상점(props.ts drawShop)과 같은 틀 — 기둥 · 주인 · 판대 · 줄무늬 차양 · 간판.
 * 차양은 청록 줄무늬, 간판은 돋보기, 판대에는 금괴 · 나침반, 주인은 비행 고글을 쓴 사람.
 * 그림자·기둥과 판대·차양·간판은 굽고, 그 사이 주인만 매 프레임
 */

const KEEPER: Omit<KidLook, "look" | "step" | "stride"> = { hat: 17, hair: 3, eye: 0, blush: 0, shape: 0, outfit: 3 };

export function drawDigShop(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w, h } = DIGSHOP;
  drawBaked(ctx, "digshop-back", { x: x - 30, y: y - 55, w: w + 60, h: h + 75 }, back);
  // 주인 (판대 뒤, 가끔 고개를 돌린다)
  const look = { x: Math.sin(t * 0.5) > 0.6 ? 0.6 : 0, y: 1 };
  drawKid(ctx, { x: x + w / 2, y: y + 16 }, 2, t, { ...KEEPER, look, step: 0, stride: 0 });
  drawBaked(ctx, "digshop-front", { x: x - 20, y: y - 112, w: w + 40, h: h + 125 }, front);
}

function back(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h } = DIGSHOP;
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 6, y + h + 4, w * 0.58, 12, 0, 0, TAU);
  ctx.fill();
  // 기둥
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(x + 4, y - 50, 8, h + 50);
  ctx.fillRect(x + w - 12, y - 50, 8, h + 50);
}

function front(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h } = DIGSHOP;
  const cx = x + w / 2;
  // 판대
  ctx.fillStyle = "#c48b55";
  ctx.beginPath();
  ctx.roundRect(x, y + 22, w, h - 22, 6);
  ctx.fill();
  ctx.fillStyle = "#d9a66b";
  ctx.fillRect(x - 4, y + 18, w + 8, 10);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = x + 20; px < x + w; px += 20) {
    ctx.moveTo(px, y + 30);
    ctx.lineTo(px, y + h);
  }
  ctx.stroke();
  // 판대 위 금괴 · 나침반 (받침 위)
  for (const [px, sp, len] of [[x + 24, 15, 22], [x + w - 24, 6, 18]] as const) {
    ctx.fillStyle = "#f0d3a2";
    ctx.beginPath();
    ctx.ellipse(px, y + 20, 15, 4, 0, 0, TAU);
    ctx.fill();
    drawDig(ctx, { sp, cond: 1 }, px, y + 14, len, 0);
  }

  // 차양 (줄무늬 + 물결 끝)
  const ay = y - 58;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 14, ay + 26);
  ctx.lineTo(x + 8, ay);
  ctx.lineTo(x + w - 8, ay);
  ctx.lineTo(x + w + 14, ay + 26);
  for (let px = x + w + 14; px > x - 14; px -= 20) ctx.arc(px - 10, ay + 26, 10, 0, Math.PI);
  ctx.closePath();
  ctx.clip();
  for (let k = 0, px = x - 14; px < x + w + 14; px += 20, k++) {
    ctx.fillStyle = k % 2 ? "#fff8e6" : "#7fd0c2";
    ctx.fillRect(px, ay - 2, 20, 42);
  }
  ctx.restore();

  // 간판 (돋보기)
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(cx - 2, ay - 22, 4, 22);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 30, ay - 44, 60, 26, 8);
  ctx.fill();
  ctx.stroke();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 4, ay - 28);
  ctx.lineTo(cx + 12, ay - 22);
  ctx.stroke();
  ctx.fillStyle = "#7a8794";
  ctx.beginPath();
  ctx.arc(cx - 2, ay - 33, 8.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#cdeaf5";
  ctx.beginPath();
  ctx.arc(cx - 2, ay - 33, 6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx - 4.5, ay - 35.5, 2, 1.3, -0.6, 0, TAU);
  ctx.fill();
}
