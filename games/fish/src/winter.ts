import { BLOB_R } from "@party/art";
import type { Cam } from "./camera";
import { onLawn } from "./island";
import { fill, line, oval, round } from "./shiputil";
import type { Vec } from "./types";
import { inWinterForest, SNOW_EDGE, onBridge, onPath, onPier, RIVER_PTS, seeded, zoneAt, type Tree } from "./world";

const tau = 2 * Math.PI;

function twinkle(ctx: CanvasRenderingContext2D, x: number, y: number, light: number, radius: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = light;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, "#fffbd8");
  glow.addColorStop(0.35, "#ffdc62ad");
  glow.addColorStop(1, "#ffd55500");
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  const s = 0.55 + light * 0.65;
  ctx.scale(s, s);
  fill(ctx, "M0 -8 Q1 -1 6 0 Q1 1 0 8 Q-1 1 -6 0 Q-1 -1 0 -8Z", "#fffef0");
  ctx.restore();
}

export function christmasTree(ctx: CanvasRenderingContext2D, old: Tree, t: number) {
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
  for (const [x, y, color] of [
    [-7,-148,"#e95449"], [16,-117,"#f5b543"], [-21,-114,"#e65350"],
    [-36,-83,"#ffd16a"], [-6,-77,"#e95449"], [30,-83,"#fff4d4"],
    [-48,-49,"#ee6658"], [-22,-43,"#fff4d4"], [14,-45,"#ffc94f"], [48,-51,"#e95449"],
  ] as const) {
    oval(ctx, x, y, 6, 6, color);
    oval(ctx, x - 2, y - 2, 1.7, 1.7, "#fff7dc");
  }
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

const left = Math.min(...SNOW_EDGE.map(p => p.x));
const top = Math.min(...SNOW_EDGE.map(p => p.y));
const width = Math.max(...SNOW_EDGE.map(p => p.x)) - left;
const height = Math.max(...SNOW_EDGE.map(p => p.y)) - top;
const outside = (x: number, y: number, w: number, h: number) =>
  x + w < left || y + h < top || x > left + width || y > top + height;

/** 눈송이 밝기 단계: 같은 단계는 한 번에 칠한다 (송이마다 칠하면 숲 모양으로 자르는 일을 송이 수만큼 한다) */
const SNOW_LAYERS = 4;

const random = seeded(1225);
const flakes = Array.from({ length: Math.ceil(width * height / 1950) }, () => {
  const depth = random();
  return { x: left + random() * width, y: random() * height, phase: random() * tau, depth, layer: Math.min(SNOW_LAYERS - 1, Math.floor(depth * SNOW_LAYERS)) };
});

let forest: Path2D | undefined;
let east: Path2D | undefined;
function clipForest(ctx: CanvasRenderingContext2D) {
  if (!forest || !east) {
    forest = new Path2D();
    for (const p of SNOW_EDGE) forest.lineTo(p.x, p.y);
    forest.closePath();
    east = new Path2D();
    for (const p of RIVER_PTS) east.lineTo(p.x, p.y);
    east.lineTo(left + width, RIVER_PTS[RIVER_PTS.length - 1].y);
    east.lineTo(left + width, RIVER_PTS[0].y);
    east.closePath();
  }
  ctx.clip(forest);
  ctx.clip(east);
}

export function snowfall(ctx: CanvasRenderingContext2D, t: number, { x0, y0, w, h }: Cam) {
  if (outside(x0, y0, w, h)) return;
  // 눈송이는 마을 좌표에서 움직이고 카메라는 화면 밖 눈송이만 걸러낸다.
  const layers = Array.from({ length: SNOW_LAYERS }, () => new Path2D());
  for (const f of flakes) {
    if (f.x < x0 - 15 || f.x > x0 + w + 15) continue;
    const y = top + (f.y + t * (21 + 33 * f.depth)) % height;
    if (y < y0 - 3 || y > y0 + h + 3) continue;
    const x = f.x + Math.sin(f.phase + t * 0.8) * 12;
    const r = 1.1 + f.depth * 1.6;
    const p = layers[f.layer];
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, tau);
  }
  ctx.save();
  clipForest(ctx);
  ctx.fillStyle = "#fff";
  layers.forEach((p, i) => {
    ctx.globalAlpha = 0.55 + (i + 0.5) / SNOW_LAYERS * 0.43;
    ctx.fill(p);
  });
  ctx.restore();
}

export function drawSnowfield(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  if (outside(x, y, w, h)) return;
  ctx.save();
  clipForest(ctx);
  ctx.fillStyle = "#e6f3fc";
  ctx.fillRect(x, y, w, h);
  for (let i = Math.floor(x / 50); i * 50 < x + w; i++) {
    for (let j = Math.floor(y / 50); j * 50 < y + h; j++) {
      if ((i + j) % 2) {
        ctx.fillStyle = "#dfeff9";
        ctx.fillRect(i * 50, j * 50, 50, 50);
      }
      const rand = seeded(i * 811 + j);
      if (rand() < 0.28) {
        const sx = (i + rand()) * 50, sy = (j + rand()) * 50;
        oval(ctx, sx, sy, 7, 2.5, "#cddfee");
        oval(ctx, sx - 1, sy - 1.5, 7, 2.5, "#f9fdff");
      }
    }
  }
  ctx.restore();
}

/** 소나무 눈 모양 (층마다 얹는 눈, 꼭대기 눈): 나무마다 매 프레임 쓰니 한 번만 만든다 */
let pineCap: Path2D | undefined;
let pineTip: Path2D | undefined;

export function snowPine(ctx: CanvasRenderingContext2D, sway: number) {
  pineCap ??= new Path2D("M-33 11 L-24 2 Q-16 6 -8 4 Q4 2 12 6 Q20 7 25 3 L33 11 Q23 15 16 12 Q8 18 -3 13 Q-15 17 -21 12 Q-27 14 -33 11Z");
  pineTip ??= new Path2D("M0 -59 l10 18 q-5 3 -10 -2 q-6 4 -10 1Z");
  ctx.fillStyle = "#f7fcff";
  for (const [w, y] of [[34, 0], [28, -18], [20, -34]]) {
    ctx.save();
    ctx.translate(sway * (1 - y / 40), y);
    ctx.scale(w / 34, 1);
    ctx.fill(pineCap);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(sway * 1.4, 0);
  ctx.fill(pineTip);
  ctx.restore();
  oval(ctx, 0, 28, 11, 3, "#f7fcff");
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
      if (d > 60 || outside(pos.x, pos.y, 0, BLOB_R)) return;
      prev.side *= -1;
      const mark = { x: pos.x - dy / d * prev.side, y: pos.y + BLOB_R + dx / d * prev.side, time: t };
      if (inWinterForest(mark) && onLawn(mark) && !onPath(mark, 23) && !onBridge(mark) && !onPier(mark) && !zoneAt(mark)) {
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
