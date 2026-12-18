import { drawFish } from "../../games/fish/src/fishart";

function drawClownfish(ctx: CanvasRenderingContext2D, x: number, y: number, len: number) {
  const profile = new Path2D("M-35 0 Q-23 -20 -2 -25 C22 -29 42 -16 49 -4 Q55 3 48 10 C33 27 6 29 -12 20 Q-26 14 -35 7Z");
  const fill = (color: string, path: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(len / 126, len / 126);
  fill("#bb6650", "M-33 0 Q-49 -15 -61 -13 Q-65 -7 -59 3 Q-65 14 -60 19 Q-46 18 -33 7Z M-24 -15 Q-17 -32 -5 -32 Q10 -34 20 -23Z M-12 18 Q-17 29 -5 30 L9 24Z");
  ctx.fillStyle = "#e69a59";
  ctx.fill(profile);
  ctx.save();
  ctx.clip(profile);
  fill("#f4b67b", "M-35 7 Q-9 12 9 9 Q34 12 52 5 Q42 29 5 28 Q-21 24 -35 7Z");
  fill("#995e4a", "M-29 -22 Q-17 -6 -25 17 L-13 26 Q-4 1 -15 -29Z M6 -30 Q19 -11 11 28 L25 28 Q33 0 19 -30Z");
  fill("#f6e6c8", "M-26 -24 Q-14 -6 -22 19 L-16 23 Q-8 1 -19 -29Z M10 -30 Q23 -10 15 29 L22 29 Q30 0 16 -30Z");
  fill("#c97a50", "M28 3 Q16 2 12 13 Q23 16 32 8Z");
  ctx.restore();
  for (const [ex, ey, r, color] of [[37, -7, 5.2, "#fff1d3"], [37.5, -7, 3.3, "#423842"], [38.3, -8.2, 1.1, "#fffaf0"]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const design = document.querySelector<HTMLCanvasElement>("#design")!.getContext("2d")!;
design.scale(2, 2);
drawClownfish(design, 80, 47, 126);

const scale = document.querySelector<HTMLCanvasElement>("#scale")!.getContext("2d")!;
scale.scale(2, 2);
drawFish(scale, 7, 43, 47, 48);
drawClownfish(scale, 113, 47, 48);
