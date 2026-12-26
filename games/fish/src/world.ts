import { BLOB_R } from "@party/art/size";
import type { Habitat } from "./bugs";
import { followArch, onDeck } from "./decks";
import type { Zone } from "./fishes";
import { groundAt, inMap, MAP, onIsland, seaDepth } from "./island";
import { area } from "./isle/area";
import { PLAN, type Oval } from "./isle/plan";
import { BLACKJACK, BOATSHOP, CAMPFIRE, COLLECTOR, COSTUME, DIGSHOP, FRUIT_TREES, GACHAS, PETSHOP, SHOP, SLOT, STASH, STEPS, STOOLS, SUPPLY } from "./isle/sites";
import { walkOn } from "./slide";
import { CAST_REACH, MAX_PLAYERS, PICK_R, type Vec } from "./types";

export { BLACKJACK, BOATSHOP, CAMPFIRE, COLLECTOR, COSTUME, DIGSHOP, GACHAS, PETSHOP, SHOP, SLOT, STASH, STOOLS, SUPPLY };

/**
 * 마을 규칙: 어디를 걷나 · 어느 물인가 · 물고기 · 곤충 · 줍는 것이 나오는 곳 · 가게 곁인가.
 * 서버(village.ts)도 쓴다. 자리는 모두 지도(isle/plan.ts · sites.ts)와 거기서 뽑은 모양(isle/shapes.ts)에서 나온다:
 * 나무 · 연못 · 모래사장 · 가로등을 옮기면 나오는 것들도 따라 옮겨 간다.
 */
const NEAR_R = 72;
const SHOP_FRONT_REACH = 42;
const SHOP_SIDE_MARGIN = 10;
export const nearCollector = (p: Vec, slack = 0) => Math.hypot(p.x - COLLECTOR.x, p.y - COLLECTOR.y) <= 60 + slack;
export const nearStash = (p: Vec, slack = 0) => Math.hypot(p.x - STASH.x, p.y - STASH.y) <= 48 + slack;
export const nearSlot = (p: Vec, slack = 0) => Math.hypot(p.x - SLOT.x, p.y - (SLOT.y - 10)) <= 52 + slack;
/** 뽑기 기계(테마 번호)까지 거리 · 그 기계 곁인가 */
const gachaDist = (p: Vec, theme: number) => Math.hypot(p.x - GACHAS[theme].x, p.y - (GACHAS[theme].y - 10));
export const nearGacha = (p: Vec, theme: number, slack = 0) => !!GACHAS[theme] && gachaDist(p, theme) <= 56 + slack;
/** 곁에 있는 뽑기 기계 (테마 번호, 없으면 -1). 둘 다 가까우면 더 가까운 것 */
export const gachaAt = (p: Vec, slack = 0): number =>
  GACHAS.reduce((best, _, i) => (nearGacha(p, i, slack) && (best < 0 || gachaDist(p, i) < gachaDist(p, best)) ? i : best), -1);
/** 블랙잭 손님 자리 (몸 가운데): 탁자 앞 가운데 */
export const BJ_GUEST = { x: BLACKJACK.x, y: BLACKJACK.y + 26 };
export const nearBlackjack = (p: Vec, slack = 0) => Math.hypot(p.x - BJ_GUEST.x, p.y - BJ_GUEST.y) <= 52 + slack;

/** 앉는 자리 (모닥불 통나무 토막마다 하나): 앉은 몸 가운데, 보는 쪽 (불) */
export const SEATS = STOOLS.map((s) => {
  const dx = CAMPFIRE.x - s.x, dy = CAMPFIRE.y - s.y, d = Math.sqrt(dx * dx + dy * dy);
  return { x: s.x, y: s.y - 24, face: { x: dx / d, y: dy / d } };
});

/** 처음 서는 자리 (자리 번호마다): 모닥불 아래 두 등불 사이에 여섯 명씩 */
export const SPAWN: Vec[] = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: PLAN.start.x - 100 + (i % 6) * 40, y: PLAN.start.y - 20 + Math.floor(i / 6) * 26 }));

/** 씨앗으로 정해지는 난수 (0~1) */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 어디인가 ----------
/** 바다인가 (다리 밑도 바다다. 잔교 자리는 아니다: 배 자리 찾기용) */
export const atSea = (p: Vec): boolean => inMap(p) && !onIsland(p) && !area("pond").has(p.x, p.y) && !area("stream").has(p.x, p.y);

