import { BLOB_R } from "@party/art/size";
import type { Habitat } from "./bugs";
import type { Zone } from "./fishes";
import { CAST_REACH, H, MAX_PLAYERS, W, type Vec } from "./types";

/**
 * 마을 지도
 *  위: 숲, 큰 연못(왼쪽 위), 꽃밭
 *  가운데: 모닥불 광장 (둘레에 통나무 의자), 왼쪽 냥이 상점, 오른쪽 게임장, 둘레에 집 여섯 채
 *  오른쪽: 굽이치는 강 (다리 넷), 건너편에 과수원·작은 연못
 *  아래: 모래사장 · 바다 · 선착장 (끝에서 깊은 바다)
 * 서버(village.ts)도 이 파일을 쓴다: 나무 자리 등은 정해진 씨앗으로 만들어 어디서나 같다.
 */
type Ellipse = { x: number; y: number; rx: number; ry: number };
type Rect = { x: number; y: number; w: number; h: number };

export const PONDS: Ellipse[] = [
  { x: 430, y: 520, rx: 260, ry: 170 },
  { x: 300, y: 1720, rx: 150, ry: 100 },
  { x: 2010, y: 1110, rx: 120, ry: 85 },
];
export const RIVER_PTS: Vec[] = [
  { x: 1640, y: -40 }, { x: 1640, y: 260 }, { x: 1800, y: 560 }, { x: 1800, y: 860 }, { x: 1620, y: 1120 },
  { x: 1620, y: 1420 }, { x: 1720, y: 1700 }, { x: 1720, y: 1920 }, { x: 1560, y: 2180 },
];
export const RIVER_HW = 45;
/** 다리는 강이 곧게 내려오는 곳에 가로로 */
export const BRIDGES: Vec[] = [{ x: 1640, y: 150 }, { x: 1800, y: 720 }, { x: 1620, y: 1300 }, { x: 1720, y: 1810 }];
export const BRIDGE_HH = 24;
export const BEACH_Y = 2050;
export const SEA_Y = 2120;
export const DEEP_Y = 2380;
/** 선착장: 길 + 끝 마루 */
export const PIER = { x: 960, w: 70, top: 2030, end: { x: 920, y: 2345, w: 150, h: 70 } };

/** 모닥불 광장 */
export const PLAZA = { x: 1000, y: 1250, r: 165 };
export const CAMPFIRE = { x: 1000, y: 1250, r: 24 };
/** 고양이 상점: 가판대(막힘)와 말 거는 자리 */
export const SHOP = { x: 690, y: 1100, w: 160, h: 65, front: { x: 770, y: 1203 } };
/** 게임장: 건물(막힘)과 문 앞 */
export const HALL = { x: 1180, y: 1050, w: 210, h: 120, front: { x: 1285, y: 1215 } };
const NEAR_R = 72;

/** 집: 지붕·벽 색, 문 자리 (왼쪽 0 ~ 오른쪽 1), 굴뚝 쪽 */
export type House = Rect & { roof: string; wall: string; door: number; chim: -1 | 1 };
export const HOUSES: House[] = [
  { x: 560, y: 820, w: 150, h: 100, roof: "#e07a5f", wall: "#fff1d6", door: 0.5, chim: 1 },
  { x: 1300, y: 760, w: 130, h: 92, roof: "#6f9fd8", wall: "#fdf3e1", door: 0.5, chim: -1 },
  { x: 360, y: 1380, w: 140, h: 96, roof: "#7fb069", wall: "#fff6e0", door: 0.5, chim: 1 },
  { x: 1240, y: 1520, w: 160, h: 104, roof: "#d98fb0", wall: "#fff3e8", door: 0.5, chim: -1 },
  { x: 830, y: 560, w: 120, h: 86, roof: "#f2b53a", wall: "#fdf0dc", door: 0.5, chim: 1 },
  { x: 650, y: 1640, w: 130, h: 92, roof: "#a08fd0", wall: "#fff4e6", door: 0.5, chim: -1 },
];
export const doorOf = (h: House): Vec => ({ x: h.x + h.w * h.door, y: h.y + h.h });

