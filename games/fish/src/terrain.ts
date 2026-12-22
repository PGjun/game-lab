import { drawSnowfield } from "./winter";
import { inWinterForest } from "./world";
import { drawFlowers, fillLawn, makeFlowers, type Flower } from "@party/art";
import { screenDpr, type Cam } from "./camera";
import { drawHauntTrail } from "./haunthouse";
import { HAUNT_AT } from "./hauntsite";
import { drawSailboat } from "./sailboat";
import {
  BREAKWATER, COAST, DEEP_RING, HEAD_SLABS, inPoly, LAWN, MAP, NORTH_PIER, onIsland, onLawn, OPEN_RING, polyDist, SHALLOW,
} from "./island";
import { H, type Vec } from "./types";
import {
  BEACH_Y, BRIDGE_HH, BRIDGES, HALL, LILY_PONDS, MEADOW, PATHS, PETSHOP, PIER, PLAZA, POND_RIM, PONDS, RIVER_HW, RIVER_LEN, RIVER_PTS, SAILBOAT, SEA_Y,
  WEST_PIER, onPath, riverAt, walkable,
} from "./world";

const TAU = Math.PI * 2;

/** 꽃: 꽃밭엔 빽빽이, 다른 데는 드문드문 + 펫샵·게임장 문 양옆 꽃밭 (길 위는 뺀다) */
const beds = (b: { x: number; y: number; w: number; h: number }, gap: number, depth: number) =>
  [-1, 1].flatMap((sx) => makeFlowers(sx < 0 ? b.x + 6 : b.x + b.w / 2 + gap, b.y + b.h + 4, b.w / 2 - gap - 6, depth, 10));
const flowers: Flower[] = [
  ...makeFlowers(MEADOW.x, MEADOW.y, MEADOW.w, MEADOW.h, 520),
  ...makeFlowers(MAP.x0, MAP.y0, MAP.x1 - MAP.x0, BEACH_Y - MAP.y0, 800),
  ...beds(PETSHOP, 24, 30),
  ...beds(HALL, 30, 20),
].filter((f) => walkable(f) && onLawn(f, 12) && !onPath(f, 26));
/** 풀포기 (잔디 결) */
const TUFTS: Vec[] = Array.from({ length: 3600 }, () => ({ x: MAP.x0 + Math.random() * (MAP.x1 - MAP.x0), y: MAP.y0 + Math.random() * (BEACH_Y - MAP.y0) }))
  .filter((p) => onLawn(p, 10) && walkable(p) && !onPath(p, 30));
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

/** 강이 바다에 닿는 곳 (어귀 둘: 북쪽 · 남쪽) */
const MOUTHS: Vec[] = (() => {
  const out: Vec[] = [];
  let was = false;
  for (let k = 0; k <= RIVER_LEN; k += 8) {
    const p = riverAt(k, 0);
    const land = onIsland(p);
    if (k > 0 && land !== was) out.push(land ? riverAt(k - 8, 0) : p);
    was = land;
  }
  return out;
})();

const seen = (c: Cam, x: number, y: number, m = 60) => x > c.x0 - m && x < c.x0 + c.w + m && y > c.y0 - m && y < c.y0 + c.h + m;

/** 네모들 중 하나라도 화면에 걸치나 (그림자·막돌 여유 40) */
const seenRects = (c: Cam, ...rs: { x: number; y: number; w: number; h: number }[]) =>
  rs.some((r) => r.x + r.w > c.x0 - 40 && r.x < c.x0 + c.w + 40 && r.y + r.h > c.y0 - 40 && r.y < c.y0 + c.h + 40);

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
/** 기억해 둘 조각 수 (넘으면 오래 안 본 것부터 버림. 보이는 것 + 미리 그릴 것보다는 늘 많게) */
const KEEP = 20;
/** 화면 밖 이만큼(px)까지는 미리 그려 둔다 (한 프레임에 하나씩). 걸어서 화면에 들어올 때 몰아 그리며 멈칫하지 않게 */
const AHEAD = 140;
const chunks = new Map<string, HTMLCanvasElement>();
/** 버린 조각의 캔버스 (새로 만들면 무거워서 다시 쓴다) */
const spare: HTMLCanvasElement[] = [];
let chunkRes = 0;

