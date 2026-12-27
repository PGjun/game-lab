import type { SeatView } from "./blackjack";
import type { TableGame } from "./villagetable";
import type { Boat } from "./boats";
import type { OpenCrate } from "./crates";
import type { Deco } from "./decos";
import type { DexRec } from "./dex";
import type { Goods, Sale, Save, StockSlot, StylePart } from "./economy";
import type { Zone } from "./fishes";
import type { GearSlot } from "./gacha";
import type { Letter } from "./mail";
import type { Pet, PetOrder } from "./pets";
import type { QuestMessage } from "./quests";
import type { SnowBall, SnowState } from "./snowballs";
import type { Furn, Look } from "./ships";

export type Vec = { x: number; y: number };

/** 마을 크기 (가운데 광장, 왼쪽 위 꽃밭, 오른쪽 위 숲, 오른쪽 강, 아래 바다: 나중에 배로 나갈 수 있게 넓게) */
/** 내 위치를 보내는 최대 횟수 (초당, 움직일 때만) */
export const SEND_HZ = 10;
/** 한 마을에 최대 (방 자리 수와 같다) */
/** 자리 번호 수 (`ROOM_SEATS`와 같게: 정원 20 + 새로고침 겹침 4). 정원은 index.ts */
export const MAX_PLAYERS = 24;

/** 하루 한 바퀴 (초, 실제 24분: 게임 1시간 = 실제 1분). 끝나지 않고 계속 돈다 */
export const DAY_LEN = 1440;
/** 게임 1시간 (초) */
export const HOUR = DAY_LEN / 24;
/** 하루 0 의 시계 시각 (아침이 시작하는 6시 반) */
export const DAY_START_HOUR = 6.5;
export const CLOCK_OFFSET = HOUR * 0.9;
/**
 * 때가 시작하는 시각 (하루 0 부터): 아침 6시 반 · 낮 12시 · 저녁 6시 · 밤 10시 반.
 * 빛은 때가 끝나기 1시간 반 전부터 다음 때로 넘어간다: 9시부터 어두워지고 5시부터 밝아진다 (여름 해)
 */
export const PART_START = [0, 5.5 * HOUR, 11.5 * HOUR, 16 * HOUR] as const;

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

/**
 * 곳마다 물고기 자리 수. 자리마다 물길·띠 둘레를 나눠 맡아서 (`world.ts`의 `fishStart`), 화면 크기 835×470 에
 * 바닷가에 서너 마리, 깊은 바다·먼바다에 두 마리쯤 보인다. 한 마리 둘레 140 안에 같은 곳 물고기는 많아야 5마리 (연못은 좁아서 8)
 */
export const FISH_COUNT: Record<Zone, number> = { river: 7, pond: 12, sea: 115, deep: 54, open: 152 };
/**
 * 떼 크기: 아주 성긴 곳(물고기 한 마리당 넓이가 넓은 곳)만 뭉친다. 한 마리당 넓이(100×100 칸) ÷ 5 를 버림 (1 이면 안 뭉침).
 * 강 1.3 · 연못 1.1 · 바닷가 4.0 · 깊은 바다 7.9 · 먼바다 14.7. 곳 모양·물고기 수를 바꾸면 tools/check-map.ts 가 다시 맞는지 본다
 */
export const FISH_SCHOOL: Record<Zone, number> = { river: 1, pond: 1, sea: 1, deep: 1, open: 2 };
/** 떼 크기 규칙: 한 마리당 넓이(100×100 칸)를 이만큼으로 나눠 버림 (표·검사가 쓴다) */
export const SCHOOL_AREA = 5;
export const schoolFor = (perFish: number) => Math.max(1, Math.floor(perFish / SCHOOL_AREA));
/** 떼가 머무는 곳은 이만큼(초)마다 바뀐다 · 떼 안 물고기는 떼 자리에서 이만큼(px) 안에서 생긴다 */
export const SCHOOL_MOVE = 300;
export const SCHOOL_R = 50;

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

