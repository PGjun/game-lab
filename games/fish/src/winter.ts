import { BLOB_R } from "@party/art";
import type { Cam } from "./camera";
import { onDeck } from "./decks";
import { drawGlowImage, glowImage } from "./glow";
import { groundAt } from "./island";
import { area } from "./isle/area";
import { glowBulbs, type Bulb } from "./isle/bulbglow";
import { fill, line, oval, round } from "./shiputil";
import type { Vec } from "./types";
import { seeded } from "./world";

const tau = 2 * Math.PI;

const TWINKLE = [[0, "#fffbd8"], [0.35, "#ffdc62ad"], [1, "#ffd55500"]] as const;

function twinkle(ctx: CanvasRenderingContext2D, x: number, y: number, light: number, radius: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = light;
  drawGlowImage(ctx, glowImage(TWINKLE), 0, 0, radius);
  const s = 0.55 + light * 0.65;
  ctx.scale(s, s);
  fill(ctx, "M0 -8 Q1 -1 6 0 Q1 1 0 8 Q-1 1 -6 0 Q-1 -1 0 -8Z", "#fffef0");
  ctx.restore();
}

/** 큰 트리에 단 구슬 */
const BALLS = [
  [-7,-148,"#e95449"], [16,-117,"#f5b543"], [-21,-114,"#e65350"],
  [-36,-83,"#ffd16a"], [-6,-77,"#e95449"], [30,-83,"#fff4d4"],
  [-48,-49,"#ee6658"], [-22,-43,"#fff4d4"], [14,-45,"#ffc94f"], [48,-51,"#e95449"],
] as const;
/** 구슬 빛 (트리 밑동에서) */
export const BALL_BULBS = BALLS.map(([x, y, col]): Bulb => [x, y, 24, col]);

export function christmasTree(ctx: CanvasRenderingContext2D, old: Vec & { s: number }, t: number) {
  ctx.save();
  ctx.translate(old.x, old.y + 28 * old.s);
  oval(ctx, 4, 0, 74, 19, "rgba(70,50,20,.22)");
  round(ctx, -14, -50, 28, 51, 5, "#8f5f35");
  // 가지 끝을 둥글게 접은 네 층의 전나무
  for (const [width, y, color] of [
    [85, -32, "#367e50"], [72, -67, "#409356"], [57, -101, "#4fa35d"], [38, -135, "#6fbb72"],
  ] as const) {
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(width / 80, 0.65 + width / 240);
    fill(ctx, "M-4 -71 Q0 -79 4 -71 Q32 -29 78 -3 Q88 6 61 8 Q47 18 31 12 Q14 23 0 16 Q-15 23 -31 12 Q-52 17 -61 8 Q-87 6 -78 -3 Q-38 -32 -4 -71Z", color);
    fill(ctx, "M-77 -4 L-61 -15 Q-46 -7 -31 -9 Q-20 -5 0 -7 Q19 -3 34 -10 Q51 -7 60 -15 L77 -4 Q62 1 47 -2 Q32 5 19 0 Q1 6 -17 0 Q-38 6 -53 -2 Q-67 1 -77 -4Z", "#f7fcff");
    ctx.restore();
  }
  // 장식 구슬 사이로 늘어지는 전구 줄
  for (const [w, y, bend] of [[28,-141,10], [43,-108,14], [58,-74,17], [71,-40,17]]) {
    line(ctx, `M${-w} ${y} q${w} ${bend * 2} ${2*w} 0`, "#f2c465", 2);
    const n = Math.round(w / 8);
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const bx = w * (2 * f - 1), by = y + 4 * bend * f * (1 - f);
      oval(ctx, bx, by, 2.7, 2.7, i % 2 ? "#fff9ce" : "#ffdb69");
      const light = (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.4 + y)) ** 16;
      if (light > 0.04) twinkle(ctx, bx, by, light, 14);
    }
  }
  for (const [x, y, color] of BALLS) {
    oval(ctx, x, y, 6, 6, color);
    oval(ctx, x - 2, y - 2, 1.7, 1.7, "#fff7dc");
  }
  glowBulbs(ctx, BALL_BULBS, t);
  ctx.translate(0, -193);
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.25);
  twinkle(ctx, 0, 0, 0.55 + 0.45 * pulse, 39);
  fill(ctx, "M0 -20 L6 -7 L21 -6 L10 4 L13 19 L0 12 L-13 19 L-10 4 L-21 -6 L-6 -7Z", "#ffcf4d");
  fill(ctx, "M0 -20 V1 L-21 -6 L-6 -7Z", "#fff1a0");
  twinkle(ctx, 0, 0, 0.4 + 0.6 * pulse, 16);
  twinkle(ctx, 20, -13, pulse ** 12, 12);
  twinkle(ctx, -23, 6, (1 - pulse) ** 12, 10);
  ctx.restore();
}