/** 다각형 길 (한 번만 만들어 두고 채우기·긋기·자르기에 쓴다) */
const paths = new Map<Vec[], Path2D>();
function polyPath2D(poly: Vec[]): Path2D {
  let p = paths.get(poly);
  if (!p) {
    p = new Path2D();
    p.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) p.lineTo(poly[i].x, poly[i].y);
    p.closePath();
    paths.set(poly, p);
  }
  return p;
}
/** 조각이 다각형에 대해: 1 다 안, -1 다 밖, 0 경계가 지나감 (경계 조각만 다각형을 그린다) */
const HALF_DIAG = (CHUNK / 2 + PAD) * Math.SQRT2 + 40;
function sideOf(poly: Vec[], cx: number, cy: number): 1 | 0 | -1 {
  const c = { x: cx + CHUNK / 2, y: cy + CHUNK / 2 };
  if (polyDist(c, poly) < HALF_DIAG) return 0;
  return inPoly(c, poly) ? 1 : -1;
}

/** 조각 하나: 바다 바닥 · 얕은 물 · 모래 · 잔디 · 길·광장·꽃·돌 · 갯바위 · 강 바닥 · 연못 바닥 */
function bakeChunk(cx: number, cy: number, res: number): HTMLCanvasElement {
  const size = CHUNK + PAD * 2;
  let cv = spare.pop();
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = cv.height = Math.ceil(size * res);
  }
  const ctx = cv.getContext("2d")!;
  // 다시 쓰는 캔버스: 그리기 상태는 save·restore 로 처음 그대로 두고, 바닥은 바다로 통째로 덮어 지운다
  ctx.save();
  ctx.setTransform(res, 0, 0, res, -(cx - PAD) * res, -(cy - PAD) * res);
  const inside = (x: number, y: number, m = 60) => x > cx - m && x < cx + CHUNK + m && y > cy - m && y < cy + CHUNK + m;

  // 바다 바닥: 먼바다 → 깊은 바다 → 바다 (섬을 두르는 띠, 경계는 부드럽게) + 경계 점선 (물가 거품·잔물결은 매번)
  // 띠마다: 조각이 다 안이면 네모로 칠하고, 다 밖이면 건너뛰고, 경계가 지나갈 때만 다각형을 그린다 (조각 굽기가 무겁지 않게)
  const side = new Map([OPEN_RING, DEEP_RING, SHALLOW[0], SHALLOW[1], COAST, LAWN].map((r) => [r, sideOf(r, cx, cy)]));
  const layer = (ring: Vec[], col: string, edge?: (p: Path2D) => void) => {
    const k = side.get(ring)!;
    if (k < 0) return;
    ctx.fillStyle = col;
    if (k > 0) {
      ctx.fillRect(cx - PAD, cy - PAD, size, size);
      return;
    }
    const p = polyPath2D(ring);
    edge?.(p);
    ctx.fillStyle = col;
    ctx.fill(p);
  };
  ctx.fillStyle = "#2d64a3";
  ctx.fillRect(cx - PAD, cy - PAD, size, size);
  ctx.lineJoin = "round";
  for (const [ring, col, soft] of [[OPEN_RING, "#3f86c4", "#3675b4"], [DEEP_RING, "#6cbbe8", "#559fd6"]] as const) {
    layer(ring, col, (p) => {
      ctx.strokeStyle = soft;
      ctx.lineWidth = 56;
      ctx.stroke(p);
    });
  }
  ctx.setLineDash([10, 14]);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  for (const ring of [DEEP_RING, OPEN_RING]) if (side.get(ring) === 0) ctx.stroke(polyPath2D(ring));
  ctx.setLineDash([]);

  // 얕은 물 (두 겹) · 모래
  layer(SHALLOW[0], "#86cdf1");
  layer(SHALLOW[1], "#9adcf6");
  layer(COAST, "#f3dfae");
  if (side.get(COAST) === 0) {
    ctx.strokeStyle = "#e6cf98";
    ctx.lineWidth = 10;
    ctx.stroke(polyPath2D(COAST));
  }

  // 잔디 (모래 안쪽) + 남쪽 해변 경계는 물결 모양
  ctx.save();
  if (side.get(LAWN) === 0) ctx.clip(polyPath2D(LAWN));
  if (side.get(LAWN)! >= 0) fillLawn(ctx, cx - PAD, cy - PAD, size, size);
  ctx.strokeStyle = "rgba(80,140,50,0.35)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const g of side.get(LAWN)! < 0 ? [] : TUFTS) {
    if (!inside(g.x, g.y, 10)) continue;
    ctx.moveTo(g.x - 4, g.y);
    ctx.lineTo(g.x - 6, g.y - 6);
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x, g.y - 8);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 6, g.y - 6);
  }
  ctx.stroke();
  if (side.get(LAWN)! >= 0) drawSnowfield(ctx, cx - PAD, cy - PAD, size, size);
  ctx.restore();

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
  if (inside(HAUNT_AT.x, HAUNT_AT.y, 200)) drawHauntTrail(ctx);
  drawFlowers(ctx, flowers.filter((f) => inside(f.x, f.y) && !inWinterForest(f)));
  for (const r of ROCKS) if (inside(r.x, r.y)) rock(ctx, r);

  if (HEAD_SLABS.some((r) => inside(r.x, r.y, r.rx + 20))) headland(ctx);

  // 물가 돌 테두리 먼저 (연못 · 강: 강은 섬 안에서만, 바다에 닿는 끝은 테두리 없이 바다로 이어진다)
  const ponds = PONDS.filter((p) => inside(p.x, p.y, Math.max(p.rx, p.ry) + 20));
  ctx.fillStyle = "#cfc6b4";
  for (const p of ponds) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx + POND_RIM, p.ry + POND_RIM, 0, 0, TAU);
    ctx.fill();
  }
  if (side.get(COAST)! >= 0) {
    ctx.save();
    if (side.get(COAST) === 0) ctx.clip(polyPath2D(COAST));
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "#cfc6b4";
    ctx.lineWidth = RIVER_HW * 2 + 14;
    strokePath(ctx, RIVER_PTS);
    ctx.restore();
  }
  // 물 (연잎·물살은 매번): 연못 → 강 (테두리가 물 위로 안 지나가게)
  for (const p of ponds) {
    const pg = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, Math.max(p.rx, p.ry));
    pg.addColorStop(0, "#5fb0e2");
    pg.addColorStop(1, "#9ad8f5");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    ctx.fill();
  }
  if (side.get(SHALLOW[1])! >= 0) {
    ctx.save();
    if (side.get(SHALLOW[1]) === 0) ctx.clip(polyPath2D(SHALLOW[1]));
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "#7cc4ef";
    ctx.lineWidth = RIVER_HW * 2 + 2;
    strokePath(ctx, RIVER_PTS);
    ctx.strokeStyle = "#93d3f5";
    ctx.lineWidth = RIVER_HW * 2 - 12;
    strokePath(ctx, RIVER_PTS);
    ctx.restore();
  }
  // 강물이 바다로 퍼지는 어귀: 물가에서 얕은 물 색으로 부채꼴
  for (const m of MOUTHS) {
    if (!inside(m.x, m.y, 200)) continue;
    const mg = ctx.createRadialGradient(m.x, m.y, 10, m.x, m.y, 140);
    mg.addColorStop(0, "rgba(147,211,245,0.9)");
    mg.addColorStop(1, "rgba(154,220,246,0)");
    ctx.save();
    const sea = new Path2D(polyPath2D(COAST));
    sea.rect(MAP.x1, MAP.y0, MAP.x0 - MAP.x1, H - MAP.y0);
    ctx.clip(sea, "evenodd");
    ctx.fillStyle = mg;
    ctx.fillRect(m.x - 160, m.y - 160, 320, 320);
    ctx.restore();
  }
  ctx.restore();
  return cv;
}

