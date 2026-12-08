/**
 * 소켓마다 메시지 양 제한 (서버 폭탄 막기): 초당 RATE 개, 한꺼번에 BURST 개까지.
 * 넘친 건 버리고, 10초 안에 KICK 개 넘게 버리면 그 연결을 끊는다.
 */
const RATE = 40;
const BURST = 80;
const KICK = 400;
const WINDOW = 10_000;
/** 메시지 하나 최대 크기 (글자) */
export const MAX_MSG = 16_384;

export type Bucket = { tokens: number; last: number; drops: number; since: number };

export const newBucket = (now: number): Bucket => ({ tokens: BURST, last: now, drops: 0, since: now });

/** 하나 쓰기: "ok" 받음 · "drop" 버림 · "kick" 끊을 때 */
export function spend(b: Bucket, now: number): "ok" | "drop" | "kick" {
  b.tokens = Math.min(BURST, b.tokens + ((now - b.last) / 1000) * RATE);
  b.last = now;
  if (b.tokens >= 1) {
    b.tokens -= 1;
    return "ok";
  }
  if (now - b.since > WINDOW) {
    b.since = now;
    b.drops = 0;
  }
  return ++b.drops > KICK ? "kick" : "drop";
}
