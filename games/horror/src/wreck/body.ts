import { cage, gates, lid } from "./lift";
import type { Box } from "./map";
import type { Sim } from "./sim";

/** 닫힌 승강기 문: 셈 한 번에 한 번만 만든다 */
let gate: Box[] = [];
export const shutGates = (s: Sim): void => {
  gate = gates(s);
};
export type Body = { x: number; y: number; vx: number; vy: number; ground: boolean };
/** 네모 하나 옮기기: 벽·천장·바닥과, 위에서만 막는 판. 부딪힌 빠르기를 돌려준다 */
export function move(s: Sim, b: Body, hw: number, h: number, dt: number, ledges: boolean): { side: number; fall: number } {
  const hit = { side: 0, fall: 0 },
    solids = s.ship.solids;
  b.x += b.vx * dt;
  for (const list of [solids, gate])
    for (const q of list) {
      if (b.y - 3 <= q.y || b.y - h >= q.y + q.h || b.x + hw <= q.x || b.x - hw >= q.x + q.w) continue;
      const left = b.x < q.x + q.w / 2;
      b.x = left ? q.x - hw : q.x + q.w + hw;
      if (left ? b.vx > 0 : b.vx < 0) {
        hit.side = b.vx;
        b.vx = 0;
      }
    }
  const was = b.y;
  b.y += b.vy * dt;
  b.ground = false;
  const land = (y: number) => {
    b.y = y;
    hit.fall = Math.max(hit.fall, b.vy);
    b.vy = Math.min(0, b.vy);
    b.ground = true;
  };
  for (const q of solids) {
    if (b.x + hw <= q.x || b.x - hw >= q.x + q.w) continue;
    if (b.vy >= 0 && was <= q.y + 4 && b.y >= q.y) land(q.y);
    else if (b.vy < 0 && was - h >= q.y + q.h - 4 && b.y - h < q.y + q.h) {
      b.y = q.y + q.h + h;
      b.vy = 0;
    }
  }
  if (b.vy >= 0)
    for (const list of [ledges ? s.ship.ledges : [], [cage(s.lift), lid(s.lift)]])
      for (const q of list) if (b.x + hw * 0.6 > q.x && b.x - hw * 0.6 < q.x + q.w && was <= q.y + 5 && b.y >= q.y) land(q.y);
  return hit;
}