/** 집 옆 텃밭 (땅에 그림) */
export const GARDENS: (Rect & { crop: string })[] = [
  { x: 470, y: 830, w: 70, h: 56, crop: "#e85d6a" },
  { x: 1450, y: 770, w: 64, h: 60, crop: "#f2b53a" },
  { x: 230, y: 1400, w: 100, h: 56, crop: "#8fd06a" },
  { x: 1420, y: 1540, w: 70, h: 64, crop: "#e85d6a" },
  { x: 680, y: 1530, w: 90, h: 50, crop: "#b06ad9" },
];

/** 흙길: 광장에서 집·다리·연못·선착장으로 */
export const PATHS: Vec[][] = [
  // 북쪽 큰길 → 북쪽 다리 → 숲 건너
  [{ x: 1000, y: 1085 }, { x: 990, y: 860 }, { x: 1060, y: 620 }, { x: 1180, y: 420 }, { x: 1400, y: 260 }, { x: 1520, y: 160 }, { x: 1640, y: 150 }, { x: 1900, y: 140 }],
  [{ x: 890, y: 666 }, { x: 1050, y: 650 }],
  [{ x: 990, y: 860 }, { x: 800, y: 925 }, { x: 635, y: 940 }, { x: 470, y: 900 }, { x: 390, y: 725 }],
  [{ x: 990, y: 860 }, { x: 1150, y: 880 }, { x: 1365, y: 872 }, { x: 1560, y: 760 }, { x: 1700, y: 725 }, { x: 1800, y: 720 }, { x: 1960, y: 700 }],
  // 서쪽: 상점 → 집 → 작은 연못
  [{ x: 840, y: 1265 }, { x: 620, y: 1300 }, { x: 560, y: 1470 }, { x: 430, y: 1500 }, { x: 380, y: 1600 }],
  [{ x: 770, y: 1200 }, { x: 850, y: 1240 }],
  // 동쪽: 게임장 → 다리 → 동쪽 연못
  [{ x: 1165, y: 1260 }, { x: 1285, y: 1215 }, { x: 1450, y: 1290 }, { x: 1620, y: 1300 }, { x: 1800, y: 1265 }, { x: 1880, y: 1255 }],
  // 남쪽: 선착장, 아래 집 둘
  [{ x: 1000, y: 1415 }, { x: 1000, y: 1700 }, { x: 995, y: 2040 }],
  [{ x: 1000, y: 1700 }, { x: 820, y: 1760 }, { x: 715, y: 1752 }],
  [{ x: 1000, y: 1700 }, { x: 1180, y: 1665 }, { x: 1320, y: 1644 }, { x: 1500, y: 1760 }, { x: 1620, y: 1805 }, { x: 1720, y: 1810 }, { x: 1900, y: 1830 }],
];

/** 의자: 앉으면 face 쪽을 본다. log: 모닥불 통나무 (아니면 나무 벤치) */
export type Bench = Vec & { face: Vec; log: boolean };
const ringAt = (a: number, r: number): Vec => ({ x: CAMPFIRE.x + Math.cos(a) * r, y: CAMPFIRE.y + Math.sin(a) * r });
export const BENCHES: Bench[] = [
  ...[0.25, 0.75, 1.25, 1.75].map((k) => {
    const a = k * Math.PI;
    return { ...ringAt(a, 96), face: { x: -Math.cos(a), y: -Math.sin(a) }, log: true };
  }),
  { x: 470, y: 770, face: { x: 0, y: -1 }, log: false },
  { x: 510, y: 1720, face: { x: -1, y: 0 }, log: false },
  { x: 2010, y: 1250, face: { x: 0, y: -1 }, log: false },
  { x: 760, y: 2070, face: { x: 0, y: 1 }, log: false },
];
/** 의자 반 길이 (자리 둘이 양쪽에) */
export const BENCH_HALF = 28;
/** 앉는 자리 (의자마다 둘): 자리, 보는 쪽, 일어서면 설 곳 */
export const SEATS = BENCHES.flatMap((b) => {
  const side = { x: -b.face.y, y: b.face.x };
  return [-1, 1].map((s) => {
    const p = { x: b.x + side.x * 15 * s, y: b.y + side.y * 15 * s };
    return { ...p, face: b.face, stand: { x: p.x + b.face.x * 34, y: p.y + b.face.y * 34 } };
  });
});

