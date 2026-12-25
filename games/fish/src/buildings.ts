import { drawBaked, type Box } from "./bake";
import type { Vec } from "./types";
import { cropArt, drawPlant } from "./gardenart";
import { COSTUME, PETSHOP, SUPPLY } from "./world";

const TAU = Math.PI * 2;
/** 창은 밤(0.3 넘게)에 노랗다: 구운 그림은 낮·밤 두 장 */
const lit = (night: number) => (night > 0.3 ? 1 : 0);
/** 건물 칸 둘레로 지붕·그림자·간판이 나가는 만큼 넉넉히 (top: 칸 위로 솟는 만큼) */
const around = (b: Box, top: number): Box => ({ x: b.x - b.w * 0.2 - 20, y: b.y - top, w: b.w * 1.4 + 40, h: b.h + top + 30 });

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 창 하나: 나무틀 + 십자 살 (밤엔 따뜻한 노랑) */
function windowBox(ctx: CanvasRenderingContext2D, p: Vec, night: number, r = 0) {
  ctx.fillStyle = "#8f5f35";
  ctx.beginPath();
  if (r) ctx.arc(p.x, p.y, r + 3, 0, TAU);
  else ctx.roundRect(p.x - 13, p.y - 12, 26, 24, 5);
  ctx.fill();
  ctx.fillStyle = night > 0.3 ? "#ffe39a" : "#bfe6ff";
  ctx.beginPath();
  if (r) ctx.arc(p.x, p.y, r, 0, TAU);
  else ctx.roundRect(p.x - 10, p.y - 9, 20, 18, 3);
  ctx.fill();
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - (r || 9));
  ctx.lineTo(p.x, p.y + (r || 9));
  ctx.moveTo(p.x - (r || 10), p.y);
  ctx.lineTo(p.x + (r || 10), p.y);
  ctx.stroke();
  if (night <= 0.3) {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(p.x - 7, p.y - 6, 4, 4);
  }
}

/** 펫샵 창 자리 (문 양옆, 밤에 불빛) */
export const petWindows = (): Vec[] => [-1, 1].map((sx) => ({ x: PETSHOP.x + PETSHOP.w / 2 + sx * 56, y: PETSHOP.y + PETSHOP.h - 38 }));

export const supplyWindows = (): Vec[] => [-43, 43].map((dx) => ({
  x: SUPPLY.x + SUPPLY.w / 2 + dx,
  y: SUPPLY.y + SUPPLY.h - 29,
}));

export function drawSupply(ctx: CanvasRenderingContext2D, night: number): void {
  const n = lit(night);
  drawBaked(ctx, `supply${n}`, around(SUPPLY, 45), (c) => supplyBody(c, n));
}

