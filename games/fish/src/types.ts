import type { Zone } from "./fishes";

export type Vec = { x: number; y: number };

/** 섬 크기 (세로로 긴 섬: 위 강·연못, 가운데 마을, 아래 바다) */
export const W = 1200;
export const H = 1820;
export const SEND_HZ = 20;

/** 하루 한 바퀴 (초). 끝나지 않고 계속 돈다 */
export const DAY_LEN = 480;
export const PART_TIME = DAY_LEN / 4;

export const WALK_SPEED = 190;
/** 던지기 (내 위치에서 잼): 물가가 이만큼 안에 있어야 하고, 물가에서 이만큼 더 들어간 곳에 찌 (낚싯대가 좋으면 더) */
export const CAST_REACH = 110;
export const CAST_EXTRA = 55;
/** 물고기가 찌를 알아채는 거리 */
export const NOTICE_R = 140;

/** 곳마다 물고기 그림자 수 */
export const FISH_COUNT: Record<Zone, number> = { river: 7, pond: 7, sea: 8, deep: 5 };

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
  /** 노리는 찌 주인 (-1 없음), 찌 옆에서 망설이는 남은 시간, 물었나 */
  target: -1 | 0 | 1;
  hover: number;
  biting: boolean;
  /** 놀라서 도망 중 (찌를 무시) */
  scared: number;
  /** 남은 시간 (다 되면 사라지고 새로 나옴) */
  life: number;
};

export type Catch = { sp: number; size: number };
/** 캐릭터: 위치, 찌, 모자(-1 없음), 미끼 쓰는 중 */
export type Player = Vec & { bob: Vec | null; hat: number; bait: boolean };

export type State = {
  /** 하루 시각 (0 ~ DAY_LEN) */
  time: number;
  fish: Shadow[];
  players: [Player, Player];
  nextId: number;
};

export type GameEvent =
  /** 물고기가 찌에 왔다 (그 사람 화면에서 입질 시작) */
  | { e: "bite"; who: 0 | 1; id: number; sp: number; size: number }
  | { e: "caught"; who: 0 | 1; sp: number; size: number }
  | { e: "lost"; who: 0 | 1 };

export type NetMsg =
  | { k: "st"; s: State; ev: GameEvent[] }
  /** 손님: 내 캐릭터 */
  | { k: "me"; p: Player }
  /** 손님: 낚았다 / 놓쳤다 */
  | { k: "catch"; id: number }
  | { k: "lost"; id: number }
  /** 둘 다: 물고기 자랑, 자랑에 하트 */
  | { k: "brag"; sp: number; size: number }
  | { k: "cheer" };
