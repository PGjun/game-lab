import { setPlank } from "./deeds";
import type { Item } from "./goods";
import { type Listener, MOODS } from "./listener";
import { type Ev, EVENTS, type Player, type Sim } from "./sim";
import { MODES, type Thing } from "./things";

/**
 * 판의 모습을 짧은 말로 바꾸고, 받은 말을 내 판에 옮긴다. 배와 물건의 처음은 씨앗이 같아 모두 똑같으니 바뀐 것만 보낸다.
 * 자리(x·y·기울기)는 link.ts 가 부드럽게 잇고, 나머지는 받는 즉시 옮긴다.
 */
export type Snap = {
  k: "w";
  r: number;
  /** 파티장 판의 시각 */ t: number;
  s: number[];
  l: number[];
  w: number[];
  d: number;
  f: number[];
  p: number[][];
  /** 바뀐 물건 · 바뀐 것들 · 열린 숨을 곳 · 걸친 널빤지 */ i: number[][];
  h: number[][];
  n: number[][];
  b: number;
  e: number[][];
  o?: [Sim["over"], number[]];
};
const r0 = Math.round,
  r1 = (v: number) => Math.round(v * 10) / 10,
  r2 = (v: number) => Math.round(v * 100) / 100,
  bits = (...q: boolean[]) => q.reduce((a, v, i) => a + (v ? 1 << i : 0), 0),
  has = (v: number, i: number) => (v & (1 << i)) !== 0;

const packPlayer = (s: Sim, p: Player, ack: number): number[] => [
  r1(p.x),
  r1(p.y),
  r1(p.step),
  bits(p.ground, p.swim, p.under, p.doll, p.out, p.left, p.nookLoud, p.face > 0),
  r0(p.vx),
  r0(p.vy),
  p.stair,
  p.hold ? s.items.indexOf(p.hold) : -1,
  p.mate,
  p.by,
  p.nook,
  r1(Math.min(9, p.still)),
  r0(p.stepT),
  r2(p.down),
  r1(p.dark),
  r1(p.breath),
  r1(Math.min(9, p.handT)),
  r2(p.taken),
  r2(p.peep),
  r1(p.stride),
  r2(p.input.mx),
  r2(p.sew),
  p.flames,
  ack,
];
const packItem = (i: Item, n: number): number[] => [
  n,
  r0(i.x),
  r0(i.y),
  r2(i.tilt),
  bits(i.ground, i.loose, i.gone, i.loaded),
  i.hp,
  i.held.reduce((a, q) => a | (1 << q), 0),
  i.thief,
];
const packThing = (s: Sim, h: Thing, n: number): number[] => [
  n,
  r1(h.x),
  r1(h.y),
  r2(h.step),
  bits(h.watched, h.inside, h.face > 0),
  MODES.indexOf(h.mode),
  r1(h.stun),
  h.stair,
  r1(h.moving),
  h.item ? s.items.indexOf(h.item) : -1,
  r1(Math.min(9, h.stand)),
  r2(h.peek),
  r1(h.boo),
  h.mode === "flee" ? r1(Math.min(1, h.t)) : 0,
  h.nook,
];
/** 소리로만 쓰는 noise·hum 은 화면도 소리도 안 쓴다 */
const quiet = new Set<Ev["e"]>(["noise", "hum"]);
const EV_MAX = 40;

