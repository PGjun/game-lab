import { RARITY, type Rarity } from "./fishes";
import type { Catch } from "./types";

/**
 * 금속탐지기로 파낸 것 · 먼바다 나무 상자에서 나온 것 (가방 Catch.dig, 번호 = 이 표 순서: 저장이 번호를 쓰니 새 것은 맨 뒤에만).
 * 잡템 · 해적주화 · 금괴는 값이 정해져 있고, 유물은 "흙 묻은 ○○"으로 나와 유물가게에서 감정해야 상태(Catch.cond)와 값이 정해진다.
 * 무엇이 나올지 · 감정 결과는 서버가 그때 굴린다 (villagedig.ts). 화면(DOM) 없이 돈다: 서버도 쓴다.
 * 그림은 digart.ts, 묻힌 자리 · 곳은 digfield.ts.
 */

/** junk 잡템 · relic 유물 (감정) · coin 해적주화 · gold 금괴 */
export type DigKind = "junk" | "relic" | "coin" | "gold";
/** 이름, 종류, 값 (유물은 감정 전 기본값, 상태 배율을 곱한다), 등급 (표 색), 늘 빛나는지, 빛남일 때 값 (가장 드문 유물은 배율 대신 이 값) */
export type DigItem = { name: { ko: string; ja: string }; kind: DigKind; price: number; rarity: Rarity; shine?: true; shinePrice?: number };

export const DIGS: readonly DigItem[] = [
  { name: { ko: "녹슨 깡통", ja: "さびた缶" }, kind: "junk", price: 30, rarity: 0 },
  { name: { ko: "병뚜껑", ja: "王冠" }, kind: "junk", price: 10, rarity: 0 },
  { name: { ko: "낚싯바늘 뭉치", ja: "からまった釣り針" }, kind: "junk", price: 40, rarity: 0 },
  { name: { ko: "굽은 못", ja: "曲がったくぎ" }, kind: "junk", price: 20, rarity: 0 },
  { name: { ko: "단추", ja: "ボタン" }, kind: "junk", price: 30, rarity: 0 },
  { name: { ko: "녹슨 숟가락", ja: "さびたスプーン" }, kind: "junk", price: 50, rarity: 0 },
  { name: { ko: "옛 나침반", ja: "古いコンパス" }, kind: "relic", price: 150, rarity: 1 },
  { name: { ko: "선원 회중시계", ja: "船乗りの懐中時計" }, kind: "relic", price: 600, rarity: 2 },
  { name: { ko: "뱃종", ja: "船の鐘" }, kind: "relic", price: 1500, rarity: 3 },
  { name: { ko: "청자 항아리", ja: "青磁のつぼ" }, kind: "relic", price: 3000, rarity: 3, shinePrice: 100000 },
  { name: { ko: "놋그릇", ja: "真ちゅうの器" }, kind: "relic", price: 100, rarity: 1 },
  { name: { ko: "옛 등잔", ja: "古いあかり皿" }, kind: "relic", price: 400, rarity: 2 },
  { name: { ko: "은비녀", ja: "銀のかんざし" }, kind: "relic", price: 1200, rarity: 3 },
  { name: { ko: "백자 술병", ja: "白磁のとっくり" }, kind: "relic", price: 3000, rarity: 3, shinePrice: 100000 },
  { name: { ko: "해적주화", ja: "海賊の金貨" }, kind: "coin", price: 2000, rarity: 2 },
  { name: { ko: "금괴", ja: "金の延べ棒" }, kind: "gold", price: 20000, rarity: 3, shine: true },
  { name: { ko: "금괴더미", ja: "金の延べ棒の山" }, kind: "gold", price: 60000, rarity: 4, shine: true },
  // 먼바다 나무 상자에서만 나오는 것 (crates.ts)
  { name: { ko: "밧줄 뭉치", ja: "ロープの束" }, kind: "junk", price: 20, rarity: 0 },
  { name: { ko: "낡은 장화", ja: "古い長靴" }, kind: "junk", price: 30, rarity: 0 },
  { name: { ko: "깨진 랜턴", ja: "割れたランタン" }, kind: "junk", price: 50, rarity: 0 },
  { name: { ko: "돛천 조각", ja: "帆布の切れはし" }, kind: "junk", price: 40, rarity: 0 },
  { name: { ko: "녹슨 열쇠", ja: "さびた鍵" }, kind: "junk", price: 60, rarity: 0 },
  { name: { ko: "낡은 동전", ja: "古い銅貨" }, kind: "coin", price: 500, rarity: 1 },
  { name: { ko: "낡은 은화", ja: "古い銀貨" }, kind: "coin", price: 1000, rarity: 1 },
];

