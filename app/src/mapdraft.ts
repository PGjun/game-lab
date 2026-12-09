/** 지도 시안 페이지들이 같이 쓰는 대충 그림: 길 · 가지길 · 집터 · 텃밭 · 큰 글씨 (실제 게임 그림 아님) */

export function road(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number) {
  ctx.lineCap = "round";
  for (const [w, col] of [[46, "#e3c98f"], [36, "#efdcae"]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
}

export function branch(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number) {
  for (const [w, col] of [[30, "#e3c98f"], [22, "#efdcae"]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
}

/** 집터: 울타리 친 마당 + 작은 집 */
export function lot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, i: number) {
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  const roofs = ["#e07a5f", "#6fb7e0", "#f2c14e", "#b48ce0", "#7cc47a", "#ff9db5"];
  const hx = x + w / 2;
  const hy = y + h * 0.62;
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(hx - 40, hy - 34, 80, 52);
  ctx.fillStyle = roofs[i % roofs.length];
  ctx.beginPath();
  ctx.moveTo(hx - 52, hy - 30);
  ctx.lineTo(hx, hy - 72);
  ctx.lineTo(hx + 52, hy - 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a8703f";
  ctx.fillRect(hx - 10, hy - 6, 20, 24);
}

/** 텃밭 한 판: 흙 + 이랑 */
export function plot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = "#b58456";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = "#946a43";
  ctx.lineWidth = 5;
  for (let ry = y + 18; ry < y + h - 8; ry += 26) {
    ctx.beginPath();
    ctx.moveTo(x + 12, ry);
    ctx.lineTo(x + w - 12, ry);
    ctx.stroke();
  }
  ctx.fillStyle = "#7cc47a";
  for (let ry = y + 18; ry < y + h - 8; ry += 26) {
    for (let rx = x + 22; rx < x + w - 14; rx += 30) {
      ctx.beginPath();
      ctx.arc(rx, ry - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#62473e";
  ctx.fillText(text, x, y);
}