/** 파티장: 마지막에 보낸 뒤 바뀐 것만 담는다 */
export function createPacker(s: Sim, round: number) {
  const items = s.items.map((i, n) => packItem(i, n).join()),
    things = s.things.map((h, n) => packThing(s, h, n).join()),
    fresh = (was: string[], rows: number[][]) =>
      rows.filter((q, n) => {
        const k = q.join();
        if (k === was[n]) return false;
        was[n] = k;
        return true;
      });
  let events: number[][] = [];
  const ref = (i: Item | undefined): number => {
    if (!i) return -1;
    const n = s.items.indexOf(i);
    return n >= 0 ? n : -2 - s.things.findIndex((h) => h.fake === i);
  };
  return {
    note(e: Ev): void {
      if (!quiet.has(e.e) && events.length < EV_MAX) events.push([EVENTS.indexOf(e.e), r0(e.x), r0(e.y), r2(e.k), ref(e.item), e.who ?? -1]);
    },
    pack(ack: (p: Player) => number): Snap {
      const l = s.lift,
        f = s.foe,
        out: Snap = {
          k: "w",
          r: round,
          t: r2(s.t),
          s: [Math.round(s.sea.tilt * 1e4) / 1e4, r2(s.sea.push), r2(s.sea.next), s.sea.warned ? 1 : 0, r1(s.sea.wave)],
          l: [r1(l.y), l.to, r1(l.wait), l.moving ? 1 : 0, ...l.calls],
          w: [r1(s.power.omen), r1(s.power.left)],
          d: r1(s.depart),
          f: [
            r1(f.x),
            r1(f.y),
            r2(f.step),
            f.face,
            MOODS.indexOf(f.mode),
            r2(Math.min(99, f.t)),
            r1(f.stun),
            r2(f.head),
            f.stair,
            r1(f.moving),
            f.inside ? 1 : 0,
          ],
          p: s.players.map((p) => packPlayer(s, p, ack(p))),
          i: fresh(items, s.items.map(packItem)),
          h: fresh(
            things,
            s.things.map((h, n) => packThing(s, h, n)),
          ),
          n: s.nooks.filter((n) => n.open > 0).map((n) => [n.id, r1(n.open)]),
          b: s.ship.holes.reduce((a, h, i) => a + (h.laid > 0 ? 1 << i : 0), 0),
          e: events,
        };
      if (s.over) out.o = [s.over, s.aboard];
      events = [];
      return out;
    },
  };
}

