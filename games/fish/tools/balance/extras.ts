/** 농사·의뢰·미끼·살 것: 흉내 없이 표에서 바로 셈한다 */
import { CROPS, GARDEN_SLOTS } from "../../src/crops";
import { DECO_KINDS, GARDEN_DECO } from "../../src/decos";
import { BAIT_PACK, BAG_START, BAG_STEP, freshSave, goodsPrice, SEED_PACK } from "../../src/economy";
import { QUESTS, QUEST_DAILY, QUEST_REROLL_PRICE } from "../../src/quests";
import { BOATS, FURN_NAMES, RODS } from "../../src/shop";
import { BOAT_KINDS, RETIRED_BOATS } from "../../src/boats";
import { HOUR } from "../../src/types";
import { FLOOR2_PRICE, FURN, ROOM_STEPS } from "../../src/ships";
import { DETECTOR_PRICE, digChance, digExpect, DIGS, type DigZone } from "../../src/digs";
import { DIG_SPOTS, ZONE_N } from "../../src/digfield";
import { COSTS, THEMES, TICKET_PRICE } from "../../src/gacha";

/** 금속탐지 곳마다: 하나 기대값 (유물은 감정 상태마다 평균), 잡템 · 유물 · 해적주화 · 금괴 몫 (%) */
export function digRows() {
  return ([0, 1] as DigZone[]).map((z) => {
    const share = { junk: 0, relic: 0, coin: 0, gold: 0 };
    let ev = 0;
    DIGS.forEach((d, sp) => {
      const p = digChance(z, sp);
      share[d.kind] += p * 100;
      ev += p * digExpect(sp);
    });
    return { name: z ? "잔디" : "모래사장", ev, share };
  });
}
export const detectorPrice = DETECTOR_PRICE;

/** 금속탐지 하루치: 하루 묻히는 수, 하나 기대값 · 금괴(더미 포함) · 금괴더미 나올 확률 (곳마다 묻히는 수로 섞는다) */
export function digDayInfo() {
  const rows = digRows();
  const w = (z: DigZone) => ZONE_N[z] / DIG_SPOTS;
  const gold = (z: DigZone) => DIGS.reduce((s, d, sp) => s + (d.kind === "gold" ? digChance(z, sp) : 0), 0);
  const pile = (z: DigZone) => digChance(z, DIGS.findIndex((d) => d.name.ko === "금괴더미"));
  return {
    spots: DIG_SPOTS,
    zones: ZONE_N,
    ev: rows[0].ev * w(0) + rows[1].ev * w(1),
    gold: gold(0) * w(0) + gold(1) * w(1),
    pile: pile(0) * w(0) + pile(1) * w(1),
  };
}

/** 작물마다: 실제 분, 칸 하나 남는 돈, 텃밭 하나 시간당, 텃밭 값 뽑는 수확 횟수 */
export function farmRows() {
  const garden = DECO_KINDS[GARDEN_DECO].price;
  return CROPS.map((c, i) => {
    const seed = (goodsPrice(freshSave(), { kind: "seed", crop: i }) ?? c.seed * SEED_PACK) / SEED_PACK;
    const minutes = (c.hours * HOUR) / 60;
    const net = c.sale - seed;
    return { name: c.ko, minutes, net, perHour: (net * GARDEN_SLOTS * 60) / minutes, payback: garden / (net * GARDEN_SLOTS) };
  });
}
export const gardenPrice = () => DECO_KINDS[GARDEN_DECO].price;

/** 의뢰 등급마다 보너스 범위와 하루 횟수 */
export function questRows() {
  const names = { easy: "쉬운 수집", size: "크기 조건", rare: "희귀 수집" } as const;
  return (["easy", "size", "rare"] as const).map((tier) => {
    const b = QUESTS.filter((q) => q.tier === tier).map((q) => q.bonus);
    return { name: names[tier], min: Math.min(...b), max: Math.max(...b), daily: tier === "easy" ? null : QUEST_DAILY };
  });
}
export const rerollPrice = QUEST_REROLL_PRICE;

/** 미끼 하나 값 (낚을 때마다 하나 쓴다) */
export const baitEach = () => (goodsPrice(freshSave(), { kind: "bait" }) ?? 0) / BAIT_PACK;

/** 살 것: 낚싯대 단계·가방 늘리기·배·선실 넓히기·선실 가구 */
export function shopRows(): { name: string; price: number }[] {
  const out: { name: string; price: number }[] = [];
  const s = freshSave();
  for (let rod = 0; rod < RODS.length - 1; rod++) {
    s.rod = rod;
    const price = goodsPrice(s, { kind: "rod" });
    if (price !== null) out.push({ name: RODS[rod + 1].ko, price });
  }
  for (let k = 0; ; k++) {
    s.bagMax = BAG_START + BAG_STEP * k;
    const price = goodsPrice(s, { kind: "bag" });
    if (price === null) break;
    out.push({ name: `가방 ${s.bagMax + BAG_STEP}칸`, price });
  }
  BOAT_KINDS.forEach((_, i) => {
    if (RETIRED_BOATS.includes(i)) return;
    const price = goodsPrice(freshSave(), { kind: "boat", boat: i });
    if (price) out.push({ name: BOATS[i].ko, price });
  });
  out.push({ name: "뽑기권", price: TICKET_PRICE.tickets });
  THEMES.forEach(({ name, ticket }) => out.push({ name: `${name.ko} 뽑기 다 모으기 (뽑기권 ${COSTS.reduce((a, b) => a + b, 0)}장)`, price: TICKET_PRICE[ticket] * COSTS.reduce((a, b) => a + b, 0) }));
  // 선실 넓히기 (층마다 같은 단계 값) · 2층 짓기
  ROOM_STEPS.forEach((price, i) => out.push({ name: `선실 넓히기 ${i + 1}단계`, price }));
  out.push({ name: "선실 2층", price: FLOOR2_PRICE });
  out.push({ name: "선실 1·2층 다 넓히기 (합계)", price: 2 * ROOM_STEPS.reduce((a, b) => a + b, 0) + FLOOR2_PRICE });
  FURN.forEach((f, i) => out.push({ name: FURN_NAMES[i].ko, price: f.price }));
  out.push({ name: "금속탐지기", price: DETECTOR_PRICE });
  return out;
}
