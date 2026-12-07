import {
  AMMO, ARENA, BIG_CD, BIG_R, BIG_SPEED, DASH_SPEED, DODGE_SPEED, END_TIME, FAN_ANGLE, FAN_CD, HEARTS, HURT_INV,
  NUT_R, NUT_SPEED, RAIL, RAIL_SPEED, READY_TIME, RELOAD, ROUND_TIME, SPEED_UP, STAR_LIFE, STAR_MAX, STAR_POINTS,
  STAR_R, W, H, dodgerOf, roundScore,
  type Ball, type BallKind, type GameEvent, type Move, type State, type Vec,
} from "./types";
import { BLOB_R } from "@party/art";

const CENTER: Vec = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2 };
/** 던지는 쪽 처음 자리: 아래 모래길 가운데 */
const RAIL_START: Vec = { x: CENTER.x, y: RAIL.y + RAIL.h };

function startPositions(round: 0 | 1): [Vec, Vec] {
  const d = dodgerOf(round);
  const p: [Vec, Vec] = [{ ...RAIL_START }, { ...RAIL_START }];
  p[d] = { ...CENTER };
  return p;
}

function resetRound(s: State, round: 0 | 1): void {
  s.round = round;
  s.phase = "ready";
  s.timer = READY_TIME;
  s.players = startPositions(round);
  s.hearts = HEARTS;
  s.inv = 0;
  s.ammo = AMMO;
  s.reload = 0;
  s.cdBig = BIG_CD / 2;
  s.cdFan = FAN_CD / 2;
  s.balls = [];
  s.stars = [];
  s.starIn = 4;
  s.alive = 0;
  s.bonus = 0;
}

