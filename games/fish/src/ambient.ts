import { BUGS, rollBug, rollBugSize, type BugKind, type Habitat } from "./bugs";
import { isNightOnly, rollSize, rollSpecies, type DayPart, type Zone } from "./fishes";
import { DAY_LEN, FISH_COUNT, HOUR, NOTICE_R, PART_START, type Bug, type Shadow, type Vec } from "./types";
import { bugSpot, marineFishStart, marineFishStep, randomIn, seeded } from "./world";

/**
 * 마을에 사는 물고기·곤충: 마을 씨앗(seed)과 마을 시계(t, 초)만으로 정해진다.
 * 모든 기기와 서버가 같은 셈을 해서 같은 장면을 본다 → 서버는 매 순간 계산해서 보낼 필요가 없다.
 * 자리(slot)마다 한 마리가 살다가 (한 생 = cycle) 사라지고 새로 나온다. 이름표(key)는 자리·생 번호.
 * 기기마다 결과가 같도록 + − × ÷ 와 sqrt 만 쓴다 (sin·cos·pow 는 기기마다 끝자리가 다를 수 있다).
 */

/** 하루 시각 (0 ~ DAY_LEN) ← 마을 시계 (마을 시계 0 = 아침 8시 24분) */
export const dayTime = (t: number) => (((t + HOUR * 0.9) % DAY_LEN) + DAY_LEN) % DAY_LEN;
/** 아침(0) · 낮(1) · 저녁(2) · 밤(3) */
export const dayPart = (time: number): DayPart => (time >= PART_START[3] ? 3 : time >= PART_START[2] ? 2 : time >= PART_START[1] ? 1 : 0);

