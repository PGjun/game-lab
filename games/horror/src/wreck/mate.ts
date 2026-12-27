import type { Wire } from "../meet";
import { shutGates } from "./body";
import { stepPlanks } from "./deeds";
import { LIFT } from "./goods";
import { caged, lidY, slide } from "./lift";
import { calm, type Hear, type Link, type Order, orderMsg, TICK } from "./link";
import { levelAt } from "./sea";
import { type Ev, HOLD, type Input, type Lift, newSim, type Player, REST, type Sim } from "./sim";
import { tentacle } from "./things";
import { stepPlayer } from "./walk";
import { ACK, isSnap, readEvents, readSnap } from "./wire";

/** 받은 모습을 이만큼 늦춰 두 모습 사이를 잇는다 (초) */
const DELAY = 0.17;
/** 한 번에 이만큼 넘게 옮겨졌으면 잇지 않고 바로 옮긴다 (px) */
const LEAP = 130;
/** 파티장 소식이 이만큼 없으면 멈추고 기다린다 (초) */
const QUIET = 1.5;
/** 걸음이 바뀐 것을 알리는 간격 · 누른 것을 알리는 간격 (초) */
const WALK_GAP = 0.05,
  PRESS_GAP = 0.03;
/** 되돌려 다시 셈할 수 있는 만큼 (셈 수) */
const PAST = 240;
/** 내 걸음에서 나는 소리: 내 기기에서 바로 내고, 파티장이 알려 준 것은 넘긴다 */
const OWN = new Set<Ev["e"]>(["step", "splash", "land", "jump", "thud"]);

/** 한때의 자리들: [승강기, 기울기] · 움직이는 것마다 x·y·걸음·보는 쪽·계단 · 물건마다 x·y·기울기 */
type Shot = { t: number; ship: [number, number]; who: Float32Array; what: Float32Array };
const PER = 5,
  OF = 3;
const movers = (s: Sim) => [s.foe, ...s.things, ...s.players];
function shoot(s: Sim, t: number): Shot {
  const all = movers(s),
    who = new Float32Array(all.length * PER),
    what = new Float32Array(s.items.length * OF);
  all.forEach((m, i) => who.set([m.x, m.y, m.step, m.face, m.stair], i * PER));
  s.items.forEach((m, i) => what.set([m.x, m.y, m.tilt], i * OF));
  return { t, ship: [s.lift.y, s.sea.tilt], who, what };
}
/** a 와 b 사이 k 자리로 모두 옮긴다 (승강기는 빼고) */
function place(s: Sim, a: Shot, b: Shot, k: number): void {
  const mix = (p: number, q: number) => p + (q - p) * k;
  s.sea.tilt = mix(a.ship[1], b.ship[1]);
  movers(s).forEach((m, n) => {
    const i = n * PER,
      far = Math.abs(b.who[i] - a.who[i]) + Math.abs(b.who[i + 1] - a.who[i + 1]) > LEAP,
      f = far ? b : a;
    m.x = mix(f.who[i], b.who[i]);
    m.y = mix(f.who[i + 1], b.who[i + 1]);
    m.step = mix(f.who[i + 2], b.who[i + 2]);
    m.face = f.who[i + 3];
    m.stair = f.who[i + 4];
  });
  s.items.forEach((m, n) => {
    const i = n * OF,
      far = Math.abs(b.what[i] - a.what[i]) + Math.abs(b.what[i + 1] - a.what[i + 1]) > LEAP,
      f = far ? b : a;
    m.x = mix(f.what[i], b.what[i]);
    m.y = mix(f.what[i + 1], b.what[i + 1]);
    m.tilt = mix(f.what[i + 2], b.what[i + 2]);
  });
  for (const h of s.things)
    if (h.fake) {
      h.fake.x = h.x;
      h.fake.y = h.y;
    }
}
const onLid = (l: Lift, p: Player): boolean => p.x > l.x - 6 && p.x < l.x + l.w + 6 && Math.abs(p.y - lidY(l)) < 4;
const walks = (p: Player): boolean => !p.doll && p.taken <= 0 && p.nook < 0 && !p.out;
const quarter = (v: number): number => Math.round(v * 4) / 4;

