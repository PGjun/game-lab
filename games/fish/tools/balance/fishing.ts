/**
 * 낚시 흉내: 물가에 서서 처음 낚싯대로 던지고 게임 하루 내내 낚는다. 두 가지로 셈한다.
 * - 한 자리: 한 곳에만 서 있는다 (곁의 물고기를 다 낚으면 새로 올 때까지 기다리거나 조용한 입질).
 * - 따라다님: 찌 곁에 물고기가 없으면 가장 가까운 물고기 곁으로 옮겨 다시 던진다 (부지런한 사람).
 * 큰 것 위주: 위 둘을 그림자가 그 곳 가운데(BIG_CUT) 이상인 물고기만 노리고 작은 것은 지나칠 때로 한 번 더 셈한다 (조용한 입질은 못 고르니 그대로).
 *   사람 눈은 그림자 길이를 정확히 못 재니 물고기마다 EYE 만큼 틀리게 본다 (seen).
 * 찾아서만: 조용한 입질을 기다리지 않고 보이는 물고기만 찾아 낚을 때 (quiet false).
 * 물고기가 찌를 알아채고 다가오고 망설이고 가 버리는 것, 조용한 입질은 게임(life.ts·quietbite.ts) 값을 그대로 쓴다.
 * 사람은 실수 없음: 쑥 하면 바로 걸고, 원은 늘 맞힌다 (그래서 최대치). 가방 팔러 가는 시간은 뺀다.
 */
import { dayPart, dayTime, fishBorn, fishesAt, fishHome, FLOCK_BITE, flocksAt, LEGEND_REST, noRests, resting, restingFish, underFlock, ZONES } from "../../src/ambient";
import { BOAT_KINDS, boatFits } from "../../src/boats";
import { CAST_TIME, REEL_PAUSE } from "../../src/fishing";
import { CRATE_REACH, crateLoot, cratesAt } from "../../src/crates";
import { DIGS } from "../../src/digs";
import { fishVariant, priceOf, RARITY, rollSize, sizeRatio, SPECIES, speciesShares, variantBonus, type DayPart, type Zone } from "../../src/fishes";
import { BIG_FROM, RARE_FROM, sizeUp, SKILLS, tierUpTo, type Skill } from "../../src/rank";
import { MAP } from "../../src/island";
import { APPROACH, BAIT_NOTICE, GIVE_UP, HOVER, HOVER_R, MIN_LEFT, NOTICE_DELAY, NOTICE_RATE, SHY } from "../../src/life";
import { quietFish, QUIET_GAP, QUIET_WAIT } from "../../src/quietbite";
import { CAST_THROW, DAY_LEN, NOTICE_R, PART_START, shadowLen, WALK_SPEED, type Shadow, type Vec } from "../../src/types";
import { castTarget, seeded, walkable, zoneAt } from "../../src/world";

/** 한 번에 흉내 내는 시간 간격 (초) · 쑥에 반응하는 시간 · 원이 돌기 시작해 칸에 닿기까지 (바늘 0도 → 칸 가운데 평균 200도) */
const DT = 0.2;
const REACT = 0.3;
const RING_TO_ZONE = 200;
/** 자리 고르기: 서는 곳 간격 · 셈에 쓸 (출발) 자리 수 */
const STAND_STEP = 40;
const SPOTS = 12;
/** 따라다님: 찌 곁에 물고기가 없으면 이만큼(초) 본 뒤 옮긴다, 이보다 멀면 안 간다 (px), 먼바다는 중형 선박으로 */
const ROAM_WAIT = 3;
const ROAM_MAX = 500;
const ROAM_MAX_BOAT = 900;
const BOAT_SPEED = BOAT_KINDS[3].speed;
/** 낚다가 나무 상자 들르기: 배에서 이만큼 안에 보이면 (px, 화면 반쯤) 다녀온다 · 열고 칸이 다 드러나 담기까지 (초, 어림) */
const CRATE_SEE = 400;
const CRATE_OPEN = 4;

export type Spot = { stand: Vec; bob: Vec };
const DIRS: Vec[] = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 4), y: Math.sin((i * Math.PI) / 4) }));

