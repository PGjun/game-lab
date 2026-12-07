import { startLoop, isDown } from "@party/core";
import starUrl from "@party/assets/images/star.svg";

const canvas = document.querySelector<HTMLCanvasElement>("#game")!;
const ctx = canvas.getContext("2d")!;

const star = new Image();
star.src = starUrl;

const pos = { x: 100, y: 100 };
const SPEED = 300;

startLoop((dt) => {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;

  if (isDown("ArrowLeft")) pos.x -= SPEED * dt;
  if (isDown("ArrowRight")) pos.x += SPEED * dt;
  if (isDown("ArrowUp")) pos.y -= SPEED * dt;
  if (isDown("ArrowDown")) pos.y += SPEED * dt;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(star, pos.x, pos.y, 64, 64);
});