/** 이 점은 어느 물인가 (땅 · 다리 · 잔교면 null). 산 위 호수는 연못, 거기서 폭포까지 흐르는 물은 강 */
export function zoneAt(p: Vec): Zone | null {
  if (!inMap(p) || onDeck(p)) return null;
  if (onIsland(p)) return area("lake").has(p.x, p.y) ? "pond" : area("brook").has(p.x, p.y) ? "river" : null;
  if (area("pond").has(p.x, p.y)) return "pond";
  if (area("stream").has(p.x, p.y)) return "river";
  return seaDepth(p);
}

/** 물고기는 물 가장자리에서 이만큼 안쪽에 있다 */
const EDGE: Record<Zone, number> = { sea: 24, deep: 24, open: 24, pond: 20, river: 12 };
/** 땅 아래쪽 물가에는 옆면(부두 돌벽 · 눈과 흙 두께)이 이만큼 물 위로 내려와 그려진다 (isle/ground.ts) */
const WALL: Record<Zone, number> = { sea: 26, deep: 26, open: 26, pond: 16, river: 26 };
/** 마른 땅인가 (산 위 호수 · 개울은 아니다) */
const dry = (p: Vec) => onIsland(p) && !area("lake").has(p.x, p.y) && !area("brook").has(p.x, p.y);
/** 강 디딤돌 곁인가 */
const byStep = (p: Vec) => STEPS.some(([x, y]) => ((p.x - x) / 42) ** 2 + ((p.y - y - 2) / 34) ** 2 < 1);
/** 물고기 그림자가 있을 수 있는 곳 (물가 · 옆면 그림 · 잔교 · 다리 · 디딤돌에서 떨어진 곳. 강은 폭포 아래만) */
export function insideZone(z: Zone, p: Vec): boolean {
  if (zoneAt(p) !== z || (z === "river" && (!area("stream").has(p.x, p.y) || byStep(p))) || onDeck(p, 30)) return false;
  const d = EDGE[z], s = d * 0.7, up = WALL[z];
  if (![[d, 0], [-d, 0], [0, d], [0, -d]].every(([dx, dy]) => zoneAt({ x: p.x + dx, y: p.y + dy }) === z)) return false;
  return [[s, s], [-s, s], [d, -up], [-d, -up], [s, -s - up], [-s, -s - up], [0, -d - up]].every(([dx, dy]) => !dry({ x: p.x + dx, y: p.y + dy }));
}

// ---------- 나오는 자리 ----------
/** 격자 칸 번호를 가까운 칸끼리 모이는 순서로 (가로·세로 자릿수를 번갈아 섞는다) */
function weave(i: number, j: number): number {
  let n = 0;
  for (let b = 0; b < 9; b++) n += (((i >> b) & 1) + 2 * ((j >> b) & 1)) * 4 ** b;
  return n;
}
/** 네모 안을 step 칸으로 나눠 ok 인 칸 가운데들. 이어지는 번호는 이웃한 칸이라, 번호를 몫대로 나누면 자리가 고르게 퍼진다 */
function cellsOf(b: { x0: number; y0: number; x1: number; y1: number }, step: number, ok: (p: Vec) => boolean): Vec[] {
  const out: (Vec & { n: number })[] = [];
  for (let j = 0; b.y0 + (j + 0.5) * step < b.y1; j++) for (let i = 0; b.x0 + (i + 0.5) * step < b.x1; i++) {
    const p = { x: b.x0 + (i + 0.5) * step, y: b.y0 + (j + 0.5) * step };
    if (ok(p)) out.push({ ...p, n: weave(i, j) });
  }
  return out.sort((a, c) => a.n - c.n);
}
/** 처음 쓸 때 한 번 셈해 둔다 */
function once<T>(make: () => T): () => T {
  let v: T | undefined;
  return () => (v ??= make());
}
const MARINE_STEP = 60;
const FRESH_STEP = 20;
const marine = once(() => {
  const by = { sea: [], deep: [], open: [] } as Record<"sea" | "deep" | "open", Vec[]>;
  for (const p of cellsOf(MAP, MARINE_STEP, atSea)) {
    const z = seaDepth(p);
    if (insideZone(z, p)) by[z].push(p);
  }
  return by;
});
const pondCells = once(() => (["lake", "pond"] as const).flatMap((n) => cellsOf(area(n).box, FRESH_STEP, (p) => insideZone("pond", p))));
const riverCells = once(() => cellsOf(area("stream").box, FRESH_STEP, (p) => insideZone("river", p)));
const waterCells = (z: Zone) => (z === "pond" ? pondCells() : z === "river" ? riverCells() : marine()[z]);

/** 맴도는 둘레 (붙박이 자리에서) · 한 구간에 갈 수 있는 거리 */
const FISH_ROAM: Record<Zone, number> = { sea: 78, deep: 78, open: 78, pond: 90, river: 120 };
const FISH_LEG: Record<Zone, number> = { sea: 120, deep: 120, open: 120, pond: 150, river: 160 };

