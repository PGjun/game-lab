import { BENCH_DECO, decoFoot, decoRect, FURN_DECO, GARDEN_DECO, LANTERN_DECO, TENT_DECO, type Deco } from "./decos";
import { furnCanvas } from "./furnart";
import { cropStage } from "./crops";
import { cropArt, drawPlant, drawTent, oval } from "./gardenart";
import { drawBench, drawLantern } from "./plaza";
import { BENCH_HALF } from "./world";

let fineSoil: [Path2D, Path2D] | undefined;
function drawFineSoil(ctx: CanvasRenderingContext2D) {
  if (!fineSoil) {
    fineSoil = [new Path2D(), new Path2D()];
    for (let i = 0; i < 80; i++) {
      const x = 4 + (i * 17.13 + i * i * 0.29) % 56;
      const y = 4 + (i * 10.81 + i * i * 0.37) % 56;
      const r = 0.55 + i % 7 * 0.14;
      const path = fineSoil[i % 4 === 0 ? 1 : 0];
      path.moveTo(x + r, y);
      path.ellipse(x, y, r, r * 0.54, 0, 0, 2 * Math.PI);
    }
  }
  ctx.fillStyle = "#684836";
  ctx.fill(fineSoil[0]);
  ctx.fillStyle = "#926b50";
  ctx.fill(fineSoil[1]);
}
const TAU = Math.PI * 2;

/** 장식품 그림. 벤치·등불은 마을에 원래 있는 것과 같은 그림 */

const shadow = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number) => {
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 2, rx, 4, 0, 0, TAU);
  ctx.fill();
};

/** 꽃 화분: 테라코타 화분 + 잎 + 꽃 셋 (t: 살랑) */
function pot(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  shadow(ctx, x, y, 11);
  const sway = Math.sin(t * 1.6 + x * 0.05) * 1.2;
  // 잎
  ctx.fillStyle = "#6fbf5a";
  for (const [dx, dy, a] of [[-6, -20, -0.6], [6, -21, 0.6], [0, -24, 0]] as const) {
    ctx.beginPath();
    ctx.ellipse(x + dx + sway * 0.5, y + dy, 3.5, 7, a, 0, TAU);
    ctx.fill();
  }
  // 꽃
  const flowers = [[-7, -28, "#ff8fab"], [7, -29, "#ffd166"], [sway, -33, "#ff6b8a"]] as const;
  for (const [dx, dy, c] of flowers) {
    ctx.fillStyle = c;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      ctx.beginPath();
      ctx.arc(x + dx + sway + Math.cos(a) * 3, y + dy + Math.sin(a) * 3, 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "#fff3d1";
    ctx.beginPath();
    ctx.arc(x + dx + sway, y + dy, 1.6, 0, TAU);
    ctx.fill();
  }
  // 화분
  ctx.fillStyle = "#d97a4a";
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 14);
  ctx.lineTo(x + 10, y - 14);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x - 7, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c0623a";
  ctx.beginPath();
  ctx.roundRect(x - 11.5, y - 17, 23, 5, 2);
  ctx.fill();
}

/** 나무 울타리 한 칸 (옆 칸 울타리와 이어지게 칸 끝까지) */
function fence(ctx: CanvasRenderingContext2D, x: number, y: number) {
  shadow(ctx, x, y, 16);
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(x - 16, y - 17, 32, 4);
  ctx.fillRect(x - 16, y - 9, 32, 4);
  for (const dx of [-11, 11]) {
    ctx.fillStyle = "#a8703f";
    ctx.beginPath();
    ctx.moveTo(x + dx - 3, y);
    ctx.lineTo(x + dx - 3, y - 20);
    ctx.lineTo(x + dx, y - 24);
    ctx.lineTo(x + dx + 3, y - 20);
    ctx.lineTo(x + dx + 3, y);
    ctx.closePath();
    ctx.fill();
  }
}

/** 장식품 하나를 그 칸에 (kind: decos.ts 의 DECO_KINDS 순서) */
export function drawDeco(ctx: CanvasRenderingContext2D, d: Pick<Deco, "kind" | "cx" | "cy" | "plants" | "color">, night: number, t: number, now = 0, activePlot = -1): void {
  const p = decoFoot(d);
  if (d.kind === 0) pot(ctx, p.x, p.y, t);
  else if (d.kind === 1) fence(ctx, p.x, p.y);
  else if (d.kind === BENCH_DECO) drawBench(ctx, { x: p.x, y: p.y - 6, face: { x: 0, y: 1 }, log: false });
  else if (d.kind === LANTERN_DECO) drawLantern(ctx, { x: p.x - 4, y: p.y }, night);
  else if (d.kind === GARDEN_DECO) {
    const r = decoRect(d.kind, d.cx, d.cy);
    ctx.fillStyle = "#795641";
    ctx.beginPath();
    ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 6);
    ctx.fill();
    ctx.save();
    ctx.translate(r.x, r.y);
    drawFineSoil(ctx);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      const plant = d.plants?.[i];
      const x = r.x + (i % 2 + 0.5) * r.w / 2;
      const y = r.y + (Math.floor(i / 2) + 0.5) * r.h / 2;
      if (plant?.watered) {
        oval(ctx, x, y + 1, 13, 10, "#5d4031", -0.18);
        oval(ctx, x + 5, y + 7, 4, 2, "#876653", -0.3);
      }
      if (i === activePlot) {
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 12, 7, 0, 0, TAU);
        ctx.strokeStyle = "#fff1be";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      if (plant) {
        ctx.save();
        ctx.translate(x, y + 4);
        ctx.scale(0.72, 0.72);
        drawPlant(ctx, cropArt[plant.crop], cropStage(plant, now), 0, 0);
        ctx.restore();
      }
    }
  } else if (d.kind === TENT_DECO) {
    ctx.save();
    ctx.translate(p.x - 176, p.y - 118);
    drawTent(ctx, d.color ?? 0);
    ctx.restore();
  }
}

/** 상점·가방에 쓸 작은 그림 (가운데 맞춤) */
export function decoCanvas(kind: number, w: number, h: number, color = 0): HTMLCanvasElement {
  if (kind >= FURN_DECO) return furnCanvas(kind - FURN_DECO, w, h);
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  // 그림 높이: 등불이 가장 크다 (약 40), 벤치는 넓다
  const rect = decoRect(kind, 0, 0);
  const width = kind === BENCH_DECO ? (BENCH_HALF + 10) * 2 : Math.max(36, rect.w);
  const k = Math.min(w / width, h / (kind >= GARDEN_DECO ? 72 : 44));
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  const cell = { kind, cx: 0, cy: 0, color };
  const foot = decoFoot(cell);
  ctx.translate(w / k / 2 - foot.x, h / k - 4 - foot.y);
  drawDeco(ctx, cell, 0, 0);
  return c;
}
