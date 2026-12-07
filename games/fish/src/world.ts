import { BLOB_R } from "@party/art/size";
import type { Habitat } from "./bugs";
import type { Zone } from "./fishes";
import { CAST_REACH, H, MAX_PLAYERS, W, type Vec } from "./types";

/**
 * 섬 지도 (세로로 길다)
 *  위: 큰 연못(왼쪽) · 굽이치는 강(오른쪽, 다리 셋)
 *  가운데: 마을 광장, 고양이 상점, 작은 연못
 *  아래: 모래사장 · 바다 · 선착장 (끝에서 깊은 바다)
 */
export const PONDS = [
  { x: 300, y: 430, rx: 210, ry: 150 },
  { x: 220, y: 1040, rx: 140, ry: 95 },
];
export const RIVER_PTS: Vec[] = [
  { x: 900, y: -40 }, { x: 900, y: 330 }, { x: 760, y: 560 }, { x: 760, y: 880 }, { x: 900, y: 1110 }, { x: 900, y: 1440 },
];
export const RIVER_HW = 45;
export const BRIDGES: Vec[] = [{ x: 900, y: 180 }, { x: 760, y: 720 }, { x: 900, y: 1250 }];
export const BRIDGE_HH = 24;
export const BEACH_Y = 1330;
export const SEA_Y = 1400;
export const DEEP_Y = 1640;
/** 선착장: 길 + 끝 마루 */
export const PIER = { x: 565, w: 70, top: 1310, end: { x: 525, y: 1605, w: 150, h: 70 } };
/** 고양이 상점: 가판대(막힘)와 말 거는 자리 */
export const SHOP = { x: 440, y: 1075, w: 160, h: 65, front: { x: 520, y: 1178 } };
export const SHOP_R = 72;
/** 처음 서는 자리 (자리 번호마다): 상점 아래 두 줄 */
export const SPAWN: Vec[] = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: 460 + (i % 4) * 40, y: 1255 + Math.floor(i / 4) * 34 }));

export const TREES: Vec[] = [
  { x: 70, y: 80 }, { x: 190, y: 50 }, { x: 560, y: 90 }, { x: 680, y: 170 }, { x: 1080, y: 80 }, { x: 1150, y: 250 },
  { x: 1040, y: 430 }, { x: 610, y: 430 }, { x: 60, y: 690 }, { x: 170, y: 760 }, { x: 520, y: 660 }, { x: 1060, y: 690 },
  { x: 1150, y: 880 }, { x: 1010, y: 1010 }, { x: 60, y: 1260 }, { x: 1110, y: 1180 }, { x: 400, y: 860 }, { x: 640, y: 980 },
  { x: 1140, y: 560 }, { x: 330, y: 1220 },
];

// ---------- 강 (꺾인 선 + 폭) ----------
const SEGS = RIVER_PTS.slice(1).map((b, i) => {
  const a = RIVER_PTS[i];
  return { a, b, len: Math.hypot(b.x - a.x, b.y - a.y) };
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
    const d = Math.hypot(p.x - (g.a.x + dx * k), p.y - (g.a.y + dy * k));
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

// ---------- 어디인가 ----------
const inEllipse = (p: Vec, e: { x: number; y: number; rx: number; ry: number }, k = 1) =>
  ((p.x - e.x) / (e.rx * k)) ** 2 + ((p.y - e.y) / (e.ry * k)) ** 2 < 1;
const pondOf = (p: Vec, k = 1) => PONDS.findIndex((e) => inEllipse(p, e, k));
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

/** 그림자가 갈 곳 하나. from 이 있으면 그 근처 (같은 연못, 강은 위아래로 조금) */
export function randomIn(z: Zone, from?: Vec): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec;
    if (z === "sea" || z === "deep") {
      const [y0, y1] = z === "sea" ? [SEA_Y, DEEP_Y] : [DEEP_Y, H];
      p = { x: 20 + Math.random() * (W - 40), y: y0 + Math.random() * (y1 - y0) };
    } else if (z === "pond") {
      const k = from ? Math.max(0, pondOf(from, 1.1)) : Math.random() < 0.6 ? 0 : 1;
      const e = PONDS[k];
      p = { x: e.x + (Math.random() * 2 - 1) * e.rx, y: e.y + (Math.random() * 2 - 1) * e.ry };
    } else {
      const s = from ? riverNear(from).s + (Math.random() * 2 - 1) * 140 : Math.random() * RIVER_LEN;
      p = riverAt(s, (Math.random() * 2 - 1) * (RIVER_HW - 16));
    }
    if (insideZone(z, p)) return p;
  }
  if (z === "pond") return { x: PONDS[0].x, y: PONDS[0].y };
  if (z === "river") return riverAt(RIVER_LEN * 0.3, 0);
  return { x: W * 0.25, y: z === "sea" ? (SEA_Y + DEEP_Y) / 2 : (DEEP_Y + H) / 2 };
}

