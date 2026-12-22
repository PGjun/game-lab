import { dist, FAR, type Field, type House, type P, ROOM_IDS, type RoomId, roomAt, type Spot, SPOTS } from "./house";

/**
 * 귀신 움직임 (그림·소리 없음): 흥얼거리며 방을 돌다가, 소리가 나면 멈춰 듣고 그리로 가고, 보면 쫓아온다.
 * 놓치면 마지막으로 본 방을 뒤지고(숨은 곳 앞에 서기도 한다) 멀리 떠난다. 숨는 것을 봤을 때만 숨은 곳에서 끌어낸다.
 */
export type Mode = "away" | "roam" | "listen" | "look" | "chase" | "search" | "stare";

/** 조작감 값: 걷기 · 소리 난 데로 가기 · 쫓기 빠르기 (px/초) */
const ROAM = 62;
const LOOK = 104;
const CHASE = 158;
/** 쫓기 전에 비명을 지르며 서 있는 초 (달아날 틈) */
const SCREAM = 0.75;
/** 화난 뒤(열쇠를 집은 뒤) 배율 */
const ANGRY = 1.08;
/** 잡히는 거리 · 숨는 걸 본 것으로 치는 시간 */
const GRAB = 24;
const SAW_HIDE = 0.8;
/** 불을 켰을 때 · 껐을 때 보이는 거리 */
const SEE_LIT = 290;
const SEE_DARK = 105;