/** 숫자 여럿 → 섞인 32비트 수 */
export function mix(...ns: number[]): number {
  let h = 0x811c9dc5;
  for (const n of ns) {
    h = Math.imul(h ^ (n | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}
export const unit = (...ns: number[]) => mix(...ns) / 4294967296;
const dist = (a: Vec, b: Vec) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/**
 * 오래된 생은 버리는 작은 기억 (같은 생을 매 프레임 다시 만들지 않게).
 * 넘치면 가장 먼저 만든 것부터 하나씩 버린다 (한꺼번에 비우면 지금 사는 것을 한 프레임에 다 다시 만들어 화면이 멈칫한다)
 */
export function memo<T>(make: (key: string) => T, max = 600) {
  const m = new Map<string, T>();
  return (key: string) => {
    let v = m.get(key);
    if (v === undefined) {
      if (m.size >= max) m.delete(m.keys().next().value!);
      m.set(key, (v = make(key)));
    }
    return v;
  };
}

// ---------- 물고기 ----------
export const ZONES: Zone[] = ["river", "pond", "sea", "deep", "open"];
/** 한 생 길이 (초), 사라져 있는 틈, 스르륵 나타나고 사라지는 시간, 한 구간 헤엄 시간 */
const FISH_LIFE: [number, number] = [90, 160];
const FISH_GAP = 4;
export const FISH_FADE = 1.5;
const LEG = 9;
/** 한 구간에 이보다 멀면 다시 뽑는다 (너무 빨리 헤엄치지 않게) */
const LEG_MAX = 240;

const fishSlot = (seed: number, zi: number, k: number) => {
  const L = FISH_LIFE[0] + unit(seed, 1, zi, k) * (FISH_LIFE[1] - FISH_LIFE[0]);
  return { L, off: unit(seed, 2, zi, k) * L };
};

type FishLife = { sp: number; size: number; pts: Vec[] };

function makeFishLife(seed: number, zi: number, k: number, c: number): FishLife {
  const { L, off } = fishSlot(seed, zi, k);
  const zone = ZONES[zi];
  const rnd = seeded(mix(seed, 3, zi, k, c));
  const sp = rollSpecies(zone, dayPart(dayTime(c * L - off)), rnd);
  const size = rollSize(sp, rnd);
  const marine = zone === "sea" || zone === "deep" || zone === "open";
  const start = marine ? marineFishStart(zone, k, FISH_COUNT[zone], rnd) : randomIn(zone, undefined, rnd);
  const pts = [start];
  const n = Math.ceil((L - FISH_GAP) / LEG) + 1;
  for (let i = 0; i < n; i++) {
    const from = pts[pts.length - 1];
    if (marine) {
      pts.push(marineFishStep(zone, start, from, rnd));
      continue;
    }
    let next = randomIn(zone, from, rnd);
    for (let tries = 0; tries < 8 && dist(next, from) > LEG_MAX; tries++) next = randomIn(zone, from, rnd);
    // 그래도 멀면 그쪽으로 LEG_MAX 만큼만. 강은 굽어서 그대로 둔다.
    const d = dist(next, from);
    if (d > LEG_MAX && zone !== "river") next = { x: from.x + ((next.x - from.x) * LEG_MAX) / d, y: from.y + ((next.y - from.y) * LEG_MAX) / d };
    pts.push(next);
  }
  return { sp, size, pts };
}

const fishLives = new Map<number, (key: string) => FishLife>();
/** 지금 사는 생(자리마다 하나)과 막 끝난 생까지 넉넉히 */
const FISH_KEEP = ZONES.reduce((n, z) => n + FISH_COUNT[z], 0) * 3;
function fishLife(seed: number, zi: number, k: number, c: number): FishLife {
  let get = fishLives.get(seed);
  if (!get) {
    if (fishLives.size > 4) fishLives.clear();
    fishLives.set(seed, (get = memo((key) => {
      const [, a, b, d] = key.split(":").map(Number);
      return makeFishLife(seed, a, b, d);
    }, FISH_KEEP)));
  }
  return get(`f:${zi}:${k}:${c}`);
}

/** 멈칫했다가 스르륵 (구간 처음·끝에 잠깐 쉰다) */
function ease(f: number): number {
  const u = Math.max(0, Math.min(1, (f - 0.15) / 0.7));
  return u * u * (3 - 2 * u);
}

/**
 * 물에 있는 찌 (since: 놓은 때, 마을 시계). 생이 끝날 때 찌가 곁(NOTICE_R)에 있었으면 물고기는 찌를 거두기 전까지
 * 그 자리에 남는다 (HOLD 초까지). 찌는 모두에게 보내지니 모든 기기가 같이 셈하고, 서버는 잡았다고 할 때 그 사람 찌로 본다
 */
export type Bob = Vec & { since: number };
const HOLD = 60;
const NO_BOBS: Bob[] = [];

/** 생 시작에서 u 초 뒤 자리와 가는 쪽 */
function lifePos(life: FishLife, u: number) {
  const seg = Math.min(life.pts.length - 2, Math.floor(u / LEG));
  const e = ease((u - seg * LEG) / LEG);
  const a = life.pts[seg];
  const b = life.pts[seg + 1];
  return { a, b, x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
}

/** 끝난 생이 남을 찌가 있나: 생이 끝난 때(end) 전부터 끝 자리 곁에 있던 찌 */
const holdsAt = (bobs: Bob[], p: Vec, end: number) => bobs.some((b) => b.since <= end && dist(b, p) < NOTICE_R);

/** 자리 하나의 지금 물고기 (사라져 있는 틈이면 null). 곧 찌 곁에 남을 물고기는 사라지는 척 흐려지지 않는다 */
function fishAt(seed: number, zi: number, k: number, t: number, bobs = NO_BOBS): Shadow | null {
  const { L, off } = fishSlot(seed, zi, k);
  const c = Math.floor((t + off) / L);
  const u = t + off - c * L;
  const end = L - FISH_GAP;
  if (u > end) return null;
  const life = fishLife(seed, zi, k, c);
  let left = end - u;
  let cut = false;
  if (isNightOnly(life.sp)) {
    const time = dayTime(t);
    if (dayPart(time) !== 3) return null;
    cut = DAY_LEN - time < left;
    left = Math.min(left, DAY_LEN - time);
  }
  const { b, x, y } = lifePos(life, u);
  const stays = !cut && left < FISH_FADE && holdsAt(bobs, lifePos(life, end), t + left);
  return {
    key: `f:${zi}:${k}:${c}`,
    n: k * 7 + zi,
    sp: life.sp,
    size: life.size,
    zone: ZONES[zi],
    x,
    y,
    tx: b.x,
    ty: b.y,
    alpha: Math.min(1, u / FISH_FADE, stays ? 1 : left / FISH_FADE),
    left,
  };
}

/** 자리 하나의 생이 끝났는데 찌 곁이라 남은 물고기 (없으면 null). 그 자리의 다음 물고기는 따로 나온다 */
function heldAt(seed: number, zi: number, k: number, t: number, bobs: Bob[]): Shadow | null {
  if (!bobs.length) return null;
  const { L, off } = fishSlot(seed, zi, k);
  const end = L - FISH_GAP;
  const c0 = Math.floor((t + off) / L);
  const u0 = t + off - c0 * L;
  // 지금 생의 틈이면 그 생, 아니면 바로 앞 생 (HOLD 가 생보다 짧아 둘뿐이다)
  const c = u0 > end ? c0 : c0 - 1;
  const age = u0 > end ? u0 - end : u0 + FISH_GAP;
  if (age >= HOLD) return null;
  const life = fishLife(seed, zi, k, c);
  if (isNightOnly(life.sp) && dayPart(dayTime(t)) !== 3) return null;
  const { a, b, x, y } = lifePos(life, end);
  if (!holdsAt(bobs, { x, y }, t - age)) return null;
  const left = HOLD - age;
  return {
    key: `f:${zi}:${k}:${c}`,
    n: k * 7 + zi,
    sp: life.sp,
    size: life.size,
    zone: ZONES[zi],
    x,
    y,
    // 멈춘 자리에서도 가던 쪽을 본다
    tx: x + (b.x - a.x),
    ty: y + (b.y - a.y),
    alpha: Math.min(1, left / FISH_FADE),
    left,
  };
}

/** 지금 마을의 모든 물고기 */
export function hasFishNear(seed: number, zone: Zone, p: Vec, t: number): boolean {
  const zi = ZONES.indexOf(zone);
  for (let k = 0; k < FISH_COUNT[zone]; k++) {
    const f = fishAt(seed, zi, k, t);
    if (f && f.alpha > 0 && dist(f, p) < NOTICE_R) return true;
  }
  return false;
}

/** 지금 마을의 모든 물고기 (bobs: 물에 있는 찌들, 곁에 남은 물고기까지) */
export function fishesAt(seed: number, t: number, bobs = NO_BOBS): Shadow[] {
  const out: Shadow[] = [];
  ZONES.forEach((z, zi) => {
    for (let k = 0; k < FISH_COUNT[z]; k++) {
      const f = fishAt(seed, zi, k, t, bobs);
      if (f) out.push(f);
      const h = heldAt(seed, zi, k, t, bobs);
      if (h) out.push(h);
    }
  });
  return out;
}

/** 이름표 → 곳 번호 · 자리 번호 (이상하면 null) */
function fishSlotOf(key: string): [number, number] | null {
  const m = /^f:(\d):(\d{1,3}):(-?\d{1,9})$/.exec(key);
  if (!m) return null;
  const [zi, k] = [Number(m[1]), Number(m[2])];
  return zi < ZONES.length && k < FISH_COUNT[ZONES[zi]] ? [zi, k] : null;
}

/** 이름표의 물고기가 지금 살아 있으면 그 모습 (생이 끝났거나 이상한 이름표면 null) */
export function fishByKey(seed: number, key: string, t: number): Shadow | null {
  const s = fishSlotOf(key);
  const f = s && fishAt(seed, s[0], s[1], t);
  return f && f.key === key ? f : null;
}

/** 이름표의 물고기가 생은 끝났지만 이 찌 곁이라 남아 있으면 그 모습 (서버가 그 사람 찌로 확인) */
export function heldByKey(seed: number, key: string, t: number, bob: Bob): Shadow | null {
  const s = fishSlotOf(key);
  const f = s && heldAt(seed, s[0], s[1], t, [bob]);
  return f && f.key === key ? f : null;
}

// ---------- 곤충 ----------
const HOMES: Habitat[] = ["field", "water", "light", "forest"];
/** 하루 때(아침·낮·저녁·밤)마다 사는 곳별 곤충 수 (바글거리지 않게) */
const BUG_COUNT: Record<Habitat, number[]> = { field: [6, 7, 4, 0], water: [4, 5, 5, 0], light: [0, 0, 0, 4], forest: [3, 4, 4, 6] };
const BUG_LIFE: [number, number] = [40, 80];
/** 날아가는 빠르기 */
const SPEED: Record<BugKind, number> = { butterfly: 34, dragonfly: 150, firefly: 14, moth: 28, beetle: 12 };

const bugSlot = (seed: number, hi: number, k: number) => {
  const L = BUG_LIFE[0] + unit(seed, 4, hi, k) * (BUG_LIFE[1] - BUG_LIFE[0]);
  return { L, off: unit(seed, 6, hi, k) * L };
};

/** 한 구간: t0 부터 a → b 로 날아가 t1 에 닿고, t2 까지 앉아 쉰다 */
type Leg = { t0: number; t1: number; t2: number; a: Vec; b: Vec };
type BugLife = { sp: number; size: number; legs: Leg[] } | null;

function makeBugLife(seed: number, hi: number, k: number, c: number): BugLife {
  const { L, off } = bugSlot(seed, hi, k);
  const home = HOMES[hi];
  const part = dayPart(dayTime(c * L - off));
  if (k >= BUG_COUNT[home][part]) return null;
  const rnd = seeded(mix(seed, 7, hi, k, c));
  const sp = rollBug(home, part, rnd);
  if (sp < 0) return null;
  const size = rollBugSize(sp, rnd);
  const kind = BUGS[sp].kind;
  const legs: Leg[] = [];
  let a = bugSpot(home, undefined, rnd);
  for (let time = 0; time < L; ) {
    const b = bugSpot(home, a, rnd);
    const t1 = time + dist(a, b) / SPEED[kind];
    // 잠자리는 멈칫 쉬었다 휙, 딱정벌레는 오래 앉아 있다 엉금엉금, 나비·나방은 가끔 꽃에 앉는다
    const rest =
      kind === "dragonfly" ? 1.2 + rnd() * 2.8
      : kind === "beetle" ? 4 + rnd() * 6
      : kind === "firefly" ? 0
      : rnd() < 0.3 ? 2 + rnd() * 3 : 0;
    legs.push({ t0: time, t1, t2: t1 + rest, a, b });
    a = b;
    time = t1 + rest;
  }
  return { sp, size, legs };
}

const bugLives = new Map<number, (key: string) => BugLife>();
function bugLife(seed: number, hi: number, k: number, c: number): BugLife {
  let get = bugLives.get(seed);
  if (!get) {
    if (bugLives.size > 4) bugLives.clear();
    bugLives.set(seed, (get = memo((key) => {
      const [, a, b, d] = key.split(":").map(Number);
      return makeBugLife(seed, a, b, d);
    })));
  }
  return get(`b:${hi}:${k}:${c}`);
}

const MAX_BUGS = HOMES.map((h) => Math.max(...BUG_COUNT[h]));

function bugAt(seed: number, hi: number, k: number, t: number): Bug | null {
  const { L, off } = bugSlot(seed, hi, k);
  const c = Math.floor((t + off) / L);
  const u = t + off - c * L;
  const life = bugLife(seed, hi, k, c);
  if (!life) return null;
  const leg = life.legs.find((g) => u < g.t2) ?? life.legs[life.legs.length - 1];
  const f = leg.t1 > leg.t0 ? Math.min(1, (u - leg.t0) / (leg.t1 - leg.t0)) : 1;
  return {
    key: `b:${hi}:${k}:${c}`,
    n: k * 5 + hi,
    sp: life.sp,
    size: life.size,
    x: leg.a.x + (leg.b.x - leg.a.x) * f,
    y: leg.a.y + (leg.b.y - leg.a.y) * f,
    tx: leg.b.x,
    ty: leg.b.y,
    rest: u >= leg.t1 ? leg.t2 - u : 0,
    age: u,
    life: L - u,
  };
}

/** 지금 마을의 모든 곤충 */
export function bugsAt(seed: number, t: number): Bug[] {
  const out: Bug[] = [];
  HOMES.forEach((_, hi) => {
    for (let k = 0; k < MAX_BUGS[hi]; k++) {
      const b = bugAt(seed, hi, k, t);
      if (b) out.push(b);
    }
  });
  return out;
}

/** 이름표의 곤충이 지금 살아 있으면 그 모습 */
export function bugByKey(seed: number, key: string, t: number): Bug | null {
  const m = /^b:(\d):(\d{1,2}):(-?\d{1,9})$/.exec(key);
  if (!m) return null;
  const [hi, k] = [Number(m[1]), Number(m[2])];
  if (hi >= HOMES.length || k >= MAX_BUGS[hi]) return null;
  const b = bugAt(seed, hi, k, t);
  return b && b.key === key ? b : null;
}
