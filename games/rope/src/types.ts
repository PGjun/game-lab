export const W = 800;
export const H = 600;
export const PLAYER_R = 16;
export const ENEMY_R = 13;
export const ITEM_R = 17;
export const SPEED = 270;
export const ROPE_LEN = 280;
export const ROPE_LONG = 420;
export const HEARTS = 3;
export const MAX_HEARTS = 5;
export const BOSS_R = 40;
/** 이 점수마다 보스가 나온다 */
export const BOSS_EVERY = 30;
/** 방장이 상태를 보내는 횟수 (초당) */
export const SEND_HZ = 30;

export type Vec = { x: number; y: number };
export type Enemy = Vec & { id: number; vx: number; vy: number };

export type ItemKind = "heart" | "rope" | "slow" | "shield";
export type EffectKind = Exclude<ItemKind, "heart">;
export type Item = Vec & { id: number; kind: ItemKind; life: number };

export type BossMode = "enter" | "chase" | "warn" | "dash";
export type Boss = Vec & {
  vx: number; // 밀려나는 속도
  vy: number;
  hp: number;
  maxHp: number;
  level: number;
  /** 쫓는 사람 */
  target: 0 | 1;
  mode: BossMode;
  modeT: number;
  /** 돌진 방향 */
  dirX: number;
  dirY: number;
  /** 맞은 뒤 무적 시간 */
  inv: number;
  /** 사람과 부딪힌 뒤 다시 부딪힐 수 있을 때까지 */
  touchCd: number;
};

/** 아이템 효과 남은 시간(초) */
export const EFFECT_TIME: Record<EffectKind, number> = { rope: 10, slow: 6, shield: 5 };
export const EFFECT_KINDS: EffectKind[] = ["rope", "slow", "shield"];

export type State = {
  /** 다시 할 때마다 +1 (손님이 새 판을 알아채는 용도) */
  round: number;
  players: [Vec, Vec];
  enemies: Enemy[];
  items: Item[];
  boss: Boss | null;
  /** 이 점수가 되면 다음 보스 */
  bossNext: number;
  bossLevel: number;
  effects: Record<EffectKind, number>;
  hearts: number;
  score: number;
  /** 난이도 시계(초): 보스가 없을 때만 흐른다 */
  heat: number;
  spawnIn: number;
  itemIn: number;
  nextId: number;
  over: boolean;
};

/** 화면 효과용 사건 (방장이 만들어 손님에게도 보낸다) */
export type GameEvent =
  | { e: "cut"; x: number; y: number }
  | { e: "hit"; x: number; y: number; who: 0 | 1 }
  | { e: "block"; x: number; y: number }
  | { e: "item"; x: number; y: number; kind: ItemKind }
  | { e: "bossIn" }
  | { e: "bossHit"; x: number; y: number }
  | { e: "bossDown"; x: number; y: number };

/** 게임 안에서 둘이 주고받는 메시지 */
export type NetMsg =
  | { k: "pos"; x: number; y: number } // 손님 → 방장: 내 위치
  | { k: "st"; s: State; ev: GameEvent[] } // 방장 → 손님: 게임 상태
  | { k: "restart" }; // 손님 → 방장: 다시 하기