/** 등불 (밤에 켜진다) */
export const LANTERNS: Vec[] = [
  { x: 875, y: 1430 }, { x: 1125, y: 1430 }, { x: 1150, y: 1105 }, { x: 1040, y: 900 }, { x: 1095, y: 640 },
  { x: 1045, y: 1650 }, { x: 1040, y: 1900 }, { x: 720, y: 1325 }, { x: 1480, y: 1335 }, { x: 600, y: 975 },
  { x: 1420, y: 905 }, { x: 955, y: 2010 }, { x: 1040, y: 2010 }, { x: 1530, y: 205 },
];
const LANTERN_R = 7;

/** 처음 서는 자리 (자리 번호마다): 광장 아래쪽 두 줄 */
export const SPAWN: Vec[] = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: 940 + (i % 4) * 40, y: 1400 + Math.floor(i / 4) * 34 }));

// ---------- 강 (꺾인 선 + 폭) ----------
const SEGS = RIVER_PTS.slice(1).map((b, i) => {
  const a = RIVER_PTS[i];
  return { a, b, len: Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) };
});
export const RIVER_LEN = SEGS.reduce((s, g) => s + g.len, 0);

/** 강 가운데 선에서 가장 가까운 자리: 거리, 강을 따라 간 길이 */
function riverNear(p: Vec): { d: number; s: number } {
  let best = { d: Infinity, s: 0 };
  let acc = 0;
  for (const g of SEGS) {
    const dx = g.b.x - g.a.x;
    const dy = g.b.y - g.a.y;
    const k = Math.max(0, Math.min(1, ((p.x - g.a.x) * dx + (p.y - g.a.y) * dy) / (g.len * g.len)));
    const ex = p.x - (g.a.x + dx * k);
    const ey = p.y - (g.a.y + dy * k);
    const d = Math.sqrt(ex * ex + ey * ey);
    if (d < best.d) best = { d, s: acc + g.len * k };
    acc += g.len;
  }
  return best;
}

/** 강을 따라 s 만큼 간 곳에서 옆으로 off 만큼 */
export function riverAt(s: number, off: number): Vec {
  let rest = Math.max(0, Math.min(RIVER_LEN, s));
  for (const g of SEGS) {
    if (rest <= g.len) {
      const ux = (g.b.x - g.a.x) / g.len;
      const uy = (g.b.y - g.a.y) / g.len;
      return { x: g.a.x + ux * rest - uy * off, y: g.a.y + uy * rest + ux * off };
    }
    rest -= g.len;
  }
  return { ...RIVER_PTS[RIVER_PTS.length - 1] };
}

/** 꺾인 선까지 거리 */
function lineDist(p: Vec, pts: Vec[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const ex = p.x - (a.x + dx * k);
    const ey = p.y - (a.y + dy * k);
    best = Math.min(best, Math.sqrt(ex * ex + ey * ey));
  }
  return best;
}

/** 흙길 위인가 (가운데 선에서 m 안) */
export const onPath = (p: Vec, m: number) => PATHS.some((pts) => lineDist(p, pts) < m);