/**
 * 크기(cm) → 물고기 그림자 길이 (그림과 찌 무는 자리가 같이 쓴다). 가장 작은 물고기(송사리 3cm)가 20, 가장 큰 것이 50:
 * 크기 차이를 좁혀 그림자만 보고 큰 것·전설을 골라 노리기 어렵게. 2m쯤부터 50으로 멈춘다: 고래상어처럼 아주 큰 것도 따로 크게 하지 않는다
 */
export const shadowLen = (size: number) => Math.min(50, 15.7 + Math.sqrt(size) * 2.43);

/** 가방에 든 것: 물고기 · 곤충 (bug) · 주운 것 (find: 사과·조개) · 탐지기로 파낸 것 (dig, digs.ts 번호. 크기 없음 0) */
/** 잡은 것. v: 물고기 변종 번호 (없으면 보통, fishes.ts 의 VARIANT_KIND), shine: 빛나는 물고기 (색과 따로), cond: 감정한 유물 상태 (digs.ts CONDITIONS, 없으면 감정 전) */
/** lock: 가방에서 잠갔다 (못 팔고 못 버린다, 창고로 옮겨도 남는다) */
export type Catch = { sp: number; size: number; bug?: boolean; find?: boolean; dig?: true; cond?: number; v?: number; shine?: true; lock?: true };
/** 물고기인가 (곤충 · 주운 것 · 파낸 것이 아님) */
export const isFish = (c: Pick<Catch, "bug" | "find" | "dig">) => !c.bug && !c.find && !c.dig;
/** 머리 모양 수 (이름은 "머리 1" 처럼 번호, 그림은 kidhair.ts) */
export const HAIR_COUNT = 15;
/** 눈 · 볼 · 얼굴형 수 (이름은 shop.ts, 그림은 kidface.ts) */
export const EYE_COUNT = 15;
export const BLUSH_COUNT = 9;
export const SHAPE_COUNT = 4;
/** 캐릭터 색 수 (@party/art 의 PLAYER_COLORS). 남과 겹쳐도 된다 */
export const COLOR_COUNT = 16;
/** 캐릭터: 위치, 찌, 머리 장식(-1 없음), 머리 모양, 눈·볼·얼굴형, 옷(-1 기본), 색 (서버가 정한다), 찌에 오는 물고기 이름표, 배에 탔으면 갑판 자리 (배 기준), 데리고 다니는 펫·닉네임 (서버가 저장에서 넣는다, 닉네임은 정한 뒤에만) */
export type Player = Vec & { on: Vec | null; bob: Vec | null; hat: number; hair: number; eye: number; blush: number; shape: number; outfit: number; color: number; fk: string | null; pet: Pet | null; nick?: string; tent?: number; cabin?: true;
  /** 펫에게 한 지시 (없으면 따라온다) */
  po?: PetOrder;
  /** 단 칭호 (칭호를 준 업적 번호, feats.ts): 곁에 오면 이름 위에 작게 */
  title?: number;
  /** 금속탐지기: 1 들고 있음 · 2 삽으로 파는 중 (남에게 보이는 모습만) */
  dg?: 1 | 2;
  /** 앉은 모닥불 의자 번호 (world.ts 의 SEATS, 자리 x·y 는 걸어온 곳 그대로) */
  sit?: number;
  /** 낚싯대 모습 (rodart.ts) · 따라다니는 효과 (fxart.ts) 번호, 없으면 안 적는다 */
  rs?: number;
  fx?: number };

