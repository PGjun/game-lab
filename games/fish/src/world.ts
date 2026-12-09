import { BLOB_R } from "@party/art/size";
import type { Habitat } from "./bugs";
import type { Zone } from "./fishes";
import { CAST_REACH, H, MAX_PLAYERS, PICK_R, W, type Vec } from "./types";

/**
 * 마을 지도 (구역별로)
 *  가운데: 모닥불 광장 (통나무 의자), 바로 위 게임장, 왼쪽 큰길가 펫샵
 *  왼쪽 위: 꽃밭과 큰 연못 (나비), 왼쪽 아래: 작은 숲과 빈터 연못
 *  오른쪽 위: 숲과 숲 연못 (숲 곤충, 밤엔 반딧불이)
 *  오른쪽: 굽이치는 강 (다리 둘), 건너편 아래 과수원
 *  아래: 모래사장 · 냥이 상점 · 배 가게 (동쪽 모래사장, 뱃사공) · 선착장 (끝에 돛단배 장식, 그 앞은 깊은 바다). 바다는 배로 나갈 수 있게 넓게
 *  왼쪽 큰길은 지도 끝까지: 나중에 왼쪽으로 땅(집·텃밭)을 붙인다
 * 서버(village.ts)도 이 파일을 쓴다: 나무 자리 등은 정해진 씨앗으로 만들어 어디서나 같다.
 */
type Ellipse = { x: number; y: number; rx: number; ry: number };
type Rect = { x: number; y: number; w: number; h: number };

/** 꽃밭 연못, 숲 연못, 남서쪽 숲 빈터 연못 */
export const PONDS: Ellipse[] = [
  { x: 430, y: 470, rx: 260, ry: 170 },
  { x: 1360, y: 470, rx: 130, ry: 85 },
  { x: 380, y: 1620, rx: 110, ry: 70 },
];
export const RIVER_PTS: Vec[] = [
  { x: 1640, y: -40 }, { x: 1640, y: 260 }, { x: 1800, y: 560 }, { x: 1800, y: 860 }, { x: 1620, y: 1120 },
  { x: 1620, y: 1420 }, { x: 1720, y: 1700 }, { x: 1720, y: 1920 }, { x: 1560, y: 2180 },
];
export const RIVER_HW = 45;
/** 다리는 강이 곧게 내려오는 곳에 가로로: 숲 길, 동쪽 큰길 */
export const BRIDGES: Vec[] = [{ x: 1800, y: 700 }, { x: 1620, y: 1180 }];
export const BRIDGE_HH = 24;
export const BEACH_Y = 1930;
export const SEA_Y = 2120;
export const DEEP_Y = 2380;
/** 선착장 끝에 매어 둔 돛단배 장식 (가운데, 길이) */
export const SAILBOAT = { x: 1150, y: 2392, len: 130 };
/** 먼바다: 선착장 끝에서 닿지 않는 곳 (배를 타야 한다) */
export const OPEN_Y = 2700;
/** 선착장: 길 + 끝 마루 */
export const PIER = { x: 960, w: 70, top: 2030, end: { x: 920, y: 2345, w: 150, h: 70 } };
/** 서쪽 모래사장에서 내려와 선착장 끝 마루로 이어지는 판자길 */
const WEST_PIER_X = 433;
const WEST_PIER_LINK_X = 255;
const WEST_PIER_TOP = SEA_Y - 48;
export const WEST_PIER = {
  stem: { x: WEST_PIER_X, y: WEST_PIER_TOP, w: PIER.w, h: PIER.end.y - WEST_PIER_TOP + 1 },
  link: { x: WEST_PIER_LINK_X, y: PIER.end.y, w: PIER.end.x - WEST_PIER_LINK_X + 1, h: PIER.end.h },
};

/** 구역: 꽃밭 (나비), 숲 (숲 곤충) */
export const MEADOW: Rect = { x: 40, y: 110, w: 900, h: 720 };
export const FOREST: Ellipse = { x: 1720, y: 380, rx: 560, ry: 400 };