// ---------- 어디인가 ----------
const inEllipse = (p: Vec, e: Ellipse, k = 1) => {
  const u = (p.x - e.x) / (e.rx * k);
  const v = (p.y - e.y) / (e.ry * k);
  return u * u + v * v < 1;
};
const pondOf = (p: Vec, k = 1) => PONDS.findIndex((e) => inEllipse(p, e, k));
const inRect = (p: Vec, r: Rect, m: number) => p.x > r.x - m && p.x < r.x + r.w + m && p.y > r.y - m && p.y < r.y + r.h + m;
export const onBridge = (p: Vec) =>
  BRIDGES.some((b) => Math.abs(p.y - b.y) < BRIDGE_HH && Math.abs(p.x - b.x) < RIVER_HW + 16);
export const onPier = (p: Vec) =>
  (p.x > PIER.x && p.x < PIER.x + PIER.w && p.y > PIER.top && p.y < PIER.end.y + PIER.end.h) ||
  (p.x > PIER.end.x && p.x < PIER.end.x + PIER.end.w && p.y > PIER.end.y && p.y < PIER.end.y + PIER.end.h);
const inRiver = (p: Vec, m = 0) => p.y < SEA_Y && riverNear(p).d < RIVER_HW - m;

/** 이 점은 어느 물인가 (물이 아니면 null) */
export function zoneAt(p: Vec): Zone | null {
  if (p.x < 0 || p.x > W || p.y > H || onPier(p)) return null;
  if (p.y >= DEEP_Y) return "deep";
  if (p.y >= SEA_Y) return "sea";
  if (pondOf(p) >= 0) return "pond";
  if (inRiver(p) && !onBridge(p)) return "river";
  return null;
}

/** 물고기 그림자가 있을 수 있는 곳 (가장자리에서 조금 안쪽) */
export function insideZone(z: Zone, p: Vec): boolean {
  const nearPier = p.x > PIER.end.x - 30 && p.x < PIER.end.x + PIER.end.w + 30 && p.y < PIER.end.y + PIER.end.h + 25;
  if (z === "sea") return p.y > SEA_Y + 24 && p.y < DEEP_Y - 14 && p.x > 20 && p.x < W - 20 && !nearPier;
  if (z === "deep") return p.y > DEEP_Y + 18 && p.y < H - 16 && p.x > 20 && p.x < W - 20 && !nearPier;
  if (z === "pond") return pondOf(p, 0.8) >= 0;
  const r = riverNear(p);
  return p.y > 14 && p.y < SEA_Y - 20 && r.d < RIVER_HW - 14 && !BRIDGES.some((b) => Math.abs(p.y - b.y) < BRIDGE_HH + 22);
}

/** 연못 하나 고르기 (넓은 연못일수록 자주) */
const PONDS_AREA = PONDS.map((e) => e.rx * e.ry);
function pickPond(rnd: () => number): number {
  let r = rnd() * PONDS_AREA.reduce((a, b) => a + b, 0);
  for (let i = 0; i < PONDS.length; i++) if ((r -= PONDS_AREA[i]) <= 0) return i;
  return 0;
}

/**
 * 그림자가 갈 곳 하나. from 이 있으면 그 근처 (같은 연못, 강은 위아래로 조금).
 * rnd: 정해진 씨앗의 난수 (모든 기기·서버가 같은 자리를 얻는다. 그래서 여기선 sin·cos 같은 기기마다 다를 수 있는 셈을 안 쓴다)
 */