export function newState(game = 0): State {
  const s = { game, scores: [null, null], nextId: 1 } as unknown as State;
  resetRound(s, 0);
  return s;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 피하는 쪽 이동 (울타리 안) */
export function moveDodger(p: Vec, dir: Vec, dashing: Vec | null, dt: number): void {
  const v = dashing ? { x: dashing.x * DASH_SPEED, y: dashing.y * DASH_SPEED } : { x: dir.x * DODGE_SPEED, y: dir.y * DODGE_SPEED };
  p.x = clamp(p.x + v.x * dt, ARENA.x + BLOB_R, ARENA.x + ARENA.w - BLOB_R);
  p.y = clamp(p.y + v.y * dt, ARENA.y + BLOB_R, ARENA.y + ARENA.h - BLOB_R);
}

/** 던지는 쪽 이동: 모래길(네모 둘레) 위로만 */
export function moveAttacker(p: Vec, dir: Vec, dt: number): void {
  const x = clamp(p.x + dir.x * RAIL_SPEED * dt, RAIL.x, RAIL.x + RAIL.w);
  const y = clamp(p.y + dir.y * RAIL_SPEED * dt, RAIL.y, RAIL.y + RAIL.h);
  // 가장 가까운 변에 붙인다
  const d = [x - RAIL.x, RAIL.x + RAIL.w - x, y - RAIL.y, RAIL.y + RAIL.h - y];
  const m = Math.min(...d);
  p.x = x;
  p.y = y;
  if (m === d[0]) p.x = RAIL.x;
  else if (m === d[1]) p.x = RAIL.x + RAIL.w;
  else if (m === d[2]) p.y = RAIL.y;
  else p.y = RAIL.y + RAIL.h;
}

/** 날아가는 공 (손님도 다음 상태까지 미리 움직인다) */
export function moveBalls(balls: Ball[], dt: number): void {
  for (const b of balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
}

const out = (b: Ball) => b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60;

/** 피하는 쪽 몸에 닿은 공 */
export function findHit(balls: Ball[], p: Vec, skip?: Set<number>): Ball | undefined {
  return balls.find((b) => !skip?.has(b.id) && Math.hypot(b.x - p.x, b.y - p.y) < b.r + BLOB_R - 3);
}

function endRound(s: State): void {
  s.scores[dodgerOf(s.round)] = roundScore(s);
  s.phase = "end";
  s.timer = END_TIME;
  s.balls = [];
  s.stars = [];
}

/** 방장만: 한 프레임 진행 */
export function step(s: State, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  s.timer -= dt;

  if (s.phase === "ready") {
    if (s.timer <= 0) {
      s.phase = "play";
      s.timer = ROUND_TIME;
    }
    return ev;
  }
  if (s.phase === "end") {
    if (s.timer <= 0) {
      if (s.round === 0) resetRound(s, 1);
      else s.phase = "final";
    }
    return ev;
  }
  if (s.phase !== "play") return ev;

  s.alive += dt;
  s.inv = Math.max(0, s.inv - dt);
  s.cdBig = Math.max(0, s.cdBig - dt);
  s.cdFan = Math.max(0, s.cdFan - dt);
  if (s.ammo < AMMO) {
    s.reload += dt;
    if (s.reload >= RELOAD) {
      s.reload = 0;
      s.ammo++;
    }
  }

  moveBalls(s.balls, dt);
  s.balls = s.balls.filter((b) => !out(b));

  // 별: 가끔 생기고, 먹으면 점수
  const dp = s.players[dodgerOf(s.round)];
  s.starIn -= dt;
  if (s.starIn <= 0) {
    s.starIn = 5 + Math.random() * 2;
    if (s.stars.length < STAR_MAX) {
      const m = 40;
      s.stars.push({
        id: s.nextId++,
        x: ARENA.x + m + Math.random() * (ARENA.w - m * 2),
        y: ARENA.y + m + Math.random() * (ARENA.h - m * 2),
        life: STAR_LIFE,
      });
    }
  }
  for (const st of s.stars) {
    st.life -= dt;
    if (Math.hypot(st.x - dp.x, st.y - dp.y) < STAR_R + BLOB_R) {
      st.life = 0;
      s.bonus += STAR_POINTS;
      ev.push({ e: "star", x: st.x, y: st.y });
    }
  }
  s.stars = s.stars.filter((st) => st.life > 0);

  if (s.timer <= 0) {
    s.timer = 0;
    endRound(s);
  }
  return ev;
}

/** 피하는 쪽이 맞음 (방장이 피하면 방장이, 손님이 피하면 손님이 알려 준다) */
export function applyHit(s: State, id: number): GameEvent[] {
  if (s.phase !== "play" || s.inv > 0) return [];
  s.balls = s.balls.filter((b) => b.id !== id);
  s.hearts--;
  s.inv = HURT_INV;
  const p = s.players[dodgerOf(s.round)];
  if (s.hearts <= 0) endRound(s);
  return [{ e: "hit", x: p.x, y: p.y }];
}

function spawn(s: State, kind: BallKind, from: Vec, dir: Vec): void {
  const speed = (kind === "big" ? BIG_SPEED : NUT_SPEED) * (1 + SPEED_UP * (1 - s.timer / ROUND_TIME));
  s.balls.push({
    id: s.nextId++, kind, x: from.x, y: from.y,
    vx: dir.x * speed, vy: dir.y * speed, r: kind === "big" ? BIG_R : NUT_R,
  });
}

const rotate = (v: Vec, a: number): Vec => ({
  x: v.x * Math.cos(a) - v.y * Math.sin(a),
  y: v.x * Math.sin(a) + v.y * Math.cos(a),
});

/** 기술을 지금 쓸 수 있나 */
export function ready(s: State, m: Move): boolean {
  if (s.phase !== "play") return false;
  if (m === "nut") return s.ammo > 0;
  if (m === "big") return s.cdBig <= 0;
  return s.cdFan <= 0;
}

/** 던지기. aim 이 없으면 피하는 쪽을 겨눈다 */
export function throwBall(s: State, m: Move, aim?: Vec): GameEvent[] {
  if (!ready(s, m)) return [];
  const from = s.players[1 - dodgerOf(s.round)];
  const target = s.players[dodgerOf(s.round)];
  let dir = aim ?? { x: target.x - from.x, y: target.y - from.y };
  const len = Math.hypot(dir.x, dir.y);
  if (len < 0.01) return [];
  dir = { x: dir.x / len, y: dir.y / len };

  if (m === "nut") {
    s.ammo--;
    spawn(s, "nut", from, dir);
  } else if (m === "big") {
    s.cdBig = BIG_CD;
    spawn(s, "big", from, dir);
  } else {
    s.cdFan = FAN_CD;
    for (const a of [-FAN_ANGLE, 0, FAN_ANGLE]) spawn(s, "nut", from, rotate(dir, a));
  }
  return [{ e: "throw", x: from.x, y: from.y, kind: m === "big" ? "big" : "nut" }];
}

/** 최종 승자: 0/1, 비기면 -1 */
export function winner(s: State): -1 | 0 | 1 {
  const [a, b] = s.scores;
  if (a === null || b === null || a === b) return -1;
  return a > b ? 0 : 1;
}