/** 서북 곶 갯바위: 곶 끝을 덮은 모난 너럭바위 (물에 잠긴 쪽은 젖어 어둡고 따개비), 갈라진 금 · 이끼 */
function headland(ctx: CanvasRenderingContext2D) {
  const shape = (r: (typeof HEAD_SLABS)[number], i: number, k: number, dy: number) => {
    ctx.beginPath();
    for (let v = 0; v < 7; v++) {
      const a = (v / 7) * TAU + 0.35 * Math.sin(i * 3.1 + v * 1.7);
      const m = k * (0.82 + 0.18 * Math.sin(i * 5.3 + v * 2.9));
      const x = r.x + Math.cos(a) * r.rx * m;
      const y = r.y + dy + Math.sin(a) * r.ry * m;
      if (v) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  // 그림자 먼저 (바위끼리 겹친 곳이 깔끔하게)
  ctx.fillStyle = "rgba(40,60,80,0.22)";
  for (const [i, r] of HEAD_SLABS.entries()) {
    shape(r, i, 1, 8);
    ctx.fill();
  }
  for (const [i, r] of HEAD_SLABS.entries()) {
    const wet = !onIsland(r, -r.rx * 0.2);
    // 옆면 → 윗면 (조금 위로, 밝게)
    ctx.fillStyle = wet ? "#6f6a63" : "#8f877b";
    shape(r, i, 1, 0);
    ctx.fill();
    ctx.fillStyle = wet ? "#8a847a" : "#b3ab9d";
    shape(r, i, 0.86, -5);
    ctx.fill();
    // 갈라진 금
    ctx.strokeStyle = wet ? "rgba(60,56,50,0.45)" : "rgba(110,100,88,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const a = i * 1.9;
    ctx.moveTo(r.x - Math.cos(a) * r.rx * 0.5, r.y - 5 - Math.sin(a) * r.ry * 0.4);
    ctx.lineTo(r.x + Math.cos(a + 0.6) * r.rx * 0.12, r.y - 5 + Math.sin(a + 0.6) * r.ry * 0.15);
    ctx.lineTo(r.x + Math.cos(a) * r.rx * 0.45, r.y - 5 + Math.sin(a) * r.ry * 0.35);
    ctx.stroke();
    // 젖은 바위엔 따개비, 마른 바위엔 이끼
    if (wet) {
      ctx.fillStyle = "#e9e4d8";
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(r.x - r.rx * 0.4 + k * r.rx * 0.26, r.y + r.ry * 0.5 - (k % 2) * 4, 2.2, 0, TAU);
        ctx.fill();
      }
    } else if (i % 3 === 0) {
      ctx.fillStyle = "rgba(120,160,80,0.5)";
      ctx.beginPath();
      ctx.ellipse(r.x + r.rx * 0.3, r.y - 8, r.rx * 0.2, r.ry * 0.16, 0, 0, TAU);
      ctx.fill();
    }
  }
}

/** 보이는 조각들을 붙인다 (배율이 바뀌면 다시 굽는다) */
function drawChunks(ctx: CanvasRenderingContext2D, c: Cam): void {
  const res = Math.min(2.5, Math.max(0.5, Math.round(screenDpr() * c.scale * 4) / 4));
  if (res !== chunkRes) {
    chunks.clear();
    spare.length = 0;
    chunkRes = res;
  }
  const range = (m: number) => ({
    x0: Math.max(Math.floor(MAP.x0 / CHUNK), Math.floor((c.x0 - m) / CHUNK)),
    y0: Math.max(Math.floor(MAP.y0 / CHUNK), Math.floor((c.y0 - m) / CHUNK)),
    x1: Math.min(Math.ceil(MAP.x1 / CHUNK) - 1, Math.floor((c.x0 + c.w + m) / CHUNK)),
    y1: Math.min(Math.ceil(H / CHUNK) - 1, Math.floor((c.y0 + c.h + m) / CHUNK)),
  });
  const touch = (key: string) => {
    const cv = chunks.get(key);
    if (cv) {
      chunks.delete(key); // 맨 뒤로 (최근에 봄)
      chunks.set(key, cv);
    }
    return cv;
  };
  // 화면 둘레(AHEAD 안): 이미 있으면 최근으로, 없으면 가운데에서 가까운 것 하나만 이번에 그린다
  const near = range(AHEAD);
  const see = range(0);
  let next: [number, number] | null = null;
  let best = Infinity;
  const mx = (c.x0 + c.w / 2) / CHUNK - 0.5;
  const my = (c.y0 + c.h / 2) / CHUNK - 0.5;
  for (let j = near.y0; j <= near.y1; j++) {
    for (let i = near.x0; i <= near.x1; i++) {
      if (i >= see.x0 && i <= see.x1 && j >= see.y0 && j <= see.y1) continue;
      if (touch(`${i},${j}`)) continue;
      const d = (i - mx) ** 2 + (j - my) ** 2;
      if (d < best) {
        best = d;
        next = [i, j];
      }
    }
  }
  // 보이는 조각: 없으면 바로 그린다 (처음 들어왔을 때·순간이동 때만)
  for (let j = see.y0; j <= see.y1; j++) {
    for (let i = see.x0; i <= see.x1; i++) {
      const key = `${i},${j}`;
      let cv = touch(key);
      if (!cv) {
        cv = bakeChunk(i * CHUNK, j * CHUNK, res);
        chunks.set(key, cv);
      }
      ctx.drawImage(cv, i * CHUNK - PAD, j * CHUNK - PAD, CHUNK + PAD * 2, CHUNK + PAD * 2);
    }
  }
  if (next) chunks.set(`${next[0]},${next[1]}`, bakeChunk(next[0] * CHUNK, next[1] * CHUNK, res));
  const keep = Math.max(KEEP, (near.x1 - near.x0 + 1) * (near.y1 - near.y0 + 1) + 2);
  while (chunks.size > keep) {
    const old = chunks.keys().next().value!;
    spare.push(chunks.get(old)!);
    chunks.delete(old);
  }
}

/** 땅·물 (나무·가게·캐릭터 밑): 미리 그린 조각 + 움직이는 것 (물살·물가 거품·잔물결·돛단배·연잎·갈대) */
export function drawGround(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  drawChunks(ctx, c);
  riverFlow(ctx, c, t);
  seaWaves(ctx, c, t);
  for (const p of PONDS.slice(0, LILY_PONDS)) if (seen(c, p.x, p.y, Math.max(p.rx, p.ry) + 20)) lilies(ctx, p, t);
  for (const r of REEDS) if (seen(c, r.x, r.y)) reed(ctx, r, t);
}

/** 물고기 그림자 위에 덮이는 다리·선착장과 매어 둔 돛단배. */
export function drawWaterStructures(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  pier(ctx);
  if (seenRects(c, NORTH_PIER.stem, NORTH_PIER.end)) northPier(ctx);
  if (seenRects(c, BREAKWATER.stem, BREAKWATER.end)) breakwater(ctx);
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
    if (!seen(c, a.x, a.y) || !onIsland(a, 6)) continue;
    const b = riverAt(s + 14, off);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

/** 바다: 물가 거품 (밀려왔다 빠짐, 섬 둘레) + 반짝이는 잔물결 */
function seaWaves(ctx: CanvasRenderingContext2D, c: Cam, t: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 3;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  let pen = false;
  for (const q of SHORE) {
    if (q.rocky || !seen(c, q.x, q.y, 30)) {
      pen = false;
      continue;
    }
    // 물가를 따라 부드럽게 이어지는 물결 (밀려왔다 빠짐)
    const k = 2 + 9 * (0.5 + 0.5 * Math.sin(t * 1.5 - q.s * SHORE_WAVE));
    const x = q.x + q.nx * k;
    const y = q.y + q.ny * k;
    if (pen) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
    pen = true;
  }
  ctx.stroke();
  // 갯바위 물보라: 물에 닿은 바위 둘레로 하얀 물결이 밀려왔다 빠진다
  for (const [i, r] of SPLASH_SLABS.entries()) {
    if (!seen(c, r.x, r.y, 80)) continue;
    const u = (t * 0.6 + i * 0.37) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - u)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 2, r.rx * (1.02 + u * 0.25), r.ry * (1.02 + u * 0.3), 0, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const r of RIPPLES) {
    const x = r.x + Math.sin(t * 0.4 + r.ph) * 14;
    if (!seen(c, x, r.y)) continue;
    ctx.moveTo(x + 9 * Math.cos(Math.PI * 1.1), r.y + 9 * Math.sin(Math.PI * 1.1));
    ctx.arc(x, r.y, 9, Math.PI * 1.1, Math.PI * 1.9);
  }
  ctx.stroke();
}
/** 물에 닿은 갯바위 (물보라) */
const SPLASH_SLABS = HEAD_SLABS.filter((r) => !onIsland(r, r.rx * 0.3));
/**
 * 물가 거품 줄: 해안선을 12 마다 촘촘히 나눈 점 · 바다 쪽 방향 · 둘레 거리 (갯바위가 덮은 곳은 rocky: 거품 대신 물보라).
 * 한 바퀴를 닫으려고 끝에 첫 점을 둘레 거리로 한 번 더 둔다 (해안선은 동쪽에서 시작한다)
 */
const SHORE = (() => {
  const out: { x: number; y: number; nx: number; ny: number; s: number; rocky: boolean }[] = [];
  let s = 0;
  for (let i = 0; i < COAST.length; i++) {
    const a = COAST[i % COAST.length];
    const b = COAST[(i + 1) % COAST.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = (b.y - a.y) / len;
    let ny = -(b.x - a.x) / len;
    if (onIsland({ x: a.x + nx * 20, y: a.y + ny * 20 })) [nx, ny] = [-nx, -ny];
    const n = Math.max(1, Math.ceil(len / 12));
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      out.push({ x, y, nx, ny, s: s + (len * k) / n, rocky: HEAD_SLABS.some((r) => Math.hypot(x - r.x, y - r.y) < r.rx * 0.9) });
    }
    s += len;
  }
  // 꺾이는 곳의 방향을 이웃과 평균 (거품이 모서리에서 튀지 않게)
  const ring = out.map((q, i) => {
    const p = out[(i - 1 + out.length) % out.length];
    const r = out[(i + 1) % out.length];
    const nx = p.nx + q.nx + r.nx;
    const ny = p.ny + q.ny + r.ny;
    const l = Math.hypot(nx, ny) || 1;
    return { ...q, nx: nx / l, ny: ny / l };
  });
  return [...ring, { ...ring[0], s }];
})();
/** 물결 위상 (둘레 1 당): 한 바퀴에 물결이 딱 정수 개라 시작점(동쪽)에서 줄이 끊기지 않는다 */
const SHORE_LEN = SHORE[SHORE.length - 1].s;
const SHORE_WAVE = (2 * Math.PI * Math.round((SHORE_LEN * 0.012) / (2 * Math.PI))) / SHORE_LEN;
/** 잔물결 자리 (바다 위에만, 한 번만 정한다: 매 프레임 뭍 판정 안 하게) */
const RIPPLES = Array.from({ length: 900 }, (_, k) => ({
  x: MAP.x0 + ((k * 131) % (MAP.x1 - MAP.x0)),
  y: MAP.y0 + ((k * 197) % (H - MAP.y0 - 40)),
  ph: k * 1.7,
})).filter((r) => !onIsland(r, -60));

/** 북쪽 잔교 (나무) */
function northPier(ctx: CanvasRenderingContext2D) {
  const { stem, end } = NORTH_PIER;
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.fillRect(stem.x + 6, stem.y + 8, stem.w, stem.h);
  ctx.fillRect(end.x + 6, end.y + 8, end.w, end.h);
  ctx.fillStyle = "#7a4f2c";
  for (let y = stem.y + 30; y < stem.y + stem.h - 60; y += 70) {
    ctx.fillRect(stem.x - 6, y, 8, 14);
    ctx.fillRect(stem.x + stem.w - 2, y, 8, 14);
  }
  for (const x of [end.x - 6, end.x + end.w - 2]) for (const y of [end.y + 4, end.y + end.h - 16]) ctx.fillRect(x, y, 8, 14);
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(stem.x, stem.y, stem.w, stem.h);
  ctx.fillRect(end.x, end.y, end.w, end.h);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = stem.y + 14; y < stem.y + stem.h; y += 14) {
    ctx.moveTo(stem.x, y);
    ctx.lineTo(stem.x + stem.w, y);
  }
  for (let x = end.x + 15; x < end.x + end.w; x += 15) {
    ctx.moveTo(x, end.y);
    ctx.lineTo(x, end.y + end.h);
  }
  ctx.stroke();
  ctx.strokeRect(stem.x, end.y + end.h, stem.w, stem.y + stem.h - end.y - end.h);
  ctx.strokeRect(end.x, end.y, end.w, end.h);
}

