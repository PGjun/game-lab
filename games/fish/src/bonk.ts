import { BONK_HIT, BONK_TIME, HIT_TIME } from "./bonkart";
import type { Char } from "./chardraw";
import type { Vec } from "./types";

/**
 * 친구 뿅망치로 때리기 (장난: 점수·돈·위치에 아무 영향이 없고, 맞은 사람의 걷기·낚시도 끊지 않는다).
 * 감정 표현처럼 마을 심판 없이 방 사람에게 바로 알리고 (NetMsg 의 bonk), 저마다 자기 화면에 보이는 두 사람으로 그린다.
 * 그림은 bonkart.ts.
 */

/** 버튼이 뜨는 거리 */
export const BONK_NEAR = 48;
/** 다음 때리기까지 (ms). 받는 쪽은 통신이 몰려 올 수 있어 조금 짧게 본다 */
const GAP = 800;
const HEAR_GAP = 600;
/** 받은 때리기: 내 화면의 두 사람이 이만큼 안이어야 (남의 걸음은 늦게 따라와서 넉넉히) */
const HEAR_NEAR = BONK_NEAR + 100;

/** 치솟거나 내려오는 짧은 소리 (townSound.ts 의 sweep). at 이 있으면 남의 소리: 멀수록 작게 */
export type Sweep = (from: number, to: number, delay: number, len: number, vol: number, type: OscillatorType, at?: Vec) => void;

/** 뿅: 통 하고 짧게 치솟았다 살짝 내려온다 */
export function squeak(sweep: Sweep, at?: Vec): void {
  sweep(190, 110, 0, 0.06, 0.12, "sine", at);
  sweep(480, 1500, 0.01, 0.1, 0.09, "triangle", at);
  sweep(1500, 1050, 0.11, 0.09, 0.05, "sine", at);
}

/** hit: 맞는 순간 (때린 사람, 맞은 사람, 맞은 자리) */
export function createBonks(hit: (from: number, to: number, at: Vec) => void) {
  /** 때리는 사람마다 맞을 사람과 지난 초 · 맞은 사람마다 지난 초 · 때린 사람마다 마지막 때 */
  const swings = new Map<number, { to: number; e: number }>();
  const hits = new Map<number, number>();
  const last = new Map<number, number>();
  /** 지난 프레임에 보인 사람들 */
  let people: readonly Char[] = [];
  const posOf = (seat: number) => people.find((c) => c.seat === seat)?.pos ?? null;

  const start = (from: number, to: number, gap: number): boolean => {
    const now = performance.now();
    if (now - (last.get(from) ?? -Infinity) < gap) return false;
    last.set(from, now);
    swings.set(from, { to, e: 0 });
    return true;
  };

  return {
    /** 곁의 가장 가까운 사람 (없으면 -1) */
    near(me: number): number {
      const at = posOf(me);
      let best = -1;
      let bd = BONK_NEAR;
      if (at) for (const c of people) {
        const d = Math.hypot(c.pos.x - at.x, c.pos.y - at.y);
        if (c.seat !== me && d < bd) {
          bd = d;
          best = c.seat;
        }
      }
      return best;
    },
    /** 내가 때린다 (너무 잦으면 false) */
    swing: (me: number, to: number) => start(me, to, GAP),
    /** 남이 때렸다고 왔다: 내 화면에 둘 다 보이고 곁에 있을 때만 */
    hear(from: number, to: unknown) {
      if (typeof to !== "number" || to === from) return;
      const a = posOf(from);
      const b = posOf(to);
      if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < HEAR_NEAR) start(from, to, HEAR_GAP);
    },
    /** 한 프레임: 보이는 사람들에게 때리는 · 맞은 모습을 얹는다 (안 보이게 된 사람 것은 지운다) */
    update(dt: number, chars: readonly Char[]) {
      people = chars;
      for (const [seat, age] of hits) {
        if (age + dt >= HIT_TIME || !posOf(seat)) hits.delete(seat);
        else hits.set(seat, age + dt);
      }
      for (const [seat, s] of swings) {
        const to = posOf(s.to);
        const before = s.e;
        s.e += dt;
        if (!to || !posOf(seat)) {
          swings.delete(seat);
          continue;
        }
        if (before < BONK_HIT && s.e >= BONK_HIT) {
          hits.set(s.to, 0);
          hit(seat, s.to, to);
        }
        if (s.e >= BONK_TIME) swings.delete(seat);
      }
      for (const c of chars) {
        const s = swings.get(c.seat);
        const to = s && posOf(s.to);
        if (s && to) {
          const d = Math.hypot(to.x - c.pos.x, to.y - c.pos.y) || 1;
          c.bonk = { e: s.e, dir: { x: (to.x - c.pos.x) / d, y: (to.y - c.pos.y) / d } };
        }
        c.hit = hits.get(c.seat);
      }
    },
  };
}
