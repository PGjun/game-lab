import { drawFlowers, fillLawn, makeFlowers, type Flower } from "@party/art";
import type { Cam } from "./camera";
import { drawSailboat } from "./sailboat";
import { H, W, type Vec } from "./types";
import {
  BEACH_Y, BRIDGE_HH, BRIDGES, DEEP_Y, HALL, OPEN_Y, MEADOW, PATHS, PETSHOP, PIER, PLAZA, PONDS, RIVER_HW, RIVER_LEN, RIVER_PTS, SAILBOAT, SEA_Y, WEST_PIER,
  onPath, riverAt, walkable,
} from "./world";

const TAU = Math.PI * 2;

/** 꽃: 꽃밭엔 빽빽이, 다른 데는 드문드문 + 펫샵·게임장 문 양옆 꽃밭 (길 위는 뺀다) */
const beds = (b: { x: number; y: number; w: number; h: number }, gap: number, depth: number) =>
  [-1, 1].flatMap((sx) => makeFlowers(sx < 0 ? b.x + 6 : b.x + b.w / 2 + gap, b.y + b.h + 4, b.w / 2 - gap - 6, depth, 10));
const flowers: Flower[] = [
  ...makeFlowers(MEADOW.x, MEADOW.y, MEADOW.w, MEADOW.h, 520),
  ...makeFlowers(0, 0, W, BEACH_Y, 160),
  ...beds(PETSHOP, 24, 30),
  ...beds(HALL, 30, 20),
].filter((f) => walkable(f) && f.y < BEACH_Y - 12 && !onPath(f, 26));
/** 풀포기 (잔디 결) */
const TUFTS: Vec[] = Array.from({ length: 700 }, () => ({ x: Math.random() * W, y: Math.random() * (BEACH_Y - 20) }))
  .filter((p) => walkable(p) && !onPath(p, 30));
/** 작은 꾸밈: 돌, 갈대 */
const ROCKS: Vec[] = [
  { x: 150, y: 660 }, { x: 720, y: 395 }, { x: 1210, y: 540 }, { x: 1520, y: 470 }, { x: 1560, y: 1010 },
  { x: 300, y: 1000 }, { x: 700, y: 1860 }, { x: 1280, y: 1880 }, { x: 180, y: 1600 }, { x: 2100, y: 1700 }, { x: 505, y: 1575 },
];
/** 갈대: 연못 가장자리 · 강가 */
const REEDS: Vec[] = [
  { x: 175, y: 420 }, { x: 185, y: 540 }, { x: 690, y: 430 }, { x: 680, y: 540 }, { x: 330, y: 642 }, { x: 560, y: 636 },
  { x: 1236, y: 470 }, { x: 1488, y: 485 }, { x: 1755, y: 1021 }, { x: 1596, y: 1518 }, { x: 1780, y: 1800 },
  { x: 272, y: 1608 }, { x: 488, y: 1634 }, { x: 410, y: 1693 },
];

const seen = (c: Cam, x: number, y: number, m = 60) => x > c.x0 - m && x < c.x0 + c.w + m && y > c.y0 - m && y < c.y0 + c.h + m;