/** 귀신이 알 수 있는 나의 모습 */
export type Prey = P & { dir: P; light: boolean; running: boolean; hidden: Spot | null };
export type GhostEvent = "suspect" | "calm" | "listen" | "chase" | "lost" | "catch";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type Ghost = ReturnType<typeof createGhost>;
export function createGhost(house: House, start: P, on: (e: GhostEvent) => void) {
  const g = {
    x: start.x, y: start.y,
    /** 보는 쪽 · 움직이는 쪽 (문을 민다) */
    face: { x: 0, y: 1 } as P,
    dir: { x: 0, y: 0 } as P,
    mode: "away" as Mode,
    /** 지금 상태로 지난 초 */
    t: 0,
    /** 알아챈 정도 (1 이면 쫓는다) */
    sus: 0,
    angry: false,
    speed: 0,
  };
  let goal: P = { ...start };
  let map: Field = house.field(goal);
  let chaseMap: Field | undefined;
  let mapAge = 0;
  /** 마지막으로 본 자리와 그 뒤 지난 초 */
  let last: P = { ...start };
  let unseen = 99;
  let heard: P | null = null;
  let stops: { p: P; wait: number; face?: P }[] = [];
  let wait = 0;
  /** 이만큼은 나한테서 먼 방으로 (쫓고 난 뒤 쉴 틈) */
  let relief = 0;
  let stuck = 0;
  let suspecting = false;
  let prev: RoomId | null = null;

  function go(p: P): void {
    goal = p;
    map = house.field(p);
    stuck = 0;
  }
  function enter(m: Mode): void {
    g.mode = m;
    g.t = 0;
  }
  /** 다음에 돌 방: 대개 나한테서 방 한둘 떨어진 곳 (안 보이는데 가까이 있게) */
  function nextRoom(me: P): void {
    const from = house.field(me);
    let best: P | null = null, score = -FAR;
    for (const id of ROOM_IDS) {
      const p = house.somewhere(id);
      const d = house.at(from, p);
      if (d >= FAR || id === prev || id === roomAt(g)) continue;
      const want = relief > 0 ? 620 : 240;
      const s = -Math.abs(d - want) + Math.random() * 260 - (id === roomAt(me) ? 60 : 0);
      if (s > score) { score = s; best = p; }
    }
    prev = roomAt(g);
    go(best ?? house.somewhere("corr"));
    wait = 0;
  }
  /** 걷는다. 다 왔으면 true. 닫힌 문은 밀고 가느라 느리다 */
  function step(dt: number, f: Field, to: P, speed: number): boolean {
    const d = dist(g, to);
    if (d < 5) { g.speed = 0; return true; }
    const n = house.toward(f, g, to);
    const l = dist(g, n);
    if (l < 0.5) { g.speed = 0; return d < 24; }
    const dir = { x: (n.x - g.x) / l, y: (n.y - g.y) / l };
    const door = house.doors.find((o) => !o.arch && o.open < 0.9 && g.x > o.gap.x - 30 && g.x < o.gap.x + o.gap.w + 30 && g.y > o.gap.y - 28 && g.y < o.gap.y + o.gap.h + 28);
    const go = Math.min(l, speed * (door ? 0.45 : 1) * dt);
    g.x += dir.x * go;
    g.y += dir.y * go;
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
  const toMe = (me: P): P => { const d = dist(g, me) || 1; return { x: (me.x - g.x) / d, y: (me.y - g.y) / d }; };

  /** 보이는 정도 (0 안 보임) */
  function sight(me: Prey): number {
    if (me.hidden) return 0;
    const d = dist(g, me);
    if (d > SEE_LIT + 40 || !house.sees(g, me)) return 0;
    const to = toMe(me);
    const front = g.face.x * to.x + g.face.y * to.y;
    const range = (me.light ? SEE_LIT : SEE_DARK) + (me.running ? 50 : 0);
    let k = 0;
    if ((front > 0.15 || d < 48) && d < range) k = 0.5 + 2.3 * (1 - d / range);
    // 손전등이 몸에 닿으면 등을 돌리고 있어도 느낀다
    if (me.light && d < 250 && -(me.dir.x * to.x + me.dir.y * to.y) > 0.88) k += 0.5;
    return k;
  }
  function startChase(me: P): void {
    last = { x: me.x, y: me.y };
    unseen = 0;
    g.sus = 1;
    enter("chase");
    on("chase");
  }
  /** 놓친 방을 뒤진다: 숨은 곳 앞에 한 번 서 보고, 한두 군데 더 */
  function startSearch(): void {
    const room = roomAt(last) ?? "corr";
    const hides = SPOTS.filter((s) => s.kind === "hide" && s.room === room);
    stops = [{ p: last, wait: 0.9 }];
    if (hides.length) stops.push({ p: { x: hides[0].x, y: hides[0].y + (hides[0].id === "hide-bath" ? -14 : 16) }, wait: 2.6, face: { x: 0, y: hides[0].id === "hide-bath" ? 1 : -1 } });
    stops.push({ p: house.somewhere(room), wait: 0.8 });
    enter("search");
    go(stops[0].p);
    wait = 0;
    on("lost");
  }

  return {
    g,
    wake(): void { enter("roam"); wait = 0; relief = 8; go(house.somewhere("kitchen")); },
    /** 소리가 난 데로 (텔레비전): 앞에 서서 한참 본다 */
    lure(p: P): void { if (g.mode !== "chase") { enter("stare"); go(p); wait = 0; } },
    /** 화났다: 나 있는 데로 바로 온다 */
    rage(p: P): void { g.angry = true; heard = null; relief = 0; enter("look"); go(p); wait = 0; },
    /** 소리. path 는 나까지 걸어서 거리, r 은 들리는 거리 */
    hear(p: P, path: number, r: number): void {
      if (g.mode === "away" || g.mode === "chase" || path > r) return;
      last = { x: p.x, y: p.y };
      if (g.mode === "listen") { heard = last; return; }
      if (g.mode === "look") { if (dist(goal, last) > 40) go(last); return; }
      heard = last;
      enter("listen");
      on("listen");
    },
    update(dt: number, me: Prey): void {
      g.t += dt;
      relief -= dt;
      const seen = g.mode === "away" ? 0 : sight(me);
      unseen = seen > 0 ? 0 : unseen + dt;
      g.speed = 0;
      if (g.mode === "away") return;

      if (g.mode !== "chase") {
        g.sus = clamp(g.sus + (seen > 0 ? seen : -0.45) * dt, 0, 1);
        if (g.sus >= 1) return startChase(me);
        if (g.sus > 0.3 && seen > 0) {
          // 알아채기 직전: 우뚝 서서 고개를 돌린다
          if (!suspecting) { suspecting = true; on("suspect"); }
          turn(toMe(me), dt, 5);
          return;
        }
        if (suspecting && g.sus < 0.1) { suspecting = false; on("calm"); }
      } else suspecting = false;

      const mad = g.angry ? ANGRY : 1;
      if (g.mode === "chase") {
        if (me.hidden && unseen < SAW_HIDE) last = { x: me.hidden.x, y: me.hidden.y };
        else if (!me.hidden && unseen < 0.9) last = { x: me.x, y: me.y };
        const near = dist(g, me);
        if (!me.hidden && near < GRAB && house.sees(g, me)) return on("catch");
        if (g.t < SCREAM) { turn(toMe(me), dt, 8); return; }
        mapAge -= dt;
        if (mapAge <= 0 || !chaseMap) { mapAge = 0.2; chaseMap = house.field(last, chaseMap); }
        const there = step(dt, chaseMap, last, CHASE * mad);
        if (me.hidden && dist(last, me.hidden) < 1) {
          // 숨는 것을 봤다: 끌어낸다
          if (there || dist(g, me.hidden) < 30) return on("catch");
        } else if ((there && unseen > 0.9) || unseen > 7) startSearch();
        return;
      }
      if (g.mode === "listen") {
        if (heard) { const l = dist(g, heard) || 1; turn({ x: (heard.x - g.x) / l, y: (heard.y - g.y) / l }, dt, 4); }
        if (g.t > 1.1) { enter("look"); go(heard ?? last); }
        return;
      }

      // 여기부터는 goal 로 걷고, 다 오면 잠깐 서 있는다
      const speed = (g.mode === "look" ? LOOK : g.mode === "search" ? 74 : g.mode === "stare" ? 88 : ROAM) * mad;
      const x = g.x, y = g.y;
      const there = step(dt, map, goal, speed);
      if (!there) {
        stuck = Math.hypot(g.x - x, g.y - y) < speed * dt * 0.1 ? stuck + dt : 0;
        if (stuck > 1.2) { enter("roam"); nextRoom(me); }
        return;
      }
      wait += dt;
      if (g.mode === "stare") {
        turn({ x: 0, y: -1 }, dt, 4);
        if (wait > 13) { enter("roam"); relief = 10; nextRoom(me); }
      } else if (g.mode === "look") {
        // 두리번
        turn({ x: Math.cos(g.t * 1.7), y: Math.sin(g.t * 1.7) }, dt, 3);
        if (wait > 2.2) { last = { ...goal }; startSearch(); }
      } else if (g.mode === "search") {
        const s = stops[0];
        if (s?.face) turn(s.face, dt, 4);
        else turn({ x: Math.cos(g.t * 2), y: Math.sin(g.t * 2) }, dt, 3);
        if (!s || wait > s.wait) {
          stops.shift();
          wait = 0;
          if (stops.length) go(stops[0].p);
          else { enter("roam"); relief = g.angry ? 3 : 12; nextRoom(me); }
        }
      } else if (wait > 1.4) nextRoom(me);
    },
  };
}
