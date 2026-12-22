import { BEAM } from "./light";
import type { Pose } from "./school-run";
import { chairOf, dist, FAR, type Field, type P, ROOM_IDS, roomAt, type School } from "./school-map";

/**
 * 선생님 (그림·소리 없음). 손전등이 몸에 닿아 있는 동안은 멈춘다. 앞장 기기에서만 움직인다.
 * 오는 방식은 넷이다 (`Kind`, 고르는 곳 school-visits.ts): 끝까지 쫓기 · 발소리만 · 멀리서 지켜보기 · 뒤지는 사람 등 뒤에 서 있기.
 * 쫓다가도 오래 비추거나 한동안 못 보면 물러간다. 종이 치면 비춰도 느리게 걷는다.
 */
export const MODES = ["away", "still", "walk", "heard", "watch", "behind"] as const;
export type Mode = (typeof MODES)[number];
export type Kind = "chase" | "heard" | "watch" | "behind";
/** 몸이 거기 있나 (발소리뿐이면 없다) */
export const bodily = (m: Mode): boolean => m !== "away" && m !== "heard";

/** 다가오는 빠르기 (px/초): 늘 같다 · 종이 친 뒤 (비추는 동안). 걷기 100 · 달리기 182 */
const SPEED = { walk: 115, bell: 138, bellLit: 38 };
/** 불이 떨어지고 움직이기까지 · 이만큼 비추면 사라진다 (한 명 늘 때마다 더 버틴다: 번갈아 비춰야 한다) · 잡히는 거리 */
const WAIT = 0.25;
const PATIENCE = 4.4;
const PATIENCE_MORE = 2.2;
const GRAB = 23;
/** 다시 나타날 때 사람한테서 떨어진 걸음 거리 (한 명 늘 때마다 가까워진다) */
const BACK = 620;
const BACK_LESS = 70;
/** 못 본 지 이만큼이면 마지막으로 본 데로 간다 · 이만큼이면 물러간다 (초) */
const BLIND = 0.8;
const LOSE = 4;
/** 발소리만: 이만큼 다가와서 뚝 그친다 */
const HUSH = 52;
/** 지켜보기: 떨어진 거리 · 비추면 사라지기까지 · 아무도 안 비추면 이만큼 서 있는다 · 그대로 쫓아올 몫 */
const WATCH = { near: 130, far: 245, seen: 0.45, stay: 8, turn: 0.35 };
/** 등 뒤: 뒤지기 시작하고 이만큼 뒤에 · 떨어진 거리 · 돌아본 뒤 봐주는 초 · 비추면 사라지기까지 · 뒤질 때까지 기다리는 초 */
const BEHIND = { after: 1.2, gap: [48, 40], grace: 1.1, seen: 0.7, wait: 14 };
/** 누구한테 갈지 다시 고르는 초 */
const PICK = 4;

export type TeacherEvent = "woke" | "vanish" | "catch";
export type Prey = Pose & { seat: number };

/** 손전등이 그 자리에 닿나 */
export function lights(house: School, p: Pose, at: P, spread = 0.52): boolean {
  if (!p.lamp) return false;
  const d = dist(p, at);
  if (d < 14) return true;
  if (d > BEAM * 0.98) return false;
  const off = Math.atan2(at.y - p.y, at.x - p.x) - p.ang;
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < spread + 12 / d && house.sees(p, at);
}