/**
 * 물고기가 맴돌 붙박이 자리. lane: 그 물고기가 맡은 몫 (0~1, 뽑을 때마다 조금씩 다르게): 그 물의 칸들을 몫대로 나눠 고르게 퍼진다.
 * rnd: 정해진 씨앗의 난수 (모든 기기·서버가 같은 자리를 얻는다. 그래서 여기선 sin·cos 같은 기기마다 다를 수 있는 셈을 안 쓴다)
 */
export function fishStart(z: Zone, lane: () => number, rnd: () => number): Vec {
  const cells = waterCells(z);
  const step = z === "pond" || z === "river" ? FRESH_STEP : MARINE_STEP;
  let c = cells[0];
  for (let i = 0; i < 12; i++) {
    c = cells[Math.min(cells.length - 1, Math.floor(lane() * cells.length))];
    const p = { x: Math.round(c.x + (rnd() - 0.5) * step), y: Math.round(c.y + (rnd() - 0.5) * step) };
    if (insideZone(z, p)) return p;
  }
  return { x: c.x, y: c.y };
}

/** 다음 갈 곳: 붙박이 자리 둘레에서, 지금 자리에서 너무 멀지 않게 (못 찾으면 제자리) */
export function fishStep(z: Zone, anchor: Vec, from: Vec, rnd: () => number): Vec {
  const roam = FISH_ROAM[z];
  const leg = FISH_LEG[z];
  for (let attempt = 0; attempt < (z === "river" ? 16 : 8); attempt++) {
    const p = { x: anchor.x + (rnd() * 2 - 1) * roam, y: anchor.y + (rnd() * 2 - 1) * roam };
    if ((p.x - from.x) ** 2 + (p.y - from.y) ** 2 > leg ** 2 || !insideZone(z, p)) continue;
    // 물가가 굽어서, 가는 길 사이도 같은 물이어야 한다
    if ([0.25, 0.5, 0.75].every((k) => insideZone(z, { x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k }))) return p;
  }
  return from;
}

// ---------- 걷기 ----------
/** 걸어갈 수 있나 (걷는 곳 모양은 발이 닿는 자리라서, 몸 가운데 p 에서 발까지 내려 본다). extra: 더 막는 것 (놓인 장식품) */
export const walkable = (p: Vec, extra?: (p: Vec) => boolean): boolean => area("walk").has(p.x, p.y + BLOB_R) && !extra?.(p);

