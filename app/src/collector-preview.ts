import { drawFlowers, fillLawn } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";

import { drawBriefcase, drawCollector } from "../../games/fish/src/collectorart";

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

const detail = document.querySelector<HTMLCanvasElement>("#collector-detail")!.getContext("2d")!;
detail.scale(2, 2);
detail.fillStyle = "#e9edda";
detail.fillRect(0, 0, 320, 200);
oval(detail, 159, 93, 108, 75, "#f7f3dd");
drawCollector(detail, 107, 129, 2.95);
drawBriefcase(detail, 233, 176, 2.95);

const scene = document.querySelector<HTMLCanvasElement>("#collector-scale")!.getContext("2d")!;
scene.scale(2, 2);
fillLawn(scene, 0, 0, 320, 108);
drawFlowers(scene, [
  { x: 67, y: 69, c: "#fff1a6", s: 1 }, { x: 76, y: 79, c: "#fff", s: 0.8 },
  { x: 269, y: 69, c: "#ffd1e3", s: 1 }, { x: 282, y: 65, c: "#fff", s: 0.8 },
]);
drawKid(scene, { x: 121, y: 65 }, 0, 0.8, {
  look: { x: 0.55, y: 0.5 }, hair: 2, eye: 0, blush: 0, shape: 0,
  outfit: -1, hat: -1, step: 0, stride: 0,
});
drawCollector(scene, 197, 65, 1);
drawBriefcase(scene, 240, 81, 1);
