import { updateItems, tickEffects } from "./items";
import {
  ENEMY_R, H, HEARTS, PLAYER_R, ROPE_LEN, ROPE_LONG, SPEED, W,
  type GameEvent, type State, type Vec,
} from "./types";

/** 줄 길이 제한을 넘었을 때 끌려가는 속도 */
const PULL = 400;
const SLOW = 0.4;

export function newState(round = 0): State {
  return {
    round,
    players: [
      { x: W / 2 - 90, y: H / 2 },
      { x: W / 2 + 90, y: H / 2 },
    ],
    enemies: [],
    items: [],
    effects: { rope: 0, slow: 0, shield: 0 },
    hearts: HEARTS,
    score: 0,
    time: 0,
    spawnIn: 1.2,
    itemIn: 6,
    nextId: 1,
    over: false,
  };
}

export const ropeMax = (s: State) => (s.effects.rope > 0 ? ROPE_LONG : ROPE_LEN);
export const enemySpeedScale = (s: State) => (s.effects.slow > 0 ? SLOW : 1);

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 내 캐릭터 이동. 방장·손님이 각자 자기 것을 움직인다 (상대에게서 줄 길이 이상 못 감). */
export function moveSelf(p: Vec, dir: Vec, other: Vec, max: number, dt: number): void {
  p.x = clamp(p.x + dir.x * SPEED * dt, PLAYER_R, W - PLAYER_R);
  p.y = clamp(p.y + dir.y * SPEED * dt, PLAYER_R, H - PLAYER_R);
  const dx = other.x - p.x;
  const dy = other.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > max) {
    const k = Math.min(d - max, PULL * dt) / d;
    p.x += dx * k;
    p.y += dy * k;
  }
}

/** 방장만 부른다. 손님 위치는 손님이 보낸 값을 그대로 쓴다. */
export function step(s: State, hostDir: Vec, guestPos: Vec, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.over) return ev;
  s.time += dt;
  tickEffects(s, dt);
  moveSelf(s.players[0], hostDir, s.players[1], ropeMax(s), dt);
  s.players[1] = {
    x: clamp(guestPos.x, PLAYER_R, W - PLAYER_R),
    y: clamp(guestPos.y, PLAYER_R, H - PLAYER_R),
  };
  spawnEnemies(s, dt);
  moveEnemies(s, dt);
  collide(s, ev);
  updateItems(s, dt, ev);
  return ev;
}

function spawnEnemies(s: State, dt: number) {
  s.spawnIn -= dt;
  if (s.spawnIn > 0) return;
  s.spawnIn = Math.max(0.35, 1.25 - s.time * 0.012);
  const from = edgePoint();
  const target = s.players[Math.random() < 0.5 ? 0 : 1];
  const speed = Math.min(230, 95 + s.time * 1.6);
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  s.enemies.push({ id: s.nextId++, ...from, vx: (dx / d) * speed, vy: (dy / d) * speed });
}

const OUT = ENEMY_R * 2;

function edgePoint(): Vec {
  switch (Math.floor(Math.random() * 4)) {
    case 0: return { x: Math.random() * W, y: -OUT };
    case 1: return { x: Math.random() * W, y: H + OUT };
    case 2: return { x: -OUT, y: Math.random() * H };
    default: return { x: W + OUT, y: Math.random() * H };
  }
}

/** 적을 속도대로 움직인다. 손님도 다음 상태가 올 때까지 이걸로 미리 움직인다. */
export function moveEnemies(s: State, dt: number): void {
  const k = enemySpeedScale(s) * dt;
  for (const e of s.enemies) {
    e.x += e.vx * k;
    e.y += e.vy * k;
  }
  const m = OUT * 3;
  s.enemies = s.enemies.filter((e) => e.x > -m && e.x < W + m && e.y > -m && e.y < H + m);
}

function collide(s: State, ev: GameEvent[]) {
  const [a, b] = s.players;
  s.enemies = s.enemies.filter((e) => {
    const who = s.players.findIndex((p) => Math.hypot(e.x - p.x, e.y - p.y) < PLAYER_R + ENEMY_R);
    if (who >= 0) {
      if (s.effects.shield > 0) {
        ev.push({ e: "block", x: e.x, y: e.y });
        return false;
      }
      s.hearts--;
      const p = s.players[who];
      ev.push({ e: "hit", x: p.x, y: p.y, who: who as 0 | 1 });
      if (s.hearts <= 0) s.over = true;
      return false;
    }
    if (onRope(e, a, b)) {
      s.score++;
      ev.push({ e: "cut", x: e.x, y: e.y });
      return false;
    }
    return true;
  });
}

/** 적이 줄에 닿았나. 사람 바로 옆 부분은 줄로 치지 않는다. */
function onRope(e: Vec, a: Vec, b: Vec): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const gap = PLAYER_R + ENEMY_R;
  if (len < gap * 2) return false;
  const t = ((e.x - a.x) * dx + (e.y - a.y) * dy) / (len * len);
  const along = t * len;
  if (along < gap || along > len - gap) return false;
  return Math.hypot(e.x - (a.x + dx * t), e.y - (a.y + dy * t)) < ENEMY_R + 3;
}