function strokePath(ctx: CanvasRenderingContext2D, pts: Vec[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
}

// ---------- 안 움직이는 땅은 조각(CHUNK)으로 미리 그려 두고 붙인다 ----------
const CHUNK = 400;
/** 조각끼리 겹치게 (이음매 안 보이게) */
const PAD = 2;
/** 기억해 둘 조각 수 (넘으면 오래 안 본 것부터 버림) */
const KEEP = 16;
const chunks = new Map<string, HTMLCanvasElement>();
let chunkRes = 0;

/** 조각 하나: 잔디·풀포기·길·광장·꽃·돌·모래·강 바닥·바다 바닥·연못 바닥 */
function bakeChunk(cx: number, cy: number, res: number): HTMLCanvasElement {
  const size = CHUNK + PAD * 2;
  const cv = document.createElement("canvas");
  cv.width = cv.height = Math.ceil(size * res);
  const ctx = cv.getContext("2d")!;
  ctx.setTransform(res, 0, 0, res, -(cx - PAD) * res, -(cy - PAD) * res);
  const inside = (x: number, y: number, m = 60) => x > cx - m && x < cx + CHUNK + m && y > cy - m && y < cy + CHUNK + m;

  fillLawn(ctx, cx - PAD, cy - PAD, size, size);
  ctx.strokeStyle = "rgba(80,140,50,0.35)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const g of TUFTS) {
    if (!inside(g.x, g.y, 10)) continue;
    ctx.moveTo(g.x - 4, g.y);
    ctx.lineTo(g.x - 6, g.y - 6);
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x, g.y - 8);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 6, g.y - 6);
  }
  ctx.stroke();
  // 흙길 + 광장
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [w, col] of [[46, "#e3c98f"], [36, "#efdcae"]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    for (const p of PATHS) strokePath(ctx, p);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(PLAZA.x, PLAZA.y, PLAZA.r - (46 - w) / 2, 0, TAU);
    ctx.fill();
  }
  if (inside(PLAZA.x, PLAZA.y, PLAZA.r + 10)) plazaStones(ctx);
  drawFlowers(ctx, flowers.filter((f) => inside(f.x, f.y)));
  for (const r of ROCKS) if (inside(r.x, r.y)) rock(ctx, r);

  // 모래사장
  ctx.fillStyle = "#f3dfae";
  ctx.beginPath();
  ctx.moveTo(0, BEACH_Y);
  for (let x = 0; x < W; x += 60) ctx.quadraticCurveTo(x + 30, BEACH_Y - 10, x + 60, BEACH_Y);
  ctx.lineTo(W, SEA_Y + 20);
  ctx.lineTo(0, SEA_Y + 20);
  ctx.fill();

  // 강 바닥 (물살은 매번)
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = RIVER_HW * 2 + 14;
  strokePath(ctx, RIVER_PTS);
  ctx.strokeStyle = "#7cc4ef";
  ctx.lineWidth = RIVER_HW * 2 + 2;
  strokePath(ctx, RIVER_PTS);
  ctx.strokeStyle = "#93d3f5";
  ctx.lineWidth = RIVER_HW * 2 - 12;
  strokePath(ctx, RIVER_PTS);

  // 바다 바닥 (물가 거품·잔물결은 매번) + 깊은 바다 · 먼바다 경계
  const g = ctx.createLinearGradient(0, SEA_Y, 0, H);
  const k = (y: number) => (y - SEA_Y) / (H - SEA_Y);
  g.addColorStop(0, "#9adcf6");
  g.addColorStop(k(DEEP_Y - 30), "#6cbbe8");
  g.addColorStop(k(DEEP_Y + 30), "#3f86c4");
  g.addColorStop(k(OPEN_Y - 30), "#3a7dbd");
  g.addColorStop(k(OPEN_Y + 30), "#2d64a3");
  g.addColorStop(1, "#285991");
  ctx.fillStyle = g;
  ctx.fillRect(0, SEA_Y, W, H - SEA_Y);
  ctx.setLineDash([10, 14]);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [DEEP_Y, OPEN_Y]) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 연못 바닥 (연잎은 매번)
  for (const p of PONDS) {
    if (!inside(p.x, p.y, Math.max(p.rx, p.ry) + 20)) continue;
    ctx.fillStyle = "#cfc6b4";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx + 9, p.ry + 9, 0, 0, TAU);
    ctx.fill();
    const pg = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, Math.max(p.rx, p.ry));
    pg.addColorStop(0, "#5fb0e2");
    pg.addColorStop(1, "#9ad8f5");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    ctx.fill();
  }
  return cv;
}

/** 보이는 조각들을 붙인다 (배율이 바뀌면 다시 굽는다) */
function drawChunks(ctx: CanvasRenderingContext2D, c: Cam): void {
  const res = Math.min(2.5, Math.max(0.5, Math.round((devicePixelRatio || 1) * c.scale * 4) / 4));
  if (res !== chunkRes) {
    chunks.clear();
    chunkRes = res;
  }
  const x0 = Math.max(0, Math.floor(c.x0 / CHUNK));
  const y0 = Math.max(0, Math.floor(c.y0 / CHUNK));
  const x1 = Math.min(Math.ceil(W / CHUNK) - 1, Math.floor((c.x0 + c.w) / CHUNK));
  const y1 = Math.min(Math.ceil(H / CHUNK) - 1, Math.floor((c.y0 + c.h) / CHUNK));
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const key = `${i},${j}`;
      let cv = chunks.get(key);
      if (cv) chunks.delete(key); // 맨 뒤로 (최근에 봄)
      else cv = bakeChunk(i * CHUNK, j * CHUNK, res);
      chunks.set(key, cv);
      ctx.drawImage(cv, i * CHUNK - PAD, j * CHUNK - PAD, CHUNK + PAD * 2, CHUNK + PAD * 2);
    }
  }
  while (chunks.size > KEEP) chunks.delete(chunks.keys().next().value!);
}

