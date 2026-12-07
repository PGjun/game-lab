import { BLOB_R } from "@party/art";
import {
  APPLE_EVERY, APPLE_LIFE, APPLE_R, BOSS_HP, BOSS_R, BOSS_SPEED, BURST_N, BURST_SPEED, CHARGE_GO, CHARGE_SPEED,
  CHARGE_WIND, END_TIME, H, HERO_HP, HERO_SPEED, HURT_INV, RAGE_CD, RAGE_SPEED, READY_TIME, ROLL_SPEED, ROUND_TIME, SHOT_SPEED,
  SHIELD_TIME, SHOT_SPREAD, SKILL_CD, SKILLS, SLAM_WIND, SPIKE_R, SPIN_DMG, W, heroOf, heroScore, raging,
  type GameEvent, type HeroAttack, type Skill, type Spike, type State, type Vec,
} from "./types";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const norm = (v: Vec): Vec => {
  const d = Math.hypot(v.x, v.y);
  return d < 0.001 ? { x: 0, y: 1 } : { x: v.x / d, y: v.y / d };
};
const rotate = (v: Vec, a: number): Vec => ({
  x: v.x * Math.cos(a) - v.y * Math.sin(a),
  y: v.x * Math.sin(a) + v.y * Math.cos(a),
});

function startPositions(round: 0 | 1): [Vec, Vec] {
  const h = heroOf(round);
  const p: [Vec, Vec] = [{ x: W / 2, y: H * 0.3 }, { x: W / 2, y: H * 0.3 }];
  p[h] = { x: W / 2, y: H * 0.8 };
  return p;
}

function resetRound(s: State, round: 0 | 1): void {
  s.round = round;
  s.phase = "ready";
  s.timer = READY_TIME;
  s.players = startPositions(round);
  s.heroHp = HERO_HP;
  s.heroInv = 0;
  s.shield = 0;
  s.bossHp = BOSS_HP;
  s.cd = { shot: 0, slam: 2, charge: 3, burst: 5 };
  s.slam = null;
  s.charge = null;
  s.spikes = [];
  s.apples = [];
  s.appleIn = APPLE_EVERY;
  s.dmg = 0;
}

export function newState(game = 0): State {
  const s = { game, scores: [null, null], nextId: 1 } as unknown as State;
  resetRound(s, 0);
  return s;
}

/** 울타리 안에 가둔다 */
export function keepIn(p: Vec, r: number): void {
  p.x = clamp(p.x, r, W - r);
  p.y = clamp(p.y, r, H - r);
}

/** 용사 이동 (구르는 중이면 그 방향으로 빠르게) */
export function moveHero(p: Vec, dir: Vec, roll: Vec | null, dt: number): void {
  const sp = roll ? ROLL_SPEED : HERO_SPEED;
  const d = roll ?? dir;
  p.x += d.x * sp * dt;
  p.y += d.y * sp * dt;
  keepIn(p, BLOB_R);
}

/** 보스 이동. charging 이면 돌진 */
export function moveBoss(p: Vec, dir: Vec, charging: Vec | null, dt: number): void {
  const sp = charging ? CHARGE_SPEED : BOSS_SPEED;
  const d = charging ?? dir;
  p.x += d.x * sp * dt;
  p.y += d.y * sp * dt;
  keepIn(p, BOSS_R);
}

export function moveSpikes(spikes: Spike[], dt: number): void {
  for (const k of spikes) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
  }
}

/** 용사 몸에 닿은 가시 */
export function findSpike(spikes: Spike[], p: Vec, skip?: Set<number>): Spike | undefined {
  return spikes.find((k) => !skip?.has(k.id) && Math.hypot(k.x - p.x, k.y - p.y) < SPIKE_R + BLOB_R - 3);
}

/** 용사가 보스 몸에 부딪혔나 */
export const touchingBoss = (hero: Vec, boss: Vec) => Math.hypot(hero.x - boss.x, hero.y - boss.y) < BOSS_R + BLOB_R - 12;

function endRound(s: State): void {
  s.scores[heroOf(s.round)] = heroScore(s);
  s.phase = "end";
  s.timer = END_TIME;
  s.spikes = [];
  s.apples = [];
  s.slam = null;
  s.charge = null;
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

  s.heroInv = Math.max(0, s.heroInv - dt);
  s.shield = Math.max(0, s.shield - dt);
  for (const a of SKILLS) s.cd[a] = Math.max(0, s.cd[a] - dt);

  moveSpikes(s.spikes, dt);
  s.spikes = s.spikes.filter((k) => k.x > -20 && k.x < W + 20 && k.y > -20 && k.y < H + 20);

  if (s.slam) {
    s.slam.t -= dt;
    if (s.slam.t <= 0) {
      ev.push({ e: "slam", x: s.slam.x, y: s.slam.y });
      s.slam = null;
    }
  }
  if (s.charge) {
    s.charge.t -= dt;
    if (s.charge.t <= 0) s.charge = null;
  }

  // 사과: 가끔 생기고, 용사가 먹으면 하트 +1
  const hero = s.players[heroOf(s.round)];
  s.appleIn -= dt;
  if (s.appleIn <= 0) {
    s.appleIn = APPLE_EVERY;
    if (!s.apples.length) {
      const m = 60;
      s.apples.push({ id: s.nextId++, x: m + Math.random() * (W - m * 2), y: m + Math.random() * (H - m * 2), life: APPLE_LIFE });
    }
  }
  for (const a of s.apples) {
    a.life -= dt;
    if (Math.hypot(a.x - hero.x, a.y - hero.y) < APPLE_R + BLOB_R) {
      a.life = 0;
      s.heroHp = Math.min(HERO_HP, s.heroHp + 1);
      ev.push({ e: "apple", x: a.x, y: a.y });
    }
  }
  s.apples = s.apples.filter((a) => a.life > 0);

  if (s.timer <= 0) {
    s.timer = 0;
    endRound(s);
  }
  return ev;
}

