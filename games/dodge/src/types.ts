export type Vec = { x: number; y: number };

/** 게임 화면 크기 */
export const W = 800;
export const H = 600;
/** 울타리 안 (피하는 쪽 자리) */
export const ARENA = { x: 140, y: 110, w: 520, h: 380 };
/** 던지는 쪽이 다니는 모래길 (울타리 바깥 둘레) */
export const RAIL = { x: ARENA.x - 48, y: ARENA.y - 48, w: ARENA.w + 96, h: ARENA.h + 96 };

export const SEND_HZ = 30;
export const ROUND_TIME = 30;
export const READY_TIME = 3;
export const END_TIME = 2.5;
export const HEARTS = 3;
/** 맞은 뒤 무적 */
export const HURT_INV = 1;

export const DODGE_SPEED = 230;
export const DASH_SPEED = 760;
export const DASH_TIME = 0.16;
export const DASH_CD = 2;
export const RAIL_SPEED = 330;

/** 도토리: 3개까지, 하나 채우는 데 RELOAD 초 */
export const AMMO = 3;
export const RELOAD = 0.75;
export const NUT_R = 9;
export const NUT_SPEED = 440;
/** 큰 밤송이 */
export const BIG_R = 24;
export const BIG_SPEED = 270;
export const BIG_CD = 5;
/** 세 갈래 */
export const FAN_CD = 7;
export const FAN_ANGLE = 0.28;
/** 끝으로 갈수록 빨라진다 (끝에서 +35%) */
export const SPEED_UP = 0.35;

/** 별: 먹으면 +STAR_POINTS */
export const STAR_R = 14;
export const STAR_POINTS = 5;
export const STAR_LIFE = 7;
export const STAR_MAX = 2;

export type Phase = "ready" | "play" | "end" | "final";
export type BallKind = "nut" | "big";
export type Move = "nut" | "big" | "fan";

export type Ball = { id: number; kind: BallKind; x: number; y: number; vx: number; vy: number; r: number };
export type Star = { id: number; x: number; y: number; life: number };

export type State = {
  /** 다시 하기 횟수 (바뀌면 처음부터) */
  game: number;
  /** 0: 손님이 피함, 1: 방장이 피함 */
  round: 0 | 1;
  phase: Phase;
  /** 지금 단계 남은 시간 */
  timer: number;
  players: [Vec, Vec];
  /** 피하는 쪽 하트·무적 */
  hearts: number;
  inv: number;
  /** 던지는 쪽 도토리·장전·기술 쿨타임 */
  ammo: number;
  reload: number;
  cdBig: number;
  cdFan: number;
  balls: Ball[];
  stars: Star[];
  starIn: number;
  nextId: number;
  /** 이번 판 버틴 시간·별 점수 */
  alive: number;
  bonus: number;
  /** 각자 피했을 때 점수 (아직이면 null) */
  scores: [number | null, number | null];
};

export type GameEvent =
  | { e: "throw"; x: number; y: number; kind: BallKind }
  | { e: "hit"; x: number; y: number }
  | { e: "star"; x: number; y: number };

export type NetMsg =
  | { k: "st"; s: State; ev: GameEvent[] }
  | { k: "pos"; x: number; y: number }
  | { k: "act"; a: Move; dx?: number; dy?: number }
  | { k: "hit"; id: number }
  | { k: "restart" };

/** 이번 판 피하는 쪽 */
export const dodgerOf = (round: 0 | 1): 0 | 1 => (round === 0 ? 1 : 0);
/** 이번 판 점수 */
export const roundScore = (s: State) => Math.floor(s.alive) + s.bonus;
