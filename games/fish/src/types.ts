import type { Zone } from "./fishes";

export type Vec = { x: number; y: number };

/** 섬 크기 */
export const W = 800;
export const H = 600;
export const SEND_HZ = 20;

/** 한 판(해가 질 때까지) 초, 하루 네 부분 */
export const DAY_TIME = 300;
export const PART_TIME = DAY_TIME / 4;

export const WALK_SPEED = 170;
/** 찌를 던질 수 있는 거리, 물고기가 찌를 알아채는 거리 */
export const CAST_RANGE = 230;
export const NOTICE_R = 125;

/** 곳마다 물고기 그림자 수 */
export const FISH_COUNT: Record<Zone, number> = { river: 4, pond: 4, sea: 6 };

/** 물속 그림자 */
export type Shadow = {
  id: number;
  sp: number;
  size: number;
  zone: Zone;
  x: number;
  y: number;
  /** 헤엄쳐 갈 곳 */
  tx: number;
  ty: number;
  /** 노리는 찌 주인 (-1 없음), 물었나 */
  target: -1 | 0 | 1;
  biting: boolean;
  /** 놀라서 도망 중 (찌를 무시) */
  scared: number;
  /** 남은 시간 (다 되면 사라지고 새로 나옴) */
  life: number;
};

export type Catch = { sp: number; size: number };
export type Player = Vec & { bob: Vec | null };

export type State = {
  game: number;
  phase: "play" | "end";
  /** 지난 시간 (초) */
  time: number;
  fish: Shadow[];
  players: [Player, Player];
  baskets: [Catch[], Catch[]];
  nextId: number;
};

export type GameEvent =
  /** 물고기가 찌에 왔다 (그 사람 화면에서 입질 시작) */
  | { e: "bite"; who: 0 | 1; id: number; sp: number; size: number }
  | { e: "caught"; who: 0 | 1; sp: number; size: number }
  | { e: "lost"; who: 0 | 1 };

export type NetMsg =
  | { k: "st"; s: State; ev: GameEvent[] }
  /** 손님: 내 위치·찌 */
  | { k: "me"; x: number; y: number; bob: Vec | null }
  /** 손님: 낚았다 / 놓쳤다 */
  | { k: "catch"; id: number }
  | { k: "lost"; id: number }
  | { k: "restart" };
