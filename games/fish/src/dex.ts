import { BUGS } from "./bugs";
import { FINDS } from "./finds";
import { SPECIES } from "./fishes";
import type { Catch } from "./types";

/**
 * 도감 (사람 저장, 서버가 적는다): 종류마다 잡아 본 가장 큰 크기 (0 = 아직).
 * moved: 예전에 기기에만 남던 도감을 옮겨 받은 기기 수
 */
export type Dex = { fish: number[]; bug: number[]; find: number[]; moved: number };
export type DexTab = "fish" | "bug" | "find";
export const DEX_LISTS = { fish: SPECIES, bug: BUGS, find: FINDS } as const;
export const DEX_TABS = ["fish", "bug", "find"] as const;
/** 예전 기기 도감은 기기 몇 대까지 합쳐 준다 */
export const DEX_MOVES = 3;

export const dexTab = (c: Pick<Catch, "bug" | "find">): DexTab => (c.find ? "find" : c.bug ? "bug" : "fish");
const fits = (tab: DexTab, sp: number, size: unknown): size is number => {
  const s = DEX_LISTS[tab][sp];
  return typeof size === "number" && Number.isInteger(size) && size >= s.min && size <= s.max;
};

export const freshDex = (): Dex => ({ fish: SPECIES.map(() => 0), bug: BUGS.map(() => 0), find: FINDS.map(() => 0), moved: 0 });

/** 저장에서 읽기: 종류 수만큼, 그 종류 크기 범위 안만 */
export function loadDex(v: unknown): Dex {
  const r = v as Partial<Record<keyof Dex, unknown>> | null;
  const dex = freshDex();
  for (const tab of DEX_TABS) {
    const old = r?.[tab];
    if (Array.isArray(old)) dex[tab] = dex[tab].map((_, sp) => (fits(tab, sp, old[sp]) ? old[sp] : 0));
  }
  const moved = r?.moved;
  dex.moved = typeof moved === "number" && Number.isInteger(moved) ? Math.max(0, Math.min(DEX_MOVES, moved)) : 0;
  return dex;
}

/** 도감에 처음 · 최고 크기 · 그대로 */
export type DexRec = "new" | "best" | null;

/** 잡은 것을 적는다 */
export function noteDex(dex: Dex, c: Catch): DexRec {
  const tab = dexTab(c);
  const prev = dex[tab][c.sp];
  if (prev === undefined || !fits(tab, c.sp, c.size) || c.size <= prev) return null;
  dex[tab][c.sp] = c.size;
  return prev ? "best" : "new";
}

/** 예전 기기 도감 (물고기·곤충마다 종류 번호 → 크기) 을 합친다. 기기 DEX_MOVES 대까지 */
export function moveOldDex(dex: Dex, old: unknown): boolean {
  if (dex.moved >= DEX_MOVES || !old || typeof old !== "object") return false;
  dex.moved++;
  for (const tab of ["fish", "bug"] as const) {
    const rec = (old as Record<string, unknown>)[tab];
    if (!rec || typeof rec !== "object") continue;
    DEX_LISTS[tab].forEach((_, sp) => {
      const size = (rec as Record<string, unknown>)[sp];
      if (fits(tab, sp, size)) noteDex(dex, { sp, size, bug: tab === "bug" });
    });
  }
  return true;
}
