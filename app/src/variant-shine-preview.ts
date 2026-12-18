// 빛나는 물고기 모습 후보 (시안 안에서만 그린다: 게임 물고기 그림 위에 효과를 얹는다)
import { drawFish } from "../../games/fish/src/fishart";
import { COLOR_PALETTES } from "../../games/fish/src/fishes";
import { t } from "../../games/fish/src/texts";

type Look = { name: string; stars: boolean; glow: boolean; sheen: boolean };
const LOOKS: Look[] = [
  { name: "보통", stars: false, glow: false, sheen: false },
  { name: "A 반짝 별", stars: true, glow: false, sheen: false },
  { name: "B 빛 테두리", stars: false, glow: true, sheen: false },
  { name: "C 빛 훑기", stars: false, glow: false, sheen: true },
  { name: "A+C", stars: true, glow: false, sheen: true },
  { name: "A+B+C", stars: true, glow: true, sheen: true },
];
/** 고등어 · 고래상어 · 무지개 물고기 · 문어 */
const FISH = [13, 31, 32, 35];

const colorBox = document.querySelector<HTMLSelectElement>(".vs-color")!;
colorBox.add(new Option("보통 색", "0"));
for (let v = 1; v <= COLOR_PALETTES; v++) colorBox.add(new Option(t()[`v${v}` as "v1"], String(v)));

const off = document.createElement("canvas");
const octx = off.getContext("2d")!;

/** 네 갈래 반짝이 */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function shinyFish(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, v: number, look: Look, time: number) {
  const k = 2;
  const w = Math.ceil(len * 1.4);
  const h = Math.ceil(len * 1.0);
  off.width = w * k;
  off.height = h * k;
  octx.setTransform(k, 0, 0, k, 0, 0);
  drawFish(octx, sp, w / 2, h / 2, len, v);
  if (look.sheen) {
    // 몸 위를 비스듬한 빛 띠가 지나간다 (그림이 있는 곳에만)
    const p = ((time * 0.45) % 1.6) - 0.3;
    const cx = p * w;
    const g = octx.createLinearGradient(cx - len * 0.25, 0, cx + len * 0.25, h * 0.3);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,240,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    octx.globalCompositeOperation = "source-atop";
    octx.fillStyle = g;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = "source-over";
  }
  ctx.save();
  if (look.glow) {
    ctx.shadowColor = "rgba(255, 226, 120, 0.95)";
    ctx.shadowBlur = Math.max(4, len * 0.12);
  }
  ctx.drawImage(off, x - w / 2, y - h / 2, w, h);
  ctx.restore();
  if (look.stars) {
    ctx.save();
    ctx.fillStyle = "#fff6c8";
    const spots = [[-0.42, -0.28], [0.3, -0.34], [0.46, 0.18], [-0.18, 0.3]];
    spots.forEach(([sx, sy], i) => {
      const tw = Math.max(0, Math.sin(time * 3 + i * 1.7));
      if (tw > 0.05) star(ctx, x + sx * len, y + sy * len, (0.05 + 0.06 * tw) * len);
    });
    ctx.restore();
  }
}

function setup(c: HTMLCanvasElement, cellW: number, cellH: number) {
  const dpr = devicePixelRatio || 1;
  const labelW = 90;
  const W = labelW + cellW * FISH.length;
  const H = cellH * LOOKS.length;
  c.width = W * dpr;
  c.height = H * dpr;
  c.style.width = `${W}px`;
  c.style.height = `${H}px`;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H, labelW };
}

const big = setup(document.querySelector<HTMLCanvasElement>(".vs-big")!, 150, 100);
const small = setup(document.querySelector<HTMLCanvasElement>(".vs-small")!, 80, 44);

function draw(s: typeof big, cellW: number, cellH: number, len: number, time: number) {
  const { ctx, W, H, labelW } = s;
  ctx.clearRect(0, 0, W, H);
  const v = Number(colorBox.value);
  LOOKS.forEach((look, r) => {
    ctx.fillStyle = r % 2 ? "#d6e9ee" : "#cfe3e8";
    ctx.fillRect(0, r * cellH, W, cellH);
    ctx.fillStyle = "#62473e";
    ctx.font = "13px system-ui";
    ctx.textBaseline = "middle";
    ctx.fillText(look.name, 8, r * cellH + cellH / 2);
    FISH.forEach((sp, i) => shinyFish(ctx, sp, labelW + cellW * i + cellW / 2, r * cellH + cellH / 2, len, v, look, time + i * 0.4));
  });
}

function frame(now: number) {
  const time = now / 1000;
  draw(big, 150, 100, 96, time);
  draw(small, 80, 44, 48, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
