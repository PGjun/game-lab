import type { Zone } from "./fishes";

export type Vec = { x: number; y: number };

/** 섬 크기 (세로로 긴 섬: 위 강·연못, 가운데 마을, 아래 바다) */
export const W = 1200;
export const H = 1820;
export const SEND_HZ = 20;
/** 한 섬에 최대 (방 자리 수와 같다) */
export const MAX_PLAYERS = 8;

/** 하루 한 바퀴 (초). 끝나지 않고 계속 돈다 */
export const DAY_LEN = 480;
export const PART_TIME = DAY_LEN / 4;

export const WALK_SPEED = 190;
/** 던지기: 보는 쪽 물이 이만큼 안이어야(물가에 서야) 하고, 찌는 내 위치에서 이만큼 앞에 (낚싯대가 좋으면 더) */
export const CAST_REACH = 30;
export const CAST_THROW = 95;
/** 물고기가 찌를 알아채는 거리 */
export const NOTICE_R = 140;

/** 잠자리채: 이만큼 안의 곤충을 잡는다 (방장이 볼 때는 조금 넉넉히), 휘두르는 시간 */
export const NET_R = 52;
export const NET_SLACK = 36;
export const SWING_TIME = 0.4;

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
  /** 노리는 찌 주인 자리 (-1 없음), 찌 옆에서 망설이는 남은 시간, 물었나 */
  target: number;
  hover: number;
  biting: boolean;
  /** 놀라서 도망 중 (찌를 무시) */
  scared: number;
  /** 남은 시간 (다 되면 사라지고 새로 나옴) */
  life: number;
};

/** 날아다니는 곤충 */
export type Bug = {
  id: number;
  sp: number;
  size: number;
  x: number;
  y: number;
  /** 날아갈 곳, 앉아 쉬는 남은 시간 (잠자리), 놀라 달아나는 중 */
  tx: number;
  ty: number;
  rest: number;
  flee: number;
  /** 남은 시간 (다 되면 날아가 버림), 나온 지 (스르륵 나타남) */
  life: number;
  age: number;
};

/** 가방에 든 것: 물고기 또는 곤충 (bug) */
export type Catch = { sp: number; size: number; bug?: boolean };
/** 캐릭터: 위치, 찌, 모자(-1 없음), 미끼 쓰는 중 */
export type Player = Vec & { bob: Vec | null; hat: number; bait: boolean };

export type State = {
  /** 하루 시각 (0 ~ DAY_LEN) */
  time: number;
  fish: Shadow[];
  bugs: Bug[];
  /** 자리 번호마다 (없으면 null) */
  players: (Player | null)[];
  nextId: number;
};

export type GameEvent =
  /** 물고기가 찌에 왔다 (그 사람 화면에서 입질 시작) */
  | { e: "bite"; who: number; id: number; sp: number; size: number }
  | { e: "caught"; who: number; sp: number; size: number }
  | { e: "lost"; who: number }
  /** 잠자리채 휘두름 (보는 쪽), 곤충을 잡음 */
  | { e: "swing"; who: number; dx: number; dy: number }
  | { e: "bugged"; who: number; sp: number; size: number };

/** 내 화면 → 방 서버의 마을: 들어감·나감, 내 캐릭터, 낚음·놓침, 잠자리채 (id: 노린 곤충) */
export type WorldIn =
  | { k: "join" }
  | { k: "leave" }
  | { k: "me"; p: Player }
  | { k: "catch"; id: number }
  | { k: "lost"; id: number }
  | { k: "net"; id: number; dx: number; dy: number };

/** 방 서버의 마을 → 내 화면: 내 근처 것만 담은 마을, 그동안 일어난 일 */
export type WorldOut = { s: State; ev: GameEvent[] };

/** 사람끼리 바로: 자랑 (모두에게), 자랑에 하트 (자랑한 사람에게), 감정 표현 */
export type NetMsg =
  | { k: "brag"; c: Catch }
  | { k: "cheer" }
  | { k: "emote"; e: number };
