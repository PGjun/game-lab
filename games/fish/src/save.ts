import type { Catch } from "./types";

/** 내 것 (이 기기에 남는다): 돈, 가방, 낚싯대 단계, 미끼, 가진 모자·쓴 모자 */
export type Save = {
  coins: number;
  bag: Catch[];
  bagMax: number;
  rod: number;
  bait: number;
  hats: number[];
  hat: number;
};

const KEY = "fish.save";
export const BAG_START = 20;

const fresh = (): Save => ({ coins: 0, bag: [], bagMax: BAG_START, rod: 0, bait: 3, hats: [], hat: -1 });

export function loadSave(): Save {
  try {
    return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Save>) };
  } catch {
    return fresh();
  }
}

export function writeSave(s: Save): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}
