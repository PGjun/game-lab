import type { Wire } from "../meet";
import { calm, type Hear, type Link, type Order, readOrder, TICK } from "./link";
import { type Input, newSim, type Player, quit, REST, stepSim } from "./sim";
import { createPacker } from "./wire";

/** 모습을 알리는 간격 (초) */
const SEND = 1 / 12;
/** 친구가 노래 멈춘 것을 늦게 듣는 만큼 */
const LAG = 0.25;
/** 줄이 이만큼 밀리면 두 번씩 셈해 따라잡고, 이만큼 넘게 어긋나면 그냥 맞춘다 (셈 수) */
const BEHIND = 3,
  LOST = 120,
  LINE_MAX = 60;

/** 파티장 기기: 판을 돌리고 모습을 알린다 */
export function createLead(wire: Wire, round: number, seats: readonly number[], seed: number, hear: Hear): Link {
  const s = newSim(seed, seats.length),
    me = s.players[seats.indexOf(wire.seat)],
    packer = seats.length > 1 ? createPacker(s, round) : null,
    /** 친구마다: 지금까지 셈한 그 사람의 번호 · 하던 것 · 기다리는 것 */
    lines = seats.map(() => ({ n: 0, cur: REST, queue: [] as Order[] }));
  for (const p of s.players) if (p !== me) p.lag = LAG;
  let owed = 0,
    since = 0,
    told = false,
    mine: Input = REST;

  /** 친구 한 사람의 셈 한 번: 때가 된 것을 꺼낸다. 늦게 온 것은 지금 하고 번호를 되돌린다 */
  function next(l: (typeof lines)[number]): Input {
    const o = l.queue[0];
    l.n++;
    if (o && o.n > l.n + LOST) l.n = o.n;
    if (!o || o.n > l.n) return l.cur;
    l.queue.shift();
    l.n = o.n;
    l.cur = calm(o.q);
    return o.q;
  }
  const feed = (p: Player): readonly Input[] => {
    if (p === me) return [mine];
    const l = lines[p.id],
      late = l.queue.length > 0 && l.queue[0].n > l.n + 1 + BEHIND,
      q = next(l);
    return late ? [q, next(l)] : [q];
  };

  return {
    s,
    me,
    stalled: false,
    frame(dt, read) {
      owed += dt;
      if (owed >= TICK) {
        mine = read();
        while (owed >= TICK && !s.over) {
          owed -= TICK;
          stepSim(s, TICK, feed);
          mine = calm(mine);
        }
      }
      for (const e of s.ev) {
        hear(e);
        packer?.note(e);
      }
      s.ev.length = 0;
      since += dt;
      if (packer && !told && (since >= SEND || s.over)) {
        since = Math.min(SEND, since - SEND);
        told = !!s.over;
        wire.send(packer.pack((p) => lines[p.id].n));
      }
    },
    receive(data, from) {
      const l = lines[seats.indexOf(from)],
        o = readOrder(data, round);
      if (!l || !o || from === wire.seat) return;
      if (l.queue.length >= LINE_MAX) l.queue.shift();
      l.queue.push(o);
    },
    rest() {
      mine = REST;
    },
    left(seat) {
      const p = s.players[seats.indexOf(seat)];
      if (p) quit(s, p);
    },
  };
}
