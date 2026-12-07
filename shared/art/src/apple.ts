const TAU = Math.PI * 2;

/** 빨간 사과 (꼭지 + 잎) */
export function drawAppleFruit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#ffb3b8");
  g.addColorStop(1, "#d9404f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = Math.max(2, r * 0.2);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - r + 2);
  ctx.lineTo(x + 2, y - r - r * 0.35);
  ctx.stroke();
  ctx.fillStyle = "#6fbf4f";
  ctx.beginPath();
  ctx.ellipse(x + r * 0.5, y - r - r * 0.2, r * 0.43, r * 0.21, -0.5, 0, TAU);
  ctx.fill();
}
