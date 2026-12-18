import { drawFlowers, fillLawn, makeFlowers } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";

import { drawPet } from "../../games/fish/src/petart";

const scenes = [...document.querySelectorAll("canvas")].map((canvas) => canvas.getContext("2d")!);
const toggle = document.querySelector<HTMLButtonElement>("#pet-walk")!;
const lawn = document.createElement("canvas");
lawn.width = 320;
lawn.height = 112;
const ground = lawn.getContext("2d")!;
fillLawn(ground, 0, 0, lawn.width, lawn.height);
drawFlowers(ground, makeFlowers(-20, -20, 360, 152, 24));

const kinds = ["rabbit", 5, 4, 0, 2, 3, 1] as const;
const kid = {
  look: { x: 0.8, y: 0.5 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
};
function drawRabbit(ctx: CanvasRenderingContext2D, phase: number) {
  function oval(x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  const ink = "#503c40";
  ctx.scale(.62, .62);
  oval(0, 0, 17, 4, "#55794940");
  const white = "#fff9ee";
  const hop = walking ? Math.max(0, Math.sin(phase)) : 0;
  ctx.translate(0, -5 * hop);
  oval(-17, -12, 5, 5, white);
  oval(11, -5, 3, 4, "#dec9c0");
  oval(-5, -11, 13, 10, "#f0dfd4");
  oval(-10, -10, 8, 8, white);
  oval(-8 - hop * 3, -3, 6, 3, white, hop * .3);
  oval(5 + hop * 2, -5, 3.4, 5, white, hop * .45);
  for (const side of [-1, 1]) {
    const tilt = side * .23 - .14 - hop * .14;
    const x = 6 + side * 7 - hop;
    oval(x, -33, 4.5, 12, white, tilt);
    oval(x, -33, 2.35, 8.6, "#f4b4b2", tilt);
  }
  oval(7, -19, 13, 11.5, white);
  oval(8, -15, 13.5, 7.5, white);
  for (const x of [4, 16]) {
    oval(x, -18, 1.65, 2.1, ink);
    oval(x + (x === 4 ? -2 : 2), -14.6, 2.5, 1.4, "#fac1b8");
  }
  oval(10.5, -15.5, 1.6, 1.1, "#cc8584");
  oval(9.6, -13.9, 1.2, .5, ink, -.45);
  oval(11.4, -13.9, 1.2, .5, ink, .45);
}

let walking = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let elapsed = 0;
let previous = 0;
function updateButton() {
  toggle.textContent = walking ? "멈추기" : "걷기";
}
updateButton();
toggle.addEventListener("click", () => {
  walking = !walking;
  updateButton();
});

function draw(now: number) {
  if (walking && previous) elapsed += Math.min(now - previous, 50) / 1000;
  previous = now;
  const distance = elapsed * 34 % 250;
  const facing = distance < 125 ? 1 : -1;
  const x = 124 + (facing === 1 ? distance : 250 - distance);
  const step = elapsed * 12;

  scenes.forEach((ctx, i) => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    const kind = kinds[i];
    drawKid(ctx, { x: 61, y: 65 }, 0, 0, kid);
    if (typeof kind === "number") {
      drawPet(ctx, kind, x, 81, facing, elapsed, { step, stride: walking ? 1 : 0, eat: false, happy: false });
    } else {
      ctx.save();
      ctx.translate(x, 81);
      ctx.scale(facing, 1);
      drawRabbit(ctx, elapsed * 10);
      ctx.restore();
    }
  });
  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
