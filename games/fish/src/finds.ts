import { dayPart, dayTime, memo, mix, unit } from "./ambient";
import { RARITY, type Rarity } from "./fishes";
import { HEAD_SLABS, onLawn, PALMS } from "./island";
import { DAY_LEN, type Vec } from "./types";
import { FIND_SIDES, findSpot, onPier, seeded, walkable } from "./world";

/** 줍는 것이 떨어지는 곳: 과수원 나무 밑 · 모래사장 · 밤의 물가 · 야자수 밑 · 북서쪽 갯바위 */
export type FindHome = "orchard" | "beach" | "shore" | "palm" | "rock";

/** 그림은 번호 순서대로 findart.ts 에 */
export type FindSpecies = {
  name: { ko: string; ja: string };
  home: FindHome;
  rarity: Rarity;
  /** 크기 범위 (cm) */
  min: number;
  max: number;
  /** 걸어 다니는 것 (소라게·게): 걷는 빠르기 (px/초) */
  walk?: number;
};

export const FINDS: FindSpecies[] = [
  { name: { ko: "사과", ja: "リンゴ" }, home: "orchard", rarity: 0, min: 7, max: 9 },
  { name: { ko: "풋사과", ja: "青リンゴ" }, home: "orchard", rarity: 1, min: 6, max: 8 },
  { name: { ko: "황금사과", ja: "金のリンゴ" }, home: "orchard", rarity: 3, min: 7, max: 9 },
  { name: { ko: "바지락", ja: "アサリ" }, home: "beach", rarity: 0, min: 3, max: 5 },
  { name: { ko: "소라", ja: "サザエ" }, home: "beach", rarity: 1, min: 6, max: 10 },
  { name: { ko: "가리비", ja: "ホタテ" }, home: "beach", rarity: 1, min: 8, max: 12 },
  { name: { ko: "불가사리", ja: "ヒトデ" }, home: "beach", rarity: 2, min: 8, max: 15 },
  { name: { ko: "진주조개", ja: "真珠貝" }, home: "beach", rarity: 3, min: 7, max: 10 },
  { name: { ko: "벚꽃조개", ja: "サクラガイ" }, home: "beach", rarity: 4, min: 2, max: 3 },
  { name: { ko: "낙지", ja: "テナガダコ" }, home: "shore", rarity: 2, min: 22, max: 50 },
  { name: { ko: "코코넛", ja: "ココナッツ" }, home: "palm", rarity: 1, min: 13, max: 17 },
  { name: { ko: "소라게", ja: "ヤドカリ" }, home: "beach", rarity: 1, min: 3, max: 9, walk: 9 },
  { name: { ko: "따개비", ja: "フジツボ" }, home: "rock", rarity: 0, min: 4, max: 10 },
  { name: { ko: "거북손", ja: "カメノテ" }, home: "rock", rarity: 1, min: 4, max: 10 },
  { name: { ko: "바다유리", ja: "シーグラス" }, home: "beach", rarity: 1, min: 2, max: 6 },
  { name: { ko: "산호 조각", ja: "サンゴの枝" }, home: "beach", rarity: 2, min: 5, max: 15 },
  { name: { ko: "연잎성게 껍데기", ja: "ハスノハカシパンの殻" }, home: "beach", rarity: 2, min: 5, max: 9 },
  { name: { ko: "송곳고둥", ja: "キリガイ" }, home: "beach", rarity: 1, min: 5, max: 12 },
  { name: { ko: "작은 게", ja: "小さなカニ" }, home: "rock", rarity: 1, min: 3, max: 8, walk: 22 },
  { name: { ko: "화려한 소라게", ja: "華やかなヤドカリ" }, home: "beach", rarity: 4, min: 5, max: 10, walk: 9 },
];

/** 줍는 것 값은 같은 등급 물고기보다 싸다 */
const FIND_PRICE = 0.665;
export const findPrice = (sp: number, size: number) => {
  const f = FINDS[sp];
  const ratio = (size - f.min) / Math.max(1, f.max - f.min);
  return Math.round(RARITY[f.rarity].price * FIND_PRICE * (0.8 + 0.5 * ratio));
};

/** 땅에 떨어진 것 (모두가 같이 본다). age: 놓인 지, left: 사라지기까지 (초), face: 보는 쪽 (1 오른쪽 · -1 왼쪽), moving: 걷는 중 */
export type Find = Vec & { key: string; sp: number; size: number; age: number; left: number; face: number; moving: boolean };

