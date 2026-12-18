import type { Vec } from "./types";

/** 마을 심판(village.ts·villageboat.ts)이 같이 쓰는 거리 셈과 움직임 판정 */

export const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
/** 위치: 이보다 자주 오면 버린다 (초당 14번) */
export const ME_GAP = 1000 / 14;
/** 가게·배 곁인지 볼 때 보낸 위치가 조금 늦어도 봐준다 */
export const NEAR_SLACK = 40;

/**
 * 걷기·배 몰기 판정: 갈 수 있는 거리가 시간 따라 (빠르기 × 넉넉함) 쌓이고 (최대 MOVE_BANK초 치), 움직인 만큼 준다.
 * 통신이 잠깐 막혔다가 위치가 몰려 와도 막힌 동안 쌓인 거리로 받아 준다 (받은 때 간격으로만 재면 뒤로 되돌린다)
 */
const SPEED_SLACK = 1.6;
const MOVE_BANK = 1.5;
export type Gait = { at: number; room: number };
export const gait = (now: number, speed: number): Gait => ({ at: now, room: speed * SPEED_SLACK * MOVE_BANK });
/** d 만큼 움직여도 되는지 (되면 그만큼 쓴다). 말이 안 되는 자리는 d = Infinity */
export function stride(g: Gait, d: number, speed: number, now: number): boolean {
  const per = speed * SPEED_SLACK;
  const room = Math.min(per * MOVE_BANK, g.room + (per * Math.max(0, now - g.at)) / 1000);
  g.at = now;
  g.room = d <= room ? room - d : room;
  return d <= room;
}
