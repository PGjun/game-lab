export type Vec = { x: number; y: number };

/** 게임 화면 (세로 길) */
export const W = 420;
export const H = 720;
/** 자전거가 있는 높이, 다닐 수 있는 좌우 범위 */
export const BIKE_Y = 590;
export const ROAD_L = 44;
export const ROAD_R = W - 44;
/** 자전거 크기 (반쪽) */
export const BIKE_HW = 14;
export const BIKE_HL = 32;

export const SEND_HZ = 30;
export const READY_TIME = 3;
export const HEARTS = 3;
export const HURT_INV = 1.2;

/** 핸들: 좌우 빠르기 */
export const STEER_SPEED = 330;
/** 페달: 왼발·오른발 번갈아 밟으면 빨라진다 (같은 발 연속은 조금만) */
export const START_SPEED = 160;
export const PEDAL_PUSH = 48;
export const PEDAL_SAME = 8;
export const MAX_SPEED = 470;
/** 저절로 느려짐: speed × DRAG + DRAG_FLAT (초당) */
export const DRAG = 0.28;
export const DRAG_FLAT = 18;
/** 점프 */
export const AIR_TIME = 0.65;
export const JUMP_CD = 0.25;
export const JUMP_MIN = 80;
/** 웅덩이·부딪힘에 느려지는 비율, 바람 발판 */
export const PUDDLE_SLOW = 0.5;
export const HIT_SLOW = 0.6;
export const BOOST = 150;

/** 미터 = 거리 / PX_PER_M, 사과 하나 점수 */
export const PX_PER_M = 40;
export const APPLE_POINTS = 5;

export type Phase = "ready" | "play" | "over";
export type ObjKind = "rock" | "log" | "puddle" | "apple" | "boost";
/** 길 위의 것 (x,y 는 가운데, w·h 는 전체 크기) */
export type Obj = { id: number; kind: ObjKind; x: number; y: number; w: number; h: number; used?: boolean };
export type Foot = "L" | "R";

export type State = {
  /** 다시 하기 횟수 (바뀌면 처음부터, 짝·홀로 역할이 바뀜) */
  game: number;
  phase: Phase;
  timer: number;
  /** 자전거 좌우 위치 */
  x: number;
  speed: number;
  /** 달린 거리 (px) */
  dist: number;
  /** 공중에 떠 있는 남은 시간 (0 이면 땅) */
  air: number;
  jumpCd: number;
  lastFoot: Foot | null;
  hearts: number;
  inv: number;
  apples: number;
  objs: Obj[];
  /** 다음 줄이 나올 거리 */
  spawnAt: number;
  nextId: number;
};

export type GameEvent =
  | { e: "hit"; x: number; y: number }
  | { e: "splash"; x: number; y: number }
  | { e: "apple"; x: number; y: number }
  | { e: "boost"; x: number; y: number }
  | { e: "land"; x: number; y: number };

export type NetMsg =
  | { k: "st"; s: State; ev: GameEvent[] }
  /** 손님이 핸들: 자전거 좌우 위치 */
  | { k: "x"; x: number }
  /** 손님이 페달 */
  | { k: "pedal"; foot: Foot }
  | { k: "jump" }
  | { k: "restart" };

/** 핸들 잡는 사람 (판마다 바뀐다). 페달은 나머지 */
export const steererOf = (game: number): 0 | 1 => (game % 2 === 0 ? 1 : 0);
export const meters = (s: State) => Math.floor(s.dist / PX_PER_M);
export const score = (s: State) => meters(s) + s.apples * APPLE_POINTS;