export type Teacher = ReturnType<typeof createTeacher>;
export function createTeacher(house: School, on: (e: TeacherEvent, seat: number) => void) {
  const g = { x: 1100, y: 400, face: { x: 1, y: 0 } as P, mode: "away" as Mode, target: -1, lit: false, moving: false };
  let held = 0, dark = 0, seenT = 0, pickT = 0, mapT = 0, rest = 0;
  let map: Field | undefined;
  /** 이번에 누구든 봤나 · 못 본 초 · 마지막으로 본 자리 · 이 방식으로 있은 초 · 비춰지면 쫓아올 셈인가 */
  let met = false, blind = 0, stood = 0, sly = false;
  let last: P = { x: 0, y: 0 };
  /** 사람마다 뒤지고 있은 초 */
  const digging = new Map<number, number>();

  function choose(preys: readonly Prey[]): void {
    const from = house.field(g);
    const apart = (p: Prey) => Math.min(260, ...preys.filter((q) => q !== p).map((q) => dist(p, q)));
    // 가까운 사람, 그중에서도 혼자 떨어진 사람
    const best = preys.map((p) => ({ p, v: house.at(from, p) - apart(p) * 0.9 - (p.seat === g.target ? 90 : 0) })).sort((a, b) => a.v - b.v)[0];
    if (best && best.p.seat !== g.target) { g.target = best.p.seat; mapT = 0; }
    pickT = PICK;
  }
  /** 아무도 못 보는, 알맞게 떨어진 자리 */
  function lair(preys: readonly Prey[], players: number): P {
    const maps = preys.map((p) => house.field(p));
    let best: P = { x: 1240, y: 400 }, score = -FAR;
    for (const id of ROOM_IDS) for (let i = 0; i < 2; i++) {
      const p = house.somewhere(id);
      const d = Math.min(...maps.map((m) => house.at(m, p)));
      const v = -Math.abs(d - BACK + BACK_LESS * (players - 1)) - (preys.some((q) => house.sees(q, p)) ? 900 : 0) + Math.random() * 120;
      if (d < FAR && v > score) { score = v; best = p; }
    }
    return best;
  }
  const place = (p: P): void => { g.x = p.x; g.y = p.y; held = dark = blind = stood = 0; met = false; g.moving = false; };
  function leave(): void { g.mode = "away"; g.target = -1; g.moving = g.lit = false; }
  function hunt(pause: number): void { g.mode = "walk"; rest = pause; held = dark = blind = stood = 0; met = false; }
  const face = (p: P): void => { const l = dist(p, g) || 1; g.face = { x: (p.x - g.x) / l, y: (p.y - g.y) / l }; };
  /** 그 사람에게 보이지만 아무 불도 안 닿은 자리 */
  function perch(preys: readonly Prey[], who: Prey): P | null {
    const at: P[] = house.doors.map((d) => ({ x: d.gap.x + d.gap.w / 2, y: d.gap.y + d.gap.h / 2 }));
    for (const id of ROOM_IDS) for (let i = 0; i < (id === "corr" ? 14 : 3); i++) at.push(house.somewhere(id));
    const ok = at.filter((p) => { const d = dist(p, who); return d > WATCH.near && d < WATCH.far && house.free(p, 12) && house.sees(who, p) && !preys.some((q) => lights(house, q, p, 0.7)); });
    return ok[Math.floor(Math.random() * ok.length)] ?? null;
  }
  /** 뒤지는 사람 바로 뒤 */
  function back(p: P): P | null {
    for (const gap of BEHIND.gap) for (const dx of [0, 14, -14, 26, -26, 36, -36]) { const q = { x: p.x + dx, y: p.y + Math.sqrt(gap ** 2 - dx * dx) }; if (house.free(q, 12) && house.sees(p, q)) return q; }
    return null;
  }
  function walkTo(goal: P, speed: number, dt: number): void {
    if ((mapT -= dt) <= 0 || !map) { mapT = 0.2; map = house.field(goal, map); }
    const n = house.toward(map, g, goal);
    const l = dist(g, n);
    if (l < 0.5) return;
    const dir = { x: (n.x - g.x) / l, y: (n.y - g.y) / l };
    const door = house.doors.find((d) => !d.arch && d.open < 0.9 && g.x > d.gap.x - 30 && g.x < d.gap.x + d.gap.w + 30 && g.y > d.gap.y - 28 && g.y < d.gap.y + d.gap.h + 28);
    const len = Math.min(l, speed * (door ? 0.45 : 1) * dt);
    g.x += dir.x * len;
    g.y += dir.y * len;
    g.face = dir;
    g.moving = true;
  }

  return {
    g,
    /** 복도 끝에 돌아서 있다: 누가 비추거나 다가올 때까지 */
    stand(p: P, face: P): void { place(p); g.face = face; g.mode = "still"; },
    /** 정한 방식으로 온다. 설 자리가 없거나 아직 때가 아니면 null, 왔으면 그 방식 */
    appear(kind: Kind, preys: readonly Prey[], players: number, waited: number): Kind | null {
      if (!preys.length) return null;
      if (kind === "watch") {
        const who = preys[Math.floor(Math.random() * preys.length)], p = perch(preys, who);
        if (p) { place(p); g.target = who.seat; g.mode = "watch"; sly = Math.random() < WATCH.turn; face(who); return "watch"; }
        kind = "heard";
      }
      if (kind === "behind") {
        const who = preys.find((p) => (digging.get(p.seat) ?? 0) > BEHIND.after), p = who && back(who);
        if (who && p) { place(p); g.target = who.seat; g.mode = "behind"; face(who); return "behind"; }
        if (waited < BEHIND.wait) return null;
        kind = "chase";
      }
      place(lair(preys, players));
      g.mode = kind === "heard" ? "heard" : "walk";
      rest = 1.2;
      choose(preys);
      return kind;
    },
    /** 종이 쳤다: 교탁에 선다 */
    podium(): void { place({ x: 192, y: 130 }); g.face = { x: 0, y: 1 }; g.mode = "walk"; rest = 2.2; pickT = 0; },
    vanish: leave,
    resume(at: { x: number; y: number; face: P; mode: Mode; target: number }): void { place(at); g.face = at.face; g.mode = at.mode; g.target = at.target; rest = 1; },
    /** players: 아직 이어져 있는 사람 수 */
    update(dt: number, preys: readonly Prey[], o: { players: number; bell: boolean }): void {
      for (const p of preys) digging.set(p.seat, p.busy?.startsWith("search") ? (digging.get(p.seat) ?? 0) + dt : 0);
      g.moving = false;
      if (g.mode === "away") { g.lit = false; return; }
      if (!preys.length) { g.lit = false; if (g.mode !== "walk" && g.mode !== "still") leave(); return; }
      const lit = preys.some((p) => lights(house, p, g));
      g.lit = lit && g.mode !== "heard";
      stood += dt;
      const prey = preys.find((p) => p.seat === g.target);
      switch (g.mode) {
        case "still":
          if (lit) seenT += dt;
          // 처음 본 순간에는 그대로 서 있는다. 눈을 뗀 뒤에 움직인다
          else if (seenT > 0.4 || stood > 26 || preys.some((p) => dist(p, g) < 170)) { hunt(0.4); choose(preys); on("woke", g.target); }
          return;
        case "heard":
          // 불을 비추면 아무도 없다. 다 와서도 아무 일이 없다
          if (!prey || lit || stood > 16 || (dist(prey, g) < HUSH && house.sees(g, prey))) return leave();
          if (stood > rest) walkTo(prey, SPEED.walk, dt);
          return;
        case "watch":
          if (lit) held += dt;
          if (held > WATCH.seen) { if (sly) { sly = false; hunt(0); choose(preys); } else { on("vanish", g.target); leave(); } }
          else if (!lit && stood > WATCH.stay) { if (sly) { hunt(0); choose(preys); } else leave(); }
          return;
        case "behind":
          if (!prey) return leave();
          if (lit) held += dt;
          if (held > BEHIND.seen) { on("vanish", g.target); return leave(); }
          if (prey.busy?.startsWith("search")) stood = 0;
          if (!lit && stood > BEHIND.grace) hunt(0);
          return;
      }
      rest -= dt;
      if (lit) {
        dark = 0;
        held += dt;
        if (!o.bell) {
          if (held > PATIENCE + PATIENCE_MORE * (o.players - 1)) { on("vanish", g.target); leave(); }
          return;
        }
      } else {
        dark += dt;
        held = Math.max(0, held - dt * 0.25);
      }
      if (rest > 0 || (!lit && dark < WAIT)) return;
      if ((pickT -= dt) <= 0 || !prey) choose(preys);
      const me = preys.find((p) => p.seat === g.target)!;
      const near = preys.find((p) => dist(p, g) < GRAB && house.sees(g, p));
      if (near) return on("catch", near.seat);
      if (o.bell) return walkTo(me, lit ? SPEED.bellLit : SPEED.bell, dt);
      if (house.sees(g, me)) { met = true; blind = 0; last = { x: me.x, y: me.y }; }
      else if (met && (blind += dt) > LOSE) return leave();
      walkTo(blind > BLIND ? last : me, SPEED.walk, dt);
    },
  };
}
/** 앉혀진 사람이 깨어나 서는 자리 */
export const besideDesk = (house: School, i: number): P => {
  const c = chairOf(i);
  for (const [dx, dy] of [[0, 16], [32, 0], [-32, 0], [32, 16], [-32, 16], [0, -52]]) { const p = { x: c.x + dx, y: c.y + dy }; if (roomAt(p) === "class" && house.free(p)) return p; }
  return { x: 344, y: 264 };
};