/**
 * 떨어지는 자리(slot)마다 하나가 한동안 놓였다가 사라지고, 쉬었다가 새로 놓인다 (가끔만 보이게).
 * 물고기·곤충처럼 마을 씨앗과 시계만으로 정해진다. 이름표: p:곳:자리:생
 */
const HOMES: FindHome[] = ["orchard", "beach", "shore", "palm", "rock"];
/** 해변은 동·남·서·북 쪽마다 6자리 (자리 번호 % 4 = 쪽): 놓여 있는 몫 0.5 라 쪽마다 동시에 3개쯤 */
const SLOTS: Record<FindHome, number> = { orchard: 3, beach: FIND_SIDES * 6, shore: 2, palm: 4, rock: 4 };
/** 한 생 길이 (초), 그중 놓여 있는 몫 */
const LIFE: [number, number] = [165, 264];
const STAY: Record<FindHome, number> = { orchard: 0.45, beach: 0.5, shore: 0.45, palm: 0.45, rock: 0.5 };
/** 잡힌 걸 서버가 기억할 시간 (한 생보다 길게, ms) */
export const FIND_KEEP = LIFE[1] * 1000 + 10_000;

const slotOf = (seed: number, hi: number, k: number) => {
  const L = LIFE[0] + unit(seed, 11, hi, k) * (LIFE[1] - LIFE[0]);
  return { L, off: unit(seed, 12, hi, k) * L };
};

/** 이 곳에 떨어질 것 하나 (희귀도 무게). 밸런스 표도 쓴다 */
export function rollFind(home: FindHome, rnd: () => number): number {
  const pool = FINDS.map((f, i) => ({ f, i })).filter(({ f }) => f.home === home);
  let r = rnd() * pool.reduce((a, { f }) => a + RARITY[f.rarity].weight, 0);
  for (const { f, i } of pool) if ((r -= RARITY[f.rarity].weight) <= 0) return i;
  return pool[0].i;
}

/** 크기 (작은 게 흔하다) */
export function rollFindSize(sp: number, rnd: () => number): number {
  const f = FINDS[sp];
  const r = rnd();
  return Math.round(f.min + (f.max - f.min) * r * Math.sqrt(r));
}

/** 야자수 밑동 앞 모래 */
function palmSpot(rnd: () => number): Vec | null {
  for (let i = 0; i < 20; i++) {
    const tr = PALMS[Math.floor(rnd() * PALMS.length)];
    const p = { x: Math.round(tr.x - 26 + rnd() * 72), y: Math.round(tr.y + 34 + rnd() * 26) };
    if (walkable(p)) return p;
  }
  return null;
}
/** 갯바위 넓적한 바위 위 (걸어 들어갈 수 있는 곳만) */
const onSlab = (p: Vec) => HEAD_SLABS.some((s) => ((p.x - s.x) / s.rx) ** 2 + ((p.y - s.y) / s.ry) ** 2 < 0.8);
function rockSpot(rnd: () => number): Vec | null {
  for (let i = 0; i < 20; i++) {
    const s = HEAD_SLABS[Math.floor(rnd() * HEAD_SLABS.length)];
    const p = { x: Math.round(s.x + (rnd() * 2 - 1) * s.rx * 0.55), y: Math.round(s.y + (rnd() * 2 - 1) * s.ry * 0.55) };
    if (walkable(p)) return p;
  }
  return null;
}
function spotOf(home: FindHome, rnd: () => number, side: number): Vec | null {
  if (home === "palm") return palmSpot(rnd);
  if (home === "rock") return rockSpot(rnd);
  return findSpot(home, rnd, side);
}