/** 모닥불 광장 */
export const PLAZA = { x: 1000, y: 1150, r: 165 };
/** 광장 남서쪽 풀밭의 수집가 자리 */
export const COLLECTOR = { x: 795, y: 1304 };
export const COLLECTOR_BAG = { x: COLLECTOR.x + 43, y: COLLECTOR.y + BLOB_R };
export const nearCollector = (p: Vec, slack = 0) => Math.hypot(p.x - COLLECTOR.x, p.y - COLLECTOR.y) <= 60 + slack;
export const CAMPFIRE = { x: 1000, y: 1150, r: 24 };
/** 고양이 상점 (모래사장 위쪽 경계): 가판대(막힘)와 말 거는 자리 */
export const SHOP = { x: 700, y: BEACH_Y - 65, w: 160, h: 65, front: { x: 780, y: BEACH_Y + 28 } };
/** 배 가게 (동쪽 모래사장, 뱃사공): 가판대(막힘)와 말 거는 자리. 빌리거나 띄운 배는 그 앞바다에 나온다 (boats.ts) */
export const BOATSHOP = { x: 1275, y: BEACH_Y, w: 160, h: 56, front: { x: 1355, y: BEACH_Y + 80 } };
/** 게임장 (광장 위): 건물(막힘)과 문 앞 */
export const HALL = { x: 1060, y: 790, w: 210, h: 120, front: { x: 1165, y: 955 } };
/** 펫샵 (광장 왼쪽 큰길가): 건물(막힘)과 문 앞 */
export const PETSHOP = { x: 470, y: 930, w: 180, h: 110, front: { x: 560, y: 1085 } };
/** 옷가게 (광장 오른쪽 아래): 건물(막힘)과 문 앞 */
export const COSTUME = { x: 1150, y: 1250, w: 190, h: 110, front: { x: 1245, y: 1405 } };
const NEAR_R = 72;
const SHOP_FRONT_REACH = 42;
const SHOP_SIDE_MARGIN = 10;

/** 흙길: 광장에서 네 방향 큰길 + 가지길 */
export const PATHS: Vec[][] = [
  // 북쪽: 광장 → 갈림길 → 꽃밭 연못 / 숲 → 숲 다리 → 동쪽 숲
  [{ x: 1000, y: 985 }, { x: 1000, y: 760 }],
  [{ x: 1000, y: 760 }, { x: 820, y: 700 }, { x: 690, y: 640 }],
  [{ x: 1000, y: 760 }, { x: 1180, y: 690 }, { x: 1360, y: 640 }, { x: 1560, y: 700 }, { x: 1800, y: 700 }, { x: 2000, y: 690 }, { x: 2200, y: 660 }],
  [{ x: 1000, y: 958 }, { x: 1165, y: 955 }],
  // 서쪽: 지도 끝까지 (나중에 넓힐 땅으로), 펫샵 앞
  [{ x: 835, y: 1150 }, { x: 0, y: 1150 }],
  [{ x: 560, y: 1150 }, { x: 560, y: 1085 }],
  // 동쪽: 다리 → 과수원
  [{ x: 1165, y: 1150 }, { x: 1400, y: 1170 }, { x: 1620, y: 1180 }, { x: 1850, y: 1170 }, { x: 2200, y: 1160 }],
  // 남쪽: 바닷가 · 선착장
  [{ x: 1000, y: 1315 }, { x: 1000, y: 1700 }, { x: 995, y: 2040 }],
  // 남쪽 큰길 → 옷가게 앞
  [{ x: 1000, y: 1405 }, { x: 1245, y: 1405 }, { x: 1245, y: 1360 }],
];
/** 양옆에 가로수를 심는 큰길 (PATHS 의 번호): 서쪽 · 남쪽 */
const AVENUES = [4, 7];