export function randomIn(z: Zone, from: Vec | undefined, rnd: () => number): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec;
    if (z === "sea" || z === "deep") {
      const [y0, y1] = z === "sea" ? [SEA_Y, DEEP_Y] : [DEEP_Y, H];
      const x = from ? from.x + (rnd() * 2 - 1) * 400 : 20 + rnd() * (W - 40);
      p = { x, y: y0 + rnd() * (y1 - y0) };
    } else if (z === "pond") {
      const k = from ? Math.max(0, pondOf(from, 1.1)) : pickPond(rnd);
      const e = PONDS[k];
      p = { x: e.x + (rnd() * 2 - 1) * e.rx, y: e.y + (rnd() * 2 - 1) * e.ry };
    } else {
      const s = from ? riverNear(from).s + (rnd() * 2 - 1) * 160 : rnd() * RIVER_LEN;
      p = riverAt(s, (rnd() * 2 - 1) * (RIVER_HW - 16));
    }
    if (insideZone(z, p)) return p;
  }
  if (z === "pond") return { x: PONDS[0].x, y: PONDS[0].y };
  if (z === "river") return riverAt(RIVER_LEN * 0.3, 0);
  return { x: W * 0.25, y: z === "sea" ? (SEA_Y + DEEP_Y) / 2 : (DEEP_Y + H) / 2 };
}

// ---------- 나무 (정해진 씨앗으로 숲·과수원·마을에 흩뿌린다) ----------
/** kind: 0 열매나무 · 1 소나무 · 2 벚꽃 · 3 단풍. s: 크기 */
export type Tree = Vec & { kind: number; s: number };

/** 씨앗으로 정해지는 난수 (0~1) */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 숲 덩어리: 자리, 그루 수, 나무 종류 비율 [열매, 소나무, 벚꽃, 단풍] */
const GROVES: (Ellipse & { n: number; mix: number[] })[] = [
  { x: 700, y: 150, rx: 720, ry: 210, n: 30, mix: [1, 5, 0, 1] },
  { x: 1950, y: 300, rx: 280, ry: 320, n: 14, mix: [1, 3, 0, 2] },
  { x: 1980, y: 1560, rx: 220, ry: 260, n: 12, mix: [5, 0, 1, 1] },
  { x: 140, y: 1150, rx: 150, ry: 360, n: 11, mix: [1, 3, 0, 2] },
  { x: 330, y: 1950, rx: 280, ry: 70, n: 6, mix: [2, 1, 0, 1] },
  { x: 1000, y: 1200, rx: 760, ry: 700, n: 26, mix: [3, 0, 3, 2] },
  { x: 1400, y: 1900, rx: 220, ry: 110, n: 6, mix: [2, 0, 1, 1] },
];

const BLOCKS: Rect[] = [SHOP, HALL, ...HOUSES];

/** 두 점 거리 (기기마다 같게 sqrt 로) */
const dist = (a: Vec, b: Vec) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/** 나무를 심어도 되는 곳: 물·길·건물·광장·의자·등불에서 떨어진 뭍 */
function roomForTree(p: Vec, trees: Tree[]): boolean {
  if (p.x < 30 || p.x > W - 30 || p.y < 20 || p.y > BEACH_Y - 50) return false;
  if (pondOf(p, 1.3) >= 0 || riverNear(p).d < RIVER_HW + 50) return false;
  if (onPath(p, 54)) return false;
  if (dist(p, PLAZA) < PLAZA.r + 60) return false;
  if (BLOCKS.some((r) => inRect(p, r, 56)) || GARDENS.some((g) => inRect(p, g, 40))) return false;
  if (BENCHES.some((b) => dist(p, b) < 70)) return false;
  if (LANTERNS.some((l) => dist(p, l) < 50)) return false;
  return trees.every((t) => dist(p, t) > 64);
}

export const TREES: Tree[] = (() => {
  const rnd = seeded(20261208);
  const out: Tree[] = [];
  for (const g of GROVES) {
    const total = g.mix.reduce((a, b) => a + b, 0);
    let placed = 0;
    for (let tries = 0; tries < g.n * 30 && placed < g.n; tries++) {
      const u = rnd() * 2 - 1;
      const v = rnd() * 2 - 1;
      const p = { x: g.x + u * g.rx, y: g.y + v * g.ry };
      let pick = rnd() * total;
      const kind = Math.max(0, g.mix.findIndex((m) => (pick -= m) < 0));
      const s = 0.85 + rnd() * 0.35;
      if (u * u + v * v > 1 || !roomForTree(p, out)) continue;
      out.push({ ...p, kind, s });
      placed++;
    }
  }
  return out;
})();