/** 걷는 것의 한 걸음: t0 까지 a 에 서 있다가 t1 까지 b 로 간다. dir: 걸을 때 보는 쪽, rest: 서 있을 때 보는 쪽 */
type Step = { t0: number; t1: number; a: Vec; b: Vec; dir: number; rest: number };
/** 처음 자리 둘레에서 서성이는 거리 */
const ROAM = 45;
/** 쉬었다 조금 걷기를 놓여 있는 동안 되풀이한다. 갯바위 게는 바위 위, 해변 소라게는 모래 위에서만 */
function walkPath(home: FindHome, at: Vec, speed: number, stay: number, rnd: () => number): Step[] {
  const ok = (q: Vec) => walkable(q) && !onPier(q) && (home === "rock" ? onSlab(q) : !onLawn(q));
  const steps: Step[] = [];
  let from = at;
  let face = 1;
  for (let time = 0; time < stay; ) {
    const t0 = time + 1.5 + rnd() * 4;
    let to = from;
    for (let i = 0; i < 6; i++) {
      const q = { x: Math.round(at.x + (rnd() * 2 - 1) * ROAM), y: Math.round(at.y + (rnd() * 2 - 1) * ROAM * 0.6) };
      if (ok(q)) {
        to = q;
        break;
      }
    }
    const dir = Math.sign(to.x - from.x) || face;
    const t1 = t0 + Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2) / speed;
    steps.push({ t0, t1, a: from, b: to, dir, rest: face });
    from = to;
    face = dir;
    time = t1;
  }
  return steps;
}
/** 걷는 것의 u 초 때 자리 */
function walkAt(steps: Step[], u: number): Vec & { face: number; moving: boolean } {
  const s = steps.find((g) => u < g.t1) ?? steps[steps.length - 1];
  if (u < s.t0) return { x: s.a.x, y: s.a.y, face: s.rest, moving: false };
  const f = s.t1 > s.t0 ? Math.min(1, (u - s.t0) / (s.t1 - s.t0)) : 1;
  return { x: s.a.x + (s.b.x - s.a.x) * f, y: s.a.y + (s.b.y - s.a.y) * f, face: s.dir, moving: f < 1 && (s.a.x !== s.b.x || s.a.y !== s.b.y) };
}

type FindLife = { sp: number; size: number; at: Vec; steps: Step[] | null } | null;
const lives = new Map<number, (key: string) => FindLife>();
function lifeOf(seed: number, hi: number, k: number, c: number): FindLife {
  let get = lives.get(seed);
  if (!get) {
    if (lives.size > 4) lives.clear();
    lives.set(seed, (get = memo((key) => {
      const [, a, b, d] = key.split(":").map(Number);
      const rnd = seeded(mix(seed, 13, a, b, d));
      const sp = rollFind(HOMES[a], rnd);
      const f = FINDS[sp];
      const size = rollFindSize(sp, rnd);
      const at = spotOf(HOMES[a], rnd, HOMES[a] === "beach" ? b % FIND_SIDES : -1);
      if (!at) return null;
      const steps = f.walk ? walkPath(HOMES[a], at, f.walk, slotOf(seed, a, b).L * STAY[HOMES[a]], rnd) : null;
      return { sp, size, at, steps };
    })));
  }
  return get(`p:${hi}:${k}:${c}`);
}

function findAt(seed: number, hi: number, k: number, t: number): Find | null {
  const nightShore = HOMES[hi] === "shore";
  const time = nightShore ? dayTime(t) : 0;
  if (nightShore && dayPart(time) !== 3) return null;
  const { L, off } = slotOf(seed, hi, k);
  const c = Math.floor((t + off) / L);
  const u = t + off - c * L;
  const stay = L * STAY[HOMES[hi]];
  if (u > stay) return null;
  const life = lifeOf(seed, hi, k, c);
  if (!life) return null;
  const left = nightShore ? Math.min(stay - u, DAY_LEN - time) : stay - u;
  const pos = life.steps ? walkAt(life.steps, u) : { ...life.at, face: 1, moving: false };
  return { key: `p:${hi}:${k}:${c}`, sp: life.sp, size: life.size, ...pos, age: u, left };
}

/** 지금 떨어져 있는 것 모두 */
export function findsAt(seed: number, t: number): Find[] {
  const out: Find[] = [];
  HOMES.forEach((h, hi) => {
    for (let k = 0; k < SLOTS[h]; k++) {
      const f = findAt(seed, hi, k, t);
      if (f) out.push(f);
    }
  });
  return out;
}

/** 이름표의 것이 지금 놓여 있으면 그것 */
export function findByKey(seed: number, key: string, t: number): Find | null {
  const m = /^p:(\d):(\d{1,2}):(-?\d{1,9})$/.exec(key);
  if (!m) return null;
  const [hi, k] = [Number(m[1]), Number(m[2])];
  if (hi >= HOMES.length || k >= SLOTS[HOMES[hi]]) return null;
  const f = findAt(seed, hi, k, t);
  return f && f.key === key ? f : null;
}