/** 아치 다리 난간은 다리를 따라 (발 자리로 본다). 나란히 가다 걸리면 조금 안쪽으로, 어귀에서 빗나갔으면 다리로 */
const alongArch = (p: Vec, _next: Vec, sx: number, sy: number): Vec | null => {
  for (const back of [0, 0.25, 1]) {
    const q = followArch({ x: p.x, y: p.y + BLOB_R }, sx, sy, back);
    if (q && walkable({ x: q.x, y: q.y - BLOB_R })) return { x: q.x, y: q.y - BLOB_R };
  }
  return null;
};
/** 섬 걷기 (사람 공용 걷기 walkOn 에 섬의 땅을 넘긴다): 물가 · 나무 · 건물 벽은 둘레를 재서 미끄러진다 */
export function walk(p: Vec, dir: Vec, speed: number, dt: number, extra?: (p: Vec) => boolean): void {
  walkOn(p, dir, speed, dt, (q) => walkable(q, extra), alongArch);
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

const MARINE = new Set<Zone | null>(["sea", "deep", "open"]);
/** 같은 물인가: 바다는 깊이가 달라도 이어진 한 물 */
const sameWater = (a: Zone | null, b: Zone | null) => a === b || (MARINE.has(a) && MARINE.has(b));

/**
 * 던질 자리 (모두 내 위치에서 잼): 보는 쪽(±30°)으로 CAST_REACH 안에 물이 있어야 한다 (물가에 서기).
 * 찌는 그 방향으로 내게서 throw 만큼 앞. 물이 좁아서(강) 그 전에 끝나면 물 한가운데. 바다는 깊이가 바뀌어도 그대로 날아간다.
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
    while (s1 < throw_ + 40 && sameWater(zoneAt(at(s1 + 4)), z)) s1 += 4;
    const narrow = s1 < throw_ + 40;
    return at(narrow ? Math.min(throw_, (s0 + s1) / 2) : Math.max(throw_, s0 + 20));
  }
  return null;
}

// ---------- 곤충이 노는 곳 ----------
/** 둘레 20 안이 다 뭍인가 (연못 · 산 위 물 밖) */
const onLand = (p: Vec) => [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].every(([dx, dy]) => {
  const q = { x: p.x + dx, y: p.y + dy };
  return onIsland(q) && !zoneAt(q);
});
const inOval = (p: Vec, [x, y, a, b]: Oval) => ((p.x - x) / a) ** 2 + ((p.y - y) / b) ** 2 < 1;
/** 숲 */
const inForest = (p: Vec) => PLAN.woods.some((o) => inOval(p, o));
/** 꽃 무더기 곁 */
const nearFlowers = (p: Vec) => PLAN.flowers.some(([x, y]) => (p.x - x) ** 2 + (p.y - y) ** 2 < 90 * 90);
/** 민물가 (연못 · 호수 · 강에서 80 안) */
const nearWater = (p: Vec) => [[40, 0], [-40, 0], [0, 40], [0, -40], [80, 0], [-80, 0], [0, 80], [0, -80]].some(([dx, dy]) => {
  const z = zoneAt({ x: p.x + dx, y: p.y + dy });
  return z === "pond" || z === "river";
});
/** 물가 곤충 자리 (민물가 뭍 칸들) */
const bankCells = once(() => (["lake", "pond", "stream"] as const).flatMap((n) => {
  const b = area(n).box;
  return cellsOf({ x0: b.x0 - 80, y0: b.y0 - 80, x1: b.x1 + 80, y1: b.y1 + 80 }, 40, (p) => onLand(p) && nearWater(p));
}));
/** 밤 불빛: 모닥불, 가로등 */
const LIGHTS: Vec[] = [CAMPFIRE, ...PLAN.lamps.map(([x, y]) => ({ x, y }))];

/** c 둘레 r0~r1 고리 안 한 점 (네모에서 뽑아 고리 밖은 버림: sin·cos 안 씀) */
function aroundOf(c: Vec, r0: number, r1: number, rnd: () => number): Vec | null {
  const dx = (rnd() * 2 - 1) * r1;
  const dy = (rnd() * 2 - 1) * r1;
  const d2 = dx * dx + dy * dy;
  return d2 < r0 * r0 || d2 > r1 * r1 ? null : { x: c.x + dx, y: c.y + dy };
}
const pickOf = <T>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length)];

/** 곤충이 날 곳 하나 (near 가 있으면 그 둘레 40~160 안에서, 제 사는 곳 밖으로 안 나간다). rnd: fishStart 와 같음 */
export function bugSpot(home: Habitat, near: Vec | undefined, rnd: () => number): Vec {
  const homely = home === "field" ? nearFlowers : home === "water" ? nearWater : home === "forest" ? inForest : () => true;
  for (let i = 0; i < 60; i++) {
    let p: Vec | null;
    if (near) p = aroundOf(near, 40, 160, rnd);
    else if (home === "field") {
      const [x, y] = pickOf(PLAN.flowers, rnd);
      p = aroundOf({ x, y }, 0, 80, rnd);
    } else if (home === "forest") {
      const [x, y, a, b] = pickOf(PLAN.woods, rnd);
      p = { x: x + (rnd() * 2 - 1) * a, y: y + (rnd() * 2 - 1) * b };
    } else if (home === "water") {
      const c = pickOf(bankCells(), rnd);
      p = { x: c.x + (rnd() - 0.5) * 40, y: c.y + (rnd() - 0.5) * 40 };
    }
    else p = aroundOf(pickOf(LIGHTS, rnd), 30, 100, rnd);
    if (p && onLand(p) && homely(p)) return p;
  }
  return near ? { ...near } : { x: CAMPFIRE.x, y: CAMPFIRE.y - 160 };
}

// ---------- 줍는 것 ----------
const AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.5], [0, -0.5], [0.7, -0.5]] as const;
const SAND_STEP = 24;
/** 모래사장 칸 (걸어 들어갈 수 있는 곳) · 그중 물가 */
const sandCells = once(() => cellsOf(area("sand").box, SAND_STEP, (p) => groundAt(p) === "sand" && walkable(p)));
const wetCells = once(() => sandCells().filter((p) => [[44, 0], [-44, 0], [0, 44], [0, -44]].some(([dx, dy]) => atSea({ x: p.x + dx, y: p.y + dy }))));
/** 갯바위 (모래 위 바위는 빼고) */
const SHORE_ROCKS = PLAN.rocks.slice(1);
/** 갯바위 곁인가 */
export const nearRocks = (p: Vec) => SHORE_ROCKS.some(([x, y, a, b]) => inOval(p, [x, y, a + 60, b + 60]));

