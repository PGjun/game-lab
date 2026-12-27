import { alone } from "./doll";
import { hiddenIn, nookNear, pry } from "./hide";
import { inCage } from "./lift";
import { BOW, deckOf, DECKS, H, MID, type P, type Rnd, SHAFT } from "./map";
import { depthAt, FLOOD_FROM, SINK_AT } from "./sea";
import { emit, type Player, type Sim, take } from "./sim";
import { type Mover, pit, plunge, still, travel, upTo } from "./travel";

/**
 * 듣는 것. 눈이 없고 소리로만 안다.
 *  stand 가장 비싼 층(home)에 서서 콧노래만 (첫 소리까지) → roam 콧노래를 부르며 다닌다: 큰 소리만 듣는다. 자꾸 home 으로 돌아온다
 *  → hush 노래를 뚝 멈추고 귀를 기울인다: 걸음 소리도 멀리서 듣는다 → rush 소리 난 자리로 달려온다 → search 그 자리를 더듬는다
 * 더듬을 때는 가장 가까운 옷장이나 탁자 밑을 열어 본다. 허탕을 치면 떠나는 척하다가 뚝 멈춰 다시 듣고, 소리가 났던 곳들을 기억해 돌아온다. 승강기 소리가 나면 그것이 설 층으로 간다.
 * 소리 난 자리에서 움직이고 있으면 잡힌다. 멈춰 서 있으면 못 듣지만, 코앞이면 숨결로 안다:
 *  → notice 노래를 멈추고 그쪽을 가리킨다. NOTICE 초 뒤에도 곁에 있으면 덮친다. 그 전에 살금살금 물러나거나 숨으면 모른다
 * 물속 소리와 천둥 칠 때 소리는 못 듣는다.
 */
export const MOODS = ["stand", "roam", "hush", "rush", "search", "notice"] as const;
/** 가만히 있어도 알아차리는 거리 · 놓치는 거리 · 덮치기까지 (초) · 덮치며 쫓는 거리와 때 */
const NEAR = 60,
  LOSE = 90,
  NOTICE = 1.2,
  LUNGE = 260,
  LUNGE_T = 1.8,
  /** 다시 걸을 때 지키는 층으로 가는 몫 */ GUARD = 0.5;
export type Listener = Mover & {
  /** 지키는 층: 가장 비싼 층 (goods.ts 의 tiers) */ home: number;
  mode: (typeof MOODS)[number];
  t: number;
  pegT: number;
  stun: number;
  next: number;
  calm: number;
  /** calm: 한바탕하고 나면 잠깐 귀가 무디다 · 이번 셈에 난 소리들 · 고개(나팔) 방향 · 막 소리를 들은 자리 */
  ears: { x: number; y: number; k: number }[];
  head: number;
  /** 열어 볼 곳 · 그 앞에 선 때 · 허탕 친 수 · 떠나는 척하는 중 · 막 하나 잡았다 · 소리가 났던 곳들 */
  nook: number;
  peek: number;
  empty: number;
  feint: boolean;
  full: boolean;
  memo: P[];
  /** 알아차린 사람 */ sure: number;
};
export const newListener = (rnd: Rnd, home: number): Listener => ({
  home,
  x: 700 + rnd() * 500,
  y: home * H,
  face: rnd() < 0.5 ? 1 : -1,
  mode: "stand",
  t: 0,
  goal: { x: 800, y: home * H },
  ...still,
  pegT: 0,
  stun: 0,
  next: 9,
  calm: 0,
  ears: [],
  head: 0,
  nook: -1,
  peek: 0,
  empty: 0,
  feint: false,
  full: false,
  memo: [],
  sure: -1,
});
/** 콧노래를 부르는 중: 멀리서도 들려 어느 층이 비싼지 알려 준다 */
export const humming = (f: Listener): boolean => (f.mode === "roam" || f.mode === "stand") && f.stun <= 0;
/** 배 안에서 소리가 가는 거리: 층을 넘으면 많이 줄어든다 */
export const far = (a: P, b: P): number => Math.abs(a.x - b.x) + Math.abs(deckOf(a.y) - deckOf(b.y)) * 105;

