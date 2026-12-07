import { ITEM_LIFE } from "./items";
import { clamp, hurtPlayer, ropeTouch } from "./rules";
import {
  BOSS_EVERY, BOSS_R, H, MAX_HEARTS, PLAYER_R, W,
  type Boss, type BossMode, type GameEvent, type State, type Vec,
} from "./types";

const WARN_TIME = 0.8;
const DASH_TIME = 0.7;
const INV_TIME = 1;
const TOUCH_CD = 1;
const KNOCK = 320;
const BOSS_SCORE = 10;

export const bossMaxHp = (level: number) => 5 + level * 2;
const chaseSpeed = (b: Boss) => 55 + b.level * 10;
const dashSpeed = (b: Boss) => 430 + b.level * 30;
const chaseTime = (b: Boss) => 3.2 - Math.min(1.2, b.level * 0.2);

/** 점수가 차면 보스 등장 (위에서 내려온다) */
export function maybeSpawnBoss(s: State, ev: GameEvent[]): void {
  if (s.boss || s.score < s.bossNext) return;
  const hp = bossMaxHp(s.bossLevel);
  s.boss = {
    x: W / 2, y: -BOSS_R, vx: 0, vy: 0, hp, maxHp: hp, level: s.bossLevel,
    target: Math.random() < 0.5 ? 0 : 1, mode: "enter", modeT: 0, dirX: 0, dirY: 1, inv: 0, touchCd: 0,
  };
  ev.push({ e: "bossIn" });
}

function setMode(b: Boss, mode: BossMode) {
  b.mode = mode;
  b.modeT = mode === "chase" ? chaseTime(b) : mode === "warn" ? WARN_TIME : mode === "dash" ? DASH_TIME : 0;
}

function knock(b: Boss, nx: number, ny: number) {
  b.vx = nx * KNOCK;
  b.vy = ny * KNOCK;
}

/** 쫓기 → (번쩍) 예고 → 돌진 → 다음 사람 쫓기 를 반복 */
export function updateBoss(s: State, dt: number, ev: GameEvent[], speedScale: number): void {
  const b = s.boss;
  if (!b || s.over) return;
  b.inv = Math.max(0, b.inv - dt);
  b.touchCd = Math.max(0, b.touchCd - dt);
  b.modeT -= dt;

  // 밀려나기
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const damp = Math.exp(-dt * 6);
  b.vx *= damp;
  b.vy *= damp;

  const target = s.players[b.target];
  switch (b.mode) {
    case "enter":
      b.y += 120 * dt;
      if (b.y >= BOSS_R + 40) setMode(b, "chase");
      break;
    case "chase":
      moveToward(b, target, chaseSpeed(b) * speedScale * dt);
      if (b.modeT <= 0) {
        const d = Math.hypot(target.x - b.x, target.y - b.y) || 1;
        b.dirX = (target.x - b.x) / d;
        b.dirY = (target.y - b.y) / d;
        setMode(b, "warn");
      }
      break;
    case "warn":
      if (b.modeT <= 0) setMode(b, "dash");
      break;
    case "dash": {
      const sp = dashSpeed(b) * speedScale * dt;
      b.x += b.dirX * sp;
      b.y += b.dirY * sp;
      const hitWall = b.x < BOSS_R || b.x > W - BOSS_R || b.y < BOSS_R || b.y > H - BOSS_R;
      if (b.modeT <= 0 || hitWall) endDash(b);
      break;
    }
  }
  if (b.mode !== "enter") {
    b.x = clamp(b.x, BOSS_R, W - BOSS_R);
    b.y = clamp(b.y, BOSS_R, H - BOSS_R);
  }

  touchPlayers(s, b, ev);
  if (s.boss && !s.over) ropeHit(s, b, ev);
}

function moveToward(b: Boss, p: Vec, step: number) {
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const k = Math.min(step, d) / d;
  b.x += dx * k;
  b.y += dy * k;
}

/** 돌진이 끝나면 다른 사람을 쫓는다 */
function endDash(b: Boss) {
  b.target = b.target === 0 ? 1 : 0;
  setMode(b, "chase");
}

function touchPlayers(s: State, b: Boss, ev: GameEvent[]) {
  if (b.touchCd > 0 || b.mode === "enter") return;
  s.players.forEach((p, i) => {
    if (b.touchCd > 0) return;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d >= PLAYER_R + BOSS_R * 0.85) return;
    b.touchCd = TOUCH_CD;
    knock(b, -dx / d, -dy / d);
    if (b.mode === "dash" || b.mode === "warn") endDash(b);
    if (s.effects.shield > 0) ev.push({ e: "block", x: p.x, y: p.y });
    else hurtPlayer(s, i as 0 | 1, ev);
  });
}

function ropeHit(s: State, b: Boss, ev: GameEvent[]) {
  if (b.inv > 0 || b.mode === "enter") return;
  const [pa, pb] = s.players;
  const q = ropeTouch(b, BOSS_R + 3, pa, pb, PLAYER_R + 6);
  if (!q) return;
  b.hp--;
  b.inv = INV_TIME;
  // 줄에서 먼 쪽으로 밀려난다
  let nx = b.x - q.x;
  let ny = b.y - q.y;
  const d = Math.hypot(nx, ny);
  if (d < 1) {
    nx = -(pb.y - pa.y);
    ny = pb.x - pa.x;
  }
  const n = Math.hypot(nx, ny) || 1;
  knock(b, nx / n, ny / n);
  if (b.mode === "dash" || b.mode === "warn") endDash(b);
  ev.push({ e: "bossHit", x: q.x, y: q.y });
  if (b.hp <= 0) defeat(s, b, ev);
}

/** 보스를 잡음: +10점, 하트(가득이면 방패) 떨어뜨림 */
function defeat(s: State, b: Boss, ev: GameEvent[]) {
  s.score += BOSS_SCORE;
  ev.push({ e: "bossDown", x: b.x, y: b.y });
  s.items.push({
    id: s.nextId++,
    kind: s.hearts < MAX_HEARTS ? "heart" : "shield",
    x: clamp(b.x, 60, W - 60),
    y: clamp(b.y, 80, H - 60),
    life: ITEM_LIFE,
  });
  s.boss = null;
  s.bossLevel++;
  s.bossNext = s.score + BOSS_EVERY;
  s.spawnIn = 1.5;
}