/** 땅·물 (나무·가게·캐릭터 밑): 미리 그린 조각 + 움직이는 것 (물살·물가 거품·잔물결·돛단배·연잎·갈대) */
export function drawGround(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  drawChunks(ctx, c);
  riverFlow(ctx, c, t);
  seaWaves(ctx, c, t);
  for (const p of PONDS) if (seen(c, p.x, p.y, Math.max(p.rx, p.ry) + 20)) lilies(ctx, p, t);
  for (const r of REEDS) if (seen(c, r.x, r.y)) reed(ctx, r, t);
}

/** 물고기 그림자 위에 덮이는 다리·선착장과 매어 둔 돛단배. */
export function drawWaterStructures(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  pier(ctx);
  for (const b of BRIDGES) if (seen(c, b.x, b.y, 120)) bridge(ctx, b);
  if (seen(c, SAILBOAT.x, SAILBOAT.y, 160)) drawSailboat(ctx, t);
}

/** 강: 흐르는 물살 */
function riverFlow(ctx: CanvasRenderingContext2D, c: Cam, t: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let k = 0; k < 70; k++) {
    const s = (t * 38 + k * 67) % RIVER_LEN;
    const off = ((k * 37) % 56) - 28;
    const a = riverAt(s, off);
    if (!seen(c, a.x, a.y) || a.y > SEA_Y) continue;
    const b = riverAt(s + 14, off);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

/** 바다: 물가 거품 (출렁) + 반짝이는 잔물결 */
function seaWaves(ctx: CanvasRenderingContext2D, c: Cam, t: number) {
  if (c.y0 + c.h < SEA_Y - 20) return;
  ctx.fillStyle = "#9adcf6";
  ctx.beginPath();
  ctx.moveTo(0, SEA_Y + 6);
  for (let x = 0; x < W; x += 50) ctx.quadraticCurveTo(x + 25, SEA_Y + Math.sin(t * 1.5 + x) * 4, x + 50, SEA_Y);
  ctx.lineTo(W, SEA_Y + 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x < W; x += 50) {
    const y = SEA_Y + 3 + Math.sin(t * 1.5 + x) * 3;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 25, y + 6, x + 50, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 90; k++) {
    const x = (k * 131 + t * 10) % W;
    const y = SEA_Y + 30 + ((k * 53) % (H - SEA_Y - 40));
    if (!seen(c, x, y)) continue;
    ctx.beginPath();
    ctx.arc(x, y, 9, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}

function pier(ctx: CanvasRenderingContext2D) {
  const e = PIER.end;
  const { stem, link } = WEST_PIER;
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.fillRect(stem.x + 6, SEA_Y, stem.w, link.y - SEA_Y + 8);
  ctx.fillRect(link.x + 6, link.y + 8, link.w, link.h);
  ctx.fillRect(PIER.x + 6, SEA_Y, PIER.w, e.y - SEA_Y + 8);
  ctx.fillRect(e.x + 6, e.y + 8, e.w, e.h);
  // 기둥
  ctx.fillStyle = "#7a4f2c";
  for (let y = SEA_Y + 40; y < e.y; y += 70) {
    ctx.fillRect(stem.x - 6, y, 8, 14);
    ctx.fillRect(stem.x + stem.w - 2, y, 8, 14);
    ctx.fillRect(PIER.x - 6, y, 8, 14);
    ctx.fillRect(PIER.x + PIER.w - 2, y, 8, 14);
  }
  for (let x = link.x + 8; x < e.x; x += 70) {
    ctx.fillRect(x, link.y - 5, 8, 14);
    ctx.fillRect(x, link.y + link.h - 5, 8, 14);
  }
  for (const x of [e.x - 6, e.x + e.w - 2]) for (const y of [e.y + 4, e.y + e.h - 16]) ctx.fillRect(x, y, 8, 14);
  // 판자
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(stem.x, stem.y, stem.w, link.y - stem.y);
  ctx.fillRect(link.x, link.y, link.w, link.h);
  ctx.fillRect(PIER.x, PIER.top, PIER.w, e.y - PIER.top);
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = stem.y + 14; y < link.y; y += 14) {
    ctx.moveTo(stem.x, y);
    ctx.lineTo(stem.x + stem.w, y);
  }
  // 판자 방향이 바뀌는 접합부에도 이음새를 그린다.
  ctx.moveTo(stem.x, link.y);
  ctx.lineTo(stem.x + stem.w, link.y);
  for (let x = link.x + 15; x < e.x; x += 15) {
    ctx.moveTo(x, link.y);
    ctx.lineTo(x, link.y + link.h);
  }
  for (let y = PIER.top + 14; y < e.y; y += 14) {
    ctx.moveTo(PIER.x, y);
    ctx.lineTo(PIER.x + PIER.w, y);
  }
  for (let x = e.x + 15; x < e.x + e.w; x += 15) {
    ctx.moveTo(x, e.y);
    ctx.lineTo(x, e.y + e.h);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(link.x, link.y + link.h);
  ctx.lineTo(link.x, link.y);
  ctx.lineTo(stem.x, link.y);
  ctx.lineTo(stem.x, stem.y);
  ctx.lineTo(stem.x + stem.w, stem.y);
  ctx.lineTo(stem.x + stem.w, link.y);
  ctx.lineTo(e.x, link.y);
  ctx.moveTo(link.x, link.y + link.h);
  ctx.lineTo(e.x, link.y + link.h);
  ctx.stroke();
  ctx.strokeRect(PIER.x, PIER.top, PIER.w, e.y - PIER.top);
  ctx.strokeRect(e.x, e.y, e.w, e.h);
}

function bridge(ctx: CanvasRenderingContext2D, b: Vec) {
  const x = b.x - RIVER_HW - 16;
  const w = (RIVER_HW + 16) * 2;
  const y = b.y - BRIDGE_HH;
  ctx.fillStyle = "rgba(30,60,90,0.22)";
  ctx.fillRect(x + 4, y + 8, w, BRIDGE_HH * 2);
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(x, y, w, BRIDGE_HH * 2);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = x + 13; px < x + w; px += 13) {
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + BRIDGE_HH * 2);
  }
  ctx.stroke();
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(x - 2, y - 5, w + 4, 6);
  ctx.fillRect(x - 2, y + BRIDGE_HH * 2 - 1, w + 4, 6);
}

/** 연잎 + 꽃 (살랑) */
function lilies(ctx: CanvasRenderingContext2D, p: { x: number; y: number; rx: number; ry: number }, t: number) {
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4 + 0.5;
    const lx = p.x + Math.cos(a) * p.rx * 0.62;
    const ly = p.y + Math.sin(a) * p.ry * 0.62 + Math.sin(t * 0.8 + k) * 1.5;
    ctx.fillStyle = "#6fbf4f";
    ctx.beginPath();
    ctx.arc(lx, ly, 13, a, a + TAU - 0.5);
    ctx.lineTo(lx, ly);
    ctx.fill();
    if (k % 2 === 0) {
      ctx.fillStyle = "#ffc4dc";
      ctx.beginPath();
      ctx.arc(lx - 3, ly - 3, 4.5, 0, TAU);
      ctx.fill();
    }
  }
}

