import type { Goods, Save } from "./economy";
import type { Zone } from "./fishes";

export type Vec = { x: number; y: number };

/** 마을 크기 (가운데 광장, 왼쪽 위 꽃밭, 오른쪽 위 숲, 오른쪽 강, 아래 바다: 나중에 배로 나갈 수 있게 넓게) */
export const W = 2200;
export const H = 3600;
/** 내 위치를 보내는 최대 횟수 (초당, 움직일 때만) */
export const SEND_HZ = 10;
/** 한 마을에 최대 (방 자리 수와 같다) */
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

/** 줍기: 이만큼 곁에 떨어진 것을 줍는다 */
export const PICK_R = 44;

/** 잠자리채: 이만큼 안의 곤충을 잡는다, 휘두르는 시간 */
export const NET_R = 52;
export const SWING_TIME = 0.4;

/** 곳마다 물고기 자리 수 */
export const FISH_COUNT: Record<Zone, number> = { river: 13, pond: 12, sea: 16, deep: 9 };

/** 물속 그림자 (ambient.ts 가 정한다). key: 이름표, n: 꼬리 흔들기 위상 */
export type Shadow = {
  key: string;
  n: number;
  sp: number;
  size: number;
  zone: Zone;
  x: number;
  y: number;
  /** 헤엄쳐 갈 곳 */
  tx: number;
  ty: number;
  /** 나타나고 사라질 때 투명도, 사라지기까지 남은 시간 (초) */
  alpha: number;
  left: number;
  /** 찌를 물고 있음 (내 화면에서만) */
  biting?: boolean;
};

/** 날아다니는 곤충 (ambient.ts 가 정한다) */
export type Bug = {
  key: string;
  n: number;
  sp: number;
  size: number;
  x: number;
  y: number;
  /** 날아갈 곳, 앉아 쉬는 남은 시간 */
  tx: number;
  ty: number;
  rest: number;
  /** 나온 지, 남은 시간 (스르륵 나타나고 사라짐) */
  age: number;
  life: number;
};

/** 가방에 든 것: 물고기 · 곤충 (bug) · 주운 것 (find: 사과·조개) */
export type Catch = { sp: number; size: number; bug?: boolean; find?: boolean };
/** 머리 모양 수 (이름은 shop.ts 의 HAIRS, 그림은 kid.ts) */
export const HAIR_COUNT = 7;
/** 캐릭터 색 수 (@party/art 의 PLAYER_COLORS). 마을 안에서는 겹치지 않는다 */
export const COLOR_COUNT = 8;
/** 캐릭터: 위치, 찌, 머리 장식(-1 없음), 머리 모양, 옷(-1 기본), 색 (서버가 정한다), 찌에 오는 물고기 이름표 */
export type Player = Vec & { bob: Vec | null; hat: number; hair: number; outfit: number; color: number; fk: string | null };

/** 내 화면 → 방 서버의 마을 */
export type WorldIn =
  /** 들어감 · 나감 · 내 캐릭터 (움직일 때만, 초당 SEND_HZ 번까지) */
  | { k: "join" }
  | { k: "leave" }
  | { k: "me"; p: Player }
  /** 낚았다 · 잠자리채로 잡았다 (서버가 진짜인지 보고 가방에 넣는다) */
  | { k: "catch"; key: string }
  | { k: "net"; key: string }
  /** 주웠다 (사과·조개) */
  | { k: "pick"; key: string }
  /** 가방·상점 (서버가 계산) */
  | { k: "sell"; picks: number[] }
  | { k: "buy"; g: Goods }
  | { k: "release"; i: number }
  /** 옷가게: 머리 장식 쓰기 · 머리 모양 바꾸기 (공짜) · 옷 입기 (-1 = 벗기) */
  | { k: "wear"; hat: number }
  | { k: "hair"; hair: number }
  | { k: "dress"; outfit: number }
  /** 옷가게: 색 바꾸기 (공짜, 다른 사람이 쓰는 색은 안 됨) */
  | { k: "color"; color: number }
  /** 예전 기기 저장을 처음 한 번만 옮기기 */
  | { k: "import"; save: unknown };

/** 받아 주지 않은 까닭: 이미 없음 · 너무 멂 · 가방 꽉 · 너무 잦음 · 돈 모자람 등 */
export type NoWhy = "gone" | "far" | "full" | "fast" | "bad";

/** 방 서버의 마을 → 내 화면 */
export type WorldOut =
  /** 들어왔을 때: 마을 씨앗·태어난 때, 서버 시각, 내 저장, 내 자리, 내 색 (고른 색을 누가 쓰면 다른 색), 다른 사람들, 잡혀서 없는 것 */
  | { k: "hello"; seed: number; born: number; now: number; save: Save; fresh: boolean; p: Vec; color: number; players: { s: number; p: Player }[]; caught: string[] }
  | { k: "me"; s: number; p: Player }
  | { k: "out"; s: number }
  /** 내가 보낸 위치가 말이 안 됨 → 여기로 */
  | { k: "pos"; p: Vec }
  | { k: "caught"; who: number; key: string; sp: number; size: number }
  | { k: "bugged"; who: number; key: string; sp: number; size: number }
  | { k: "found"; who: number; key: string; sp: number; size: number }
  | { k: "save"; save: Save }
  /** 서버가 잠들었다 깨서 마을을 잊음 → 다시 들어와 달라 */
  | { k: "rejoin" }
  | { k: "no"; why: NoWhy; key?: string };

/** 사람끼리 바로: 자랑 (모두에게), 자랑에 하트 (자랑한 사람에게), 감정 표현 */
export type NetMsg =
  | { k: "brag"; c: Catch }
  | { k: "cheer" }
  | { k: "emote"; e: number };
