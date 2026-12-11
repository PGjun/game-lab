import { BLOB_R, drawFlowers, fillLawn } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";

const canvas = document.querySelector<HTMLCanvasElement>("#stash")!;
const ctx = canvas.getContext("2d")!;
ctx.scale(2, 2);
fillLawn(ctx, 0, 0, 280, 160);
drawFlowers(ctx, [
  { x: 54, y: 76, c: "#fff1b4", s: 0.8 },
  { x: 62, y: 123, c: "#fff5e6", s: 0.65 },
  { x: 233, y: 82, c: "#fff5e6", s: 0.75 },
  { x: 221, y: 125, c: "#ffd9d1", s: 0.8 },
]);

function round(x: number, y: number, w: number, h: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

// (0, 0) is the bottom center, matching the existing stash sprite.
ctx.save();
ctx.translate(168, 112);
ctx.fillStyle = "rgba(70,50,20,0.2)";
ctx.beginPath();
ctx.ellipse(3, 2, 39, 6, 0, 0, Math.PI * 2);
ctx.fill();

round(-36, -40, 72, 40, 5, "#dcb185");
round(-34, -7, 68, 7, 3, "#b78862");
round(-25, -35, 50, 35, 4, "#a97751");
round(-22, -32, 21, 30, 2, "#be9166");
round(1, -32, 21, 30, 2, "#be9166");
round(-28, -3, 56, 5, 2, "#c59a71");

ctx.fillStyle = "#629580";
ctx.beginPath();
ctx.moveTo(-42, -39);
ctx.quadraticCurveTo(-40, -43, -36, -47);
ctx.lineTo(-19, -59);
ctx.quadraticCurveTo(-15, -62, -10, -62);
ctx.lineTo(10, -62);
ctx.quadraticCurveTo(15, -62, 19, -59);
ctx.lineTo(36, -47);
ctx.quadraticCurveTo(40, -43, 42, -39);
ctx.quadraticCurveTo(43, -35, 38, -35);
ctx.lineTo(-38, -35);
ctx.quadraticCurveTo(-43, -35, -42, -39);
ctx.fill();

round(-7, -23, 14, 7, 2, "#edc47d");
round(-1, -21, 2, 3, 1, "#8f684d");
ctx.restore();

drawKid(ctx, { x: 90, y: 112 - BLOB_R }, 0, 0, {
  look: { x: 0.8, y: 0.3 }, hair: 2, eye: 0, blush: 0, shape: 0,
  outfit: -1, hat: -1, step: 0, stride: 0,
});