/** 잡화점 (시간 따라 안 바뀌어 통째로 굽는다) */
function supplyBody(ctx: CanvasRenderingContext2D, night: number): void {
  const { x, y, w, h } = SUPPLY;
  const mid = x + w / 2;
  const bottom = y + h;
  const wallTop = y + 21;
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(mid + 5, bottom + 4, w * 0.56, 10, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#fae8ce";
  ctx.beginPath();
  ctx.roundRect(x + 4, wallTop, w - 8, bottom - wallTop, 8);
  ctx.fill();
  ctx.fillStyle = "#dfbd94";
  ctx.fillRect(x + 5, bottom - 7, w - 10, 7);

  ctx.fillStyle = "#619d86";
  ctx.beginPath();
  ctx.moveTo(x - 9, wallTop + 7);
  ctx.quadraticCurveTo(x + 9, y - 5, mid - 10, y - 28);
  ctx.quadraticCurveTo(mid, y - 34, mid + 10, y - 28);
  ctx.quadraticCurveTo(x + w - 9, y - 5, x + w + 9, wallTop + 7);
  ctx.fill();

  for (const p of supplyWindows()) windowBox(ctx, p, night);
  ctx.fillStyle = "#8bbba6";
  ctx.beginPath();
  ctx.roundRect(mid - 15, bottom - 38, 30, 38, [15, 15, 2, 2]);
  ctx.fill();
  ctx.fillStyle = "#f2b53a";
  circle(ctx, mid + 7, bottom - 16, 2.2);

  const awningY = wallTop + 5;
  for (let stripe = 0; stripe < 10; stripe++) {
    ctx.fillStyle = stripe % 2 ? "#fffaf2" : "#f2c575";
    ctx.beginPath();
    ctx.roundRect(x - 3 + stripe * 15, awningY, 15, 19, [0, 0, 7, 7]);
    ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = "#8f5f35";
  ctx.beginPath();
  ctx.roundRect(mid - 22, y - 17, 44, 36, 9);
  ctx.fill();
  ctx.fillStyle = "#fff8e6";
  ctx.beginPath();
  ctx.roundRect(mid - 19, y - 14, 38, 30, 6);
  ctx.fill();
  ctx.translate(mid, y + 1);
  ctx.rotate(0.38);
  ctx.scale(0.76, 0.76);
  drawPlant(ctx, cropArt[0], 3, 0, 0, true);
  ctx.restore();
}

/** 발자국 (가운데 큰 볼록 + 발가락 넷) */
function paw(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.25, s * 0.42, s * 0.34, 0, 0, TAU);
  ctx.fill();
  for (const [dx, dy] of [[-0.42, -0.2], [-0.15, -0.42], [0.15, -0.42], [0.42, -0.2]]) circle(ctx, x + dx * s, y + dy * s, s * 0.15);
}

/**
 * 펫샵 (밖만): 분홍·흰 줄무늬 차양, 둥근 지붕, 발자국 간판, 문, 창 둘 (창에 강아지·고양이 귀).
 * 막히는 칸(PETSHOP)에 맞춰 그린다
 */
export function drawPetShop(ctx: CanvasRenderingContext2D, t: number, night: number): void {
  const n = lit(night);
  drawBaked(ctx, `petshop${n}`, around(PETSHOP, 45), (c) => petShopBody(c, n));
  petShopSign(ctx, t);
}

/** 안 움직이는 부분 (구워 둔다) */
function petShopBody(ctx: CanvasRenderingContext2D, night: number): void {
  const { x, y, w, h } = PETSHOP;
  const bottom = y + h;
  const mid = x + w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(mid + 8, bottom + 4, w * 0.6, 12, 0, 0, TAU);
  ctx.fill();
  // 벽
  const wallTop = y + 26;
  ctx.fillStyle = "#ffe9d6";
  ctx.beginPath();
  ctx.roundRect(x + 4, wallTop, w - 8, bottom - wallTop, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(143,95,53,0.22)";
  ctx.fillRect(x + 4, bottom - 9, w - 8, 9);
  // 지붕
  ctx.fillStyle = "#c98a5a";
  ctx.beginPath();
  ctx.moveTo(x - 10, wallTop + 6);
  ctx.quadraticCurveTo(x + 4, y - 26, mid, y - 32);
  ctx.quadraticCurveTo(x + w - 4, y - 26, x + w + 10, wallTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.3, y - 10, w * 0.2, 6, -0.2, 0, TAU);
  ctx.fill();
  // 창 둘 (창 안에 귀: 왼쪽 고양이 세모, 오른쪽 강아지 늘어진 귀)
  for (const [k, p] of petWindows().entries()) {
    windowBox(ctx, p, night);
    ctx.fillStyle = k ? "#c48b55" : "#6b6b78";
    if (k) {
      circle(ctx, p.x, p.y + 6, 6);
      ctx.beginPath();
      ctx.ellipse(p.x - 6, p.y + 4, 2.5, 5, 0.3, 0, TAU);
      ctx.ellipse(p.x + 6, p.y + 4, 2.5, 5, -0.3, 0, TAU);
      ctx.fill();
    } else {
      circle(ctx, p.x, p.y + 6, 6);
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y + 3);
      ctx.lineTo(p.x - 4, p.y - 4);
      ctx.lineTo(p.x - 1, p.y + 1);
      ctx.moveTo(p.x + 6, p.y + 3);
      ctx.lineTo(p.x + 4, p.y - 4);
      ctx.lineTo(p.x + 1, p.y + 1);
      ctx.fill();
    }
  }
  // 문
  ctx.fillStyle = "#7fb8d9";
  ctx.beginPath();
  ctx.roundRect(mid - 15, bottom - 40, 30, 40, [15, 15, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = "#4f86a8";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f2b53a";
  circle(ctx, mid + 7, bottom - 18, 2.2);
  // 줄무늬 차양 (물결 끝)
  const ay = wallTop + 4;
  const ah = 22;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 4, ay);
  ctx.lineTo(x + w + 4, ay);
  ctx.lineTo(x + w + 4, ay + ah);
  for (let px = x + w + 4; px > x - 4; px -= 16) ctx.arc(px - 8, ay + ah, 8, 0, Math.PI);
  ctx.closePath();
  ctx.clip();
  for (let k = 0, px = x - 4; px < x + w + 4; px += 16, k++) {
    ctx.fillStyle = k % 2 ? "#fffaf2" : "#ff9fbd";
    ctx.fillRect(px, ay, 16, ah + 10);
  }
  ctx.restore();
}

/** 움직이는 부분 (매 프레임) */
function petShopSign(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w } = PETSHOP;
  const mid = x + w / 2;
  // 간판: 발자국 (살짝 흔들)
  ctx.save();
  ctx.translate(mid, y - 6);
  ctx.rotate(Math.sin(t * 1.3) * 0.06);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-26, -18, 52, 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e86a8f";
  paw(ctx, 0, 0, 20);
  ctx.restore();
}

/** 옷가게 진열창 자리 (문 양옆, 밤에 불빛) */
export const costumeWindows = (): Vec[] => [-1, 1].map((sx) => ({ x: COSTUME.x + COSTUME.w / 2 + sx * 58, y: COSTUME.y + COSTUME.h - 40 }));

/** 옷걸이에 걸린 티셔츠 (간판·진열창) */
function shirt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, col: string) {
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.75);
  ctx.lineTo(x, y - s * 0.55);
  ctx.moveTo(x - s * 0.55, y - s * 0.3);
  ctx.lineTo(x, y - s * 0.55);
  ctx.lineTo(x + s * 0.55, y - s * 0.3);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y - s * 0.45);
  ctx.lineTo(x - s * 0.6, y - s * 0.25);
  ctx.lineTo(x - s * 0.45, y);
  ctx.lineTo(x - s * 0.3, y - s * 0.05);
  ctx.lineTo(x - s * 0.3, y + s * 0.45);
  ctx.lineTo(x + s * 0.3, y + s * 0.45);
  ctx.lineTo(x + s * 0.3, y - s * 0.05);
  ctx.lineTo(x + s * 0.45, y);
  ctx.lineTo(x + s * 0.6, y - s * 0.25);
  ctx.lineTo(x + s * 0.2, y - s * 0.45);
  ctx.quadraticCurveTo(x, y - s * 0.3, x - s * 0.2, y - s * 0.45);
  ctx.fill();
}