/** 내 화면 → 방 서버의 마을 */
export type WorldIn =
  | { k: "loot"; id: string }
  | QuestMessage
  /** 들어감 · 나감 · 내 캐릭터 (움직일 때만, 초당 SEND_HZ 번까지) */
  /** 마을에 들어감. 끊겼다 1분 안에 다시 들어오면 서버가 준 자리 쪽지와 지금 자리·탄 배 자리를 같이 (서버가 확인한다) */
  | { k: "join"; spot?: string; at?: Vec; boat?: Vec }
  | { k: "leave" }
  | { k: "me"; p: Player }
  /** 낚았다 · 잠자리채로 잡았다 (서버가 진짜인지 보고 가방에 넣는다) */
  | { k: "catch"; key: string }
  | { k: "net"; key: string }
  /** 주웠다 (사과·조개) */
  | { k: "pick"; key: string }
  /** 먼바다 나무 상자: 열기 · 칸 i 담기 · 창 닫기 (crates.ts) */
  | { k: "crate" | "crate-close"; key: string }
  | { k: "crate-take"; key: string; i: number }
  /** 금속탐지기: 탐지기 머리 아래(x, y)를 다 팠다 · 가방 칸 i 의 흙 묻은 유물 감정 (유물가게 앞) */
  | { k: "dig"; x: number; y: number }
  | { k: "appraise"; i: number }
  /** 팔기 (냥이 상점·잡화점 앞, 서버가 계산) · 사기 */
  | ({ k: "sell" } & Sale)
  | { k: "buy"; g: Goods }
  /** 가방 칸 i 버리기 (물고기는 발밑에 떨어진다: 데리고 다니는 펫이 먹는다) · 방금 버린 것 다시 줍기 (버린 사람만) */
  | { k: "drop"; i: number }
  | { k: "undrop"; id: number }
  /** 빙고 슬롯 돌리기 (기계 곁에서, bet 은 slot.ts SLOT_BETS 중 하나. 멈출 칸·돈은 서버가) */
  | { k: "slot"; bet: number }
  /** 블랙잭: 걸기 (탁자 앞에서, bet 은 blackjack.ts BJ_BETS 중 하나. 다른 자리가 막 걸었으면 그 판에 같이) · 한 장 더 · 그만 ·
   *  때가 됨 (기기가 돌릴 때·정할 때가 지나면 한 번: 서버가 지났는지 보고 돌리거나 저절로 그만). 카드·돈은 서버가 */
  | { k: "bj"; bet: number }
  | { k: "bj-hit" | "bj-stand" | "bj-tick" }
  /** 슬롯 기계·블랙잭 탁자에 앉기 (창을 열 때, 자리가 차 있으면 구경) · 일어나기 (창을 닫을 때) (villagetable.ts) */
  | { k: "sit" | "unsit"; g: TableGame }
  /** 개인 창고: 가방 i번째를 맡기기 · 창고 i번째를 꺼내기 (창고 곁에서만) */
  | { k: "stash" | "unstash"; i: number }
  /** 가방 칸 i 잠그기·풀기 (잠근 것은 못 팔고 못 버린다) */
  | { k: "lock"; i: number }
  /** 펫샵: 가진 펫 데리고 다니기 · 이름 짓기 ("" = 종류 이름) */
  | { k: "pet"; kind: number }
  | { k: "petname"; kind: number; name: string }
  | { k: "pet-leave"; kind: number }
  /** 배고픈 펫에게 사료 주기 */
  | { k: "pet-feed" }
  | { k: "pet-pat" }
  /** 옷가게: 머리 장식 쓰기 · 가진 머리 모양·눈·볼·얼굴형으로 바꾸기 · 옷 입기 (-1 = 벗기) */
  | { k: "wear"; hat: number }
  /** 금속탐지기 적용 · 해제 (가진 사람만) */
  | { k: "det-use"; on: boolean }
  | { k: "style"; part: StylePart; id: number }
  | { k: "dress"; outfit: number }
  /** 옷장: 낚싯대 모습 · 따라다니는 효과 바꾸기 (가진 것만, -1 = 벗기) */
  | { k: "gear"; slot: GearSlot; id: number }
  /** 뽑기 기계 곁에서 테마 하나 뽑기 (뽑기권은 저장에서 빼고, 무엇이 나올지는 서버가: gacha.ts) */
  | { k: "gacha"; theme: number }
  /** 옷가게: 색 바꾸기 (공짜, 다른 사람이 쓰는 색은 안 됨) */
  | { k: "color"; color: number }
  /** 업적 받기 (다 한 것만, 서버가 다시 센다: feats.ts) · 칭호 달기 (받은 칭호 업적 번호, -1 = 떼기) */
  | { k: "feat"; id: number }
  | { k: "title"; id: number }
  /** 우편 받기 (번호들, 선물이 없는 것은 읽음 표시). 기간·받았는지는 서버가 본다: mail.ts */
  | { k: "mail"; ids: string[] }
  /** 침몰에서 살아 나온 내 몫 받기 (한도 안에서만 준다: wreckpay.ts) */
  | { k: "wreck"; coins: number }
  /** 가방의 랜덤 상자 하나 열기 (종류 번호, 무엇이 나올지는 서버가: boxes.ts) */
  | { k: "box"; kind: number }
  /** 닉네임 정하기·바꾸기 (처음엔 기기가 자동 이름을, 규칙 nick.ts). 남과 겹치면 no "taken" */
  | { k: "nick"; name: string }
  /** 예전 기기 저장을 처음 한 번만 옮기기 */
  | { k: "import"; save: unknown }
  /** 예전에 이 기기에만 남던 도감 (물고기·곤충) 옮기기 */
  | { k: "dex-import"; dex: unknown }
  /** 배: 배 가게에서 빌리기 · 가진 배 적용·해제 (kind -1 = 해제) · 물가에서 적용한 배 띄우기 · 내 빈 배 회수 · 선 배에 타기 · 내리기 · 키 잡기/놓기 */
  | { k: "rent" }
  | { k: "boat-use"; kind: number }
  /** 중형·대형 선박: 배 가게 앞에서 꾸미기 적용 (값은 서버가 셈) · 속도 한 단계 올리기 */
  | { k: "ship-dress"; kind: number; look: Look }
  | { k: "ship-speed"; kind: number }
  | { k: "ship-room"; kind: number; floor: number }
  /** 선실 가구 사기·되팔기 (배 가게 앞) */
  /** 선실 (내 중형·대형 배에 탄 채로): 가구 놓기·치우기 · 어항에 물고기 넣기(가방 칸 i)·꺼내기(어항 속 번호 i) */
  | { k: "cabin-in" | "cabin-out" }
  /** 선실 안 내 자리 (걸을 때만, 초당 SEND_HZ 번까지. 같은 선실 사람에게만 전해진다) */
  | { k: "cabin-at"; p: Vec }
  | { k: "cabin-place"; f: number; cx: number; cy: number }
  | { k: "cabin-lift"; cx: number; cy: number }
  | { k: "tank-put" | "tank-take"; cx: number; cy: number; i: number }
  | { k: "launch" }
  | { k: "recall" }
  | { k: "board"; id: number }
  | { k: "off" }
  | { k: "helm" }
  | { k: "lifeboat" }
  /** 키 잡은 사람이 배를 몬다 (움직일 때만, 초당 SEND_HZ 번까지) */
  | { k: "sail"; x: number; y: number; f: number }
  /** 꾸미기: 가진 장식품을 칸에 놓기 · 놓인 것 치우기 (치운 사람 가방으로) */
  /** 눈덩이 줍기 · 굴리기 (민 자리, 움직일 때만, 초당 SEND_HZ 번까지, snowballs.ts) */
  | { k: "snow-pick"; id: string }
  | { k: "snow-roll"; id: string; x: number; y: number }
  | { k: "place"; kind: number; cx: number; cy: number }
  | { k: "lift"; id: number }
  | { k: "plant"; id: number; slot: number; crop: number }
  | { k: "water" | "harvest"; id: number; slot: number }
  | { k: "tent-exit" }
  | { k: "tent"; id: number };