// ---------- 걷기 ----------
const R = BLOB_R;
/** 의자 막대 (가운데 선)에서 거리 */
const benchDist = (p: Vec, b: Bench) => {
  const sx = -b.face.y;
  const sy = b.face.x;
  const along = Math.max(-BENCH_HALF, Math.min(BENCH_HALF, (p.x - b.x) * sx + (p.y - b.y) * sy));
  return Math.hypot(p.x - (b.x + sx * along), p.y - (b.y + sy * along));
};
const blockedByThings = (p: Vec) =>
  TREES.some((t) => Math.hypot(p.x - t.x, p.y - (t.y + 14)) < 14 * t.s + R * 0.7) ||
  BLOCKS.some((r) => p.x > r.x - R * 0.6 && p.x < r.x + r.w + R * 0.6 && p.y > r.y - R && p.y < r.y + r.h + R * 0.4) ||
  Math.hypot(p.x - CAMPFIRE.x, p.y - CAMPFIRE.y) < CAMPFIRE.r + R * 0.6 ||
  BENCHES.some((b) => benchDist(p, b) < 10 + R * 0.6) ||
  LANTERNS.some((l) => Math.hypot(p.x - l.x, p.y - l.y) < LANTERN_R + R * 0.6);

/** 걸어갈 수 있나 (물 밖, 마을 안, 나무·건물·의자 밖. 다리·선착장은 된다) */
export function walkable(p: Vec): boolean {
  if (p.x < R || p.x > W - R || p.y < R) return false;
  const pierIn = (q: Vec) => onPier({ x: q.x - R * 0.5, y: q.y }) && onPier({ x: q.x + R * 0.5, y: q.y });
  if (p.y > SEA_Y - R * 0.6) return pierIn(p) && p.y < PIER.end.y + PIER.end.h - R * 0.5;
  if (pondOf(p, 1.08) >= 0) return false;
  if (p.y < SEA_Y + 10 && riverNear(p).d < RIVER_HW + R * 0.6) {
    const onDeck = BRIDGES.some((b) => Math.abs(p.x - b.x) < RIVER_HW + 30 && Math.abs(p.y - b.y) <= BRIDGE_HH - R * 0.5);
    if (!onDeck) return false;
  }
  return !blockedByThings(p);
}

/** 걷기: 막히면 한 축씩 미끄러진다 */
export function walk(p: Vec, dir: Vec, speed: number, dt: number): void {
  const nx = { x: p.x + dir.x * speed * dt, y: p.y };
  if (walkable(nx)) p.x = nx.x;
  const ny = { x: p.x, y: p.y + dir.y * speed * dt };
  if (walkable(ny)) p.y = ny.y;
}

/**
 * 던질 자리 (모두 내 위치에서 잼): 보는 쪽(±30°)으로 CAST_REACH 안에 물이 있어야 한다 (물가에 서기).
 * 찌는 그 방향으로 내게서 throw 만큼 앞. 물이 좁아서(강) 그 전에 끝나면 물 한가운데.
 */
export function castTarget(p: Vec, dir: Vec, throw_: number): Vec | null {
  const base = Math.atan2(dir.y, dir.x);
  for (const da of [0, 0.26, -0.26, 0.52, -0.52]) {
    const ux = Math.cos(base + da);
    const uy = Math.sin(base + da);
    const at = (d: number) => ({ x: p.x + ux * d, y: p.y + uy * d });
    let s0 = -1;
    for (let d = 4; d <= CAST_REACH; d += 3) {
      if (zoneAt(at(d))) {
        s0 = d;
        break;
      }
    }
    if (s0 < 0) continue;
    const z = zoneAt(at(s0));
    let s1 = s0;
    while (s1 < throw_ + 40 && zoneAt(at(s1 + 4)) === z) s1 += 4;
    const narrow = s1 < throw_ + 40;
    return at(narrow ? Math.min(throw_, (s0 + s1) / 2) : Math.max(throw_, s0 + 20));
  }
  return null;
}

