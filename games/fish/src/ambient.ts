import { BUGS, rollBug, rollBugSize, type BugKind, type Habitat } from "./bugs";
import { rollSize, rollSpecies, SPECIES, type DayPart, type Zone } from "./fishes";
import { CLOCK_OFFSET, DAY_LEN, FISH_COUNT, FISH_SCHOOL, NOTICE_R, PART_START, SCHOOL_MOVE, SCHOOL_R, type Bug, type Shadow, type Vec } from "./types";
import { bugSpot, fishStart, fishStep, insideZone, seeded } from "./world";

/**
 * 마을에 사는 물고기·곤충: 마을 씨앗(seed)과 마을 시계(t, 초)만으로 정해진다.
 * 모든 기기와 서버가 같은 셈을 해서 같은 장면을 본다 → 서버는 매 순간 계산해서 보낼 필요가 없다.
 * 자리(slot)마다 한 마리가 살다가 (한 생 = cycle) 사라지고 새로 나온다. 이름표(key)는 자리·생 번호.
 * 기기마다 결과가 같도록 + − × ÷ 와 sqrt 만 쓴다 (sin·cos·pow 는 기기마다 끝자리가 다를 수 있다).
 */

/** 하루 시각 (0 ~ DAY_LEN) ← 마을 시계 (마을 시계 0 = 아침 8시 24분) */
export const dayTime = (t: number) => (((t + CLOCK_OFFSET) % DAY_LEN) + DAY_LEN) % DAY_LEN;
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
/** 한 생 길이 (초), 스르륵 나타나고 사라지는 시간, 한 구간 헤엄 시간 */
export const FISH_LIFE: [number, number] = [90, 160];
/** 생이 끝나고 다음 물고기까지 비는 틈 (초): 물고기 수에 비례한다 (강 13마리에 4초 기준, 4초보다 짧게는 안 한다). 많은 곳이 금방 다시 차지 않게 */
export const FISH_GAP = Object.fromEntries(ZONES.map((z) => [z, Math.max(4, Math.round((4 * FISH_COUNT[z]) / 13))])) as Record<Zone, number>;
export const FISH_FADE = 1.5;
const LEG = 9;
/** 자리마다 맡은 몫 (k/n) 에서 몇 몫 넓이까지 흔들어 붙박이 자리를 잡나: 1 이면 줄 맞춘 듯 고르고, 클수록 모이는 곳이 생긴다 */
const LANE_SPREAD = 3;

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
  const count = FISH_COUNT[zone];
  const school = FISH_SCHOOL[zone];
  // 먼바다 떼 몇은 생겨난 때의 새 떼(어군) 아래에서 생기고 (새 떼가 쉬는 때면 여느 떼), 크기를 두 번 굴려 큰 쪽
  const g = Math.floor(k / school);
  const flock = zone === "open" && school > 1 && g % FLOCK_EVERY === 0 ? flockHome(seed, (g / FLOCK_EVERY) % FLOCK_N, c * L - off) : null;
  const size = flock ? Math.max(rollSize(sp, rnd), rollSize(sp, rnd)) : rollSize(sp, rnd);
  let start: Vec;
  if (school <= 1) {
    const lane = () => ((((k + 0.5 + (rnd() - 0.5) * LANE_SPREAD) / count) % 1) + 1) % 1;
    start = fishStart(zone, lane, rnd);
  } else {
    // 떼: 자리 school 개가 한 떼. 떼 자리는 SCHOOL_MOVE 초마다 (생겨난 때로) 정하고, 물고기는 그 둘레에서 생긴다.
    const groups = Math.ceil(count / school);
    const rg = seeded(mix(seed, 5, zi, g, Math.floor((c * L - off) / SCHOOL_MOVE)));
    const lane = () => ((((g + 0.5 + (rg() - 0.5) * LANE_SPREAD) / groups) % 1) + 1) % 1;
    const home = flock ?? fishStart(zone, lane, rg);
    const r = flock ? FLOCK_R : SCHOOL_R;
    start = home;
    for (let i = 0; i < 6; i++) {
      const p = { x: home.x + (rnd() * 2 - 1) * r, y: home.y + (rnd() * 2 - 1) * r };
      if (insideZone(zone, p)) {
        start = p;
        break;
      }
    }
  }
  const pts = [start];
  const n = Math.ceil((L - FISH_GAP[zone]) / LEG) + 1;
  for (let i = 0; i < n; i++) pts.push(fishStep(zone, start, pts[pts.length - 1], rnd));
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
export const HOLD = 60;
/** 찌로 오기 시작한 물고기는 생이 끝나도 낚시가 끝날 때까지 이만큼(초) 더 남는다 (내 화면). 서버는 생이 끝난 지 이만큼 + 몇 초 안이면 받는다 */
export const BITE_KEEP = 35;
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
  const end = L - FISH_GAP[ZONES[zi]];
  if (u > end) return null;
  const life = fishLife(seed, zi, k, c);
  const left = end - u;
  const { b, x, y } = lifePos(life, u);
  const stays = left < FISH_FADE && holdsAt(bobs, lifePos(life, end), t + left);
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
  const end = L - FISH_GAP[ZONES[zi]];
  const c0 = Math.floor((t + off) / L);
  const u0 = t + off - c0 * L;
  // 지금 생의 틈이면 그 생, 아니면 바로 앞 생 (HOLD 가 생보다 짧아 둘뿐이다)
  const c = u0 > end ? c0 : c0 - 1;
  const age = u0 > end ? u0 - end : u0 + FISH_GAP[ZONES[zi]];
  if (age >= HOLD) return null;
  const life = fishLife(seed, zi, k, c);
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