function wander(s: Sim): P {
  const f = s.foe,
    live = s.players.filter((p) => !p.out && p.y > 40),
    near = live.length && s.rnd() < 0.55 ? live[Math.floor(s.rnd() * live.length)] : null;
  let low = DECKS - 1;
  while (low > 1 && depthAt(s.sea, { x: MID, y: low * H }) > 40) low--;
  // 잠기기 전까지 절반은 지키는 층으로 돌아온다
  if (f.home <= low && s.rnd() < GUARD) return { x: BOW[f.home] + 60 + s.rnd() * (SHAFT.x - BOW[f.home] - 140), y: f.home * H };
  // 나머지의 반은 사람이 있는 층 근처로 온다: 어딘가에 늘 있는 것이 아니라 곧 올 것 같게
  // 가끔은 소리가 났던 곳으로 돌아온다
  const past = f.memo.filter((q) => deckOf(q.y) <= low);
  if (past.length && s.rnd() < 0.3) {
    const q = past[Math.floor(s.rnd() * past.length)],
      e = deckOf(q.y);
    return { x: Math.max(BOW[e] + 50, Math.min(SHAFT.x - 50, q.x + (s.rnd() - 0.5) * 240)), y: e * H };
  }
  const d = Math.max(1, Math.min(low, near ? deckOf(near.y) + (s.rnd() < 0.7 ? 0 : s.rnd() < 0.5 ? 1 : -1) : deckOf(f.y) + (s.rnd() < 0.5 ? 1 : -1)));
  const x = near ? near.x + (s.rnd() - 0.5) * 700 : BOW[d] + 60 + s.rnd() * (SHAFT.x - BOW[d] - 140);
  return { x: Math.max(BOW[d] + 50, Math.min(SHAFT.x - 50, x)), y: d * H };
}
/** 하나 잡고 나면 흥얼거리며 멀리 떠난다: 그동안 친구가 구하러 올 수 있다 */
function sated(s: Sim): void {
  const f = s.foe,
    d = deckOf(f.y);
  set(s, "roam");
  let low = DECKS - 1;
  while (low > 1 && depthAt(s.sea, { x: MID, y: low * H }) > 40) low--;
  const e = Math.max(1, Math.min(low, d + (d > low / 2 ? -2 : 2)));
  f.goal = { x: f.x > MID ? BOW[e] + 80 : SHAFT.x - 80, y: e * H };
  f.next = 16;
  f.feint = false;
  f.empty = 0;
  f.full = false;
}
function set(s: Sim, mode: Listener["mode"]): void {
  const f = s.foe;
  f.mode = mode;
  f.t = 0;
  if (mode === "hush") emit(s, "hush", f);
  if (mode === "roam") {
    f.goal = wander(s);
    emit(s, "hum", f);
    f.next = 6 + s.rnd() * 6;
  }
}

function go(s: Sim, speed: number, dt: number): boolean {
  const f = s.foe,
    wet = Math.max(0, depthAt(s.sea, f)),
    r = travel(s, f, speed * (wet > 20 ? 0.6 : 1), dt, f.mode === "rush" ? "stairs" : "both");
  if (r.moved) peg(s, r.moved);
  return r.there;
}
function peg(s: Sim, m: number): void {
  const f = s.foe;
  f.pegT -= m;
  if (f.pegT < 0) {
    f.pegT = f.mode === "rush" ? 54 : 40;
    emit(s, "peg", f, f.mode === "rush" ? 2 : 1);
  }
}

