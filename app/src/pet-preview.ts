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

const kinds = [5, 4, 0, 2, 3, 1];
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
    drawKid(ctx, { x: 61, y: 65 }, 0, 0, {
      look: { x: 0.8, y: 0.5 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
    });
    drawPet(ctx, kinds[i], x, 81, facing, elapsed, { step, stride: walking ? 1 : 0, eat: false, happy: false });
  });
  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
