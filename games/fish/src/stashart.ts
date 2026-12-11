/** 개인 창고 상자 그림: (x, y) 는 상자 밑 가운데 */

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function drawStash(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(60,43,31,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // 몸통: 짙은 테두리 위에 나무판 두 줄
  rounded(ctx, -24, -27, 48, 27, 4, "#795443");
  rounded(ctx, -22, -25, 44, 23, 3, "#ac7853");
  rounded(ctx, -22, -14.5, 44, 1.6, 0.8, "#966449");
  // 뚜껑: 둥근 지붕 + 밝은 윗면
  ctx.fillStyle = "#795443";
  ctx.beginPath();
  ctx.moveTo(-25, -26);
  ctx.lineTo(-25, -33);
  ctx.quadraticCurveTo(-25, -43, 0, -43);
  ctx.quadraticCurveTo(25, -43, 25, -33);
  ctx.lineTo(25, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#bf8d63";
  ctx.beginPath();
  ctx.moveTo(-23, -28);
  ctx.lineTo(-23, -33);
  ctx.quadraticCurveTo(-23, -41, 0, -41);
  ctx.quadraticCurveTo(23, -41, 23, -33);
  ctx.lineTo(23, -28);
  ctx.closePath();
  ctx.fill();

  // 금속 띠 두 줄과 자물쇠
  for (const band of [-15, 11]) {
    rounded(ctx, band, -42, 4, 41, 1.2, "#966449");
    rounded(ctx, band + 0.6, -41, 2.8, 39, 1, "#efc47f");
  }
  rounded(ctx, -4.5, -31, 9, 10, 2, "#996842");
  rounded(ctx, -3.5, -30, 7, 8, 1.6, "#efc47f");
  rounded(ctx, -1, -27.5, 2, 3.2, 1, "#795443");
  ctx.restore();
}
