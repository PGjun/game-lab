import { drawBaked } from "./bake";
import { BOATMAN } from "./boats";
import { drawKid } from "./kid";
import { BOATSHOP } from "./world";

const TAU = Math.PI * 2;

/**
 * 배 가게 (동쪽 모래사장): 뱃사공이 판대 뒤에 서 있고, 판대엔 구명 튜브 · 밧줄, 파랑 줄무늬 차양, 돛단배 간판.
 * 냥이 상점(props.ts drawShop)과 같은 틀
 */
export function drawBoatShop(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w, h } = BOATSHOP;
  // 그림자·기둥과 판대·차양·간판은 굽고, 그 사이 뱃사공과 간판 배 몸통(흔들림)만 매 프레임
  drawBaked(ctx, "boatshop-back", { x: x - w * 0.15 - 10, y: y - 55, w: w * 1.3 + 30, h: h + 75 }, boatShopBack);
  drawKid(ctx, BOATMAN, 5, t, { look: { x: 0, y: 1 }, hair: 6, eye: 0, blush: 1, shape: 0, outfit: 3, hat: 3, step: 0, stride: 0 });
  drawBaked(ctx, "boatshop-front", { x: x - 20, y: y - 112, w: w + 40, h: h + 125 }, boatShopFront);
  // 간판 돛단배 몸통 (흔들)
  const cx = x + w / 2;
  const ay = y - 58;
  const sway = Math.sin(t * 1.5) * 1.5;
  ctx.fillStyle = "#4f86a8";
  ctx.beginPath();
  ctx.moveTo(cx - 16, ay - 28 + sway * 0.3);
  ctx.quadraticCurveTo(cx, ay - 20, cx + 16, ay - 28 - sway * 0.3);
  ctx.lineTo(cx + 12, ay - 24);
  ctx.lineTo(cx - 12, ay - 24);
  ctx.closePath();
  ctx.fill();
}

function boatShopBack(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h } = BOATSHOP;
  const cx = x + w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(cx + 6, y + h + 4, w * 0.58, 12, 0, 0, TAU);
  ctx.fill();

  // 기둥
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(x + 4, y - 50, 8, h + 50);
  ctx.fillRect(x + w - 12, y - 50, 8, h + 50);
}

function boatShopFront(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h } = BOATSHOP;
  const cx = x + w / 2;
  // 판대 (나무 + 파란 띠)
  ctx.fillStyle = "#c48b55";
  ctx.beginPath();
  ctx.roundRect(x, y + 22, w, h - 22, 6);
  ctx.fill();
  ctx.fillStyle = "#d9a66b";
  ctx.fillRect(x - 4, y + 18, w + 8, 10);
  ctx.fillStyle = "#4f86a8";
  ctx.fillRect(x, y + 34, w, 5);
  // 밧줄 (판대 앞에 늘어진)
  ctx.strokeStyle = "#e8d3a8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 44);
  ctx.quadraticCurveTo(cx - 20, y + 54, cx - 6, y + 44);
  ctx.quadraticCurveTo(cx + 20, y + 54, x + w - 8, y + 44);
  ctx.stroke();
  // 구명 튜브 (판대 양쪽)
  for (const rx of [x + 26, x + w - 26]) {
    ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = k % 2 ? "#fffaf2" : "#ff6b6b";
      ctx.beginPath();
      ctx.arc(rx, y + 12, 9, (k * Math.PI) / 2, ((k + 1) * Math.PI) / 2);
      ctx.stroke();
    }
  }

  // 차양 (파랑·하양 줄무늬 + 물결 끝)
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
    ctx.fillStyle = k % 2 ? "#fff8e6" : "#6fb7e0";
    ctx.fillRect(px, ay - 2, 20, 42);
  }
  ctx.restore();

  // 간판 (돛단배)
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(cx - 2, ay - 22, 4, 22);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#4f86a8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 30, ay - 46, 60, 28, 8);
  ctx.fill();
  ctx.stroke();
  // 돛 (몸통은 흔들려서 매 프레임 따로)
  ctx.fillStyle = "#ff8a7a";
  ctx.beginPath();
  ctx.moveTo(cx - 1, ay - 29);
  ctx.lineTo(cx - 1, ay - 43);
  ctx.lineTo(cx + 11, ay - 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd77a";
  ctx.beginPath();
  ctx.moveTo(cx - 3, ay - 29);
  ctx.lineTo(cx - 3, ay - 40);
  ctx.lineTo(cx - 12, ay - 30);
  ctx.closePath();
  ctx.fill();
}
