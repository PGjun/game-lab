/**
 * 줍기·곤충 흉내: 혼자서 가장 빨리 닿는 것부터 쫓아가 줍는다 (장애물 없이 곧게 걷는다고 셈해서 최대치).
 * 귀한 곤충은 놀라는 거리 안에서 살금살금 (life.ts 값). 가방 팔러 가는 시간은 뺀다.
 */
import { bugsAt } from "../../src/ambient";
import { bugPrice, BUGS } from "../../src/bugs";
import { findPrice, findsAt } from "../../src/finds";
import { ALERT_R, SNEAK } from "../../src/life";
import { NET_R, PICK_R, WALK_SPEED, type Vec } from "../../src/types";
import { SPAWN } from "../../src/world";

/** 줍거나 잡는 데 드는 시간 (초, 어림) · 다시 둘러보는 간격 */
const TAKE = 0.6;
const IDLE = 1;

type Target = Vec & { key: string; sp: number; size: number; left: number };

function chase(t0: number, dur: number, list: (t: number) => Target[], reach: number, cost: (o: Target, d: number) => number, price: (o: Target) => number) {
  let t = t0;
  let p: Vec = { ...SPAWN[0] };
  const got = new Set<string>();
  const run = { n: 0, coins: 0 };
  while (t < t0 + dur) {
    let best: Target | null = null;
    let bt = Infinity;
    for (const o of list(t)) {
      if (got.has(o.key)) continue;
      const tt = cost(o, Math.max(0, Math.hypot(o.x - p.x, o.y - p.y) - reach));
      if (tt < o.left - 0.3 && tt < bt) {
        bt = tt;
        best = o;
      }
    }
    if (!best) {
      t += IDLE;
      continue;
    }
    t += bt + TAKE;
    p = { x: best.x, y: best.y };
    got.add(best.key);
    run.n++;
    run.coins += price(best);
  }
  return { n: (run.n * 3600) / dur, coins: (run.coins * 3600) / dur };
}

/** 시간당 줍기 */
export const findRun = (seed: number, t0: number, dur: number) =>
  chase(t0, dur, (t) => findsAt(seed, t), PICK_R, (_, d) => d / WALK_SPEED, (o) => findPrice(o.sp, o.size));

/** 시간당 곤충 (놀라는 거리 안은 SNEAK 보다 조금 느리게) */
export const bugRun = (seed: number, t0: number, dur: number) =>
  chase(
    t0,
    dur,
    (t) => bugsAt(seed, t).map((b) => ({ ...b, left: b.life })),
    NET_R,
    (o, d) => {
      const r = ALERT_R[BUGS[o.sp].rarity];
      const slow = Math.min(d, r);
      return (d - slow) / WALK_SPEED + slow / (SNEAK * 0.95);
    },
    (o) => bugPrice(o.sp, o.size),
  );
