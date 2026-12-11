import { dayPart, dayTime, memo, mix, unit } from "./ambient";
import { RARITY, type Rarity } from "./fishes";
import { DAY_LEN, type Vec } from "./types";
import { FIND_SIDES, findSpot, seeded } from "./world";

/** 줍는 것이 떨어지는 곳: 과수원 나무 밑 · 모래사장 · 밤의 물가 */
export type FindHome = "orchard" | "beach" | "shore";
/** 생김새: 사과 · 조개 · 소라 · 가리비 · 불가사리 · 진주조개 · 낙지 */
export type FindLook = "apple" | "clam" | "conch" | "scallop" | "star" | "pearl" | "octopus";

export type FindSpecies = {
  name: { ko: string; ja: string };
  home: FindHome;
  look: FindLook;
  rarity: Rarity;
  /** 크기 범위 (cm) */
  min: number;
  max: number;
  /** 몸 색, 무늬 색 */
  color: string;
  mark: string;
};

export const FINDS: FindSpecies[] = [
  { name: { ko: "사과", ja: "リンゴ" }, home: "orchard", look: "apple", rarity: 0, min: 7, max: 9, color: "#e8463c", mark: "#6fbf4f" },
  { name: { ko: "풋사과", ja: "青リンゴ" }, home: "orchard", look: "apple", rarity: 1, min: 6, max: 8, color: "#a8d65a", mark: "#4f9e3c" },
  { name: { ko: "황금사과", ja: "金のリンゴ" }, home: "orchard", look: "apple", rarity: 3, min: 7, max: 9, color: "#f2c23a", mark: "#6fbf4f" },
  { name: { ko: "바지락", ja: "アサリ" }, home: "beach", look: "clam", rarity: 0, min: 3, max: 5, color: "#d9c3a0", mark: "#8f7a5a" },
  { name: { ko: "소라", ja: "サザエ" }, home: "beach", look: "conch", rarity: 1, min: 6, max: 10, color: "#c9a27a", mark: "#7d5a3c" },
  { name: { ko: "가리비", ja: "ホタテ" }, home: "beach", look: "scallop", rarity: 1, min: 8, max: 12, color: "#ffb08a", mark: "#e07a50" },
  { name: { ko: "불가사리", ja: "ヒトデ" }, home: "beach", look: "star", rarity: 2, min: 8, max: 15, color: "#ff8a5c", mark: "#d95f3a" },
  { name: { ko: "진주조개", ja: "真珠貝" }, home: "beach", look: "pearl", rarity: 3, min: 7, max: 10, color: "#bfb6cf", mark: "#ffffff" },
  { name: { ko: "벚꽃조개", ja: "サクラガイ" }, home: "beach", look: "clam", rarity: 4, min: 2, max: 3, color: "#ffc4dc", mark: "#ff8fb5" },
  { name: { ko: "낙지", ja: "テナガダコ" }, home: "shore", look: "octopus", rarity: 2, min: 22, max: 50, color: "#a9808a", mark: "#d5afac" },
];

/** 줍는 것 값은 같은 등급 물고기보다 싸다 */
const FIND_PRICE = 0.7;
export const findPrice = (sp: number, size: number) => {
  const f = FINDS[sp];
  const ratio = (size - f.min) / Math.max(1, f.max - f.min);
  return Math.round(RARITY[f.rarity].price * FIND_PRICE * (0.8 + 0.5 * ratio));
};

/** 땅에 떨어진 것 (모두가 같이 본다). age: 놓인 지, left: 사라지기까지 (초) */
export type Find = Vec & { key: string; sp: number; size: number; age: number; left: number };

/**
 * 떨어지는 자리(slot)마다 하나가 한동안 놓였다가 사라지고, 쉬었다가 새로 놓인다 (가끔만 보이게).
 * 물고기·곤충처럼 마을 씨앗과 시계만으로 정해진다. 이름표: p:곳:자리:생
 */
const HOMES: FindHome[] = ["orchard", "beach", "shore"];
/** 해변은 동·남·서·북 쪽마다 4자리 (자리 번호 % 4 = 쪽): 놓여 있는 몫 0.5 라 쪽마다 동시에 2개쯤 */
const SLOTS: Record<FindHome, number> = { orchard: 3, beach: FIND_SIDES * 4, shore: 2 };
/** 한 생 길이 (초), 그중 놓여 있는 몫 */
const LIFE: [number, number] = [150, 240];
const STAY: Record<FindHome, number> = { orchard: 0.45, beach: 0.5, shore: 0.45 };
/** 잡힌 걸 서버가 기억할 시간 (한 생보다 길게, ms) */
export const FIND_KEEP = LIFE[1] * 1000 + 10_000;

const slotOf = (seed: number, hi: number, k: number) => {
  const L = LIFE[0] + unit(seed, 11, hi, k) * (LIFE[1] - LIFE[0]);
  return { L, off: unit(seed, 12, hi, k) * L };
};

function roll(home: FindHome, rnd: () => number): number {
  const pool = FINDS.map((f, i) => ({ f, i })).filter(({ f }) => f.home === home);
  let r = rnd() * pool.reduce((a, { f }) => a + RARITY[f.rarity].weight, 0);
  for (const { f, i } of pool) if ((r -= RARITY[f.rarity].weight) <= 0) return i;
  return pool[0].i;
}

type FindLife = { sp: number; size: number; at: Vec } | null;
const lives = new Map<number, (key: string) => FindLife>();
function lifeOf(seed: number, hi: number, k: number, c: number): FindLife {
  let get = lives.get(seed);
  if (!get) {
    if (lives.size > 4) lives.clear();
    lives.set(seed, (get = memo((key) => {
      const [, a, b, d] = key.split(":").map(Number);
      const rnd = seeded(mix(seed, 13, a, b, d));
      const sp = roll(HOMES[a], rnd);
      const f = FINDS[sp];
      const r = rnd();
      const size = Math.round(f.min + (f.max - f.min) * r * Math.sqrt(r));
      const at = findSpot(HOMES[a], rnd, HOMES[a] === "beach" ? b % FIND_SIDES : -1);
      return at ? { sp, size, at } : null;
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
  return { key: `p:${hi}:${k}:${c}`, sp: life.sp, size: life.size, x: life.at.x, y: life.at.y, age: u, left };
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