/** 의자: 앉으면 face 쪽을 본다. log: 모닥불 통나무 (아니면 나무 벤치) */
export type Bench = Vec & { face: Vec; log: boolean };
const ringAt = (a: number, r: number): Vec => ({ x: CAMPFIRE.x + Math.cos(a) * r, y: CAMPFIRE.y + Math.sin(a) * r });
export const BENCHES: Bench[] = [
  ...[0.25, 0.75, 1.25, 1.75].map((k) => {
    const a = k * Math.PI;
    return { ...ringAt(a, 96), face: { x: -Math.cos(a), y: -Math.sin(a) }, log: true };
  }),
  { x: 520, y: 690, face: { x: 0, y: -1 }, log: false },
  { x: 1360, y: 598, face: { x: 0, y: -1 }, log: false },
  { x: 1180, y: 2060, face: { x: 0, y: 1 }, log: false },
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

/** 등불 (밤에 켜진다): 큰길을 따라 */
export const LANTERNS: Vec[] = [
  { x: 1045, y: 1450 }, { x: 955, y: 1730 }, { x: 955, y: 2010 }, { x: 1045, y: 2010 },
  { x: 760, y: 1195 }, { x: 430, y: 1105 }, { x: 150, y: 1195 },
  { x: 1300, y: 1205 }, { x: 1500, y: 1130 }, { x: 1900, y: 1210 },
  { x: 955, y: 880 }, { x: 820, y: 745 }, { x: 1180, y: 735 }, { x: 1560, y: 745 },
];
const LANTERN_R = 7;

/** 처음 서는 자리 (자리 번호마다): 광장 아래쪽 두 줄 */
export const SPAWN: Vec[] = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: 940 + (i % 4) * 40, y: 1345 + Math.floor(i / 4) * 34 }));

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
  inRect(p, PIER.end, 0) || inRect(p, WEST_PIER.stem, 0) || inRect(p, WEST_PIER.link, 0);
const inRiver = (p: Vec, m = 0) => p.y < SEA_Y && riverNear(p).d < RIVER_HW - m;

/** 이 점은 어느 물인가 (물이 아니면 null) */
export function zoneAt(p: Vec): Zone | null {
  if (p.x < 0 || p.x > W || p.y > H || onPier(p)) return null;
  if (p.y >= OPEN_Y) return "open";
  if (p.y >= DEEP_Y) return "deep";
  if (p.y >= SEA_Y) return "sea";
  if (pondOf(p) >= 0) return "pond";
  if (inRiver(p) && !onBridge(p)) return "river";
  return null;
}


/** 물고기 그림자가 있을 수 있는 곳 (가장자리에서 조금 안쪽, 선착장·돛단배 밑은 빼고) */
export function insideZone(z: Zone, p: Vec): boolean {
  const nearPier =
    (p.x > PIER.end.x - 30 && p.x < PIER.end.x + PIER.end.w + 30 && p.y < PIER.end.y + PIER.end.h + 25) ||
    (Math.abs(p.x - SAILBOAT.x) < SAILBOAT.len / 2 + 20 && Math.abs(p.y - SAILBOAT.y) < 40);
  if (z === "sea") return p.y > SEA_Y + 24 && p.y < DEEP_Y - 14 && p.x > 20 && p.x < W - 20 && !nearPier && !onPier(p);
  if (z === "deep") return p.y > DEEP_Y + 18 && p.y < OPEN_Y - 14 && p.x > 20 && p.x < W - 20 && !nearPier && !onPier(p);
  if (z === "open") return p.y > OPEN_Y + 18 && p.y < H - 30 && p.x > 20 && p.x < W - 20;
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
    if (z === "sea" || z === "deep" || z === "open") {
      const [y0, y1] = z === "sea" ? [SEA_Y, DEEP_Y] : z === "deep" ? [DEEP_Y, OPEN_Y] : [OPEN_Y, H];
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
  return { x: W * 0.25, y: z === "sea" ? (SEA_Y + DEEP_Y) / 2 : z === "deep" ? (DEEP_Y + OPEN_Y) / 2 : (OPEN_Y + H) / 2 };
}

// ---------- 나무 (정해진 씨앗으로: 숲은 빽빽하게, 마을 가운데는 비우고 큰길가에 가로수, 과수원은 줄 맞춰) ----------
/** kind: 0 둥근 나무 · 1 소나무 · 2 열매 달린 둥근 나무 (과수원). s: 크기 */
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

/** 나무 덩어리: 자리, 그루 수, [둥근 나무, 소나무] 비율, 가운데 비울 정도 (0~1) */
const GROVES: (Ellipse & { n: number; mix: [number, number]; hole?: number })[] = [
  // 숲: 소나무 위주
  { ...FOREST, n: 80, mix: [2, 5] },
  // 꽃밭 둘레 (위·왼쪽 가장자리)와 꽃밭 안 그늘 나무 몇 그루
  { x: 450, y: 60, rx: 470, ry: 60, n: 12, mix: [1, 3] },
  { x: 60, y: 700, rx: 60, ry: 460, n: 9, mix: [1, 3] },
  { x: 720, y: 300, rx: 200, ry: 160, n: 3, mix: [1, 0] },
  // 남서쪽 작은 숲 (가운데 빈터에 연못), 왼쪽 가장자리, 바닷가 쪽
  { x: 380, y: 1620, rx: 330, ry: 300, n: 30, mix: [2, 3], hole: 0.45 },
  { x: 50, y: 1500, rx: 50, ry: 330, n: 6, mix: [1, 2] },
  { x: 1380, y: 1760, rx: 190, ry: 100, n: 6, mix: [3, 1] },
];

/** 과수원 (강 건너): 줄 맞춰 심은 열매나무 */
const ORCHARD = { x: 1880, y: 1400, cols: 4, rows: 5, gap: 85 };

/** 가로수 자리: 큰길 양옆에 AVENUE_GAP 마다 마주 보게 */
const AVENUE_GAP = 210;
const AVENUE_OFF = 78;
function avenueSpots(): Vec[] {
  const out: Vec[] = [];
  for (const k of AVENUES) {
    const pts = PATHS[k];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      for (let d = AVENUE_GAP / 2; d < len; d += AVENUE_GAP) {
        for (const side of [-1, 1]) out.push({ x: a.x + ux * d - uy * AVENUE_OFF * side, y: a.y + uy * d + ux * AVENUE_OFF * side });
      }
    }
  }
  return out;
}

