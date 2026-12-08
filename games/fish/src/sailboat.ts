import { PIER, SAILBOAT } from "./world";

const TAU = Math.PI * 2;

/**
 * 선착장 끝에 매어 둔 돛단배 (꾸밈, 못 탄다): 물에 살랑 흔들리고, 말아 둔 돛 · 깃발 · 밧줄.
 * 타는 배(통통배)는 boat.ts
 */
export function drawSailboat(ctx: CanvasRenderingContext2D, t: number): void {
  const { x, len } = SAILBOAT;
  const y = SAILBOAT.y + Math.sin(t * 1.3) * 2;
  const half = len / 2;
  // 밧줄 (선착장 기둥 → 뱃머리)
  const post = { x: PIER.end.x + PIER.end.w - 2, y: PIER.end.y + PIER.end.h - 12 };
  ctx.strokeStyle = "#d9c3a0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(post.x, post.y);
  ctx.quadraticCurveTo((post.x + x - half) / 2, y + 16, x - half + 10, y + 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.9) * 0.025);
  // 물 그림자 + 물결
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.beginPath();
  ctx.ellipse(4, 14, half + 4, 14, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 14, half + 10 + Math.sin(t * 2) * 2, 16, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  // 배 옆판 (뾰족한 앞, 둥근 뒤)
  const hull = (dy: number, k: number) => {
    ctx.beginPath();
    ctx.moveTo(-half, dy - 8 * k);
    ctx.quadraticCurveTo(-half * 0.55, dy + 14 * k, 0, dy + 14 * k);
    ctx.quadraticCurveTo(half * 0.9, dy + 14 * k, half, dy - 4 * k);
    ctx.quadraticCurveTo(half * 0.95, dy - 16 * k, 0, dy - 16 * k);
    ctx.quadraticCurveTo(-half * 0.6, dy - 16 * k, -half, dy - 8 * k);
    ctx.fill();
  };
  ctx.fillStyle = "#4f86a8";
  hull(4, 1);
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(-half * 0.8, 6, len * 0.82, 3);
  // 갑판
  ctx.fillStyle = "#c48b55";
  hull(-2, 0.72);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const px of [-half * 0.45, half * 0.35]) {
    ctx.moveTo(px, -12);
    ctx.lineTo(px, 8);
  }
  ctx.stroke();
  // 돛대 + 말아 둔 돛 + 깃발
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(-3, -70, 5, 70);
  ctx.fillStyle = "#fff3dc";
  ctx.beginPath();
  ctx.roundRect(-2, -14, half * 0.75, 8, 4);
  ctx.fill();
  ctx.strokeStyle = "#d9c3a0";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const k of [0.25, 0.5, 0.75]) {
    ctx.moveTo(-2 + half * 0.75 * k, -14);
    ctx.lineTo(-2 + half * 0.75 * k, -6);
  }
  ctx.stroke();
  const wave = Math.sin(t * 4) * 3;
  ctx.fillStyle = "#ff8fa3";
  ctx.beginPath();
  ctx.moveTo(2, -70);
  ctx.quadraticCurveTo(12, -66 + wave, 22, -62 + wave);
  ctx.lineTo(2, -55);
  ctx.fill();
  ctx.restore();
}
