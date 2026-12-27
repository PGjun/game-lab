import type { Ev, Input, Player, Sim } from "./sim";

/**
 * 같이 하기. 파티장 기기가 판(stepSim)을 돌려 모두에게 알리고 (lead.ts), 친구 기기는 제 걸음만 먼저 셈하고 나머지는 받아서 잇는다 (mate.ts).
 * 서버는 전해 주기만 한다. 혼자면 파티장 쪽 그대로이고 아무것도 보내지 않는다.
 */
export type Link = {
  readonly s: Sim;
  readonly me: Player;
  /** 한 장면 나아간다. read 는 그동안 눌린 것 (한 번만 부른다) */
  frame(dt: number, read: () => Input): void;
  receive(data: unknown, from: number): void;
  /** 화면이 가려졌다: 걷던 것을 멈춘다 */ rest(): void;
  /** 나간 사람 (자리 번호) */ left(seat: number): void;
  /** 파티장 소식이 끊겨 멈춰 있나 */ readonly stalled: boolean;
};
export type Hear = (e: Ev) => void;
export const TICK = 1 / 60;
/** 한 번 누른 것은 한 번만 */
export const calm = (q: Input): Input => ({ mx: q.mx, my: q.my, jump: false, act: false, toss: false });

/** 친구 → 파티장: 내 n 번째 셈부터는 이렇게 한다. 바뀔 때만 보낸다 */
export type Order = { n: number; q: Input };
export type OrderMsg = { k: "i"; r: number; n: number; m: [number, number]; f: number };
export const orderMsg = (r: number, n: number, q: Input): OrderMsg => ({
  k: "i",
  r,
  n,
  m: [q.mx, q.my],
  f: (q.jump ? 1 : 0) + (q.act ? 2 : 0) + (q.toss ? 4 : 0) + (q.ride ? (q.ride < 0 ? 8 : 16) : 0),
});
export function readOrder(d: unknown, r: number): Order | null {
  const m = d as OrderMsg;
  if (m?.k !== "i" || m.r !== r || !Number.isInteger(m.n) || m.n < 0 || !Array.isArray(m.m) || !Number.isInteger(m.f)) return null;
  const one = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
  return {
    n: m.n,
    q: { mx: one(m.m[0]), my: one(m.m[1]), jump: !!(m.f & 1), act: !!(m.f & 2), toss: !!(m.f & 4), ride: m.f & 8 ? -1 : m.f & 16 ? 1 : 0 },
  };
}
