const TAU = Math.PI * 2;

export function drawOctopus(ctx: CanvasRenderingContext2D, body: string, accent: string, dark: boolean, longArms = false) {
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const reach = i % 4;
    const endX = -0.13 - reach * (longArms ? 0.115 : 0.089);
    const endY = side * (0.27 - reach * 0.046);
    ctx.strokeStyle = i % 2 === 0 && !dark ? accent : body;
    ctx.lineWidth = longArms ? 0.048 : 0.067;
    ctx.beginPath();
    ctx.moveTo(0.06, side * 0.07);
    ctx.bezierCurveTo(-0.08, side * (0.04 + reach * 0.036), endX + 0.08, endY + side * 0.09, endX, endY);
    ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0.17, -0.025, 0.24, longArms ? 0.135 : 0.18, -0.16, 0, TAU);
  ctx.fill();
  if (!dark) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0.19, -0.105, 0.10, 0.035, -0.15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#50323a";
    ctx.beginPath();
    ctx.arc(0.045, -0.08, 0.026, 0, TAU);
    ctx.fill();
  }
}

export function drawSquid(ctx: CanvasRenderingContext2D, body: string, fin: string, dark: boolean) {
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-0.48, 0);
  ctx.quadraticCurveTo(-0.26, -0.24, -0.11, -0.13);
  ctx.lineTo(-0.2, 0);
  ctx.lineTo(-0.11, 0.13);
  ctx.quadraticCurveTo(-0.26, 0.24, -0.48, 0);
  ctx.fill();

  ctx.strokeStyle = fin;
  ctx.lineWidth = 0.032;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0.19, side * 0.024);
    ctx.quadraticCurveTo(0.38, side * 0.11, 0.5, side * 0.026);
    ctx.moveTo(0.19, side * 0.06);
    ctx.quadraticCurveTo(0.31, side * 0.15, 0.38, side * 0.12);
    ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-0.46, 0);
  ctx.bezierCurveTo(-0.32, -0.10, -0.13, -0.16, 0.1, -0.11);
  ctx.quadraticCurveTo(0.23, -0.075, 0.23, 0);
  ctx.quadraticCurveTo(0.23, 0.075, 0.1, 0.11);
  ctx.bezierCurveTo(-0.13, 0.16, -0.32, 0.1, -0.46, 0);
  ctx.fill();
  if (!dark) {
    ctx.fillStyle = "#51384c";
    ctx.beginPath();
    ctx.arc(0.16, -0.031, 0.027, 0, TAU);
    ctx.fill();
  }
}
