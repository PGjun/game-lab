import { keyRoll, SIZE_BANDS, sizeRatio, SPECIES, speciesShares, type DayPart } from "./fishes";
import type { Stats } from "./stats";

/**
 * 낚시 숙련도 (기기·서버 같이 씀): 랭크는 저장하지 않고 기록(stats.ts)에서 늘 다시 셈한다.
 * 랭크 15개 = 이름 다섯(초보·견습·숙련·전문·명인) × 3·2·1 (1 이 그 이름의 끝). 뒤에 붙여 늘릴 수 있다.
 * 효과는 이름마다 하나씩 열리고 1·2·3 단계로 오른다: 견습 입질 → 숙련 큰 물고기 → 전문 귀한 물고기 → 명인 셋 다 강화.
 * 큰 물고기·귀한 물고기는 서버가 잡을 때 정한다 (rankCatch), 입질·끌림은 내 찌에 물고기가 올 때 (life.ts).
 */

/** 랭크마다 누적 점수 */
export const RANK_NEED: readonly number[] = [0, 80, 250, 600, 1200, 2500, 4500, 7500, 12000, 18000, 27000, 40000, 60000, 100000, 150000];
/** 점수: 물고기 한 마리 1점 + 전설 · 초대물 · 색변종 · 빛남은 더 */
export const SCORE_BONUS = { legend: 10, huge: 20, color: 30, shine: 50 } as const;

/**
 * 효과 (0 이면 없음): 입질 빠르기 · 큰 물고기 끌림 · 크기 업 (잡을 때 한 크기 구간 위로) · 귀한 물고기 끌림 · 등급업 (잡을 때 한 등급 위 물고기로).
 * 끌림·입질은 1 = +100%, 크기 업·등급업은 확률
 */
export type Skill = { bite: number; big: number; sizeUp: number; rare: number; tierUp: number };
const sk = (bite: number, sizeUp = 0, big = 0, tierUp = 0, rare = 0): Skill => ({ bite, big, sizeUp, rare, tierUp });
/** 랭크마다 효과 (RANK_NEED 와 같은 순서·같은 수) */
export const SKILLS: readonly Skill[] = [
  // 초보 3·2·1: 없음
  sk(0), sk(0), sk(0),
  // 견습: 입질
  sk(0.05), sk(0.1), sk(0.15),
  // 숙련: + 큰 물고기 (크기 업 · 큰 물고기 끌림)
  sk(0.15, 0.1, 0.15), sk(0.15, 0.2, 0.25), sk(0.15, 0.3, 0.4),
  // 전문: + 귀한 물고기 (등급업 · 귀한 물고기 끌림)
  sk(0.15, 0.3, 0.4, 0.04, 0.24), sk(0.15, 0.3, 0.4, 0.08, 0.48), sk(0.15, 0.3, 0.4, 0.12, 0.72),
  // 명인: 셋 다 강화
  sk(0.2, 0.45, 0.6, 0.16, 0.96), sk(0.25, 0.6, 0.8, 0.2, 1.2), sk(0.3, 0.75, 1, 0.25, 1.5),
];
/** 효과가 처음 열리는 랭크 (보너스 표) · 셋 다 강화되는 랭크 */
export const PERK_FROM = {
  bite: SKILLS.findIndex((s) => s.bite > 0),
  big: SKILLS.findIndex((s) => s.sizeUp > 0),
  rare: SKILLS.findIndex((s) => s.tierUp > 0),
} as const;
export const MASTER_FROM = 12;

/** 끌림이 닿는 물고기: 귀한 것 이상 · 크기가 맨 위 세 구간 */
export const RARE_FROM = 2;
export const BIG_FROM = SIZE_BANDS[1].to;

export function rankScore(s: Stats): number {
  let legend = 0;
  let all = 0;
  s.fish.forEach((n, i) => {
    all += n;
    if (SPECIES[i]?.rarity === 4) legend += n;
  });
  const b = SCORE_BONUS;
  return all + legend * b.legend + s.huge * b.huge + s.color * b.color + s.shine * b.shine;
}
export const rankOf = (score: number) => RANK_NEED.reduce((r, need, i) => (score >= need ? i : r), 0);
/** 랭크 이름 묶음 (0 초보 … 4 명인), 그 안 숫자 3·2·1 */
export const rankGroup = (rank: number) => Math.floor(rank / 3);
export const rankNum = (rank: number) => 3 - (rank % 3);
/** 다음 랭크까지 (0~1, 끝 랭크면 1) */
export function rankProgress(score: number): number {
  const r = rankOf(score);
  if (r >= RANK_NEED.length - 1) return 1;
  return (score - RANK_NEED[r]) / (RANK_NEED[r + 1] - RANK_NEED[r]);
}
export const skillOf = (s: Stats): Skill => SKILLS[rankOf(rankScore(s))];

/** 등급업: 같은 곳·같은 때 한 등급 위 물고기로, 크기는 범위 안 같은 자리 (위 등급이 없으면 null). r: 0~1 */
export function tierUpTo(sp: number, size: number, part: DayPart, r: number): [number, number] | null {
  const ups = speciesShares(SPECIES[sp].zone, part).filter(([i]) => SPECIES[i].rarity === SPECIES[sp].rarity + 1);
  if (!ups.length) return null;
  let left = r * ups.reduce((a, [, w]) => a + w, 0);
  const to = (ups.find(([, w]) => (left -= w) <= 0) ?? ups[ups.length - 1])[0];
  const s = SPECIES[to];
  return [to, Math.round(s.min + (s.max - s.min) * sizeRatio(sp, size))];
}

/** 크기 업: 한 크기 구간 위, 구간 안 같은 자리로 (맨 위 구간이면 그대로) */
export function sizeUp(sp: number, size: number): number {
  const r = sizeRatio(sp, size);
  const i = SIZE_BANDS.findIndex((b) => r <= b.to);
  if (i < 0 || i >= SIZE_BANDS.length - 1) return size;
  const lo = i ? SIZE_BANDS[i - 1].to : 0;
  const f = (r - lo) / (SIZE_BANDS[i].to - lo);
  const at = SIZE_BANDS[i].to + (SIZE_BANDS[i + 1].to - SIZE_BANDS[i].to) * f;
  const s = SPECIES[sp];
  return Math.round(s.min + (s.max - s.min) * at);
}

/** 서버가 잡을 때: 내 효과로 등급업 · 크기 업 (물고기 이름표마다 정해진 운이라 다시 굴릴 수 없다). up: 등급업 됐나 */
export function rankCatch(seed: number, key: string, part: DayPart, skill: Skill, sp: number, size: number): { sp: number; size: number; up: boolean } {
  let up = false;
  if (skill.tierUp > 0 && keyRoll(seed, key, 0x27d4eb2f) < skill.tierUp) {
    const to = tierUpTo(sp, size, part, keyRoll(seed, key, 0x165667b1));
    if (to) [sp, size, up] = [to[0], to[1], true];
  }
  if (skill.sizeUp > 0 && keyRoll(seed, key, 0x85ebca6b) < skill.sizeUp) size = sizeUp(sp, size);
  return { sp, size, up };
}