/** 소리 난 자리에 왔다: 둘레를 더듬는다. 가까운 숨을 곳이 있으면 연다 */
function seek(s: Sim): void {
  const f = s.foe;
  set(s, "search");
  f.nook = nookNear(s, f.goal, 96)?.id ?? -1;
  f.peek = 0;
}
export function stepListener(s: Sim, dt: number): void {
  const f = s.foe,
    ears = f.ears;
  f.ears = [];
  f.t += dt;
  const fell = plunge(s, f, dt);
  f.moving = 0;
  if (fell) {
    f.nook = f.sure = -1;
    if (fell === "land") f.stun = 2.2;
    return;
  }
  f.calm = Math.max(0, f.calm - dt);
  const late = Math.max(0, (s.t - FLOOD_FROM) / (SINK_AT - FLOOD_FROM));
  if (f.stun > 0) {
    f.stun -= dt;
    if (f.stun <= 0) set(s, "hush");
    return;
  }
  // 다른 것들도 사는 배라 귀가 조금 무디다 (dull, 혼자면 더)
  // 귀: 노래할 때는 가까운 큰 소리만, 멈추면 세 배 넘게 멀리
  if (s.sea.deaf <= 0) {
    const gain = f.mode === "hush" || f.mode === "search" || f.mode === "notice" ? 3.4 : f.mode === "rush" ? 1.6 : f.mode === "stand" ? 1.2 : f.calm > 0 ? 0.4 : 1,
      dull = alone(s) ? 0.62 : 0.78;
    let best: P | null = null,
      how = 1;
    for (const e of ears) {
      if (e.y < 20 && e.k < 9000) continue;
      const q = far(e, f) / Math.max(1, e.k * gain * dull);
      if (q < how) {
        how = q;
        best = e;
      }
    }
    if (best) {
      const g = { x: best.x, y: deckOf(best.y) * H };
      if (f.mode === "rush") {
        if (f.t > 0.7 && f.sure < 0) f.goal = g;
      } else if (f.mode === "stand" && far(g, f) > 260) set(s, "hush");
      else {
        f.goal = g;
        emit(s, "heard", g);
        f.mode = "rush";
        f.t = 0;
        f.nook = f.sure = -1;
        f.feint = false;
        f.memo = [g, ...f.memo.filter((q) => far(q, g) > 160)].slice(0, 3);
        emit(s, "rush", f);
      }
    }
  }
  // 코앞에 있는 사람은 가만히 있어도 알아차린다. 막 하나 잡고 떠날 때는 모른다
  if ((f.mode === "roam" || f.mode === "hush" || f.mode === "search") && f.t > 0 && !f.full && f.calm <= 9 && f.stair < 0 && !f.inside && !pit(s, f)) {
    const p = s.players.find((q) => senses(s, q, NEAR));
    if (p) {
      set(s, "hush");
      f.mode = "notice";
      f.sure = p.id;
      f.nook = -1;
      f.feint = false;
    }
  }
  if (f.mode === "notice") {
    const p = s.players[f.sure];
    if (!senses(s, p, LOSE)) {
      f.sure = -1;
      f.mode = "hush";
      f.t = 0;
    } else {
      f.face = Math.sign(p.x - f.x) || f.face;
      // 친구 기기에는 조금 늦게 보이니 그만큼 더 기다린다
      if (f.t > NOTICE + p.lag) {
        f.mode = "rush";
        f.t = 0.7;
        f.goal = { x: p.x, y: f.y };
        emit(s, "rush", f);
      }
    }
  } else if (f.mode === "stand") {
    if (s.t > 38) set(s, "roam");
  } else if (f.mode === "roam") {
    f.next -= dt;
    const there = go(s, 58 + late * 26, dt);
    if (f.next < 0 && f.stair < 0 && !f.inside) set(s, "hush");
    else if (there) {
      if (f.t > 1.2) set(s, s.rnd() < 0.5 ? "hush" : "roam");
    }
  } else if (f.mode === "hush") {
    if (f.stair >= 0 || f.inside || pit(s, f)) go(s, 60, dt);
    else if (f.t > (f.feint ? 4.2 : 2.6) + late * 1.2) {
      f.feint = false;
      set(s, "roam");
    }
  } else if (f.mode === "rush") {
    if (f.sure >= 0) {
      const p = s.players[f.sure];
      if (f.t < 0.7 + LUNGE_T && senses(s, p, LUNGE)) f.goal = { x: p.x, y: f.y };
      else f.sure = -1;
    }
    if (f.t > 0.7 && go(s, 205 + late * 25, dt)) seek(s);
    if (f.t > 9) set(s, "search");
  } else if (f.nook >= 0 && f.t >= 0) {
    const n = s.nooks[f.nook];
    f.goal = { x: n.x, y: n.y };
    if (Math.abs(f.x - n.x) > 10) {
      if (f.t < 4) go(s, 74, dt);
      else f.nook = -1;
    } else if ((f.peek += dt) > 1) {
      f.nook = -1;
      f.t = 1;
      const q = hiddenIn(s, n),
        p = q && !q.nookLoud ? undefined : pry(s, n); // 조용히 들어간 사람은 코앞에 서 있다가도 모르고 간다
      if (p) {
        take(s, p, "caught");
        f.t = -0.6;
        f.calm = 24;
        f.full = true;
      }
    }
  } else if (f.full && f.t > 0.8) sated(s);
  else if (f.t > 2.8) {
    f.calm = Math.max(f.calm, Math.max(4, 9 - f.empty * 2));
    f.empty++;
    set(s, "roam");
    // 떠나는 척: 조금 걸어가다 뚝 멈춘다
    if (f.empty % 2 === 1) {
      const d = deckOf(f.y);
      f.goal = { x: Math.max(BOW[d] + 50, Math.min(SHAFT.x - 50, f.x + (f.x > (BOW[d] + SHAFT.x) / 2 ? -1 : 1) * 260)), y: d * H };
      f.next = 2 + s.rnd();
      f.feint = true;
    }
  }
  // 너무 깊으면 위로
  if (f.mode !== "rush" && f.stair < 0 && !f.inside && depthAt(s.sea, f) > 60 && deckOf(f.y) > 1 && deckOf(f.goal.y) >= deckOf(f.y)) {
    f.goal = { x: f.x, y: (deckOf(f.y) - 1) * H };
    f.mode = "roam";
    f.next = 8;
  }
  f.head += ((f.mode === "hush" || f.mode === "search" ? Math.sin(f.t * 1.9) * 0.9 : f.mode === "rush" ? 0.35 : f.mode === "notice" ? 0.6 : 0) - f.head) * Math.min(1, dt * 5);
  for (const p of s.players)
    if (reach(s, p)) {
      take(s, p, "caught");
      f.mode = "search";
      f.nook = f.sure = -1;
      f.t = -0.6;
      f.calm = 24;
      f.full = true;
      break;
    }
}
/** 숨결이 닿는 자리에 있나: 숨었거나, 물속이거나, 등불이 꺼졌거나, 닫힌 문 너머면 모른다 */
function senses(s: Sim, p: Player, r: number): boolean {
  const f = s.foe,
    dy = f.y - p.y;
  return !(p.out || p.taken > 0 || p.nook >= 0 || p.dark > 0 || p.under || p.doll || onTop(p)) && Math.abs(p.x - f.x) < r && dy > -30 && dy < 96 && upTo(s, f, p.x) === p.x;
}
function reach(s: Sim, p: Player): boolean {
  const f = s.foe;
  if (p.nook >= 0 || p.out || p.taken > 0 || p.dark > 0 || p.under || onTop(p) || f.mode === "stand") return false;
  const dx = Math.abs(p.x - f.x),
    dy = f.y - p.y;
  if (dx > 34 || dy < -30 || dy > 96) return false;
  if (f.mode === "rush" && f.sure === p.id && dx < 26) return true;
  // 멈춰 선 사람은 못 찾는다
  if (p.still > 0.3) return false;
  // 달려와 더듬는 자리이거나, 코앞에서 움직였다. 살금살금 걸으면 거의 닿아야 안다
  if ((f.mode === "search" && f.t < 0.5 && f.t >= 0 && dx < 32) || (f.mode === "rush" && f.t > 0.7 && Math.abs(f.goal.x - p.x) < 26 && dx < 20)) return true;
  return dx < (p.ground && Math.abs(p.vx) < 84 ? 15 : 27) && (Math.abs(p.vx) > 40 || p.stair >= 0 || (!p.ground && !inCage(s.lift, p)));
}
const onTop = (p: P): boolean => p.y < 20;