/** 받아 주지 않은 까닭: 이미 없음 · 너무 멂 · 가방 꽉 · 너무 잦음 · 돈 모자람 등 · 이미 빌린 배가 있음 · 남이 쓰는 닉네임 */
export type NoWhy = "gone" | "far" | "full" | "fast" | "bad" | "own" | "taken";

/** 방 서버의 마을 → 내 화면 */
export type WorldOut =
  /** 들어왔을 때: 마을 씨앗·태어난 때, 서버 시각, 내 저장, 내 자리, 내 색 (고른 색을 누가 쓰면 다른 색), 다른 사람들, 잡혀서 없는 것, 배들 */
  | { k: "hello"; seed: number; born: number; now: number; save: Save; fresh: boolean; p: Vec; color: number; players: { s: number; p: Player }[]; caught: string[]; crates: OpenCrate[]; boats: Boat[]; decos: Deco[]; snow: SnowState; bob: Vec | null }
  | { k: "me"; s: number; p: Player }
  | { k: "out"; s: number }
  /** 내가 보낸 위치가 말이 안 됨 → 여기로 */
  | { k: "pos"; p: Vec }
  /** rec: 잡은 사람 도감에 처음 · 최고 크기 */
  | { k: "caught"; who: number; key: string; sp: number; size: number; v?: number; shine?: true; rec: DexRec; /** 숙련 효과로 한 등급 위 물고기가 됨 (rank.ts) */ up?: true; /** 전설이라 그 곳 전설 쉼 이름표 (ambient.ts) */ rest?: string }
  | { k: "bugged"; who: number; key: string; sp: number; size: number; rec: DexRec }
  /** 주움: 떨어진 것 (key "p:…") 또는 방금 버린 것을 버린 사람이 다시 (key "d:…", at: 버린 자리). 모두 같은 모습으로 손에 든다 */
  | { k: "found"; who: number; key: string; sp: number; size: number; v?: number; shine?: true; bug?: boolean; find?: boolean; at?: Vec; rec: DexRec }
  | { k: "save"; save: Save }
  /** 내가 볼 수 있는 우편 전부 (들어올 때, 새 우편이 오거나 거뒀을 때) */
  | { k: "mails"; mails: Letter[] }
  /** 연 상자에서 나온 돈 (이어서 오는 save 에 이미 들어 있다) */
  | { k: "box"; coins: number }
  /** 침몰에서 번 돈을 받았다 (이어서 오는 save 에 들어 있다) */
  | { k: "wreck"; coins: number }
  /** 열린 나무 상자가 바뀜 (열림 · 담김 · 닫힘). who: 방금 연 사람 */
  | ({ k: "crate"; who?: number } & OpenCrate)
  /** 다 팠다: 나온 것 (파낸 것 번호, null 꽝). 나온 것은 모두에게 (그 사람이 들어 보인다), 꽝은 판 사람에게만 */
  | { k: "dug"; who: number; sp: number | null; x: number; y: number }
  | { k: "loot-result"; id: string; reward: number | null }
  /** 빙고 슬롯: 멈출 칸 (릴마다 띠 번호, 돈은 같이 오는 save 에) */
  | { k: "slot"; stops: number[] }
  /** 슬롯 기계에 앉은 사람 (s, 비면 -1) · 남이 돌린 슬롯 (구경) */
  | { k: "seat"; g: "slot"; s: number }
  | { k: "slot-see"; s: number; stops: number[] }
  /** 블랙잭 탁자 (바뀔 때 모두에게): 두 자리에 앉은 사람 s (비면 -1) · 그 자리 모습 h (판이 없으면 null, 끝난 판은 결과까지). 돈은 같이 오는 save 에 */
  | { k: "bjt"; s: number[]; h: (SeatView | null)[] }
  | { k: "quest-paid"; amount: number }
  /** 뽑기: 나온 것 (테마의 상품 번호). 가진 것은 같이 오는 save 에 */
  | { k: "gacha"; theme: number; prize: number }
  /** 물고기를 버림 (그 사람 발밑에): 펫이 먹었나 */
  | { k: "dropped"; who: number; sp: number; size: number; v?: number; shine?: true; x: number; y: number }
  /** 내 자리 쪽지 (방 서버가 도장 찍음): 끊겼다 다시 들어올 때 보여 주면 그 자리로 */
  | { k: "spot"; t: string }
  /** 내가 버린 것: 잠깐 나만 다시 주울 수 있다 (버린 자리) */
  | { k: "kept"; id: number; x: number; y: number; item: Catch | StockSlot }
  /** 배 목록 (생김·탐·내림·키가 바뀔 때. no: 내가 몬 자리를 서버가 거절했다, 이때만 내 배가 서버 자리로 되돌아간다) · 다른 사람이 모는 배 자리 */
  | { k: "boats"; boats: Boat[]; no?: true }
  /** 탄 배 주인의 선실 가구 (손님이 선실에 들어갈 때와, 주인이 가구를 바꿀 때 선실 안 손님에게만) */
  | { k: "cabin-view"; furn: Furn[]; rooms: number[] }
  /** 같은 선실에 있는 사람의 자리 (null: 나감) */
  | { k: "cabin-at"; s: number; p: Vec | null }
  | { k: "sail"; id: number; x: number; y: number; f: 1 | -1 }
  /** 놓인 장식품 (바뀔 때 모두에게) */
  | { k: "decos"; decos: Deco[] }
  | { k: "garden"; deco: Deco; water?: { who: number; slot: number } }
  | { k: "tent"; id: number | null }
  /** 굴린 눈덩이 · 눈사람 전부 (눈사람이 생기거나 오래된 것이 사라질 때) · 구른 눈덩이 하나 (who: 민 사람, -1 은 안 받아 준 자리) · 없어진 눈덩이 (who: 주운 사람, 없으면 -1, x·y 물에 빠진 자리) */
  | ({ k: "snow" } & SnowState)
  | { k: "snow-ball"; b: SnowBall; who: number }
  | { k: "snow-gone"; id: string; who: number; x?: number; y?: number }
  /** 서버가 잠들었다 깨서 마을을 잊음 → 다시 들어와 달라 */
  | { k: "rejoin" }
  | { k: "no"; why: NoWhy; key?: string };