/** 광장 바닥: 동그랗게 둘러 놓은 납작한 돌 */
function plazaStones(ctx: CanvasRenderingContext2D) {
  for (const [r, n] of [[58, 12], [92, 18], [126, 24]] as const) {
    for (let k = 0; k < n; k++) {
      const a = ((k + (r % 2) * 0.5) / n) * TAU;
      ctx.save();
      ctx.translate(PLAZA.x + Math.cos(a) * r, PLAZA.y + Math.sin(a) * r);
      ctx.rotate(a);
      ctx.fillStyle = k % 3 ? "rgba(255,255,255,0.32)" : "rgba(214,190,140,0.45)";
      ctx.beginPath();
      ctx.roundRect(-7, -9, 14, 18, 5);
      ctx.fill();
      ctx.restore();
    }
  }
}

function rock(ctx: CanvasRenderingContext2D, r: Vec) {
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(r.x + 3, r.y + 8, 16, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b9b2a4";
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 16, 11, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#d6d0c4";
  ctx.beginPath();
  ctx.ellipse(r.x - 4, r.y - 3, 7, 4, -0.3, 0, TAU);
  ctx.fill();
}

function reed(ctx: CanvasRenderingContext2D, r: Vec, t: number) {
  ctx.strokeStyle = "#5f9e45";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let k = -1; k <= 1; k++) {
    const sway = Math.sin(t * 1.4 + r.x + k) * 2.5;
    ctx.beginPath();
    ctx.moveTo(r.x + k * 5, r.y + 8);
    ctx.quadraticCurveTo(r.x + k * 6, r.y - 6, r.x + k * 7 + sway, r.y - 16 - Math.abs(k) * -3);
    ctx.stroke();
    ctx.fillStyle = "#9a6b3f";
    ctx.beginPath();
    ctx.ellipse(r.x + k * 7 + sway, r.y - 16 - Math.abs(k) * -3, 2.6, 5, 0, 0, TAU);
    ctx.fill();
  }
}