/** 곳마다 낚을 수 있는 자리 모두: 걸을 수 있는 곳에 서서 8방향으로 던져 본 찌 (먼바다는 배 위라서 바다 아무 데나) */
let spotsMemo: Record<Zone, Spot[]> | null = null;
export function allSpots(): Record<Zone, Spot[]> {
  if (spotsMemo) return spotsMemo;
  const all: Record<Zone, Spot[]> = { river: [], pond: [], sea: [], deep: [], open: [] };
  for (let x = MAP.x0; x <= MAP.x1; x += STAND_STEP) {
    for (let y = MAP.y0; y <= MAP.y1; y += STAND_STEP) {
      const p = { x, y };
      if (zoneAt(p) === "open") all.open.push({ stand: p, bob: p });
      if (!walkable(p)) continue;
      for (const d of DIRS) {
        const bob = castTarget(p, d, CAST_THROW);
        const z = bob && zoneAt(bob);
        if (bob && z && z !== "open") all[z].push({ stand: p, bob: { x: Math.round(bob.x), y: Math.round(bob.y) } });
      }
    }
  }
  return (spotsMemo = all);
}
/** 배 위에서 낚는 자리: 그 곳 바다 중 중형 선박이 뜰 수 있는 곳 (찌는 배 자리) */
const boatMemo = new Map<Zone, Spot[]>();
export function boatSpots(zone: Zone): Spot[] {
  let list = boatMemo.get(zone);
  if (list) return list;
  boatMemo.set(zone, (list = []));
  for (let x = MAP.x0; x <= MAP.x1; x += STAND_STEP) {
    for (let y = MAP.y0; y <= MAP.y1; y += STAND_STEP) {
      const p = { x, y };
      if (zoneAt(p) === zone && boatFits(3, p)) list.push({ stand: p, bob: p });
    }
  }
  return list;
}
/** 사람 눈: 그림자 길이를 이만큼(±, 비율) 틀리게 본다. 물고기마다 정해진 만큼 (같은 물고기는 늘 같게 보인다) */
const EYE = 0.15;
function seen(f: Shadow): number {
  let h = 2166136261;
  for (let i = 0; i < f.key.length; i++) h = Math.imul(h ^ f.key.charCodeAt(i), 16777619);
  return shadowLen(f.size) * (1 + EYE * (((h >>> 0) / 4294967296) * 2 - 1));
}
/** 시험 (게임엔 없음): 잡힌 자리 쉼. area 면 잡힌 곳 r 안에 sec 초 동안 새 물고기가 안 생긴다고 셈한다 (2026-12 시험: 30초는 효과가 작고 연못만 크게 줄었다) */
export const TRY = { rest: "none" as "area" | "none", r: 280, sec: 30 };
/** 고르게 띄엄띄엄 k 개 */
const spread = <T>(list: T[], k: number) => list.filter((_, i) => i % Math.max(1, Math.floor(list.length / k)) === 0).slice(0, k);

/** 물고기 자리 (같은 시각은 한 번만 셈한다: 흉내마다 다시 셈하면 느리다) */
const fishMemo = new Map<number, Shadow[]>();
let memoSeed = NaN;
function fishNow(seed: number, t: number): Shadow[] {
  if (seed !== memoSeed || fishMemo.size > 50_000) {
    fishMemo.clear();
    memoSeed = seed;
  }
  const k = Math.round(t / DT);
  let list = fishMemo.get(k);
  if (!list) fishMemo.set(k, (list = fishesAt(seed, k * DT)));
  return list;
}

/** 찌 자리를 칸으로 묶어 두기 (물고기 곁 자리를 빨리 찾게) */
export function bucketsOf(spots: Spot[]) {
  const B = NOTICE_R;
  const map = new Map<string, Spot[]>();
  for (const s of spots) {
    const key = `${Math.floor(s.bob.x / B)},${Math.floor(s.bob.y / B)}`;
    let l = map.get(key);
    if (!l) map.set(key, (l = []));
    l.push(s);
  }
  return (p: Vec) => {
    const out: Spot[] = [];
    const cx = Math.floor(p.x / B);
    const cy = Math.floor(p.y / B);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.push(...(map.get(`${cx + dx},${cy + dy}`) ?? []));
    return out;
  };
}

/** 낚은 수 · 번 돈 · 등급마다 낚은 수 */
/** crates · crateCoins: 들른 나무 상자 수 · 그 값 (coins 에 들어 있다) */
export type FishRun = { fish: number; coins: number; tiers: number[]; crates: number; crateCoins: number };