/** 파는 곳: 0 모래사장 · 1 잔디 (눈 덮인 땅도) */
export type DigZone = 0 | 1;

/** 곳마다 나오는 몫 (번호, 몫. 합이 100이 아니어도 된다). 비싼 것일수록 적게 */
export const DIG_ODDS: readonly (readonly [number, number][])[] = [
  [[0, 20], [1, 15], [2, 15], [6, 19], [7, 8], [8, 2.5], [9, 1], [14, 5.5], [15, 1.16], [16, 0.28]],
  [[3, 20], [4, 15], [5, 15], [10, 20], [11, 8], [12, 2.5], [13, 1], [14, 3.5], [15, 1.16], [16, 0.28]],
];

const oddsSum = (z: DigZone) => DIG_ODDS[z].reduce((s, [, w]) => s + w, 0);

/** 그 곳에서 나올 것 하나 (r: 0~1 난수) */
export function pickDig(z: DigZone, r: number): number {
  let left = r * oddsSum(z);
  for (const [sp, w] of DIG_ODDS[z]) if ((left -= w) < 0) return sp;
  return DIG_ODDS[z][0][0];
}

/** 그 곳에서 sp 가 나올 확률 (0~1, 도움말 표 · 밸런스 표) */
export const digChance = (z: DigZone, sp: number) => (DIG_ODDS[z].find(([k]) => k === sp)?.[1] ?? 0) / oddsSum(z);

/** 유물 상태 (감정 때 정해진다, Catch.cond 번호): 이름, 몫, 값 배율, 점 색 */
export const CONDITIONS = [
  { name: { ko: "낡음", ja: "古びた" }, w: 45, mul: 0.5, color: RARITY[0].color },
  { name: { ko: "보통", ja: "ふつう" }, w: 35, mul: 1, color: RARITY[1].color },
  { name: { ko: "깨끗", ja: "きれい" }, w: 17, mul: 2, color: RARITY[2].color },
  { name: { ko: "빛남", ja: "ピカピカ" }, w: 3, mul: 20, color: RARITY[4].color },
] as const;
export const SHINY = CONDITIONS.length - 1;
const condSum = CONDITIONS.reduce((s, c) => s + c.w, 0);

/** 감정 결과 하나 (r: 0~1 난수) */
export function pickCondition(r: number): number {
  let left = r * condSum;
  for (let i = 0; i < CONDITIONS.length; i++) if ((left -= CONDITIONS[i].w) < 0) return i;
  return 0;
}
export const condChance = (i: number) => CONDITIONS[i].w / condSum;

/** 탐지기 값 (유물가게) */
export const DETECTOR_PRICE = 3000;

type DigLike = Pick<Catch, "sp" | "cond">;
export const isRelic = (c: Pick<Catch, "sp">) => DIGS[c.sp]?.kind === "relic";
/** 감정 전 유물 (못 판다) */
export const isDirty = (c: DigLike) => isRelic(c) && c.cond === undefined;
/** 빛나는 것: 금괴 · 빛남 유물 */
export const digShines = (c: DigLike) => !!DIGS[c.sp]?.shine || c.cond === SHINY;
/** 파는 값 (감정 전 유물은 0: 못 판다) */
export function digPrice(c: DigLike): number {
  const it = DIGS[c.sp];
  if (!it) return 0;
  if (it.kind !== "relic") return it.price;
  if (c.cond === undefined) return 0;
  return c.cond === SHINY && it.shinePrice ? it.shinePrice : Math.round(it.price * CONDITIONS[c.cond].mul);
}
/** 파냈을 때 기대 값 (유물은 감정 상태마다 평균, 밸런스 표) */
export const digExpect = (sp: number) =>
  DIGS[sp].kind === "relic" ? CONDITIONS.reduce((s, _, i) => s + condChance(i) * digPrice({ sp, cond: i }), 0) : DIGS[sp].price;
/** 꺼낼 때 기대 크기: 0 잡템 · 1 유물·해적주화 · 2 금괴 */
export const digRank = (sp: number): 0 | 1 | 2 => {
  const k = DIGS[sp]?.kind;
  return k === "gold" ? 2 : k === "junk" || !k ? 0 : 1;
};