// ---------- 걷기 ----------
const R = BLOB_R;
const blockedByThings = (p: Vec) =>
  TREES.some((t) => Math.hypot(p.x - t.x, p.y - (t.y + 14)) < 16 + R * 0.7) ||
  (p.x > SHOP.x - R * 0.6 && p.x < SHOP.x + SHOP.w + R * 0.6 && p.y > SHOP.y - R && p.y < SHOP.y + SHOP.h + R * 0.4);

/** 걸어갈 수 있나 (물 밖, 섬 안, 나무·가게 밖. 다리·선착장은 된다) */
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
/** 뭍 위인가 (물·바다 밖, 섬 안쪽) */
const onLand = (p: Vec) => p.x > 30 && p.x < W - 30 && p.y > 30 && p.y < LAND_BOTTOM && !zoneAt(p) && pondOf(p, 1.05) < 0;

/** 곤충이 날 곳 하나 (near 가 있으면 그 둘레 160 안에서) */
export function bugSpot(home: Habitat, near?: Vec): Vec {
  for (let i = 0; i < 40; i++) {
    let p: Vec;
    if (near) {
      const a = Math.random() * Math.PI * 2;
      const d = 40 + Math.random() * 120;
      p = { x: near.x + Math.cos(a) * d, y: near.y + Math.sin(a) * d };
    } else if (home === "field") {
      p = { x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (LAND_BOTTOM - 30) };
    } else if (home === "water") {
      // 연못 둘레나 강둑
      if (Math.random() < 0.5) {
        const e = PONDS[Math.random() < 0.6 ? 0 : 1];
        const a = Math.random() * Math.PI * 2;
        const k = 1.1 + Math.random() * 0.25;
        p = { x: e.x + Math.cos(a) * e.rx * k, y: e.y + Math.sin(a) * e.ry * k };
      } else p = riverAt(Math.random() * RIVER_LEN, (Math.random() < 0.5 ? -1 : 1) * (RIVER_HW + 10 + Math.random() * 40));
    } else {
      // 불빛: 상점 둘레, 나무 둘레
      const c = Math.random() < 0.5 ? { x: SHOP.x + SHOP.w / 2, y: SHOP.y + 20 } : TREES[Math.floor(Math.random() * TREES.length)];
      const a = Math.random() * Math.PI * 2;
      const d = 30 + Math.random() * 70;
      p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d };
    }
    if (onLand(p) && (home !== "water" || nearWater(p))) return p;
  }
  return near ? { ...near } : { x: SHOP.front.x, y: SHOP.front.y - 160 };
}

/** 물가 (90 안에 연못·강) */
const nearWater = (p: Vec) => pondOf(p, 1.6) >= 0 || (p.y < SEA_Y && riverNear(p).d < RIVER_HW + 90);

/** 상점 앞인가 */
export const nearShop = (p: Vec) => Math.hypot(p.x - SHOP.front.x, p.y - SHOP.front.y) < SHOP_R;