/** 방파제 (돌 블록) + 양옆 물속에 쌓은 막돌 */
function breakwater(ctx: CanvasRenderingContext2D) {
  const { stem, end } = BREAKWATER;
  for (let x = stem.x + 20, k = 0; x < end.x + end.w + 10; x += 34, k++) {
    const inEnd = x > end.x - 10;
    for (const [y, dir] of [[inEnd ? end.y : stem.y, -1], [inEnd ? end.y + end.h : stem.y + stem.h, 1]] as const) {
      const p = { x, y: y + dir * 6 };
      if (onIsland(p, -10)) continue;
      const r = 13 + ((k * 7 + (dir > 0 ? 3 : 0)) % 3) * 4;
      ctx.fillStyle = "#8f887b";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.7, 0.3 * dir, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#aaa294";
      ctx.beginPath();
      ctx.ellipse(p.x - 3, p.y - 3, r * 0.6, r * 0.4, 0.3 * dir, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.fillRect(stem.x + 6, stem.y + 8, stem.w, stem.h);
  ctx.fillRect(end.x + 6, end.y + 8, end.w, end.h);
  for (const r of [stem, end]) {
    ctx.fillStyle = "#b9b2a4";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "#8f887b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = r.y + 22, row = 0; y < r.y + r.h; y += 22, row++) {
      ctx.moveTo(r.x, y);
      ctx.lineTo(r.x + r.w, y);
      for (let x = r.x + (row % 2 ? 16 : 32); x < r.x + r.w; x += 32) {
        ctx.moveTo(x, y - 22);
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.strokeRect(r.x, r.y, r.w, r.h);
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
