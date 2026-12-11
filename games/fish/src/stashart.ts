import { fill, oval } from "./gardenart";

/** 개인 창고 상자 그림 (둥근 뚜껑 나무 상자): (x, y) 는 상자 밑 가운데 */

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
  oval(ctx, 0, 1, 26, 5, "#46321430");
  // 몸통 · 둥근 뚜껑 · 뚜껑 이음새
  rounded(ctx, -23, -20, 46, 21, 4, "#bf8e64");
  fill(ctx, "#ce9d72", "M-23 -18 L-23 -25 Q-23 -36 0 -36 Q23 -36 23 -25 L23 -18Z");
  rounded(ctx, -23, -19, 46, 3, 1.5, "#a67350");
  // 황동 잠금쇠
  rounded(ctx, -5, -21, 10, 9, 2, "#efd09a");
  rounded(ctx, -1, -18, 2, 3, 1, "#936845");
  ctx.restore();
}