const BLOCKS: (Rect & { front: Vec })[] = [SHOP, HALL, PETSHOP, COSTUME, BOATSHOP];

/** 두 점 거리 (기기마다 같게 sqrt 로) */
const dist = (a: Vec, b: Vec) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/** 나무를 심어도 되는 곳: 물·길·건물·광장·의자·등불에서 떨어진 뭍 (꽃밭 가운데는 비움) */
function roomForTree(p: Vec, trees: Tree[]): boolean {
  if (p.x < 30 || p.x > W - 30 || p.y < 20 || p.y > BEACH_Y - 50) return false;
  if (pondOf(p, 1.3) >= 0 || riverNear(p).d < RIVER_HW + 50) return false;
  if (onPath(p, 54)) return false;
  if (dist(p, PLAZA) < PLAZA.r + 60) return false;
  if (BLOCKS.some((r) => inRect(p, r, 56))) return false;
  if (BENCHES.some((b) => dist(p, b) < 70)) return false;
  if (LANTERNS.some((l) => dist(p, l) < 50)) return false;
  return trees.every((t) => dist(p, t) > 64);
}

export const TREES: Tree[] = (() => {
  const rnd = seeded(20261208);
  const out: Tree[] = [];
  for (const p of avenueSpots()) if (roomForTree(p, out)) out.push({ ...p, kind: 0, s: 0.95 + rnd() * 0.1 });
  for (let j = 0; j < ORCHARD.rows; j++) {
    for (let i = 0; i < ORCHARD.cols; i++) {
      const p = { x: ORCHARD.x + i * ORCHARD.gap + (rnd() - 0.5) * 8, y: ORCHARD.y + j * ORCHARD.gap + (rnd() - 0.5) * 8 };
      if (roomForTree(p, out)) out.push({ ...p, kind: 2, s: 0.9 + rnd() * 0.1 });
    }
  }
  for (const g of GROVES) {
    let placed = 0;
    for (let tries = 0; tries < g.n * 30 && placed < g.n; tries++) {
      const u = rnd() * 2 - 1;
      const v = rnd() * 2 - 1;
      const p = { x: g.x + u * g.rx, y: g.y + v * g.ry };
      const kind = rnd() * (g.mix[0] + g.mix[1]) < g.mix[0] ? 0 : 1;
      const s = 0.85 + rnd() * 0.35;
      const d2 = u * u + v * v;
      if (d2 > 1 || d2 < (g.hole ?? 0) ** 2 || !roomForTree(p, out)) continue;
      out.push({ ...p, kind, s });
      placed++;
    }
  }
  return out;
})();

