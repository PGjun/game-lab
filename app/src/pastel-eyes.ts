/** 미리보기 페이지 전용: 파스텔 시안의 눈 (마을 게임에는 안 쓴다) */
const EYES = [0.371, 0.585];
const EYE_Y = 0.634;

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPastelEyes(ctx: CanvasRenderingContext2D, x: number, y: number, look: { x: number; y: number }) {
  const eyeY = y - 16 + (EYE_Y - 0.16) * (32 / 0.69);
  for (const eye of EYES) {
    const eyeX = x - 19 + (eye - 0.06) * (38 / 0.86);
    ellipse(ctx, eyeX + look.x, eyeY + look.y, 2.8, 3.2, "#fff8ed");
    ellipse(ctx, eyeX + look.x * 2.3, eyeY + look.y * 2.3, 1.65, 1.85, "#674941");
  }
}