/**
 * 줍는 것 놓을 자리 (못 찾으면 null): 사과나무 밑 · 모래사장 · 밤 물가 · 갯바위 곁. 가게 앞은 뺀다 (가게 버튼에 가려 못 줍는다).
 * lane: 그 자리가 맡은 몫 (0~1): 모래사장을 몫대로 나눠 한곳에 안 몰린다
 */
export function findSpot(home: "orchard" | "beach" | "shore" | "rock", rnd: () => number, lane: () => number): Vec | null {
  for (let i = 0; i < 20; i++) {
    let p: Vec;
    if (home === "orchard") {
      const tr = pickOf(FRUIT_TREES, rnd);
      const r = 30 + rnd() * 18;
      // 여덟 방향 중 하나 (sin·cos 는 기기마다 끝자리가 다를 수 있어 표로)
      const [dx, dy] = pickOf(AROUND, rnd);
      p = { x: Math.round(tr.x + dx * r), y: Math.round(tr.y - 8 + dy * r) };
    } else if (home === "rock") {
      const [x, y, a, b] = pickOf(SHORE_ROCKS, rnd);
      p = { x: Math.round(x + (rnd() * 2 - 1) * (a + 60)), y: Math.round(y + (rnd() * 2 - 1) * (b + 60)) };
      if (!nearRocks(p)) continue;
    } else {
      const cells = home === "shore" ? wetCells() : sandCells();
      const c = cells[Math.min(cells.length - 1, Math.floor(lane() * cells.length))];
      p = { x: Math.round(c.x + (rnd() - 0.5) * SAND_STEP), y: Math.round(c.y + (rnd() - 0.5) * SAND_STEP) };
      if (groundAt(p) !== "sand" || onDeck(p, 50)) continue;
    }
    if (SHOP_FRONTS.some((b) => (p.x - b.front.x) ** 2 + (p.y - b.front.y) ** 2 < (NEAR_R + PICK_R) ** 2)) continue;
    if (walkable(p)) return p;
  }
  return null;
}
const SHOP_FRONTS = [SHOP, SUPPLY, COSTUME, PETSHOP, BOATSHOP, DIGSHOP];

// ---------- 가게 곁 ----------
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

/** 유물가게 가판대 앞인가 */
export function nearDigShop(p: Vec): boolean {
  const frontY = DIGSHOP.y + DIGSHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= DIGSHOP.x - SHOP_SIDE_MARGIN && p.x <= DIGSHOP.x + DIGSHOP.w + SHOP_SIDE_MARGIN;
}

/** 펫샵 · 잡화점 · 옷가게 문 앞인가 */
export const nearPetShop = (p: Vec) => Math.hypot(p.x - PETSHOP.front.x, p.y - PETSHOP.front.y) < NEAR_R;
export const nearSupply = (p: Vec) => Math.hypot(p.x - SUPPLY.front.x, p.y - SUPPLY.front.y) < 55 && p.y >= SUPPLY.y + SUPPLY.h;
export const nearCostume = (p: Vec) => Math.hypot(p.x - COSTUME.front.x, p.y - COSTUME.front.y) < NEAR_R;

/** 선 사람 발에서 의자까지 */
const toSeat = (p: Vec, i: number) => Math.hypot(p.x - STOOLS[i].x, p.y + BLOB_R - STOOLS[i].y);
/** 이 의자에 앉을 만큼 가까운가 */
export const nearSeat = (p: Vec, i: number, slack = 0) => toSeat(p, i) < 50 + slack;
/** 곁에 비어 있는 가장 가까운 의자. taken: 누가 앉은 의자들. 없으면 -1 */
export function seatNear(p: Vec, taken: number[]): number {
  let best = -1;
  SEATS.forEach((_, i) => {
    if (nearSeat(p, i) && !taken.includes(i) && (best < 0 || toSeat(p, i) < toSeat(p, best))) best = i;
  });
  return best;
}

/** 곳마다 물 넓이 (100×100 칸 수, 40px 간격으로 센다). 떼 크기 규칙을 표·검사에서 셈할 때만 (게임은 안 쓴다) */
let areaMemo: Record<Zone, number> | null = null;
export function zoneAreas(): Record<Zone, number> {
  if (areaMemo) return areaMemo;
  const a: Record<Zone, number> = { river: 0, pond: 0, sea: 0, deep: 0, open: 0 };
  for (let x = MAP.x0; x <= MAP.x1; x += 40) for (let y = MAP.y0; y <= MAP.y1; y += 40) {
    const z = zoneAt({ x, y });
    if (z) a[z] += 1600 / 10000;
  }
  return (areaMemo = a);
}