/**
 * 옷가게 (밖만): 보라 세모 지붕 · 민트 벽 · 노랑·흰 줄무늬 차양 · 옷 간판 · 진열창 둘 (옷이 걸림) · 문.
 * 막히는 칸(COSTUME)에 맞춰 그린다
 */
export function drawCostumeShop(ctx: CanvasRenderingContext2D, t: number, night: number): void {
  const n = lit(night);
  drawBaked(ctx, `costume${n}`, around(COSTUME, 45), (c) => costumeBody(c, n));
  costumeSign(ctx, t);
}

/** 안 움직이는 부분 (구워 둔다) */
function costumeBody(ctx: CanvasRenderingContext2D, night: number): void {
  const { x, y, w, h } = COSTUME;
  const bottom = y + h;
  const mid = x + w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(mid + 8, bottom + 4, w * 0.6, 12, 0, 0, TAU);
  ctx.fill();
  // 벽
  const wallTop = y + 24;
  ctx.fillStyle = "#d8f2e6";
  ctx.beginPath();
  ctx.roundRect(x + 4, wallTop, w - 8, bottom - wallTop, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(143,95,53,0.22)";
  ctx.fillRect(x + 4, bottom - 9, w - 8, 9);
  // 지붕 (세모 둘)
  ctx.fillStyle = "#9b7fd0";
  ctx.beginPath();
  ctx.moveTo(x - 10, wallTop + 6);
  ctx.lineTo(x + w * 0.3, y - 30);
  ctx.lineTo(mid, wallTop - 6);
  ctx.lineTo(x + w * 0.7, y - 30);
  ctx.lineTo(x + w + 10, wallTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y - 26);
  ctx.lineTo(x + w * 0.3 - 26, wallTop);
  ctx.lineTo(x + w * 0.3 - 12, wallTop);
  ctx.closePath();
  ctx.fill();
  // 진열창 둘: 왼쪽 원피스 색 티, 오른쪽 줄무늬 색 티
  for (const [k, p] of costumeWindows().entries()) {
    ctx.fillStyle = "#8f5f35";
    ctx.beginPath();
    ctx.roundRect(p.x - 22, p.y - 18, 44, 36, 6);
    ctx.fill();
    ctx.fillStyle = night > 0.3 ? "#ffe39a" : "#e8f6ff";
    ctx.beginPath();
    ctx.roundRect(p.x - 19, p.y - 15, 38, 30, 4);
    ctx.fill();
    shirt(ctx, p.x, p.y + 2, 20, k ? "#ffb870" : "#ff9fbd");
  }
  // 문
  ctx.fillStyle = "#c89be0";
  ctx.beginPath();
  ctx.roundRect(mid - 15, bottom - 40, 30, 40, [15, 15, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = "#8a62b0";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f2b53a";
  circle(ctx, mid + 7, bottom - 18, 2.2);
  // 줄무늬 차양 (물결 끝)
  const ay = wallTop + 4;
  const ah = 18;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 4, ay);
  ctx.lineTo(x + w + 4, ay);
  ctx.lineTo(x + w + 4, ay + ah);
  for (let px = x + w + 4; px > x - 4; px -= 16) ctx.arc(px - 8, ay + ah, 8, 0, Math.PI);
  ctx.closePath();
  ctx.clip();
  for (let k = 0, px = x - 4; px < x + w + 4; px += 16, k++) {
    ctx.fillStyle = k % 2 ? "#fffaf2" : "#ffd86b";
    ctx.fillRect(px, ay, 16, ah + 10);
  }
  ctx.restore();
}

/** 움직이는 부분 (매 프레임) */
function costumeSign(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, y, w } = COSTUME;
  const mid = x + w / 2;
  // 간판: 옷걸이 티셔츠 (살짝 흔들)
  ctx.save();
  ctx.translate(mid, y + 2);
  ctx.rotate(Math.sin(t * 1.3 + 1) * 0.06);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#8a62b0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-26, -18, 52, 34, 10);
  ctx.fill();
  ctx.stroke();
  shirt(ctx, 0, 1, 22, "#7fb8e8");
  ctx.restore();
}
