const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/**
 * 심술 밤송이: 가시 → 밤 → 밝은 엉덩이 → 화난 눈.
 * frosty: 얼어서 파랗게, flash: 하얗게 번쩍
 */
export function drawBurr(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, frosty = false, flash = false,
): void {
  const spikes = Math.round(r * 1.3);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = flash ? "#ffffff" : frosty ? "#7aa6c9" : "#7a5230";
  ctx.lineWidth = Math.max(2, r * 0.17);
  ctx.beginPath();
  for (let k = 0; k < spikes; k++) {
    const a = rot + (k / spikes) * TAU;
    ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.lineTo(x + Math.cos(a) * (r + r * 0.45), y + Math.sin(a) * (r + r * 0.45));
  }
  ctx.stroke();

  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  g.addColorStop(0, flash ? "#ffffff" : frosty ? "#e2f2ff" : "#eab577");
  g.addColorStop(1, flash ? "#ffc1c8" : frosty ? "#6f9cc4" : "#8a5426");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = frosty ? "rgba(230,245,255,0.8)" : "rgba(246,222,176,0.9)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.85, r * 0.42, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 화난 눈
  const ex = r * 0.35;
  const er = r * 0.24;
  ctx.fillStyle = "#ffffff";
  circle(ctx, x - ex, y - r * 0.1, er);
  circle(ctx, x + ex, y - r * 0.1, er);
  ctx.fillStyle = "#3b2614";
  circle(ctx, x - ex, y - r * 0.05, er * 0.55);
  circle(ctx, x + ex, y - r * 0.05, er * 0.55);
  ctx.strokeStyle = "#3b2614";
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y - r * 0.48);
  ctx.lineTo(x - r * 0.15, y - r * 0.28);
  ctx.moveTo(x + r * 0.62, y - r * 0.48);
  ctx.lineTo(x + r * 0.15, y - r * 0.28);
  ctx.stroke();
}
