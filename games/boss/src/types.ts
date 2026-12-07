export type Vec = { x: number; y: number };

/** 게임 화면(울타리 안) 크기 */
export const W = 800;
export const H = 600;

export const SEND_HZ = 30;
export const ROUND_TIME = 90;
export const READY_TIME = 3;
export const END_TIME = 2.5;

// ---------- 용사 ----------
export const HERO_HP = 5;
export const HERO_SPEED = 250;
/** 맞은 뒤 무적 */
export const HURT_INV = 1;
/** 맞으면 밀려나는 거리 */
export const KNOCKBACK = 70;
/** 베기: 닿는 거리(보스 몸 바깥으로), 쿨타임. 앞쪽 가시도 쳐낸다 */
export const SWING_REACH = 68;
export const SWING_CD = 0.3;
/** 회전 베기: 둘레를 크게, 피해 SPIN_DMG. 가까운 가시도 다 쳐낸다 */
export const SPIN_REACH = 105;
export const SPIN_DMG = 3;
export const SPIN_CD = 6;
/** 방패: 잠깐 모든 공격을 막는다 */
export const SHIELD_TIME = 2;
export const SHIELD_CD = 9;
/** 구르기: 잠깐 빠르게 + 무적 */
export const ROLL_SPEED = 700;
export const ROLL_TIME = 0.2;
export const ROLL_CD = 1.4;

// ---------- 보스 ----------
export const BOSS_R = 40;
export const BOSS_HP = 50;
export const BOSS_SPEED = 150;
/** 체력이 반 아래면 화남: 기술이 빨리 돌아옴 */
export const RAGE_CD = 0.8;
/** 화났을 때 가시 속도 */
export const RAGE_SPEED = 1.1;
export const SPIKE_R = 7;
/** 가시: 세 개를 펼쳐 쏜다 */
export const SHOT_CD = 1.5;
export const SHOT_SPEED = 290;
export const SHOT_SPREAD = 0.22;
/** 내려찍기: 잠깐 뒤 둘레를 친다 (그동안 못 움직임) */
export const SLAM_CD = 4;
export const SLAM_WIND = 0.95;
export const SLAM_R = 115;
/** 돌진: 잠깐 모았다가 빠르게 */
export const CHARGE_CD = 5;
export const CHARGE_WIND = 0.6;
export const CHARGE_GO = 0.5;
export const CHARGE_SPEED = 560;
/** 가시 폭발: 사방으로 */
export const BURST_CD = 10;
export const BURST_N = 12;
export const BURST_SPEED = 230;

/** 사과: 하트 +1 */
export const APPLE_R = 14;
export const APPLE_EVERY = 15;
export const APPLE_LIFE = 10;

export type Phase = "ready" | "play" | "end" | "final";
export type Skill = "shot" | "slam" | "charge" | "burst";
export type HeroAttack = "swing" | "spin";
export const SKILLS: Skill[] = ["shot", "slam", "charge", "burst"];
export const SKILL_CD: Record<Skill, number> = { shot: SHOT_CD, slam: SLAM_CD, charge: CHARGE_CD, burst: BURST_CD };

export type Spike = { id: number; x: number; y: number; vx: number; vy: number };
export type Apple = { id: number; x: number; y: number; life: number };

export type State = {
  game: number;
  /** 0: 손님이 용사, 1: 방장이 용사 */
  round: 0 | 1;
  phase: Phase;
  timer: number;
  players: [Vec, Vec];
  heroHp: number;
  heroInv: number;
  /** 용사 방패 남은 시간 (보는 사람용) */
  shield: number;
  bossHp: number;
  /** 보스 기술 남은 쿨타임 */
  cd: Record<Skill, number>;
  /** 내려찍기 예고 (t: 치기까지 남은 시간) */
  slam: { x: number; y: number; t: number } | null;
  /** 돌진 예고·진행 (보는 사람용) */
  charge: { dx: number; dy: number; t: number } | null;
  spikes: Spike[];
  apples: Apple[];
  appleIn: number;
  nextId: number;
  /** 이번 판 용사가 준 피해 */
  dmg: number;
  /** 각자 용사였을 때 점수 (아직이면 null) */
  scores: [number | null, number | null];
};

export type GameEvent =
  | { e: "swing"; x: number; y: number; dx: number; dy: number }
  | { e: "spin"; x: number; y: number }
  | { e: "block"; x: number; y: number }
  | { e: "bossHit"; x: number; y: number }
  | { e: "bossDown"; x: number; y: number }
  | { e: "hurt"; x: number; y: number }
  | { e: "slam"; x: number; y: number }
  | { e: "skill"; a: Skill; x: number; y: number }
  | { e: "apple"; x: number; y: number };

export type NetMsg =
  | { k: "st"; s: State; ev: GameEvent[] }
  | { k: "pos"; x: number; y: number }
  /** 손님 보스: 기술 */
  | { k: "act"; a: Skill; dx: number; dy: number }
  /** 손님 용사: 베기·회전 베기 (맞혔는지, 쳐낸 가시는 용사 화면에서) */
  | { k: "swing"; kind: HeroAttack; hit: boolean; dx: number; dy: number; cut: number[] }
  /** 손님 용사: 방패 */
  | { k: "shield" }
  /** 손님 용사: 방패로 막은 가시 */
  | { k: "cut"; ids: number[] }
  /** 손님 용사: 맞음 (가시면 id) */
  | { k: "hurt"; id?: number }
  | { k: "restart" };

/** 이번 판 용사 */
export const heroOf = (round: 0 | 1): 0 | 1 => (round === 0 ? 1 : 0);
export const raging = (s: State) => s.bossHp <= BOSS_HP / 2;
/** 용사 점수 = 준 피해 + (쓰러뜨렸으면 남은 초) */
export const heroScore = (s: State) => s.dmg + (s.bossHp <= 0 ? Math.ceil(s.timer) : 0);