/** 자리 물고기가 생겨난 곳 (밸런스 표의 잡힌 자리 쉼 시험용) */
export function fishHome(seed: number, key: string): Vec | null {
  const s = fishSlotOf(key);
  return s ? fishLife(seed, s[0], s[1], Number(key.split(":")[3])).pts[0] : null;
}
/**
 * 전설 쉼: 전설을 잡으면 그 곳은 LEGEND_REST 초 동안 새 전설이 안 생긴다 (이미 떠 있던 전설은 그대로).
 * 서버가 잡힌 것 목록에 `r:곳 번호:끝나는 때(마을 시계 초)` 이름표로 적어 두고, 모든 기기와 서버가 같은 셈으로 가린다
 */
export const LEGEND_REST = 240;
export const restKey = (zone: Zone, until: number) => `r:${ZONES.indexOf(zone)}:${Math.ceil(until)}`;
/** 곳마다 쉼이 끝나는 때들 (쉼마다 끝나는 때 - LEGEND_REST 부터 끝나는 때까지 생긴 전설을 가린다) */
export type Rests = number[][];
/** 쉼 이름표 하나를 곳마다 쉼 목록에 더한다 (쉼 이름표가 아니면 그대로) */
export function addRest(rests: Rests, key: string) {
  const m = /^r:(\d):(\d{1,9})$/.exec(key);
  const list = m ? rests[Number(m[1])] : undefined;
  if (m && list && !list.includes(Number(m[2]))) list.push(Number(m[2]));
}
export const noRests = (): Rests => ZONES.map(() => []);
/** 물고기가 생겨난 때 (마을 시계 초, 자리 물고기 이름표만. 아니면 null) */
export function fishBorn(seed: number, key: string): number | null {
  const s = fishSlotOf(key);
  if (!s) return null;
  const { L, off } = fishSlot(seed, s[0], s[1]);
  return Number(key.split(":")[3]) * L - off;
}
/** 그 곳 쉼 동안(잡은 뒤 ~ 끝나는 때) 생겨난 때인가 */
const inRest = (rests: Rests, zone: Zone, born: number) => rests[ZONES.indexOf(zone)].some((until) => born < until && born >= until - LEGEND_REST);
/** 쉼 때문에 안 보이는 물고기인가: 전설이고, 그 곳 쉼 동안 생겨난 것 (born: 생겨난 때) */
export const resting = (rests: Rests, zone: Zone, sp: number, born: number) => SPECIES[sp].rarity === 4 && inRest(rests, zone, born);
/** 자리 물고기(f: 이름표)가 쉼 때문에 안 보이나 (전설일 때만 생겨난 때를 셈한다) */
export const restingFish = (seed: number, rests: Rests, f: { key: string; sp: number; zone: Zone }) => {
  if (SPECIES[f.sp].rarity !== 4) return false;
  const born = fishBorn(seed, f.key);
  return born !== null && inRest(rests, f.zone, born);
};

