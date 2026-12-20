import { drawFlowers, fillLawn, makeFlowers } from "@party/art";
import { drawKid } from "../../games/fish/src/kid";

import { Heart } from "lucide";
import { drawFish } from "../../games/fish/src/fishart";
import { drawPet, petTop } from "../../games/fish/src/petart";
import { iconImage } from "@party/ui";

const scenes = [...document.querySelectorAll("canvas")].map((canvas) => canvas.getContext("2d")!);
const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-mode]")];
const heart = iconImage(Heart, "#ff6b8a", "#ff6b8a", 2.4);
const lawn = document.createElement("canvas");
lawn.width = 320;
lawn.height = 112;
const ground = lawn.getContext("2d")!;
fillLawn(ground, 0, 0, lawn.width, lawn.height);
drawFlowers(ground, makeFlowers(-20, -20, 360, 152, 24));

const kinds = ["rabbit", 5, 4, 0, 2, 3, 1, 6, 7, 8] as const;
const kid = {
  look: { x: 0.8, y: 0.5 }, hair: 2, eye: 0, blush: 0, shape: 0, outfit: -1, hat: -1, step: 0, stride: 0,
};
/** 웃는 눈 (게임 petEye 의 기쁜 눈과 같은 모양) */
function drawSmileEye(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(x - rx, y);
  ctx.quadraticCurveTo(x, y - 2.6, x + rx, y);
  ctx.lineCap = "round";
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** 버린 물고기 (게임 render.ts 의 바닥 물고기와 같은 모양) */
function drawGroundFish(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const len = 18;
  ctx.fillStyle = "rgba(60,40,20,0.18)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, len * 0.45, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFish(ctx, 0, x, y, len);
}

/** 머리 위 하트 (게임 render.ts 의 펫 하트와 같은 모양) */
function drawPetHeart(ctx: CanvasRenderingContext2D, x: number, y: number, top: number, t: number) {
  if (!heart.complete) return;
  const cy = Math.max(14, y - top - 14 - Math.sin(t * 6) * 2);
  ctx.save();
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#ff6b8a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, cy, 12, 0, Math.PI * 2);
  ctx.moveTo(x - 4, cy + 10.5);
  ctx.lineTo(x, cy + 16);
  ctx.lineTo(x + 4, cy + 10.5);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(heart, x - 8, cy - 8, 16, 16);
  ctx.restore();
}

function drawRabbit(ctx: CanvasRenderingContext2D, phase: number, happy: boolean) {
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
  const hop = happy ? Math.abs(Math.sin(elapsed * 9)) : mode !== "stop" ? Math.max(0, Math.sin(phase)) : 0;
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
    if (happy) drawSmileEye(ctx, x, -18, 1.65, ink);
    else oval(x, -18, 1.65, 2.1, ink);
    oval(x + (x === 4 ? -2 : 2), -14.6, 2.5, 1.4, "#fac1b8");
  }
  oval(10.5, -15.5, 1.6, 1.1, "#cc8584");
  oval(9.6, -13.9, 1.2, .5, ink, -.45);
  oval(11.4, -13.9, 1.2, .5, ink, .45);
}

type Mode = "stop" | "walk" | "run" | "eat" | "happy";
let mode: Mode = matchMedia("(prefers-reduced-motion: reduce)").matches ? "stop" : "walk";
let elapsed = 0;
let previous = 0;
let distance = 0;
let step = 0;
let rabbitPhase = 0;

function updateButtons() {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
}
updateButtons();
for (const button of buttons) {
  button.addEventListener("click", () => {
    mode = button.dataset.mode as Mode;
    updateButtons();
  });
}

function draw(now: number) {
  const dt = previous ? Math.min(now - previous, 50) / 1000 : 0;
  previous = now;
  const moving = mode === "walk" || mode === "run";
  const happy = mode === "happy";
  const eating = mode === "eat";
  const running = mode === "run";
  if (moving || happy || eating) elapsed += dt;
  if (moving) {
    distance = (distance + dt * (running ? 65 : 34)) % 250;
    step += dt * (running ? 18 : 12);
    rabbitPhase += dt * (running ? 15 : 10);
  }
  const facing = distance < 125 ? 1 : -1;
  const x = 124 + (facing === 1 ? distance : 250 - distance);

  scenes.forEach((ctx, i) => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    const kind = kinds[i];
    drawKid(ctx, { x: 61, y: 65 }, 0, 0, kid);
    if (typeof kind === "number") {
      // 먹기: 게임처럼 바닥에 누운 물고기 앞에서 (펫 발 앞 10)
      if (eating) drawGroundFish(ctx, x + facing * 10, 81);
      drawPet(ctx, kind, x, 81, facing, elapsed, { step, stride: moving ? 1 : 0, eat: eating, happy });
    } else {
      ctx.save();
      ctx.translate(x, 81);
      ctx.scale(facing, 1);
      drawRabbit(ctx, rabbitPhase, happy);
      ctx.restore();
    }
    if (happy) drawPetHeart(ctx, x, 81, typeof kind === "number" ? petTop(kind) : 28, elapsed);
  });
  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