/** 친구 기기: 내 걸음은 바로 셈하고, 파티장이 알려 주면 거기에 맞춘다 */
export function createMate(wire: Wire, lead: number, round: number, seats: readonly number[], seed: number, hear: Hear): Link {
  const s = newSim(seed, seats.length),
    my = seats.indexOf(wire.seat),
    me = s.players[my],
    /** 내 기기가 셈한 나. 화면에는 err 만큼 비껴 그려 갑자기 옮겨지지 않게 한다 */
    pred: Player = { ...me },
    err = { x: 0, y: 0 },
    clock = () => performance.now() / 1000;
  s.mirror = true;
  let truth = shoot(s, 0),
    shots: Shot[] = [truth],
    at = 0,
    gotAt = clock(),
    owed = 0,
    n = 0,
    sentAt = -9,
    syncAt = -9,
    due = true,
    cur: Input = REST,
    past: Order[] = [],
    jump = false,
    act = false,
    toss = false,
    ride = 0;

  function tell(q: Input): void {
    sentAt = clock();
    due = false;
    cur = calm(q);
    wire.send(orderMsg(round, n, q), lead);
  }
  /** 이번 셈에 할 것. 바뀌었으면 알리고, 아직 알릴 때가 아니면 하던 대로 */
  function decide(q: Input): Input {
    jump ||= q.jump;
    act ||= q.act;
    toss ||= q.toss;
    ride = q.ride || ride;
    const mx = quarter(q.mx),
      my = quarter(q.my),
      wait = clock() - sentAt,
      press = jump || act || toss || !!ride;
    if (!due && !(press && wait >= PRESS_GAP) && !((mx !== cur.mx || my !== cur.my) && wait >= WALK_GAP)) return cur;
    const o: Input = { mx, my, jump, act, toss, ride };
    jump = act = toss = false;
    ride = 0;
    tell(o);
    return o;
  }
  /** 지금 보일 때의 앞뒤 두 모습 */
  function now(): [Shot, Shot, number] {
    while (shots.length > 2 && shots[1].t <= at) shots.shift();
    const [a, b = a] = shots;
    return [a, b, b.t > a.t ? Math.max(0, Math.min(1, (at - a.t) / (b.t - a.t))) : 1];
  }
  /** 손에 든 것은 든 사람에게 붙인다: 사람과 물건의 때가 달라도 떨어져 보이지 않게 */
  function attach(): void {
    const i0 = (s.things.length + 1 + my) * PER;
    s.items.forEach((i, k) => {
      if (!i.held.length || i.gone) return;
      const p = s.players[i.held[0]];
      if (i.k.m <= LIFT) {
        i.x = p.x;
        i.y = p.y - HOLD;
      } else if (me.hold === i) {
        i.x = me.x + truth.what[k * OF] - truth.who[i0];
        i.y = me.y + truth.what[k * OF + 1] - truth.who[i0 + 1];
      }
    });
    for (const m of s.players)
      if (m.by >= 0) {
        m.x = s.players[m.by].x;
        m.y = s.players[m.by].y - HOLD;
      }
  }
  /** 셈하기 전: 끄는 것이 셈한 나에게 붙어 있게 */
  function hug(): void {
    me.x = pred.x;
    me.y = pred.y;
    attach();
  }
  /** 화면에 보일 나 */
  function show(): void {
    const { hold, mate, by } = me;
    Object.assign(me, pred, { hold, mate, by, x: pred.x + err.x, y: pred.y + err.y, input: cur });
    attach();
  }

  return {
    s,
    me,
    get stalled() {
      return !s.over && clock() - gotAt > QUIET;
    },
    receive(data, from) {
      if (from !== lead || s.over || !isSnap(data, round, s)) return;
      const seen = { x: me.x, y: me.y },
        cage = s.lift.y;
      // 마지막에 받은 모습으로 되돌린 뒤 바뀐 것을 옮긴다
      place(s, truth, truth, 1);
      readSnap(s, data);
      for (const m of s.things) if (m.kind === "jelly") m.len = tentacle(m, data.t);
      truth = shoot(s, data.t);
      shots.push(truth);
      if (shots.length > 12) shots.shift();
      gotAt = clock();
      // 나: 파티장이 셈한 데서부터 그 뒤에 한 것을 다시 셈한다. 승강기를 탔으면 칸에 견준 자리로
      const ack = data.p[my][ACK],
        l = s.lift,
        rel = caged(l, me) ? cage - l.y : onLid(l, me) ? lidY({ ...l, y: cage }) - lidY(l) : 0;
      Object.assign(pred, me, { y: me.y + rel });
      l.y = cage;
      place(s, ...now());
      hug();
      past = past.filter((o) => o.n > ack);
      if (ack > n) {
        // 내 셈이 파티장보다 늦어졌다: 번호를 맞추고 한 번 알린다
        n = ack;
        if (clock() - syncAt > 1) {
          syncAt = clock();
          due = true;
        }
      }
      if (walks(pred)) {
        shutGates(s);
        for (const o of past) {
          pred.input = o.q;
          pred.handT += TICK;
          stepPlayer(s, pred, TICK);
        }
        s.ev.length = 0;
      }
      err.x = seen.x - pred.x;
      err.y = seen.y - pred.y;
      if (Math.hypot(err.x, err.y) > 90 || pred.by >= 0) err.x = err.y = 0;
      show();
      for (const e of readEvents(s, data)) {
        if (e.e === "flash") s.sea.flash = 0.55;
        if (e.who !== my || !OWN.has(e.e)) hear(e);
      }
    },
    frame(dt, read) {
      const still = clock() - gotAt;
      if (still > QUIET && !s.over) {
        read();
        owed = 0;
        return;
      }
      // 보일 때: 받은 때보다 DELAY 만큼 뒤를 고르게 따라간다
      const last = shots[shots.length - 1].t,
        want = last + still - DELAY;
      at += dt;
      at = Math.abs(want - at) > 0.5 ? want : at + (want - at) * Math.min(1, dt * 2.5);
      at = Math.max(0, Math.min(last, at));
      s.t = at;
      const [a, b, k] = now();
      slide(s.lift, a.ship[0] + (b.ship[0] - a.ship[0]) * k, [pred]);
      place(s, a, b, k);
      // 보내지 않는 것은 때를 따라 흘린다
      if (!s.over) s.sea.level = levelAt(at);
      s.sea.flash = Math.max(0, s.sea.flash - dt);
      s.sea.next = Math.max(0.01, s.sea.next - dt);
      s.foe.t += dt;
      for (const h of s.things) {
        h.t += dt;
        if (h.kind === "jelly") h.len = tentacle(h, at);
      }
      for (const p of s.players) p.peep = Math.max(0, p.peep - dt);
      stepPlanks(s, dt);
      shutGates(s);
      // 내 걸음
      owed += dt;
      hug();
      let q = owed >= TICK ? read() : REST;
      while (owed >= TICK) {
        owed -= TICK;
        n++;
        const o = decide(q);
        q = calm(q);
        past.push({ n, q: o });
        if (past.length > PAST) past.shift();
        if (s.over || !walks(pred)) continue;
        pred.input = o;
        pred.handT += TICK;
        stepPlayer(s, pred, TICK);
      }
      for (const e of s.ev) hear(e);
      s.ev.length = 0;
      const fade = Math.exp(-dt * 10);
      err.x *= fade;
      err.y *= fade;
      show();
    },
    rest() {
      jump = act = toss = false;
      ride = 0;
      n++;
      past.push({ n, q: REST });
      tell(REST);
    },
    left() {
      /* 나간 사람은 파티장이 알려 준다 */
    },
  };
}
