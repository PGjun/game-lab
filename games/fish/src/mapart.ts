import {
  BREAKWATER, COAST, DEEP_RING, inPoly, LAWN, LIGHTHOUSE, MAP, NORTH_PIER, OLD_TREE, OPEN_RING, SHALLOW, WRECK,
} from "./island";
import { H, type Vec } from "./types";
import { BRIDGES, inWinterForest, PATHS, PIER, PLAZA, PONDS, RIVER_HW, RIVER_PTS, seeded, SNOW_EDGE, TREES, WEST_PIER, type Tree } from "./world";

/**
 * 지도 창 그림 (흰 테두리를 두른 스티커 모양). 섬 모양·길·물·나무 자리는 게임 데이터 그대로라 섬을 바꾸면 지도도 바뀐다.
 * paintMap 은 마을 좌표로 그린다: mapui.ts 가 한 번 구워 두고 붙인다.
 * u = 지도 1px 이 마을에서 얼마인가: 길·나무처럼 줄이면 안 보이는 것은 u 로 굵게 그린다.
 */
const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;
type Rect = { x: number; y: number; w: number; h: number };

/** 지도에 보이는 네모 (마을 좌표, 먼바다까지) */
export const MAP_BOX: Rect = { x: MAP.x0, y: MAP.y0, w: MAP.x1 - MAP.x0, h: H - MAP.y0 };
/** 구운 그림 둘레를 채우는 먼바다 색 */
export const MAP_SEA = "#6cc4e6";
/** 섬·바다 띠 밖 물 색과 흰 테두리 */
const EDGE = "#fffdf6";

const pathOf = (poly: readonly Vec[]) => {
  const p = new Path2D();
  poly.forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y)));
  p.closePath();
  return p;
};
function within(ctx: Ctx, clips: Path2D[], draw: () => void) {
  ctx.save();
  for (const p of clips) ctx.clip(p);
  draw();
  ctx.restore();
}
function fill(ctx: Ctx, p: Path2D, col: string) {
  ctx.fillStyle = col;
  ctx.fill(p);
}
function stroke(ctx: Ctx, p: Path2D, col: string, w: number) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke(p);
}
function line(ctx: Ctx, pts: readonly Vec[], col: string, w: number) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  pts.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
  ctx.stroke();
}
function dot(ctx: Ctx, x: number, y: number, r: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 연못과 강: 흰 테두리 → 물 (강은 바다까지) */
function water(ctx: Ctx, u: number, coast: Path2D, shoal: Path2D) {
  const w = Math.max(RIVER_HW * 2, 3.4 * u);
  const edge = 1.3 * u;
  const ponds = (more: number, col: string) => {
    ctx.fillStyle = col;
    for (const p of PONDS) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx + more, p.ry + more, 0, 0, TAU);
      ctx.fill();
    }
  };
  ponds(edge, EDGE);
  within(ctx, [coast], () => line(ctx, RIVER_PTS, EDGE, w + edge * 2));
  ponds(0, "#6cc8ec");
  within(ctx, [shoal], () => line(ctx, RIVER_PTS, "#6cc8ec", w));
}
/** 선착장·잔교·방파제·다리 */
function decks(ctx: Ctx, u: number) {
  const min = 2.6 * u;
  const all = [
    { x: PIER.x, y: PIER.top, w: PIER.w, h: PIER.end.y + PIER.end.h - PIER.top }, PIER.end, WEST_PIER.stem, WEST_PIER.link,
    NORTH_PIER.stem, NORTH_PIER.end, BREAKWATER.stem, BREAKWATER.end,
  ].map((r): Rect => {
    const [w, h] = [Math.max(r.w, min), Math.max(r.h, min)];
    return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h };
  });
  ctx.fillStyle = EDGE;
  for (const r of all) ctx.fillRect(r.x - 0.7 * u, r.y - 0.7 * u, r.w + 1.4 * u, r.h + 1.4 * u);
  ctx.fillStyle = "#d99a63";
  for (const r of all) ctx.fillRect(r.x, r.y, r.w, r.h);
  const hw = Math.max(RIVER_HW + 16, 4 * u);
  const hh = Math.max(24, 1.7 * u);
  for (const b of BRIDGES) {
    ctx.fillStyle = EDGE;
    ctx.fillRect(b.x - hw, b.y - hh - 0.6 * u, hw * 2, hh * 2 + 1.2 * u);
    ctx.fillStyle = "#d99a63";
    ctx.fillRect(b.x - hw, b.y - hh, hw * 2, hh * 2);
  }
}