const nums = (v: unknown, least: number): v is number[] => Array.isArray(v) && v.length >= least && v.every((q) => typeof q === "number" && Number.isFinite(q));
const rows = (v: unknown, least: number, max: number): v is number[][] => Array.isArray(v) && v.length <= max && v.every((q) => nums(q, least));
/** 받은 것이 이 판의 말인가 (파티장 기기가 고장 나도 내 화면이 죽지 않게) */
export function isSnap(d: unknown, round: number, s: Sim): d is Snap {
  const m = d as Snap,
    n = s.players.length;
  return (
    m?.k === "w" &&
    m.r === round &&
    nums([m.t, m.d, m.b], 3) &&
    nums(m.s, 5) &&
    nums(m.l, 4) &&
    nums(m.w, 2) &&
    nums(m.f, 11) &&
    rows(m.p, 24, n) &&
    m.p.length === n &&
    rows(m.i, 8, s.items.length) &&
    rows(m.h, 15, s.things.length) &&
    rows(m.n, 2, s.nooks.length) &&
    rows(m.e, 6, EV_MAX) &&
    (!m.o || (["left", "sunk", "short", "taken"].includes(m.o[0]) && nums(m.o[1], 0)))
  );
}
export function readPlayer(s: Sim, p: Player, q: readonly number[]): void {
  const flags = q[3];
  p.x = q[0];
  p.y = q[1];
  p.step = q[2];
  p.ground = has(flags, 0);
  p.swim = has(flags, 1);
  p.under = has(flags, 2);
  p.doll = has(flags, 3);
  p.out = has(flags, 4);
  p.left = has(flags, 5);
  p.nookLoud = has(flags, 6);
  p.face = has(flags, 7) ? 1 : -1;
  p.vx = q[4];
  p.vy = q[5];
  p.stair = s.ship.stairs[q[6]] ? q[6] : -1;
  p.hold = s.items[q[7]] ?? null;
  p.mate = s.players[q[8]] ? q[8] : -1;
  p.by = s.players[q[9]] ? q[9] : -1;
  p.nook = s.nooks[q[10]] ? q[10] : -1;
  p.still = q[11];
  p.stepT = q[12];
  p.down = q[13];
  p.dark = q[14];
  p.breath = q[15];
  p.handT = q[16];
  p.taken = q[17];
  p.peep = q[18];
  p.stride = q[19];
  p.input = { mx: q[20], my: 0, jump: false, act: false, toss: false };
  p.sew = q[21];
  p.flames = q[22];
}
export const ACK = 23;
function readItem(s: Sim, q: readonly number[]): void {
  const i = s.items[q[0]];
  if (!i) return;
  i.x = q[1];
  i.y = q[2];
  i.tilt = q[3];
  i.ground = has(q[4], 0);
  i.loose = has(q[4], 1);
  i.gone = has(q[4], 2);
  i.loaded = has(q[4], 3);
  i.hp = q[5];
  i.held = s.players.filter((p) => has(q[6], p.id)).map((p) => p.id);
  i.thief = s.things[q[7]] ? q[7] : -1;
}
function readThing(s: Sim, q: readonly number[]): void {
  const h = s.things[q[0]];
  if (!h) return;
  h.x = q[1];
  h.y = q[2];
  h.step = q[3];
  h.watched = has(q[4], 0);
  h.inside = has(q[4], 1);
  h.face = has(q[4], 2) ? 1 : -1;
  h.mode = MODES[q[5]] ?? h.mode;
  h.stun = q[6];
  h.stair = q[7];
  h.moving = q[8];
  h.item = s.items[q[9]] ?? null;
  h.stand = q[10];
  h.peek = q[11];
  h.boo = q[12];
  h.t = q[13];
  h.nook = q[14];
  if (h.fake) {
    h.fake.x = h.x;
    h.fake.y = h.y;
  }
}
function readListener(f: Listener, q: readonly number[]): void {
  f.x = q[0];
  f.y = q[1];
  f.step = q[2];
  f.face = q[3] < 0 ? -1 : 1;
  f.mode = MOODS[q[4]] ?? f.mode;
  f.t = q[5];
  f.stun = q[6];
  f.head = q[7];
  f.stair = q[8];
  f.moving = q[9];
  f.inside = q[10] > 0;
}
/** 받은 모습을 판에 그대로 옮긴다 (때는 안 옮긴다: link.ts 가 조금 늦춰 부드럽게 흘린다) */
export function readSnap(s: Sim, m: Snap): void {
  const l = s.lift;
  [s.sea.tilt, s.sea.push, s.sea.next] = m.s;
  s.sea.warned = m.s[3] > 0;
  s.sea.wave = m.s[4];
  [l.y, l.to, l.wait] = m.l;
  l.moving = m.l[3] > 0;
  l.calls = m.l.slice(4);
  [s.power.omen, s.power.left] = m.w;
  s.depart = m.d;
  readListener(s.foe, m.f);
  m.p.forEach((q, n) => readPlayer(s, s.players[n], q));
  for (const q of m.i) readItem(s, q);
  for (const q of m.h) readThing(s, q);
  for (const n of s.nooks) n.open = 0;
  for (const [id, open] of m.n) if (s.nooks[id]) s.nooks[id].open = open;
  s.ship.holes.forEach((h, i) => {
    if (has(m.b, i) !== h.laid > 0) setPlank(s, h, has(m.b, i));
  });
  if (m.o) [s.over, s.aboard] = m.o;
}
/** 물건이 있어야 뜻이 있는 일 */
const NEED = new Set<Ev["e"]>(["bump", "break", "drag", "cut"]);
export function readEvents(s: Sim, m: Snap): Ev[] {
  return m.e.flatMap(([e, x, y, k, item, who]) => {
    const kind = EVENTS[e],
      i = item >= 0 ? s.items[item] : item < -1 ? (s.things[-2 - item]?.fake ?? undefined) : undefined;
    return kind && (i || !NEED.has(kind)) ? [{ e: kind, x, y, k, item: i, who: s.players[who] ? who : undefined }] : [];
  });
}