/** start 에서 t0 부터 dur 초 동안. roam: 옮겨 다닐 자리들 (null 이면 한 자리) */
/** 큰 것 위주의 기준: 그 곳에 하루 동안 생기는 물고기 그림자 길이의 가운데값 (등급 몫·크기 굴림을 그대로 훑는다) */
export function bigCut(zone: Zone): number {
  const parts: DayPart[] = [0, 1, 2, 3];
  const STEPS = 100;
  const list: [len: number, w: number][] = [];
  for (const p of parts) {
    const share = ((p < 3 ? PART_START[p + 1] : DAY_LEN) - PART_START[p]) / DAY_LEN;
    for (const [sp, w] of speciesShares(zone, p)) {
      for (let i = 0; i < STEPS; i++) list.push([shadowLen(rollSize(sp, () => (i + 0.5) / STEPS)), (share * w) / STEPS]);
    }
  }
  list.sort((a, b) => a[0] - b[0]);
  let acc = 0;
  for (const [len, w] of list) if ((acc += w) >= 0.5) return len;
  return 0;
}

/** 숙련 효과 (rank.ts): 초보 3 은 없음 */
const NO_SKILL: Skill = SKILLS[0];

/** flock: 먼바다 새 떼(어군)가 있으면 그 둘레 물고기만 쫓는다 (쉬는 동안은 여느 때처럼) · crates: 곁에 나무 상자가 보이면 다녀온다 */
export function fishRun(seed: number, zone: Zone, start: Spot, t0: number, dur: number, bait: boolean, roam: ((p: Vec) => Spot[]) | null, minShadow = 0, skill = NO_SKILL, quiet = true, boat = zone === "open", flock = false, crates = false): FishRun {
  const rnd = seeded((Math.imul(start.bob.x, 73856093) ^ Math.imul(start.bob.y, 19349663) ^ (bait ? 7 : 3) ^ (roam ? 11 : 0)) | 0);
  const shy = new Map<string, number>();
  const caught = new Set<string>();
  /** 전설 쉼 (ambient.ts): 전설을 잡으면 그 곳은 한동안 전설이 안 나온다 */
  const rests = noRests();
  let { stand, bob } = start;
  let t = t0;
  let castAt = t0;
  let lastSlot = Math.floor(t0 / QUIET_GAP);
  let lonely = 0;
  const run: FishRun = { fish: 0, coins: 0, tiers: RARITY.map(() => 0), crates: 0, crateCoins: 0 };
  const opened = new Set<string>();
  const recast = () => {
    castAt = t;
    lastSlot = Math.floor(t / QUIET_GAP);
    lonely = 0;
  };
  const areas: { x: number; y: number; at: number }[] = [];
  const areaRest = (f: Shadow) => {
    if (!areas.length) return false;
    const born = fishBorn(seed, f.key);
    const home = born === null ? null : fishHome(seed, f.key);
    return !!home && born !== null && areas.some((a) => born >= a.at && born < a.at + TRY.sec && Math.hypot(home.x - a.x, home.y - a.y) < TRY.r);
  };
  const land = (key: string, sp: number, size: number) => {
    if (TRY.rest === "area" && key.startsWith("f:")) areas.push({ x: bob.x, y: bob.y, at: t });
    // 툭툭 0~2번 (번마다 0.5~0.9초) 뒤 쑥, 걸고, 원 (등급마다 없을 수도)
    const nibbles = Math.floor(rnd() * 3) + 1;
    for (let i = 0; i < nibbles; i++) t += 0.5 + rnd() * 0.4;
    t += REACT;
    const r = RARITY[SPECIES[sp].rarity];
    const rings = rnd() < r.noRing ? 0 : r.rings[0] + Math.floor(rnd() * (r.rings[1] - r.rings[0] + 1));
    t += rings * (RING_TO_ZONE / r.speed) + REEL_PAUSE + CAST_TIME;
    if (skill.tierUp > 0 && rnd() < skill.tierUp) [sp, size] = tierUpTo(sp, size, dayPart(dayTime(t)), rnd()) ?? [sp, size];
    if (skill.sizeUp > 0 && rnd() < skill.sizeUp) size = sizeUp(sp, size);
    caught.add(key);
    if (SPECIES[sp].rarity === 4) rests[ZONES.indexOf(zone)].push(t + LEGEND_REST);
    run.fish++;
    run.tiers[SPECIES[sp].rarity]++;
    run.coins += priceOf(sp, size) + variantBonus(sp, fishVariant(seed, key));
    recast();
  };
  while (t < t0 + dur) {
    // 새 떼만 쫓을 때도 새 떼가 쉬는 동안은 여느 때처럼 낚는다
    const chase = flock && flocksAt(seed, t).length > 0;
    // 나무 상자: 곁에 보이고 닿기 전에 안 사라지면 다녀와 연다 (속 물건 모두 담는다고 친다), 돌아와 다시 던진다
    if (crates) {
      const c = cratesAt(seed, t).find((k) => !opened.has(k.key) && Math.hypot(k.x - stand.x, k.y - stand.y) < CRATE_SEE && Math.max(0, Math.hypot(k.x - stand.x, k.y - stand.y) - CRATE_REACH) / BOAT_SPEED < k.left - 0.3);
      if (c) {
        const go = Math.max(0, Math.hypot(c.x - stand.x, c.y - stand.y) - CRATE_REACH) / BOAT_SPEED;
        t += go * 2 + CRATE_OPEN + CAST_TIME;
        opened.add(c.key);
        const v = crateLoot(seed, c.key).reduce((s, sp) => s + DIGS[sp].price, 0);
        run.crates++;
        run.crateCoins += v;
        run.coins += v;
        recast();
        continue;
      }
    }
    const fish = fishNow(seed, t).filter((f) => f.zone === zone && f.alpha >= 1 && f.left > MIN_LEFT && !caught.has(f.key) && (shy.get(f.key) ?? 0) < t && seen(f) >= minShadow && !restingFish(seed, rests, f) && (TRY.rest !== "area" || !areaRest(f)) && (!chase || underFlock(seed, f, t)));
    const near = fish.filter((f) => Math.hypot(f.x - bob.x, f.y - bob.y) < NOTICE_R);
    lonely = near.length ? 0 : lonely + DT;
    if (roam && lonely >= ROAM_WAIT) {
      // 가장 빨리 닿는 물고기 곁 자리로 옮겨 다시 던진다
      let best: Spot | null = null;
      // 새 떼만 쫓을 때는 멀어도 새 떼로 몰고 간다 (갈매기는 멀리서도 보인다고 친다)
      let bd = chase ? Infinity : boat ? ROAM_MAX_BOAT : ROAM_MAX;
      for (const f of fish) {
        for (const s of roam(f)) {
          const d = Math.hypot(s.stand.x - stand.x, s.stand.y - stand.y);
          if (d < bd && Math.hypot(f.x - s.bob.x, f.y - s.bob.y) < NOTICE_R * 0.7) {
            bd = d;
            best = s;
          }
        }
      }
      if (best) {
        t += bd / (boat ? BOAT_SPEED : WALK_SPEED) + CAST_TIME;
        ({ stand, bob } = best);
        recast();
        continue;
      }
      lonely = 0;
    }
    if (near.length && t - castAt >= NOTICE_DELAY && rnd() < NOTICE_RATE * (bait ? BAIT_NOTICE : 1) * (1 + skill.bite) * (zone === "open" && underFlock(seed, bob, t) ? FLOCK_BITE : 1) * DT) {
      const w = near.map((f) => (bait ? 1 + SPECIES[f.sp].rarity : 1) * (SPECIES[f.sp].rarity >= RARE_FROM ? 1 + skill.rare : 1) * (sizeRatio(f.sp, f.size) >= BIG_FROM ? 1 + skill.big : 1));
      let r = rnd() * w.reduce((a, b) => a + b, 0);
      const f = near.find((_, k) => (r -= w[k]) <= 0) ?? near[0];
      t += Math.max(0, Math.hypot(f.x - bob.x, f.y - bob.y) - HOVER_R) / APPROACH + HOVER[0] + rnd() * (HOVER[1] - HOVER[0]);
      if (rnd() < GIVE_UP) {
        shy.set(f.key, t + SHY);
        continue;
      }
      land(f.key, f.sp, f.size);
      continue;
    }
    // 조용한 입질: 던지고 QUIET_WAIT 뒤부터 칸마다 한 번 (둘레에 진짜 물고기가 있으면 quietFish 가 안 낸다)
    const slot = Math.floor(t / QUIET_GAP);
    if (quiet && slot !== lastSlot) {
      lastSlot = slot;
      const q = slot * QUIET_GAP >= castAt + QUIET_WAIT ? quietFish(seed, bob, slot) : null;
      if (q && !caught.has(q.key) && !resting(rests, q.zone, q.sp, q.at)) {
        t += 1.5;
        land(q.key, q.sp, q.size);
        continue;
      }
    }
    t += DT;
  }
  return run;
}