/** 지도에 그릴 나무: 게임 나무에서 서로 gap 넘게 떨어진 것만 (다 그리면 뭉개진다). 큰 트리 둘레는 비운다 */
function someTrees(gap: number): Tree[] {
  const out: Tree[] = [];
  for (const t of TREES) {
    if (Math.hypot(t.x - OLD_TREE.x, t.y - OLD_TREE.y) < gap * 1.6) continue;
    if (out.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > gap)) out.push(t);
  }
  return out.sort((a, b) => a.y - b.y);
}
function trees(ctx: Ctx, u: number) {
  for (const t of someTrees(12 * u)) {
    if (t.kind === 1) {
      const white = inWinterForest(t);
      ctx.fillStyle = white ? "#7fbfae" : "#4fae72";
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 8 * u);
      ctx.lineTo(t.x + 4.6 * u, t.y + 3 * u);
      ctx.quadraticCurveTo(t.x, t.y + 4.6 * u, t.x - 4.6 * u, t.y + 3 * u);
      ctx.fill();
      if (!white) continue;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 8 * u);
      ctx.lineTo(t.x + 2.2 * u, t.y - 2.7 * u);
      ctx.lineTo(t.x - 2.2 * u, t.y - 2.7 * u);
      ctx.fill();
    } else if (t.kind === 3) palm(ctx, t, u);
    else {
      dot(ctx, t.x, t.y, 4.4 * u, "#63bf5f");
      if (t.kind === 2) for (const [dx, dy] of [[-1.6, -1], [1.7, 0.2], [-0.2, 1.8]]) dot(ctx, t.x + dx * u, t.y + dy * u, u, "#f0645c");
    }
  }
}
function palm(ctx: Ctx, t: Vec, u: number) {
  line(ctx, [{ x: t.x - u, y: t.y + 4 * u }, { x: t.x, y: t.y - 2 * u }], "#b9824a", 1.5 * u);
  ctx.strokeStyle = "#45b06c";
  for (const a of [-2.8, -2, -1.1, -0.3]) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y - 2 * u);
    ctx.quadraticCurveTo(t.x + Math.cos(a) * 3 * u, t.y - 2 * u + Math.sin(a) * 4 * u, t.x + Math.cos(a) * 5.4 * u, t.y - u + Math.sin(a) * 1.5 * u);
    ctx.stroke();
  }
}
/** 바다 위 물결 (섬 물가에서 떨어진 곳) */
function ripples(ctx: Ctx, u: number) {
  const rnd = seeded(77);
  const gap = 52 * u;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1.4 * u;
  for (let y = MAP.y0 + gap / 2; y < H; y += gap) {
    for (let x = MAP.x0 + gap / 2; x < MAP.x1; x += gap) {
      const p = { x: x + (rnd() - 0.5) * gap * 0.7, y: y + (rnd() - 0.5) * gap * 0.7 };
      if (inPoly(p, SHALLOW[0]) || rnd() >= 0.7) continue;
      ctx.beginPath();
      ctx.moveTo(p.x - 5 * u, p.y);
      ctx.quadraticCurveTo(p.x - 2.5 * u, p.y - 3 * u, p.x, p.y);
      ctx.quadraticCurveTo(p.x + 2.5 * u, p.y - 3 * u, p.x + 5 * u, p.y);
      ctx.stroke();
    }
  }
}

// ---------- 볼거리: 큰 트리 · 등대 · 난파선 (지도 px 크기, 원점은 발밑 가운데) ----------
/** 꼭짓점을 이은 조각 하나 */
function piece(ctx: Ctx, col: string, pts: [number, number][]) {
  ctx.fillStyle = col;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function bigTree(ctx: Ctx) {
  piece(ctx, "#8a5730", [[-1.6, 5], [1.6, 5], [1.6, 9], [-1.6, 9]]);
  for (const [y, w, h] of [[6, 9, 10], [0, 7.2, 9], [-6, 5.2, 8]]) {
    piece(ctx, "#3f9f68", [[0, y - h], [w, y], [-w, y]]);
    piece(ctx, "#fff", [[0, y - h + 0.4], [w * 0.42, y - h * 0.56], [w * 0.14, y - h * 0.44], [-w * 0.12, y - h * 0.58], [-w * 0.42, y - h * 0.5]]);
  }
  const balls = ["#f0645c", "#ffcf4a", "#6cc8ec"];
  [[-4.6, 4], [0.6, 3], [5, 4.4], [-2.6, -1.6], [2.8, -1.4]].forEach(([x, y], i) => dot(ctx, x, y, 1, balls[i % balls.length]));
  piece(ctx, "#ffcf4a", Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = (i / 10) * TAU - Math.PI / 2;
    const r = i % 2 ? 1.4 : 3.1;
    return [Math.cos(a) * r, -14.5 + Math.sin(a) * r];
  }));
}
function lighthouse(ctx: Ctx) {
  /** 높이 y 에서 탑의 반 너비 (위로 갈수록 좁다) */
  const w = (y: number) => 2.6 + ((y + 11) / 15) * 1.6;
  const band = (col: string, y0: number, y1: number) => piece(ctx, col, [[-w(y0), y0], [w(y0), y0], [w(y1), y1], [-w(y1), y1]]);
  band(EDGE, -11, 4);
  band("#f0645c", -8.2, -4.8);
  band("#f0645c", -1.4, 1.8);
  piece(ctx, "#ffd86b", [[-2, -14.4], [2, -14.4], [2, -11], [-2, -11]]);
  piece(ctx, "#f0645c", [[0, -18], [3.4, -14.4], [-3.4, -14.4]]);
}
function wreck(ctx: Ctx) {
  ctx.rotate(-0.2);
  piece(ctx, "#8a5730", [[-0.8, -11], [0.6, -11], [1, 0], [-0.8, 0]]);
  piece(ctx, "#fff3cf", [[1.2, -10], [7.4, -4.6], [4.6, -4.4], [4.8, -2.6], [1.2, -2.8]]);
  piece(ctx, "#a8703f", [[-10, -2.4], [-6, -0.4], [-2.6, -1.8], [0.4, 0.2], [4, -1.4], [10.4, -3], [7.6, 4], [-6.4, 4]]);
  line(ctx, [{ x: -7.4, y: 1.6 }, { x: 8.4, y: 1.2 }], "#8a5730", 0.8);
}