// ---------- 걷기 ----------
const R = BLOB_R;
// 발은 캐릭터 중심보다 R 아래에 있고, 신발 끝은 그보다 조금 더 내려온다.
const FOOT_REACH = R + 2;
const POND_WALK_MARGIN = 1.08;
const POND_BANKS = PONDS.map((p) => ({ ...p, rx: p.rx * POND_WALK_MARGIN, ry: p.ry * POND_WALK_MARGIN }));
const ROUND_OBSTACLES = [
  { ...COLLECTOR, r: 20 },
  { x: COLLECTOR_BAG.x, y: COLLECTOR_BAG.y - 6, r: 22 },
  ...TREES.map((t) => ({ x: t.x, y: t.y + 14, r: 14 * t.s + R * 0.7 })),
  { x: CAMPFIRE.x, y: CAMPFIRE.y, r: CAMPFIRE.r + R * 0.6 },
  ...LANTERNS.map((l) => ({ x: l.x, y: l.y, r: LANTERN_R + R * 0.6 })),
];
const roundObstacleAt = (p: Vec) => ROUND_OBSTACLES.find((o) => Math.hypot(p.x - o.x, p.y - o.y) < o.r);
const pondBankAt = (p: Vec) => POND_BANKS.find((pond) => inEllipse(p, pond));
const blockedByThings = (p: Vec) =>
  !!roundObstacleAt(p) ||
  BLOCKS.some((r) => p.x > r.x - R * 0.6 && p.x < r.x + r.w + R * 0.6 && p.y > r.y - R && p.y < r.y + r.h + R * 0.4);

/** 걸어갈 수 있나 (물 밖, 마을 안, 나무·건물·모닥불·등불 밖. 의자는 지나간다. 다리·선착장은 된다). extra: 더 막는 것 (놓인 장식품) */
export function walkable(p: Vec, extra?: (p: Vec) => boolean): boolean {
  if (p.x < R || p.x > W - R || p.y < R) return false;
  const pierIn = (q: Vec) => onPier({ x: q.x - R * 0.5, y: q.y }) && onPier({ x: q.x + R * 0.5, y: q.y });
  if (p.y > SEA_Y - FOOT_REACH) return pierIn(p) && p.y <= PIER.end.y + PIER.end.h - FOOT_REACH;
  if (pondBankAt(p)) return false;
  if (p.y < SEA_Y + 10 && riverNear(p).d < RIVER_HW + R * 0.6) {
    const onDeck = BRIDGES.some((b) => Math.abs(p.x - b.x) < RIVER_HW + 30 && Math.abs(p.y - b.y) <= BRIDGE_HH - R * 0.5);
    if (!onDeck) return false;
  }
  return !blockedByThings(p) && !extra?.(p);
}

