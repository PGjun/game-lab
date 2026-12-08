import type { Catch } from "./types";

/** 도감: 잡아 본 물고기·곤충과 가장 큰 크기 (이 기기에 남는다) */
const key = (bug: boolean) => (bug ? "bug.dex" : "fish.dex");

export type Dex = Record<number, number>;

export function loadDex(bug = false): Dex {
  try {
    return JSON.parse(localStorage.getItem(key(bug)) ?? "{}") as Dex;
  } catch {
    return {};
  }
}

/** 기록하고, 처음인지·최고 기록인지 돌려준다 (주운 것은 도감에 없다) */
export function record(c: Catch): { isNew: boolean; isBest: boolean } {
  if (c.find) return { isNew: false, isBest: false };
  const bug = !!c.bug;
  const dex = loadDex(bug);
  const prev = dex[c.sp];
  const isNew = prev === undefined;
  const isBest = !isNew && c.size > prev;
  if (isNew || isBest) {
    dex[c.sp] = c.size;
    localStorage.setItem(key(bug), JSON.stringify(dex));
  }
  return { isNew, isBest };
}