// ---------- 어군 (먼바다 새 떼) ----------
/**
 * 먼바다 새 떼: 많아야 FLOCK_N 마리, 떼마다 따로 나타났다 쉰다 (보이는 수가 0 ~ FLOCK_N 으로 들쑥날쑥).
 * 떼마다 FLOCK_CYCLE 초를 한 마디로, 마디마다 FLOCK_ON 초 사이 길이로 아무 때나 한 번 떠 있다 (마디는 떼마다 엇갈린다).
 * 나타날 때마다 먼바다 아무 데나 새 자리. 물고기가 생기는 둘레 FLOCK_R.
 */
export const FLOCK_N = 3;
const FLOCK_CYCLE = 480;
const FLOCK_ON: [number, number] = [180, 300];
export const FLOCK_R = 100;
const FLOCK_EVERY = 5;
/** 새 떼 하나: 자리 · 그 자리에 온 지 · 떠나기까지 (초) */
export type Flock = Vec & { key: string; age: number; left: number };

/** j 번 새 떼의 w 번째 자리 (둘레까지 먼바다인 곳) */
const flockSpot = memo((key) => {
  const [, seed, j, w] = key.split(":").map(Number);
  const rnd = seeded(mix(seed, 21, j, w));
  let p = fishStart("open", rnd, rnd);
  for (let i = 0; i < 10; i++) {
    const q = fishStart("open", rnd, rnd);
    const ring = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => insideZone("open", { x: q.x + dx * FLOCK_R, y: q.y + dy * FLOCK_R }));
    if (ring) {
      p = q;
      break;
    }
  }
  return { x: Math.round(p.x), y: Math.round(p.y) };
}, 16);
/** j 번 새 떼가 마을 시계 t 에 떠 있으면 몇 번째 마디인가 · 떠 있은 지 · 떠나기까지 (쉬는 중이면 null) */
function flockWindow(seed: number, j: number, t: number): { w: number; age: number; left: number } | null {
  const s = t + (j * FLOCK_CYCLE) / FLOCK_N;
  const w = Math.floor(s / FLOCK_CYCLE);
  const on = FLOCK_ON[0] + unit(seed, 22, j, w) * (FLOCK_ON[1] - FLOCK_ON[0]);
  const age = s - w * FLOCK_CYCLE - unit(seed, 23, j, w) * (FLOCK_CYCLE - on);
  return age >= 0 && age < on ? { w, age, left: on - age } : null;
}
/** t 때 j 번 새 떼 자리 (물고기가 생겨날 곳, 쉬는 때면 null) */
function flockHome(seed: number, j: number, t: number): Vec | null {
  const f = flockWindow(seed, j, t);
  return f ? flockSpot(`k:${seed}:${j}:${f.w}`) : null;
}
/** 지금 먼바다의 새 떼들 (쉬는 떼는 빠진다) */
export function flocksAt(seed: number, t: number): Flock[] {
  const out: Flock[] = [];
  for (let j = 0; j < FLOCK_N; j++) {
    const f = flockWindow(seed, j, t);
    if (f) out.push({ ...flockSpot(`k:${seed}:${j}:${f.w}`), key: `k:${j}:${f.w}`, age: f.age, left: f.left });
  }
  return out;
}
/** 새 떼 아래 찌에는 입질이 이만큼 잦다 (먼바다 물고기만 오니 먼바다 찌만) */
export const FLOCK_BITE = 1.5;
/** 새 떼 둘레인가 (물고기가 생기는 둘레 + 헤엄쳐 나간 만큼) */
export const underFlock = (seed: number, p: Vec, t: number) => flocksAt(seed, t).some((k) => Math.hypot(p.x - k.x, p.y - k.y) < FLOCK_R * 2);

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
