import { drawBaked } from "./bake";
import { BOULDERS, LIGHTHOUSE, WRECK } from "./island";
import type { Vec } from "./types";

/** 섬 곳곳 큰 볼거리 그림: 등대 · 난파선 · 갯바위 곁 큰 바위 */
const TAU = Math.PI * 2;

/** 등대 꼭대기 불빛 자리 (밤에 빛난다) */
export const LIGHTHOUSE_LAMP: Vec = { x: LIGHTHOUSE.x + LIGHTHOUSE.w / 2, y: LIGHTHOUSE.y - 128 };

/** 등대: 흰 몸통에 빨간 띠, 꼭대기 등실 (밤엔 불이 돈다) */
export function drawLighthouse(ctx: CanvasRenderingContext2D, night: number, t: number): void {
  const cx = LIGHTHOUSE.x + LIGHTHOUSE.w / 2;
  const base = LIGHTHOUSE.y + LIGHTHOUSE.h;
  // 몸통·난간은 굽고, 밤 따라 밝아지는 등실만 매 프레임
  drawBaked(ctx, "lighthouse", { x: cx - 40, y: base - 120, w: 96, h: 135 }, (c) => lighthouseBody(c, cx, base));
  ctx.fillStyle = night > 0.05 ? `rgba(255,226,140,${0.6 + night * 0.4})` : "#cfe9f5";
  ctx.fillRect(cx - 13, base - 136, 26, 22);
  ctx.strokeStyle = "#5a5f6b";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 13, base - 136, 26, 22);
  ctx.fillStyle = "#e0584f";
  ctx.beginPath();
  ctx.moveTo(cx - 18, base - 136);
  ctx.lineTo(cx, base - 156);
  ctx.lineTo(cx + 18, base - 136);
  ctx.fill();
  // 밤: 도는 불빛
  if (night > 0.05) {
    const a = t * 0.8;
    ctx.fillStyle = `rgba(255,230,150,${0.25 * night})`;
    for (const s of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(LIGHTHOUSE_LAMP.x, LIGHTHOUSE_LAMP.y);
      ctx.arc(LIGHTHOUSE_LAMP.x, LIGHTHOUSE_LAMP.y, 260, a + (s < 0 ? Math.PI : 0) - 0.12, a + (s < 0 ? Math.PI : 0) + 0.12);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** 등대 몸통 · 띠 · 문 · 난간 (안 바뀐다) */
function lighthouseBody(ctx: CanvasRenderingContext2D, cx: number, base: number): void {
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.beginPath();
  ctx.ellipse(cx + 8, base, 40, 12, 0, 0, TAU);
  ctx.fill();
  const body = (y0: number, y1: number, w0: number, w1: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - w0, y0);
    ctx.lineTo(cx - w1, y1);
    ctx.lineTo(cx + w1, y1);
    ctx.lineTo(cx + w0, y0);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = "#fbf6ec";
  body(base, base - 110, 26, 17);
  ctx.fillStyle = "#e0584f";
  body(base - 22, base - 42, 24, 22);
  body(base - 70, base - 88, 20.5, 19);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.fillRect(cx + 6, base - 110, 10, 110);
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(cx - 7, base - 20, 14, 20);
  // 난간 · 등실 · 지붕
  ctx.fillStyle = "#5a5f6b";
  ctx.fillRect(cx - 24, base - 114, 48, 6);
}

/** 난파선: 모래에 기울어 박힌 낡은 배 (부러진 돛대, 찢어진 돛) */
export function drawWreck(ctx: CanvasRenderingContext2D): void {
  drawBaked(ctx, "wreck", { x: WRECK.x - 150, y: WRECK.y - 150, w: 300, h: 200 }, wreckBody);
}

function wreckBody(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(WRECK.x, WRECK.y);
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(10, 20, 120, 22, -0.1, 0, TAU);
  ctx.fill();
  ctx.rotate(-0.16);
  // 선체
  ctx.fillStyle = "#7a4f2c";
  ctx.beginPath();
  ctx.moveTo(-118, -18);
  ctx.lineTo(96, -26);
  ctx.quadraticCurveTo(128, -18, 120, 2);
  ctx.quadraticCurveTo(80, 26, -96, 22);
  ctx.quadraticCurveTo(-124, 10, -118, -18);
  ctx.fill();
  ctx.fillStyle = "#5b3a20";
  for (let x = -96; x < 100; x += 30) ctx.fillRect(x, -22, 6, 42);
  // 구멍 난 판자
  ctx.fillStyle = "#3a2616";
  ctx.beginPath();
  ctx.ellipse(-30, 4, 18, 9, 0.2, 0, TAU);
  ctx.fill();
  // 갑판 테두리
  ctx.strokeStyle = "#a8703f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-116, -18);
  ctx.lineTo(96, -26);
  ctx.stroke();
  // 부러진 돛대 + 찢어진 돛
  ctx.strokeStyle = "#5b3a20";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, -22);
  ctx.lineTo(-6, -120);
  ctx.stroke();
  ctx.fillStyle = "rgba(238,228,206,0.92)";
  ctx.beginPath();
  ctx.moveTo(-4, -112);
  ctx.lineTo(52, -70);
  ctx.lineTo(30, -60);
  ctx.lineTo(40, -44);
  ctx.lineTo(2, -46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 갯바위 곁 큰 바위 */
export function drawBoulder(ctx: CanvasRenderingContext2D, b: (typeof BOULDERS)[number]): void {
  drawBaked(ctx, `boulder${b.x},${b.y}`, { x: b.x - b.r * 1.3, y: b.y - b.r * 1.1, w: b.r * 2.6 + 12, h: b.r * 2.1 }, (c) => boulderBody(c, b));
}

function boulderBody(ctx: CanvasRenderingContext2D, b: (typeof BOULDERS)[number]): void {
  ctx.fillStyle = "rgba(60,45,30,0.25)";
  ctx.beginPath();
  ctx.ellipse(b.x + 5, b.y + b.r * 0.55, b.r * 1.1, b.r * 0.4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8f8578";
  ctx.beginPath();
  ctx.moveTo(b.x - b.r, b.y + b.r * 0.5);
  ctx.quadraticCurveTo(b.x - b.r * 1.1, b.y - b.r * 0.6, b.x - b.r * 0.2, b.y - b.r * 0.95);
  ctx.quadraticCurveTo(b.x + b.r * 0.9, b.y - b.r * 0.9, b.x + b.r, b.y + b.r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#aaa194";
  ctx.beginPath();
  ctx.ellipse(b.x - b.r * 0.25, b.y - b.r * 0.45, b.r * 0.5, b.r * 0.3, -0.3, 0, TAU);
  ctx.fill();
}
