import { MAP } from "./island";
import { area } from "./isle/area";
import { PLAN } from "./isle/plan";
import type { ShapeName } from "./isle/shapes";
import { BRIDGES, LIGHTHOUSE, OLD_TREE, PIERS, TREES, type Tree } from "./isle/sites";
import type { Vec } from "./types";
import { seeded } from "./world";

/**
 * 지도 창 그림 (흰 테두리를 두른 스티커 모양). 섬 모양·길·물·나무 자리는 지도 데이터(isle/) 그대로라 섬을 바꾸면 지도도 바뀐다.
 * paintMap 은 마을 좌표로 그린다: mapui.ts 가 한 번 구워 두고 붙인다.
 * u = 지도 1px 이 마을에서 얼마인가: 길·나무처럼 줄이면 안 보이는 것은 u 로 굵게 그린다.
 */
const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;
type Rect = { x: number; y: number; w: number; h: number };

/** 지도에 보이는 네모 (마을 좌표, 먼바다까지) */
export const MAP_BOX: Rect = { x: MAP.x0, y: MAP.y0, w: MAP.x1 - MAP.x0, h: MAP.y1 - MAP.y0 };
/** 구운 그림 둘레를 채우는 먼바다 색 */
export const MAP_SEA = "#6cc4e6";
const [NEAR, EDGE, WATER, ROAD, WOOD] = ["#a4e0f3", "#fffdf6", "#6cc8ec", "#fff0c9", "#d99a63"];

/** 섬 모양 하나를 길로 */
const shape = (name: ShapeName) => {
  const p = new Path2D();
  for (const ring of area(name).rings) {
    ring.forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y)));
    p.closePath();
  }
  return p;
};
const fill = (ctx: Ctx, p: Path2D, col: string) => { ctx.fillStyle = col; ctx.fill(p, "evenodd"); };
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
      ctx.fillStyle = "#5fb08c";
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 8 * u);
      ctx.lineTo(t.x + 4.6 * u, t.y + 3 * u);
      ctx.quadraticCurveTo(t.x, t.y + 4.6 * u, t.x - 4.6 * u, t.y + 3 * u);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 8 * u);
      ctx.lineTo(t.x + 2.2 * u, t.y - 2.7 * u);
      ctx.lineTo(t.x - 2.2 * u, t.y - 2.7 * u);
      ctx.fill();
    } else {
      dot(ctx, t.x, t.y, 4.4 * u, "#63bf5f");
      if (t.kind === 2) for (const [dx, dy] of [[-1.6, -1], [1.7, 0.2], [-0.2, 1.8]]) dot(ctx, t.x + dx * u, t.y + dy * u, u, "#f0645c");
    }
  }
}
/** 산: 두 단과 호수, 폭포로 내려오는 물 */
function hill(ctx: Ctx, u: number) {
  for (const [name, { drop }] of PLAN.hill.map((h, i) => [`tier${i}` as ShapeName, h] as const)) {
    ctx.save();
    ctx.translate(0, Math.max(drop * 0.7, 3 * u));
    fill(ctx, shape(name), "#cfa98b");
    ctx.restore();
    fill(ctx, shape(name), "#fbfeff");
  }
  fill(ctx, shape("lake"), WATER);
  line(ctx, PLAN.brook, WATER, 2.4 * u);
}
/** 바다 위 물결 (섬 물가에서 떨어진 곳) */
function ripples(ctx: Ctx, u: number) {
  const rnd = seeded(77);
  const gap = 52 * u;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1.4 * u;
  for (let y = MAP.y0 + gap / 2; y < MAP.y1; y += gap) {
    for (let x = MAP.x0 + gap / 2; x < MAP.x1; x += gap) {
      const p = { x: x + (rnd() - 0.5) * gap * 0.7, y: y + (rnd() - 0.5) * gap * 0.7 };
      if (area("shallow").has(p.x, p.y) || rnd() >= 0.7) continue;
      ctx.beginPath();
      ctx.moveTo(p.x - 5 * u, p.y);
      ctx.quadraticCurveTo(p.x - 2.5 * u, p.y - 3 * u, p.x, p.y);
      ctx.quadraticCurveTo(p.x + 2.5 * u, p.y - 3 * u, p.x + 5 * u, p.y);
      ctx.stroke();
    }
  }
}

// ---------- 볼거리: 큰 트리 · 등대 (지도 px 크기, 원점은 발밑 가운데) ----------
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
/** 섬과 바다 한 장 (ctx 는 마을 좌표로 맞춰 둔다) */
export function paintMap(ctx: Ctx, u: number): void {
  const land = shape("land");
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.fillStyle = MAP_SEA;
  ctx.fillRect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h);
  fill(ctx, shape("deep"), "#86d3ee");
  fill(ctx, shape("shallow"), NEAR);
  ripples(ctx, u);
  ctx.save();
  ctx.translate(0, 3 * u);
  stroke(ctx, land, "rgba(40,110,140,0.24)", 6 * u);
  ctx.restore();
  stroke(ctx, land, EDGE, 5 * u);
  // 강과 연못은 민물 색으로
  ctx.save();
  ctx.clip(shape("hull"), "evenodd");
  fill(ctx, shape("pond"), WATER);
  fill(ctx, shape("stream"), WATER);
  ctx.restore();
  fill(ctx, land, "#f1f8fd");
  ctx.save();
  ctx.clip(land, "evenodd");
  fill(ctx, shape("thaw"), "#b6e08f");
  fill(ctx, shape("quay"), "#ecdcc3");
  fill(ctx, shape("sand"), "#ffe7a8");
  for (const w of PLAN.ways) if (w.kind === "trail") line(ctx, w.pts, ROAD, Math.max(36, 3 * u));
  fill(ctx, shape("plaza"), "#ffe3b0");
  ctx.restore();
  hill(ctx, u);
  for (const [list, w] of [[PIERS, 3 * u], [BRIDGES, 4.4 * u]] as const) for (const { a, b } of list) {
    line(ctx, [a, b], EDGE, Math.max(50, w) + 1.6 * u);
    line(ctx, [a, b], WOOD, Math.max(50, w));
  }
  trees(ctx, u);
  for (const [at, paint] of [[{ x: OLD_TREE.x, y: OLD_TREE.y + 60 }, bigTree], [LIGHTHOUSE, lighthouse]] as const) {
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