/** 낚시 표 한 칸: 곳 · 미끼 · 옮겨 다님 · 큰 것 위주 · 숙련 효과 (일꾼 하나가 하나씩 셈한다, pool.ts) */
/** boat: 배 위에서 (먼바다는 늘 배) */
export type FishJob = { zone: Zone; bait: boolean; moving: boolean; big: boolean; skill?: Skill; quiet?: boolean; boat?: boolean; flock?: boolean; crates?: boolean };
export type FishAvg = { fish: number; coins: number; tiers: number[]; crates?: number; crateCoins?: number };

const roamMemo = new Map<string, (p: Vec) => Spot[]>();
const cutMemo = new Map<Zone, number>();
/** 출발 자리 SPOTS 곳에서 게임 하루씩 낚은 시간당 평균 */
export function fishJob(seed: number, t0: number, job: FishJob): FishAvg {
  const { zone } = job;
  const onBoat = zone === "open" || !!job.boat;
  const spots = zone !== "open" && job.boat ? boatSpots(zone) : allSpots()[zone];
  const memo = `${zone}${onBoat}`;
  let roam = roamMemo.get(memo);
  if (!roam) roamMemo.set(memo, (roam = bucketsOf(spots)));
  let cut = cutMemo.get(zone);
  if (cut === undefined) cutMemo.set(zone, (cut = bigCut(zone)));
  const starts = spread(spots, SPOTS);
  const s = { fish: 0, coins: 0, tiers: RARITY.map(() => 0), crates: 0, crateCoins: 0 };
  for (const st of starts) {
    const r = fishRun(seed, zone, st, t0, DAY_LEN, job.bait, job.moving ? roam : null, job.big ? cut : 0, job.skill, job.quiet ?? true, onBoat, job.flock, job.crates);
    s.fish += r.fish;
    s.coins += r.coins;
    s.crates += r.crates;
    s.crateCoins += r.crateCoins;
    r.tiers.forEach((v, k) => (s.tiers[k] += v));
  }
  const hours = (Math.max(1, starts.length) * DAY_LEN) / 3600;
  return { fish: s.fish / hours, coins: s.coins / hours, tiers: s.tiers.map((v) => v / hours), crates: s.crates / hours, crateCoins: s.crateCoins / hours };
}

