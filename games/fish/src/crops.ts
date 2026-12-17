import { HOUR } from "./types";

/** hours: 물 준 뒤 다 자라기까지 게임 시간 (씨앗 값에 맞춰 당근 36 ~ 고구마 108) */
export const CROPS = [
  { ko: "당근", ja: "にんじん", seed: 30, sale: 90, hours: 36 },
  { ko: "무", ja: "だいこん", seed: 35, sale: 105, hours: 48 },
  { ko: "양파", ja: "たまねぎ", seed: 45, sale: 130, hours: 72 },
  { ko: "감자", ja: "じゃがいも", seed: 50, sale: 145, hours: 84 },
  { ko: "고구마", ja: "さつまいも", seed: 60, sale: 175, hours: 108 },
] as const;

export const CROP_HOLD = 99;
export const GARDEN_SLOTS = 4;
export type Planting = { crop: number; watered: number };

export function cropStage(plant: Planting, now: number): 0 | 1 | 2 | 3 {
  if (!plant.watered) return 0;
  const progress = (now - plant.watered) / (CROPS[plant.crop].hours * HOUR * 1000);
  return progress >= 1 ? 3 : progress >= 0.5 ? 2 : 1;
}