/** 둥근 장애물과 연못 둑은 접선으로, 나머지 지형은 갈 수 있는 축으로 미끄러진다. */
export function walk(p: Vec, dir: Vec, speed: number, dt: number, extra?: (p: Vec) => boolean): void {
  const dx = dir.x * speed * dt;
  const dy = dir.y * speed * dt;
  if (dx === 0 && dy === 0) return;
  // 프레임 간격이 길어져도 좁은 장애물을 건너뛰지 않도록 나눠 이동한다.
  const steps = Math.ceil(Math.hypot(dx, dy) / 5);
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    const next = { x: p.x + sx, y: p.y + sy };
    if (walkable(next, extra)) {
      p.x = next.x;
      p.y = next.y;
      continue;
    }

    const obstacle = pondBankAt(next) ?? roundObstacleAt(next);
    if (obstacle) {
      const rx = "r" in obstacle ? obstacle.r : obstacle.rx;
      const ry = "r" in obstacle ? obstacle.r : obstacle.ry;
      const ox = p.x - obstacle.x;
      const oy = p.y - obstacle.y;
      const radial = Math.hypot(ox / rx, oy / ry);
      if (radial >= 1) {
        // 둑 위의 접선까지는 이동하고, 연못 안으로 향하는 성분만 없앤다.
        const gx = ox / (rx * rx);
        const gy = oy / (ry * ry);
        const length = Math.hypot(gx, gy);
        const nx = gx / length;
        const ny = gy / length;
        const gap = (ox * nx + oy * ny) * (1 - 1 / radial);
        const correction = Math.max(0, -(sx * nx + sy * ny) - gap);
        const slide = { x: next.x + correction * nx, y: next.y + correction * ny };
        if (walkable(slide, extra)) {
          p.x = slide.x;
          p.y = slide.y;
          continue;
        }
      }
    }

    if (sx && walkable({ x: next.x, y: p.y }, extra)) p.x = next.x;
    if (sy && walkable({ x: p.x, y: next.y }, extra)) p.y = next.y;
  }
}

/**
 * 보낼 위치 (정수): 반올림한 자리가 막혔으면(물가·나무에 딱 붙어 있을 때) 내림·올림 중 갈 수 있는 쪽으로.
 * 그래야 서버가 기억한 자리가 늘 걸을 수 있는 곳이다
 */
export function roundWalkable(p: Vec): Vec {
  const r = { x: Math.round(p.x), y: Math.round(p.y) };
  if (walkable(r)) return r;
  for (const x of [Math.floor(p.x), Math.ceil(p.x)]) {
    for (const y of [Math.floor(p.y), Math.ceil(p.y)]) if (walkable({ x, y })) return { x, y };
  }
  return r;
}

const DIRS8 = [[1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71], [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71]] as const;
/** 막힌 자리 곁에서 가장 가까운 걸을 수 있는 곳 (max 안, 정수). 없으면 null */
export function nearWalkable(p: Vec, max: number): Vec | null {
  if (walkable(p)) return { x: p.x, y: p.y };
  for (let r = 2; r <= max; r += 2) {
    for (const [dx, dy] of DIRS8) {
      const q = { x: Math.round(p.x + dx * r), y: Math.round(p.y + dy * r) };
      if (walkable(q)) return q;
    }
  }
  return null;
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
/** 밤 불빛: 모닥불, 등불 */
const LIGHTS: Vec[] = [CAMPFIRE, ...LANTERNS];

/** c 둘레 r0~r1 고리 안 한 점 (네모에서 뽑아 고리 밖은 버림: sin·cos 안 씀) */
function aroundOf(c: Vec, r0: number, r1: number, rnd: () => number): Vec | null {
  const dx = (rnd() * 2 - 1) * r1;
  const dy = (rnd() * 2 - 1) * r1;
  const d2 = dx * dx + dy * dy;
  return d2 < r0 * r0 || d2 > r1 * r1 ? null : { x: c.x + dx, y: c.y + dy };
}

/** 곤충이 날 곳 하나 (near 가 있으면 그 둘레 40~160 안에서). 숲 곤충은 숲 밖으로 안 나간다. rnd: randomIn 과 같음 */
export function bugSpot(home: Habitat, near: Vec | undefined, rnd: () => number): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec | null;
    if (near) p = aroundOf(near, 40, 160, rnd);
    else if (home === "field") {
      // 거의 꽃밭, 가끔 마을 어디나
      p = rnd() < 0.75
        ? { x: MEADOW.x + rnd() * MEADOW.w, y: MEADOW.y + rnd() * MEADOW.h }
        : { x: 30 + rnd() * (W - 60), y: 30 + rnd() * (LAND_BOTTOM - 30) };
    } else if (home === "forest") {
      p = { x: FOREST.x + (rnd() * 2 - 1) * FOREST.rx, y: FOREST.y + (rnd() * 2 - 1) * FOREST.ry };
      if (!inEllipse(p, FOREST)) p = null;
    } else if (home === "water") {
      // 연못 둘레나 강둑
      if (rnd() < 0.5) {
        const e = PONDS[pickPond(rnd)];
        p = { x: e.x + (rnd() * 2 - 1) * e.rx * 1.35, y: e.y + (rnd() * 2 - 1) * e.ry * 1.35 };
        if (inEllipse(p, e, 1.1)) p = null;
      } else p = riverAt(rnd() * RIVER_LEN, (rnd() < 0.5 ? -1 : 1) * (RIVER_HW + 10 + rnd() * 40));
    } else p = aroundOf(LIGHTS[Math.floor(rnd() * LIGHTS.length)], 30, 100, rnd);
    // 꽃밭에서 난 나비는 꽃밭 안에서만 옮겨 다닌다
    const stay = home === "field" && near && inRect(near, MEADOW, 0);
    if (p && onLand(p) && (home !== "water" || nearWater(p)) && (home !== "forest" || inEllipse(p, FOREST)) && (!stay || inRect(p, MEADOW, 0))) return p;
  }
  return near ? { ...near } : { x: PLAZA.x, y: PLAZA.y - PLAZA.r - 40 };
}

const AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.5], [0, -0.5], [0.7, -0.5]] as const;

/** 줍는 것 놓을 자리: 과수원 나무 밑 (그늘 둘레) · 모래사장 (선착장·가게 앞 빼고: 가게 버튼에 가려 못 줍는다). 못 찾으면 null */
export function findSpot(home: "orchard" | "beach" | "shore", rnd: () => number): Vec | null {
  for (let i = 0; i < 20; i++) {
    let p: Vec;
    if (home === "orchard") {
      const fruit = TREES.filter((t) => t.kind === 2);
      const tr = fruit[Math.floor(rnd() * fruit.length)];
      if (!tr) return null;
      const r = 30 + rnd() * 18;
      // 여덟 방향 중 하나 (sin·cos 는 기기마다 끝자리가 다를 수 있어 표로)
      const [dx, dy] = AROUND[Math.floor(rnd() * 8)];
      p = { x: Math.round(tr.x + dx * r), y: Math.round(tr.y + 22 + dy * r) };
    } else {
      const x = Math.round(40 + rnd() * (W - 80));
      const y = home === "shore" ? SEA_Y - 35 + rnd() * 15 : BEACH_Y + 28 + rnd() * (SEA_Y - BEACH_Y - 44);
      p = { x, y: Math.round(y) };
      if (Math.abs(p.x - (PIER.x + PIER.w / 2)) < 70 || onPier(p)) continue;
    }
    if (BLOCKS.some((b) => dist(p, b.front) < NEAR_R + PICK_R)) continue;
    if (walkable(p)) return p;
  }
  return null;
}

/** 물가 (90 안에 연못·강) */
const nearWater = (p: Vec) => pondOf(p, 1.6) >= 0 || (p.y < SEA_Y && riverNear(p).d < RIVER_HW + 90);

/** 가판대 앞면 전체에서 가까이 말을 걸 수 있다. */
export function nearShop(p: Vec): boolean {
  const frontY = SHOP.y + SHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= SHOP.x - SHOP_SIDE_MARGIN && p.x <= SHOP.x + SHOP.w + SHOP_SIDE_MARGIN;
}

/** 배 가게 가판대 앞인가 */
export function nearBoatShop(p: Vec): boolean {
  const frontY = BOATSHOP.y + BOATSHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= BOATSHOP.x - SHOP_SIDE_MARGIN && p.x <= BOATSHOP.x + BOATSHOP.w + SHOP_SIDE_MARGIN;
}

/** 게임장 문 앞 · 펫샵 문 앞 · 옷가게 문 앞인가 */
export const nearHall = (p: Vec) => Math.hypot(p.x - HALL.front.x, p.y - HALL.front.y) < NEAR_R;
export const nearPetShop = (p: Vec) => Math.hypot(p.x - PETSHOP.front.x, p.y - PETSHOP.front.y) < NEAR_R;
export const nearCostume = (p: Vec) => Math.hypot(p.x - COSTUME.front.x, p.y - COSTUME.front.y) < NEAR_R;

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
