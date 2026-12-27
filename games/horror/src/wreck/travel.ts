import { cageAt, laden } from "./lift";
import { deckOf, H, type Hole, type P, route, SHAFT, SLOPE, stairX } from "./map";
import { emit, type Sim } from "./sim";

/** 층을 오가는 것들의 걸음 (선장·빈손 아이·안내원·장어): 계단이나 승강기로 목표까지 간다 */
export type Mover = {
  x: number;
  y: number;
  face: number;
  stair: number;
  goal: P;
  step: number;
  moving: number;
  /** 승강기로 가나 (아니면 계단) · 칸에 탔나 · 기다린 시간 · 무엇을 보고 골랐나 (목표가 바뀌면 다시 고른다) */
  lift: boolean;
  inside: boolean;
  waitT: number;
  plan: number;
  mode: string;
  /** 구멍으로 떨어지는 빠르기 (0 이면 서 있다) */
  drop: number;
};
export const still = { stair: -1, step: 0, moving: 0, lift: false, inside: false, waitT: 0, plan: -1, drop: 0 };
/** 쫓거나 달아나느라 발밑을 못 본다 */
const reckless = (m: Mover): boolean => m.mode === "rush" || m.mode === "come" || m.mode === "angry" || m.mode === "flee";
/** 발밑의 뚫린 바닥 (널빤지를 걸쳤으면 없다). rim: 가장자리에서 이만큼 안쪽부터 */
export const pit = (s: Pick<Sim, "ship">, m: P, rim = 0): Hole | undefined =>
  s.ship.holes.find((o) => o.laid <= 0 && Math.abs(o.y - m.y) < 2 && m.x > o.x + rim && m.x < o.x + o.w - rim);
/** 천천히 다닐 때는 구멍을 건너뛴다: 그때 떠 있는 높이 (그림만) */
export function hop(s: Sim, m: Mover & { stun: number }): number {
  const o = reckless(m) || m.stun > 0 || m.stair >= 0 || m.inside ? undefined : pit(s, m);
  return o ? Math.sin(((m.x - o.x) / o.w) * Math.PI) * 20 : 0;
}
/** 구멍에 빠지기: 발밑을 못 봤거나, 맞았거나, 그 위에 멈춰 섰으면 아래층으로. 다 떨어졌을 때 land */
export function plunge(s: Sim, m: Mover & { stun: number }, dt: number): "" | "fall" | "land" {
  if (!m.drop) {
    if (m.stair >= 0 || m.inside || !pit(s, m, 14) || !(reckless(m) || m.stun > 0 || !m.moving)) return "";
    m.drop = 60;
    emit(s, "slip", m);
  }
  const floor = (Math.floor(m.y / H + 1e-4) + 1) * H;
  m.drop += 1100 * dt;
  m.y += m.drop * dt;
  if (m.y < floor) return "fall";
  m.y = floor;
  m.drop = 0;
  m.plan = -1;
  emit(s, "squash", m);
  return "land";
}
/** 문 앞에 설 자리 */
export const doorX = (): number => SHAFT.x - 26;
/** x 로 가려 할 때 갈 수 있는 데까지: 칸이 이 층에 없으면 승강기 문이 닫혀 있어 그 앞에서 막힌다 */
export const upTo = (s: Sim, m: P, x: number): number => (cageAt(s.lift, deckOf(m.y)) ? x : Math.min(x, doorX()));
/** 천천히 다닐 때 설 자리: 구멍 위에는 서지 않는다 */
export function foothold(s: Pick<Sim, "ship">, m: Mover, x: number): number {
  const o = reckless(m) ? undefined : pit(s, { x, y: m.y }, -14);
  return o ? (x < o.x + o.w / 2 ? o.x - 16 : o.x + o.w + 16) : x;
}
/** how: 계단만 / 가끔 승강기도 / 승강기만. 다 왔으면 there, moved 는 이번에 간 거리 */
export function travel(s: Sim, m: Mover, speed: number, dt: number, how: "stairs" | "both" | "lift" = "stairs"): { there: boolean; moved: number } {
  const stop = { there: false, moved: 0 },
    to = deckOf(m.goal.y),
    go = (x: number): number => {
      const dx = x - m.x,
        d = Math.min(Math.abs(dx), speed * dt);
      if (d > 0.01) {
        m.face = Math.sign(dx);
        m.x += m.face * d;
        m.step += d * 0.05;
        m.moving = 1;
      }
      return d;
    };
  if (m.stair >= 0) {
    const l = s.ship.stairs[m.stair],
      y = (to > l.d ? l.d + 1 : l.d) * H,
      k = Math.min(speed * dt, (Math.abs(y - m.y) / H) * SLOPE),
      was = m.x;
    m.y += Math.sign(y - m.y) * (k / SLOPE) * H;
    m.x = stairX(l, m.y);
    if (m.x !== was) m.face = Math.sign(m.x - was);
    m.step += k * 0.05;
    m.moving = 1;
    if (Math.abs(m.y - y) < 0.5) {
      m.y = y;
      m.stair = -1;
    }
    return { there: false, moved: k };
  }
  if (m.inside) {
    const l = s.lift;
    m.y = l.y;
    if (l.moving || l.wait > 0) return stop;
    if (cageAt(l, to)) {
      m.inside = false;
      m.y = Math.round(l.y / H) * H;
      m.plan = -1;
    } else {
      l.to = to;
      l.wait = 0.7;
    }
    return stop;
  }
  const d = deckOf(m.y);
  if (d === to) {
    m.lift = false;
    m.plan = -1;
    const moved = go(upTo(s, m, foothold(s, m, m.goal.x)));
    return { there: moved < 0.01, moved };
  }
  const plan = to * 2 + (how === "stairs" ? 0 : 1);
  if (m.plan !== plan) {
    m.plan = plan;
    m.waitT = 0;
    m.lift = how === "lift" || (how === "both" && SHAFT.x - m.x < 1000 && s.rnd() < 0.5);
  }
  if (!m.lift) {
    if (how === "lift") return { there: true, moved: 0 };
    const r = route(s.ship, m, m.goal);
    if (Math.abs(r.x - m.x) < 5) {
      m.stair = r.stair;
      return stop;
    }
    return { there: false, moved: go(r.x) };
  }
  // 승강기: 문 앞에서 부르고, 오면 타서 갈 층을 누른다. 너무 안 오면 계단으로. 승강기로만 다니는 것(안내원)은 한참 노는 칸만 부른다
  const l = s.lift,
    cx = l.x + l.w / 2,
    door = doorX();
  if ((m.waitT += dt) > 30) {
    m.lift = false;
    m.waitT = 0;
    if (how === "lift") m.plan = -1;
    return stop;
  }
  if (cageAt(l, d)) {
    const moved = Math.abs(m.x - cx) < Math.abs(door - cx) + 90 || Math.abs(m.x - door) > 4 ? go(cx) : 0;
    if (Math.abs(m.x - cx) < 6) {
      m.inside = true;
      l.to = to;
      l.wait = 1;
    }
    return { there: false, moved };
  }
  if (m.x > l.x - 4 && m.x < l.x + l.w + 4) {
    m.x = door;
    return stop;
  }
  const moved = go(door);
  if (moved < 0.01 && l.idle > (how === "lift" ? 11 : 4) && !laden(s, l)) {
    l.to = d;
    l.wait = 0.4;
  }
  return { there: false, moved };
}
