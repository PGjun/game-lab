import { maybeSpawnBoss, updateBoss } from "./boss";
import { updateItems, tickEffects } from "./items";
import { clamp, hurtPlayer, ropeTouch } from "./rules";
import {
  BOSS_EVERY, ENEMY_R, H, HEARTS, PLAYER_R, ROPE_LEN, ROPE_LONG, SPEED, W,
  type GameEvent, type State, type Vec,
} from "./types";

/** 보스가 있을 때 일반 적이 나오는 간격 배율 (적게) */
const BOSS_SPAWN_GAP = 2.5;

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
    boss: null,
    bossNext: BOSS_EVERY,
    bossLevel: 0,
    effects: { rope: 0, slow: 0, shield: 0 },
    hearts: HEARTS,
    score: 0,
    heat: 0,
    spawnIn: 1.2,
    itemIn: 6,
    nextId: 1,
    over: false,
  };
}

export const ropeMax = (s: State) => (s.effects.rope > 0 ? ROPE_LONG : ROPE_LEN);
export const enemySpeedScale = (s: State) => (s.effects.slow > 0 ? SLOW : 1);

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
  if (!s.boss) s.heat += dt;
  tickEffects(s, dt);
  moveSelf(s.players[0], hostDir, s.players[1], ropeMax(s), dt);
  s.players[1] = {
    x: clamp(guestPos.x, PLAYER_R, W - PLAYER_R),
    y: clamp(guestPos.y, PLAYER_R, H - PLAYER_R),
  };
  maybeSpawnBoss(s, ev);
  spawnEnemies(s, dt);
  moveEnemies(s, dt);
  collide(s, ev);
  updateBoss(s, dt, ev, enemySpeedScale(s));
  updateItems(s, dt, ev);
  return ev;
}

/** 난이도: heat 에 따라 천천히 빨라진다. 보스 중에는 적게 나온다. */
function spawnEnemies(s: State, dt: number) {
  s.spawnIn -= dt;
  if (s.spawnIn > 0) return;
  const gap = Math.max(0.45, 1.25 - s.heat * 0.009);
  s.spawnIn = s.boss ? gap * BOSS_SPAWN_GAP : gap;
  const from = edgePoint();
  const target = s.players[Math.random() < 0.5 ? 0 : 1];
  const speed = Math.min(210, 95 + s.heat * 1.2);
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
      hurtPlayer(s, who as 0 | 1, ev);
      return false;
    }
    if (ropeTouch(e, ENEMY_R + 3, a, b, PLAYER_R + ENEMY_R)) {
      s.score++;
      ev.push({ e: "cut", x: e.x, y: e.y });
      return false;
    }
    return true;
  });
}

