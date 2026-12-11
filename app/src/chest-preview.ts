import { BLOB_R, drawFlowers, fillLawn } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";
import { fill, oval } from "../../games/fish/src/gardenart";

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function woodChest(ctx: CanvasRenderingContext2D) {
  oval(ctx, 0, 1, 26, 5, "#46321430");
  rounded(ctx, -23, -20, 46, 21, 4, "#bf8e64");
  fill(ctx, "#ce9d72", "M-23 -18 L-23 -25 Q-23 -36 0 -36 Q23 -36 23 -25 L23 -18Z");
  rounded(ctx, -23, -19, 46, 3, 1.5, "#a67350");
  rounded(ctx, -5, -21, 10, 9, 2, "#efd09a");
  rounded(ctx, -1, -18, 2, 3, 1, "#936845");
}

function greenChest(ctx: CanvasRenderingContext2D) {
  oval(ctx, 3, 1, 32, 5, "#46321430");
  fill(ctx, "#ae936a", "M18 -15 L29 -24 L29 -9 Q29 -6 26 -4 L18 0Z");
  rounded(ctx, -28, -18, 50, 18, 4, "#e2c398");
  fill(ctx, "#93b6a1", "M-30 -21 L-19 -29 Q-18 -30 -15 -30 L26 -30 Q30 -30 31 -27 L21 -18 L-28 -18Z");
  fill(ctx, "#678f7b", "M21 -21 L31 -27 L31 -20 L21 -14Z");
  rounded(ctx, -30, -22, 53, 8, 3, "#7fa68f");
  rounded(ctx, -12, -13, 17, 7, 2, "#bea37e");
  rounded(ctx, -9, -11, 11, 3, 1.5, "#f5e2bf");
}

function render(id: string, draw: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = document.querySelector<HTMLCanvasElement>(id)!.getContext("2d")!;
  ctx.scale(2, 2);
  fillLawn(ctx, 0, 0, 280, 120);
  drawFlowers(ctx, [
    { x: 62, y: 74, c: "#fff1b4", s: 0.75 },
    { x: 228, y: 59, c: "#fff5e6", s: 0.7 },
  ]);
  ctx.save();
  ctx.translate(166, 82);
  draw(ctx);
  ctx.restore();
  drawKid(ctx, { x: 98, y: 82 - BLOB_R }, 0, 0, {
    look: { x: 0.8, y: 0.3 }, hair: 2, eye: 0, blush: 0, shape: 0,
    outfit: -1, hat: -1, step: 0, stride: 0,
  });
}

render("#wood-chest", woodChest);
render("#green-chest", greenChest);
