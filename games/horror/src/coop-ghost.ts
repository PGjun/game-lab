import type { Pose } from "./coop-run";
import { dist, FAR, type Field, type House, type P, ROOM_IDS, type RoomId, roomAt, type Spot, SPOTS } from "./house";

/**
 * 여럿을 쫓는 귀신 (그림·소리 없음). 앞장 기기에서만 움직이고 나머지는 자리를 받는다.
 * 혼자 떨어진 사람 곁을 맴돌고, 소리 난 데로 가 보고, 보면 쫓는다. 쫓다가 더 가까운 사람이 보이면 바꾼다. 잡으면 데리고 사라진다.
 */
export const MODES = ["away", "roam", "listen", "look", "chase", "search"] as const;
export type Mode = (typeof MODES)[number];

/** 조작감 값: 돌아다니기 · 소리 난 데로 · 뒤지기 · 쫓기 빠르기 (px/초). 달리기 182 · 걷기 100 */
const SPEED: Record<Mode, number> = { away: 0, roam: 64, listen: 0, look: 108, search: 76, chase: 160 };
/** 쫓기 전에 비명을 지르며 서 있는 초 (달아날 틈) */
const SCREAM = 0.75;
/** 화난 뒤(열쇠를 집은 뒤) 배율 */
const ANGRY = 1.1;
/** 두 명보다 한 명 늘 때마다: 빨라지는 몫 · 더 빨리 알아채는 몫 */
const CROWD = { speed: 0.03, eye: 0.12 };
/** 잡히는 거리 · 숨는 걸 본 것으로 치는 시간 */
const GRAB = 24;
const SAW_HIDE = 0.8;
/** 불을 켰을 때 · 껐을 때 보이는 거리 */
const SEE_LIT = 290;
const SEE_DARK = 105;
/** 쫓는 사람보다 이만큼 더 가까우면 바꿔 쫓는다 */
const SWITCH = 70;

