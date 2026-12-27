import type { Save } from "./economy";

/**
 * 침몰(귀신의 집)에서 살아 나온 몫을 냥으로 받기 (서버도 쓴다).
 * 판은 파티장 기기가 돌려서 서버는 정말 그만큼 벌었는지 모른다. 그래서 받을 수 있는 돈이 시간에 따라 차오르게 하고 그 안에서만 준다:
 * 꾸며 보내도 1분에 WRECK_RATE 보다 빨리는 못 받는다 (아주 잘하는 사람이 1분에 700쯤).
 */
/** 1분에 차오르는 돈 · 가득 찬 만큼 */
export const WRECK_RATE = 1000;
export const WRECK_HOLD = 40_000;
const MS = 60_000 / WRECK_RATE;

/** 받은 돈을 돌려준다 (0 이면 저장이 그대로다). max: 가질 수 있는 돈의 끝 */
export function payWreck(s: Pick<Save, "coins" | "wreckFrom">, want: unknown, now: number, max: number): number {
  if (typeof want !== "number" || !Number.isInteger(want) || want <= 0) return 0;
  // wreckFrom 부터 지난 시간만큼 차 있다
  const from = Math.max(s.wreckFrom, now - WRECK_HOLD * MS),
    got = Math.min(want, Math.floor((now - from) / MS), max - s.coins);
  if (got <= 0) return 0;
  s.wreckFrom = from + got * MS;
  s.coins += got;
  return got;
}
