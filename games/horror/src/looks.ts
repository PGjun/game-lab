import { STYLE_COUNT } from "@party/fish/economy";
import type { Look } from "@party/fish/mylook";
import { HATS, OUTFITS } from "@party/fish/shop";
import { COLOR_COUNT } from "@party/fish/types";

/** 같이 하는 사람들의 차림 (판에 들어온 순서). 저마다 마을에서 입던 그대로 */
const kid = (color: number, hat: number, outfit: number, hair: number): Look => ({ color, hat, outfit, hair, eye: 0, blush: 0, shape: 0 });
/** 고르는 창 그림에 서 있는 아이들 */
export const SAMPLE: readonly Look[] = [kid(0, -1, -1, 0), kid(1, 3, 3, 1), kid(2, 19, 13, 2), kid(3, -1, 7, 3)];

let cast: readonly Look[] = SAMPLE;
export function setCast(list: readonly Look[]): void { cast = list.length ? list : SAMPLE; }
export const kidOf = (i: number): Look => cast[Math.max(0, i) % cast.length];
export const lookKey = (l: Look): string => [l.color, l.hat, l.hair, l.eye, l.blush, l.shape, l.outfit].join("_");

/** 받은 차림 확인: 모르는 번호는 기본으로 (모습일 뿐이라 가졌는지는 안 따진다) */
export function cleanLook(raw: unknown): Look {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Look, unknown>>;
  const int = (k: keyof Look, low: number, count: number) => { const v = o[k]; return Number.isInteger(v) && (v as number) >= low && (v as number) < count ? (v as number) : low; };
  return {
    color: int("color", 0, COLOR_COUNT), hat: int("hat", -1, HATS.length), outfit: int("outfit", -1, OUTFITS.length),
    hair: int("hair", 0, STYLE_COUNT.hair), eye: int("eye", 0, STYLE_COUNT.eye), blush: int("blush", 0, STYLE_COUNT.blush), shape: int("shape", 0, STYLE_COUNT.shape),
  };
}