export type GhostEvent = "suspect" | "chase" | "catch";
export type Prey = Pose & { seat: number };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type Ghost = ReturnType<typeof createGhost>;
export function createGhost(house: House, players: number, on: (e: GhostEvent, seat: number) => void) {
  const g = {
    x: 700, y: 590,
    face: { x: 0, y: 1 } as P,
    dir: { x: 0, y: 0 } as P,
    mode: "away" as Mode,
    t: 0,
    /** 가장 많이 알아챈 정도 (1 이면 쫓는다) · 쫓거나 알아채는 사람 */
    sus: 0, target: -1,
    angry: false,
    speed: 0,
  };
  const sus = new Map<number, number>();
  const extra = Math.max(0, players - 2);
  let goal: P = { x: g.x, y: g.y };
  let map: Field = house.field(goal);
  let chaseMap: Field | undefined;
  let mapAge = 0;
  let last: P = { x: g.x, y: g.y };
  let unseen = 99;
  let heard: P | null = null;
  let stops: { p: P; wait: number; face?: P }[] = [];
  let wait = 0;
  /** 이만큼은 사람한테서 먼 방으로 (쫓고 난 뒤 쉴 틈) */
  let relief = 0;
  let stuck = 0;
  let suspecting = -1;
  let prev: RoomId | null = null;

  function go(p: P): void { goal = p; map = house.field(p); stuck = 0; wait = 0; }
  function enter(m: Mode): void { g.mode = m; g.t = 0; }

  /** 누구 곁을 맴돌까: 대개 남들한테서 가장 떨어진 사람 */
  function lonely(all: readonly Prey[]): Prey | undefined {
    // 숨은 사람 앞에만 붙어 있으면 나올 틈이 없다: 다니는 사람이 있으면 그쪽으로
    const out = all.filter((p) => !p.hidden);
    const preys = out.length ? out : all;
    if (preys.length < 2 || Math.random() < 0.3) return preys[Math.floor(Math.random() * preys.length)];
    const apart = (p: Prey) => Math.min(...preys.filter((q) => q !== p).map((q) => dist(p, q)));
    return [...preys].sort((a, b) => apart(b) - apart(a))[0];
  }
  function nextRoom(preys: readonly Prey[]): void {
    const near = lonely(preys);
    const from = near && house.field(near);
    let best: P | null = null, score = -FAR;
    for (const id of ROOM_IDS) {
      const p = house.somewhere(id);
      const d = from ? house.at(from, p) : 300;
      if (d >= FAR || id === prev || id === roomAt(g)) continue;
      const want = relief > 0 ? 620 : near?.hidden ? 440 : 220;
      const s = -Math.abs(d - want) + Math.random() * 260 - (near && id === roomAt(near) ? 50 : 0);
      if (s > score) { score = s; best = p; }
    }
    prev = roomAt(g);
    go(best ?? house.somewhere("corr"));
  }
  /** 걷는다. 다 왔으면 true. 닫힌 문은 밀고 가느라 느리다 */
  function step(dt: number, f: Field, to: P, speed: number): boolean {
    const d = dist(g, to);
    if (d < 5) return true;
    const n = house.toward(f, g, to);
    const l = dist(g, n);
    if (l < 0.5) return d < 24;
    const dir = { x: (n.x - g.x) / l, y: (n.y - g.y) / l };
    const door = house.doors.find((o) => !o.arch && o.open < 0.9 && g.x > o.gap.x - 30 && g.x < o.gap.x + o.gap.w + 30 && g.y > o.gap.y - 28 && g.y < o.gap.y + o.gap.h + 28);
    const len = Math.min(l, speed * (door ? 0.45 : 1) * dt);
    g.x += dir.x * len;
    g.y += dir.y * len;
    g.dir = dir;
    g.speed = speed;
    turn(dir, dt, 6);
    return false;
  }
  function turn(to: P, dt: number, rate: number): void {
    const k = 1 - Math.exp(-dt * rate);
    const x = g.face.x + (to.x - g.face.x) * k, y = g.face.y + (to.y - g.face.y) * k;
    const l = Math.hypot(x, y);
    // 정반대로 돌 때 가운데(0)에 걸리지 않게
    g.face = l > 0.05 ? { x: x / l, y: y / l } : { x: -g.face.y, y: g.face.x };
  }
  const toward = (p: P): P => { const d = dist(g, p) || 1; return { x: (p.x - g.x) / d, y: (p.y - g.y) / d }; };

  /** 보이는 정도 (0 안 보임) */
  function sight(p: Prey): number {
    if (p.hidden) return 0;
    const d = dist(g, p);
    if (d > SEE_LIT + 40 || !house.sees(g, p)) return 0;
    const to = toward(p);
    const range = (p.light ? SEE_LIT : SEE_DARK) + (p.running ? 50 : 0);
    let k = 0;
    if ((g.face.x * to.x + g.face.y * to.y > 0.15 || d < 48) && d < range) k = 0.5 + 2.3 * (1 - d / range);
    // 손전등이 몸에 닿으면 등을 돌리고 있어도 느낀다
    if (p.light && d < 250 && -(Math.cos(p.ang) * to.x + Math.sin(p.ang) * to.y) > 0.88) k += 0.5;
    return k;
  }
  function startChase(p: Prey): void {
    last = { x: p.x, y: p.y };
    unseen = 0;
    g.target = p.seat;
    g.sus = 1;
    sus.clear();
    suspecting = -1;
    chaseMap = undefined;
    enter("chase");
    on("chase", p.seat);
  }
  /** 놓친 방을 뒤진다: 숨은 곳 앞에 한 번 서 보고, 한두 군데 더 */
  function startSearch(): void {
    const room = roomAt(last) ?? "corr";
    const hides = SPOTS.filter((s: Spot) => s.kind === "hide" && s.room === room);
    stops = [{ p: last, wait: 0.9 }];
    if (hides.length) {
      const tub = hides[0].id === "hide-bath";
      stops.push({ p: { x: hides[0].x, y: hides[0].y + (tub ? -14 : 16) }, wait: 2.6, face: { x: 0, y: tub ? 1 : -1 } });
    }
    stops.push({ p: house.somewhere(room), wait: 0.8 });
    g.target = -1;
    g.sus = 0;
    enter("search");
    go(stops[0].p);
  }

  return {
    g,
    /** 집에 나타난다 (처음 · 누군가를 가두고 난 뒤). rest: 한동안 먼 데로만 */
    wake(at: P, rest: number): void { g.x = at.x; g.y = at.y; sus.clear(); g.sus = 0; g.target = -1; relief = rest; enter("roam"); go(house.somewhere(roomAt(at) ?? "corr")); },
    vanish(): void { enter("away"); g.speed = 0; g.sus = 0; g.target = -1; sus.clear(); suspecting = -1; },
    /** 화났다: 그리로 바로 간다 */
    rage(p: P): void { g.angry = true; heard = null; relief = 0; if (g.mode !== "chase") { enter("look"); last = { x: p.x, y: p.y }; go(last); } },
    /** 앞장이 바뀌었다: 받아 둔 모습에서 이어 간다 */
    resume(at: { x: number; y: number; face: P; mode: Mode; target: number; angry: boolean }): void {
      g.x = at.x; g.y = at.y; g.face = at.face; g.angry = at.angry; g.target = at.target;
      last = { x: at.x, y: at.y };
      if (at.mode === "chase") { g.sus = 1; unseen = 0; enter("chase"); g.t = SCREAM; }
      else if (at.mode === "away") enter("away");
      else { enter("roam"); go(house.somewhere(roomAt(at) ?? "corr")); }
    },
    /** 소리가 났다 (r: 걸어서 이 거리 안이면 들린다) */
    hear(p: P, r: number): void {
      if (g.mode === "away" || g.mode === "chase" || dist(g, p) > r || house.at(house.field(p), g) > r) return;
      last = { x: p.x, y: p.y };
      if (g.mode === "listen") { heard = last; return; }
      if (g.mode === "look") { if (dist(goal, last) > 40) go(last); return; }
      heard = last;
      enter("listen");
    },
    update(dt: number, preys: readonly Prey[]): void {
      g.t += dt;
      relief -= dt;
      g.speed = 0;
      if (g.mode === "away") return;
      const mad = (g.angry ? ANGRY : 1) * (1 + extra * CROWD.speed);

      if (g.mode === "chase") {
        let me = preys.find((p) => p.seat === g.target);
        const seen = !!me && sight(me) > 0;
        unseen = seen ? 0 : unseen + dt;
        // 더 가까이 있는 사람에게로
        const other = preys.filter((p) => p !== me && sight(p) > 0.6).sort((a, b) => dist(g, a) - dist(g, b))[0];
        if (other && (!me || !seen || dist(g, other) < dist(g, me) - SWITCH)) { me = other; g.target = me.seat; unseen = 0; mapAge = 0; on("chase", me.seat); }
        if (!me) return startSearch();
        if (me.hidden && unseen < SAW_HIDE) last = { x: me.hidden.x, y: me.hidden.y };
        else if (!me.hidden && unseen < 0.9) last = { x: me.x, y: me.y };
        const grab = preys.find((p) => !p.hidden && dist(g, p) < GRAB && house.sees(g, p));
        if (grab) return on("catch", grab.seat);
        if (g.t < SCREAM) return turn(toward(me), dt, 8);
        mapAge -= dt;
        if (mapAge <= 0 || !chaseMap) { mapAge = 0.2; chaseMap = house.field(last, chaseMap); }
        const there = step(dt, chaseMap, last, SPEED.chase * mad);
        if (me.hidden && dist(last, me.hidden) < 1) {
          // 숨는 것을 봤다: 끌어낸다
          if (there || dist(g, me.hidden) < 30) return on("catch", me.seat);
        } else if ((there && unseen > 0.9) || unseen > 7) startSearch();
        return;
      }

      let top: Prey | null = null, topK = 0;
      for (const p of preys) {
        const k = sight(p);
        const v = clamp((sus.get(p.seat) ?? 0) + (k > 0 ? k * (1 + extra * CROWD.eye) : -0.45) * dt, 0, 1);
        sus.set(p.seat, v);
        if (v >= 1) return startChase(p);
        if (k > 0 && v > topK) { topK = v; top = p; }
      }
      g.sus = Math.max(0, ...sus.values());
      if (top && topK > 0.3) {
        // 알아채기 직전: 우뚝 서서 고개를 돌린다
        if (suspecting !== top.seat) { suspecting = top.seat; on("suspect", top.seat); }
        g.target = top.seat;
        return turn(toward(top), dt, 5);
      }
      if (g.sus < 0.1) { suspecting = -1; g.target = -1; }

      if (g.mode === "listen") {
        if (heard) turn(toward(heard), dt, 4);
        if (g.t > 1.1) { enter("look"); go(heard ?? last); }
        return;
      }
      // 여기부터는 goal 로 걷고, 다 오면 잠깐 서 있는다
      const speed = SPEED[g.mode] * mad;
      const x = g.x, y = g.y;
      if (!step(dt, map, goal, speed)) {
        stuck = Math.hypot(g.x - x, g.y - y) < speed * dt * 0.1 ? stuck + dt : 0;
        if (stuck > 1.2) { enter("roam"); nextRoom(preys); }
        return;
      }
      wait += dt;
      if (g.mode === "look") {
        turn({ x: Math.cos(g.t * 1.7), y: Math.sin(g.t * 1.7) }, dt, 3);
        if (wait > 2.2) { last = { ...goal }; startSearch(); }
      } else if (g.mode === "search") {
        const s = stops[0];
        turn(s?.face ?? { x: Math.cos(g.t * 2), y: Math.sin(g.t * 2) }, dt, s?.face ? 4 : 3);
        if (!s || wait > s.wait) {
          stops.shift();
          if (stops.length) go(stops[0].p);
          else { enter("roam"); relief = g.angry ? 3 : 12; nextRoom(preys); }
        }
      } else if (wait > 1.4) nextRoom(preys);
    },
  };
}