/** 사람끼리 바로: 자랑 (모두에게), 자랑에 하트 (자랑한 사람에게), 감정 표현, 펫 쓰다듬기 (s: 펫 주인 자리), 말풍선 (바로 쓰는 말 번호 또는 단어 번호들, saywords.ts), 말하려는 중, 뿅망치 (s: 맞은 사람 자리, bonk.ts) */
export type NetMsg =
  | { k: "brag"; c: Catch }
  | { k: "cheer" }
  | { k: "emote"; e: number }
  | { k: "pat"; s: number }
  | { k: "bonk"; s: number }
  /** 광장 탁자에서 코코아를 마신다 (cocoa.ts) */
  | { k: "cocoa" }
  /** 말풍선 창을 열어 말하려는 중 (on: false 는 말하지 않고 닫음, typing.ts) */
  | { k: "typing"; on: boolean }
  /** 눈 던지기: 맞을 사람 자리 (없으면 -1), 떨어질 곳 (snowctl.ts) */
  | { k: "snow"; s: number; x: number; y: number }
  /** 내 펫에게 지시 (머리 위 말풍선, 펫의 답 표시): o 0 이리 와 · 1 기다려 · 2 산책해, r 0 따름 · 1 배고파서 안 들음 · 2 친밀도가 낮아 안 따름 */
  | { k: "order"; o: 0 | 1 | 2; r: 0 | 1 | 2 }
  | { k: "say"; phrase: number }
  | { k: "say"; words: number[] };