/** 보스 기술을 지금 쓸 수 있나 */
export const skillReady = (s: State, a: Skill) => s.phase === "play" && s.cd[a] <= 0;

function shoot(s: State, from: Vec, dir: Vec, speed: number): void {
  s.spikes.push({ id: s.nextId++, x: from.x + dir.x * BOSS_R, y: from.y + dir.y * BOSS_R, vx: dir.x * speed, vy: dir.y * speed });
}

/** 보스 기술. aim: 겨눈 방향 */
export function bossAct(s: State, a: Skill, aim: Vec): GameEvent[] {
  if (!skillReady(s, a)) return [];
  const rage = raging(s);
  s.cd[a] = SKILL_CD[a] * (rage ? RAGE_CD : 1);
  const boss = s.players[1 - heroOf(s.round)];
  const dir = norm(aim);
  const fast = rage ? RAGE_SPEED : 1;
  if (a === "shot") {
    for (const r of [-SHOT_SPREAD, 0, SHOT_SPREAD]) shoot(s, boss, rotate(dir, r), SHOT_SPEED * fast);
  } else if (a === "slam") {
    s.slam = { x: boss.x, y: boss.y, t: SLAM_WIND };
  } else if (a === "charge") {
    s.charge = { dx: dir.x, dy: dir.y, t: CHARGE_WIND + CHARGE_GO };
  } else {
    for (let i = 0; i < BURST_N; i++) shoot(s, boss, rotate({ x: 1, y: 0 }, (i / BURST_N) * Math.PI * 2), BURST_SPEED * fast);
  }
  return [{ e: "skill", a, x: boss.x, y: boss.y }];
}

/** 용사가 맞음 (용사 화면이 알려 준다) */
export function hurtHero(s: State, spikeId?: number): GameEvent[] {
  if (s.phase !== "play" || s.heroInv > 0) return [];
  if (spikeId !== undefined) s.spikes = s.spikes.filter((k) => k.id !== spikeId);
  s.heroHp--;
  s.heroInv = HURT_INV;
  const p = s.players[heroOf(s.round)];
  if (s.heroHp <= 0) endRound(s);
  return [{ e: "hurt", x: p.x, y: p.y }];
}

/** 용사의 베기·회전 베기 (hit: 보스에 맞았나, cut: 쳐낸 가시 — 용사 화면이 정함) */
export function swing(s: State, kind: HeroAttack, hit: boolean, dir: Vec, cut: number[]): GameEvent[] {
  if (s.phase !== "play") return [];
  cutSpikes(s, cut);
  const p = s.players[heroOf(s.round)];
  const ev: GameEvent[] =
    kind === "spin" ? [{ e: "spin", x: p.x, y: p.y }] : [{ e: "swing", x: p.x, y: p.y, dx: dir.x, dy: dir.y }];
  if (!hit) return ev;
  const b = s.players[1 - heroOf(s.round)];
  const dmg = kind === "spin" ? SPIN_DMG : 1;
  s.dmg += Math.min(dmg, s.bossHp);
  s.bossHp = Math.max(0, s.bossHp - dmg);
  if (s.bossHp <= 0) {
    ev.push({ e: "bossDown", x: b.x, y: b.y });
    endRound(s);
  } else ev.push({ e: "bossHit", x: b.x + (p.x - b.x) * 0.5, y: b.y + (p.y - b.y) * 0.5 });
  return ev;
}

/** 쳐내거나 방패로 막은 가시를 없앤다 */
export function cutSpikes(s: State, ids: number[]): void {
  if (ids.length) s.spikes = s.spikes.filter((k) => !ids.includes(k.id));
}

/** 용사 방패 (보는 사람용 표시) */
export function raiseShield(s: State): void {
  if (s.phase === "play") s.shield = SHIELD_TIME;
}

/** 베기에 쳐내지는 가시: reach 안, front 면 앞쪽(dir)만 */
export function spikesInReach(spikes: Spike[], p: Vec, reach: number, dir?: Vec): number[] {
  return spikes
    .filter((k) => {
      const dx = k.x - p.x;
      const dy = k.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > reach) return false;
      return !dir || d < BLOB_R || (dx * dir.x + dy * dir.y) / d > 0.35;
    })
    .map((k) => k.id);
}

/** 베기가 보스에 닿나 (보스 쪽으로 휘두른다) */
export const swingHits = (hero: Vec, boss: Vec, reach: number) =>
  Math.hypot(hero.x - boss.x, hero.y - boss.y) < BOSS_R + reach;

/** 최종 승자: 0/1, 비기면 -1 */
export function winner(s: State): -1 | 0 | 1 {
  const [a, b] = s.scores;
  if (a === null || b === null || a === b) return -1;
  return a > b ? 0 : 1;
}
