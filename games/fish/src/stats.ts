import { BUGS } from "./bugs";
import { dexTab, type Dex } from "./dex";
import { FINDS } from "./finds";
import { SIZE_BANDS, sizeRatio, SPECIES, VARIANT_COUNT } from "./fishes";
import type { Catch } from "./types";

/**
 * 기록 (사람 저장, 서버가 센다. 숙련도·업적에 쓴다): 종류마다 잡은 수 (도감과 같은 번호 순서),
 * 색변종 수 (모두·변종 번호마다), 빛나는 물고기 수, 초대물(크기 맨 위 구간) 물고기 수, 팔아서 번 돈, 끝낸 수집가 의뢰 수,
 * 빙고 슬롯 돌린 수·건 돈·받은 돈 (슬롯으로 빠진 돈 = 건 돈 - 받은 돈), 블랙잭 판 수·건 돈·받은 돈, 침몰에서 번 돈.
 * 저장 횟수는 늘지 않는다: 잡기·팔기·의뢰·슬롯·블랙잭으로 이미 저장이 바뀔 때 같이 센다
 */
/** variant: 색변종 번호(Catch.v) 1 부터 마다 잡은 수 (칸 v - 1) */
export type Stats = { fish: number[]; bug: number[]; find: number[]; color: number; variant: number[]; shine: number; huge: number; sold: number; quests: number; slotSpins: number; slotBet: number; slotWon: number; bjHands: number; bjBet: number; bjWon: number; /** 침몰에서 번 돈 */ wreck: number };

/** 수 하나의 끝 (저장이 이상해도 끝없이 커지지 않게) */
const STAT_MAX = 1e12;
/** 초대물: 크기가 맨 위 구간 (fishes.ts 의 SIZE_BANDS) */
const HUGE_FROM = SIZE_BANDS[SIZE_BANDS.length - 2].to;

export const freshStats = (): Stats => ({ fish: SPECIES.map(() => 0), bug: BUGS.map(() => 0), find: FINDS.map(() => 0), color: 0, variant: Array<number>(VARIANT_COUNT - 1).fill(0), shine: 0, huge: 0, sold: 0, quests: 0, slotSpins: 0, slotBet: 0, slotWon: 0, bjHands: 0, bjBet: 0, bjWon: 0, wreck: 0 });

const count = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? Math.min(v, STAT_MAX) : 0);

/** 저장에서 읽기. 기록이 없던 저장(기록을 넣기 전 사람)은 도감에 있는 종류를 1마리로 쳐 준다 */
export function loadStats(v: unknown, dex: Dex): Stats {
  const r = v as Partial<Record<keyof Stats, unknown>> | null;
  const s = freshStats();
  if (!r || typeof r !== "object") {
    for (const tab of ["fish", "bug", "find"] as const) s[tab] = dex[tab].map((size) => (size > 0 ? 1 : 0));
    return s;
  }
  for (const tab of ["fish", "bug", "find", "variant"] as const) {
    const old = r[tab];
    if (Array.isArray(old)) s[tab] = s[tab].map((_, i) => count(old[i]));
  }
  for (const k of ["color", "shine", "huge", "sold", "quests", "slotSpins", "slotBet", "slotWon", "bjHands", "bjBet", "bjWon", "wreck"] as const) s[k] = count(r[k]);
  return s;
}

/** 잡은 것 · 주운 것을 센다 (서버가 가방에 넣을 때) */
export function noteStats(s: Stats, c: Catch) {
  const tab = dexTab(c);
  if (s[tab][c.sp] !== undefined) s[tab][c.sp] = Math.min(s[tab][c.sp] + 1, STAT_MAX);
  if (tab !== "fish") return;
  if (c.v) {
    s.color++;
    if (s.variant[c.v - 1] !== undefined) s.variant[c.v - 1] = Math.min(s.variant[c.v - 1] + 1, STAT_MAX);
  }
  if (c.shine) s.shine++;
  if (sizeRatio(c.sp, c.size) >= HUGE_FROM) s.huge++;
}

/** 팔아서 번 돈 */
export const noteSold = (s: Stats, coins: number) => {
  s.sold = Math.min(s.sold + coins, STAT_MAX);
};

/** 침몰에서 번 돈 (서버가 줄 때) */
export const noteWreck = (s: Stats, coins: number) => {
  s.wreck = Math.min(s.wreck + coins, STAT_MAX);
};

/** 빙고 슬롯 한 번: 건 돈 · 받은 돈 (서버가 돌릴 때) */
export const noteSlot = (s: Stats, bet: number, won: number) => {
  s.slotSpins = Math.min(s.slotSpins + 1, STAT_MAX);
  s.slotBet = Math.min(s.slotBet + bet, STAT_MAX);
  s.slotWon = Math.min(s.slotWon + won, STAT_MAX);
};

/** 블랙잭 한 판이 끝남: 건 돈 · 받은 돈 (건 돈 포함, 서버가 끝낼 때) */
export const noteBj = (s: Stats, bet: number, won: number) => {
  s.bjHands = Math.min(s.bjHands + 1, STAT_MAX);
  s.bjBet = Math.min(s.bjBet + bet, STAT_MAX);
  s.bjWon = Math.min(s.bjWon + won, STAT_MAX);
};
