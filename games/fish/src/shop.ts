import type { Lang } from "@party/ui";
import { priceOf } from "./fishes";
import { BAG_START, type Save } from "./save";

type Name = Record<Lang, string>;

/** 낚싯대 단계 이름 (0 = 처음 것) · 다음 단계 값 */
export const RODS: Name[] = [
  { ko: "대나무 낚싯대", ja: "竹のつりざお" },
  { ko: "튼튼한 낚싯대", ja: "じょうぶなつりざお" },
  { ko: "은빛 낚싯대", ja: "銀のつりざお" },
  { ko: "금빛 낚싯대", ja: "金のつりざお" },
];
const ROD_PRICE = [400, 1500, 5000];
/** 낚싯대 단계마다 물가에서 더 멀리 */
export const ROD_RANGE = 25;

export const BAG_STEP = 10;
const BAG_PRICE = [300, 900, 2500];

export const BAIT_PACK = 5;
const BAIT_PRICE = 100;

/** 모자 (상대 화면에도 보인다) */
export const HATS: { name: Name; price: number }[] = [
  { name: { ko: "밀짚모자", ja: "むぎわらぼうし" }, price: 200 },
  { name: { ko: "리본", ja: "リボン" }, price: 350 },
  { name: { ko: "꽃관", ja: "花かんむり" }, price: 600 },
  { name: { ko: "어부 모자", ja: "りょうしのぼうし" }, price: 900 },
  { name: { ko: "왕관", ja: "おうかん" }, price: 3000 },
];

export type Goods = { kind: "rod" } | { kind: "bag" } | { kind: "bait" } | { kind: "hat"; hat: number };

/** 값 (null = 더 살 수 없음, 모자는 이미 있으면 0) */
export function goodsPrice(s: Save, g: Goods): number | null {
  if (g.kind === "rod") return ROD_PRICE[s.rod] ?? null;
  if (g.kind === "bag") return BAG_PRICE[(s.bagMax - BAG_START) / BAG_STEP] ?? null;
  if (g.kind === "bait") return BAIT_PRICE;
  return s.hats.includes(g.hat) ? 0 : HATS[g.hat].price;
}

/** 사기. 산 모자는 바로 쓴다 */
export function buy(s: Save, g: Goods): boolean {
  const price = goodsPrice(s, g);
  if (price === null || price === 0 || s.coins < price) return false;
  s.coins -= price;
  if (g.kind === "rod") s.rod++;
  else if (g.kind === "bag") s.bagMax += BAG_STEP;
  else if (g.kind === "bait") s.bait += BAIT_PACK;
  else {
    s.hats.push(g.hat);
    s.hat = g.hat;
  }
  return true;
}

/** 가방에서 고른 것들 팔기 → 번 돈 */
export function sell(s: Save, picks: number[]): number {
  const set = new Set(picks);
  let gain = 0;
  s.bag = s.bag.filter((c, i) => {
    if (!set.has(i)) return true;
    gain += priceOf(c.sp, c.size);
    return false;
  });
  s.coins += gain;
  return gain;
}