/** 섬과 바다 한 장 (ctx 는 마을 좌표로 맞춰 둔다) */
export function paintMap(ctx: Ctx, u: number): void {
  const [coast, lawn, shoal] = [COAST, LAWN, SHALLOW[1]].map(pathOf);
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.fillStyle = MAP_SEA;
  ctx.fillRect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h);
  fill(ctx, pathOf(OPEN_RING), "#86d3ee");
  fill(ctx, pathOf(DEEP_RING), "#a4e0f3");
  ripples(ctx, u);
  ctx.save();
  ctx.translate(0, 4 * u);
  stroke(ctx, coast, "rgba(40,110,140,0.28)", 11 * u);
  ctx.restore();
  stroke(ctx, coast, EDGE, 10 * u);
  fill(ctx, coast, "#ffe7a8");
  fill(ctx, lawn, "#9fdb7a");
  // 눈밭은 잔디 안, 강 동쪽만
  const [top, end] = [RIVER_PTS[0], RIVER_PTS[RIVER_PTS.length - 1]];
  const east = pathOf([...RIVER_PTS, { x: MAP.x1, y: end.y }, { x: MAP.x1, y: top.y }]);
  within(ctx, [lawn, east], () => fill(ctx, pathOf(SNOW_EDGE), "#f4fbff"));
  for (const p of PATHS) line(ctx, p, "#fff3cf", Math.max(36, 3.2 * u));
  dot(ctx, PLAZA.x, PLAZA.y, Math.max(PLAZA.r, 7 * u), "#fff3cf");
  water(ctx, u, coast, shoal);
  decks(ctx, u);
  trees(ctx, u);
  const tower = { x: LIGHTHOUSE.x + LIGHTHOUSE.w / 2, y: LIGHTHOUSE.y + LIGHTHOUSE.h };
  for (const [at, paint] of [[OLD_TREE, bigTree], [WRECK, wreck], [tower, lighthouse]] as const) {
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.scale(u, u);
    paint(ctx);
    ctx.restore();
  }
  ctx.restore();
}

/** 시계 옆 지도 버튼 그림: 접힌 지도 속에 해·산·바다 (view.ts) */
const FOLD = "M3 8 11.5 4.5 20.5 8 29 4.5V24L20.5 27.5 11.5 24 3 27.5Z";
export const MAP_ICON = `<svg viewBox="0 0 32 32" aria-hidden="true"><clipPath id="fish-map-fold"><path d="${FOLD}"/></clipPath><g clip-path="url(#fish-map-fold)">
  <rect width="32" height="32" fill="#bfe8f7"/><circle cx="24" cy="10.5" r="2.9" fill="#ffc845"/>
  <path d="M-1 21 8.5 9.5 18 21Z" fill="#5fae5a"/><path d="M8.5 9.5 11.4 13 8.8 14.4 6 12.6Z" fill="#fff"/>
  <path d="M10 22 18.5 13.5 29 22Z" fill="#8ccf6a"/><path d="M0 20.5Q6 18.8 12 20.5T24 20.5T34 20V32H0Z" fill="#4fa9dc"/>
  <path d="M5 24.2q1.6-1.3 3.2 0t3.2 0M17.5 24.5q1.6-1.3 3.2 0t3.2 0" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></g>
  <path d="M11.5 4.5 20.5 8V27.5L11.5 24Z" fill="rgba(90,50,10,0.14)"/><path d="${FOLD}M11.5 4.5V24M20.5 8V27.5" fill="none" stroke="#7a4f2b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