// ---------- 곤충이 노는 곳 ----------
const LAND_BOTTOM = BEACH_Y - 30;
/** 뭍 위인가 (물·바다 밖, 마을 안쪽) */
const onLand = (p: Vec) => p.x > 30 && p.x < W - 30 && p.y > 30 && p.y < LAND_BOTTOM && !zoneAt(p) && pondOf(p, 1.05) < 0;
/** 밤 불빛: 모닥불, 등불, 집 창 */
const LIGHTS: Vec[] = [CAMPFIRE, ...LANTERNS, ...HOUSES.map((h) => ({ x: h.x + h.w / 2, y: h.y + h.h }))];

/** c 둘레 r0~r1 고리 안 한 점 (네모에서 뽑아 고리 밖은 버림: sin·cos 안 씀) */
function aroundOf(c: Vec, r0: number, r1: number, rnd: () => number): Vec | null {
  const dx = (rnd() * 2 - 1) * r1;
  const dy = (rnd() * 2 - 1) * r1;
  const d2 = dx * dx + dy * dy;
  return d2 < r0 * r0 || d2 > r1 * r1 ? null : { x: c.x + dx, y: c.y + dy };
}

/** 곤충이 날 곳 하나 (near 가 있으면 그 둘레 40~160 안에서). rnd: randomIn 과 같음 */
export function bugSpot(home: Habitat, near: Vec | undefined, rnd: () => number): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec | null;
    if (near) p = aroundOf(near, 40, 160, rnd);
    else if (home === "field") {
      p = { x: 30 + rnd() * (W - 60), y: 30 + rnd() * (LAND_BOTTOM - 30) };
    } else if (home === "water") {
      // 연못 둘레나 강둑
      if (rnd() < 0.5) {
        const e = PONDS[pickPond(rnd)];
        p = { x: e.x + (rnd() * 2 - 1) * e.rx * 1.35, y: e.y + (rnd() * 2 - 1) * e.ry * 1.35 };
        if (inEllipse(p, e, 1.1)) p = null;
      } else p = riverAt(rnd() * RIVER_LEN, (rnd() < 0.5 ? -1 : 1) * (RIVER_HW + 10 + rnd() * 40));
    } else p = aroundOf(LIGHTS[Math.floor(rnd() * LIGHTS.length)], 30, 100, rnd);
    if (p && onLand(p) && (home !== "water" || nearWater(p))) return p;
  }
  return near ? { ...near } : { x: PLAZA.x, y: PLAZA.y - PLAZA.r - 40 };
}

/** 물가 (90 안에 연못·강) */
const nearWater = (p: Vec) => pondOf(p, 1.6) >= 0 || (p.y < SEA_Y && riverNear(p).d < RIVER_HW + 90);

/** 상점 앞 · 게임장 문 앞인가 */
export const nearShop = (p: Vec) => Math.hypot(p.x - SHOP.front.x, p.y - SHOP.front.y) < NEAR_R;
export const nearHall = (p: Vec) => Math.hypot(p.x - HALL.front.x, p.y - HALL.front.y) < NEAR_R;

/** 곁에 비어 있는 앉을 자리 (설 곳이 가까운 것). taken: 누가 앉은 자리들. 없으면 -1 */
export function seatNear(p: Vec, taken: number[]): number {
  let best = -1;
  let bd = 40;
  SEATS.forEach((s, i) => {
    const d = Math.hypot(p.x - s.stand.x, p.y - s.stand.y);
    if (d < bd && !taken.includes(i)) {
      bd = d;
      best = i;
    }
  });
  return best;
}