/** 표에 쓰는 방법들: 한 자리 · 따라다님 · 따라다님 + 미끼 · 큰 것 위주 (한 자리·따라다님, 미끼 쓰고 따라다님·한 자리) */
export const FISH_MODES = {
  stay: { bait: false, moving: false, big: false },
  roam: { bait: false, moving: true, big: false },
  bait: { bait: true, moving: true, big: false },
  bigStay: { bait: false, moving: false, big: true },
  bigRoam: { bait: false, moving: true, big: true },
  bigBait: { bait: true, moving: true, big: true },
  bigBaitStay: { bait: true, moving: false, big: true },
  findRoam: { bait: false, moving: true, big: false, quiet: false },
  findBig: { bait: false, moving: true, big: true, quiet: false },
} as const;
export type FishMode = keyof typeof FISH_MODES;
export type FishRow = { zone: Zone; cut: number } & Record<FishMode, FishAvg>;
export const FISH_ZONES: Zone[] = ["river", "pond", "sea", "deep", "open"];

/** 곳마다 방법마다 셈 목록 (pool.ts 로 나눠 셈한다) · 셈 결과를 곳마다 한 줄로 */
export const fishJobs = (seed: number, t0: number, skill?: Skill) =>
  FISH_ZONES.flatMap((zone) => (Object.keys(FISH_MODES) as FishMode[]).map((mode) => ({ kind: "fish" as const, seed, t0, job: { zone, ...FISH_MODES[mode], skill } })));
export function fishRows(results: FishAvg[]): FishRow[] {
  const modes = Object.keys(FISH_MODES) as FishMode[];
  return FISH_ZONES.map((zone, z) => {
    const row = { zone, cut: bigCut(zone) } as FishRow;
    modes.forEach((m, k) => (row[m] = results[z * modes.length + k]));
    return row;
  });
}