/** 눈 내리는 곳: CELL 칸마다 얼마나 내리나 (0~1). 눈땅 위에서 내리고, 눈이 걷힌 남쪽으로 갈수록 드물어진다 */
const CELL = 50;
let falling: { x0: number; y0: number; w: number; h: number; k: Float32Array } | undefined;
function snowGrid() {
  const { x0, y0, x1, y1 } = area("hull").box;
  const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((y1 - y0) / CELL), one = new Uint8Array(w * h), k = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) * CELL, y = y0 + (j + 0.5) * CELL;
    if (area("hull").has(x, y) && !area("thaw").has(x, y)) one[j * w + i] = 1;
  }
  const R = 3;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let sum = 0;
    for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (i + u >= 0 && i + u < w && j + v >= 0 && j + v < h) sum += one[(j + v) * w + i + u];
    k[j * w + i] = sum / (2 * R + 1) ** 2;
  }
  return { x0, y0, w, h, k };
}
/** 눈송이 밝기 단계: 같은 단계는 한 번에 칠한다 */
const SNOW_LAYERS = 4;
/** 눈송이는 TILE 네모 하나만 정해 두고 마을에 이어 붙인다 */
const TILE = 900;
const random = seeded(1225);
const flakes = Array.from({ length: Math.ceil(TILE * TILE / 1950) }, () => {
  const depth = random();
  return { x: random() * TILE, y: random() * TILE, phase: random() * tau, depth, rare: 0.12 + random() * 0.76, layer: Math.min(SNOW_LAYERS - 1, Math.floor(depth * SNOW_LAYERS)) };
});

export function snowfall(ctx: CanvasRenderingContext2D, t: number, { x0, y0, w, h }: Cam) {
  const g = (falling ??= snowGrid());
  if (x0 + w < g.x0 || y0 + h < g.y0 || x0 > g.x0 + g.w * CELL || y0 > g.y0 + g.h * CELL) return;
  const layers = Array.from({ length: SNOW_LAYERS }, () => new Path2D());
  for (const f of flakes) {
    const sway = Math.sin(f.phase + t * 0.8) * 12, r = 1.1 + f.depth * 1.6, p = layers[f.layer];
    // 눈송이는 마을 좌표에서 움직인다: 화면에 걸치는 자리마다 하나씩
    const fall = f.y + t * (21 + 33 * f.depth);
    for (let x = f.x + Math.floor((x0 - f.x) / TILE) * TILE; x < x0 + w + 15; x += TILE) {
      if (x < x0 - 15) continue;
      for (let y = fall + Math.floor((y0 - fall) / TILE) * TILE; y < y0 + h + 3; y += TILE) {
        if (y < y0 - 3) continue;
        const i = Math.floor((x - g.x0) / CELL), j = Math.floor((y - g.y0) / CELL);
        if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.k[j * g.w + i] < f.rare) continue;
        p.moveTo(x + sway + r, y);
        p.arc(x + sway, y, r, 0, tau);
      }
    }
  }
  ctx.save();
  ctx.fillStyle = "#fff";
  layers.forEach((p, i) => {
    ctx.globalAlpha = 0.55 + (i + 0.5) / SNOW_LAYERS * 0.43;
    ctx.fill(p);
  });
  ctx.restore();
}

/** 방에 있는 동안 화면에 보이는 캐릭터의 걸음만 기록한다. */
export function createSnowTracks() {
  const walkers = new Map<number, Vec & { time: number; side: number }>();
  const marks: (Vec & { time: number })[] = [];
  return {
    step(seat: number, pos: Vec, t: number) {
      const prev = walkers.get(seat);
      if (!prev || t - prev.time > 0.25) {
        walkers.set(seat, { x: pos.x, y: pos.y, time: t, side: 4 });
        return;
      }
      prev.time = t;
      const dx = pos.x - prev.x, dy = pos.y - prev.y;
      const d = Math.hypot(dx, dy);
      if (d < 15) return;
      prev.x = pos.x;
      prev.y = pos.y;
      if (d > 60) return;
      prev.side *= -1;
      const mark = { x: pos.x - dy / d * prev.side, y: pos.y + BLOB_R + dx / d * prev.side, time: t };
      if (groundAt(mark) === "snow" && !onDeck(mark)) {
        marks.push(mark);
        if (marks.length > 256) marks.shift();
      }
    },
    draw(ctx: CanvasRenderingContext2D, t: number) {
      while (marks.length && t - marks[0].time >= 3) marks.shift();
      if (!marks.length) return;
      ctx.save();
      for (const mark of marks) {
        ctx.globalAlpha = Math.min(1, (3 - (t - mark.time)) / 1.5);
        oval(ctx, mark.x, mark.y, 3.9, 3.2, "#97b4ca");
      }
      ctx.restore();
    },
  };
}
