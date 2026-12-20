/**
 * 펫 규칙 (서버 village.ts 와 기기가 같이 쓴다).
 * 펫샵에서 사고, 가진 펫 중 하나를 데리고 다닌다 (바꾸기·이름 짓기도 펫샵에서).
 * 배고픔은 마지막으로 먹은 때(fed, 서버 시각 ms)에서 셈한다: 서버가 시간마다 계산하지 않는다.
 * 접속해 있는 동안만 배고파진다: 나갈 때 나간 때(Save.away)를 적고, 들어올 때 꺼져 있던 만큼 먹은 때를 뒤로 민다 (shiftFed).
 * 배고픈 펫 곁에서 사료를 주면 먹는다 (먹은 때는 서버가 정한다). 배고프면 기다려 · 산책해를 안 듣는다. 움직임은 각 기기가 그린다 (petctl.ts).
 * 친밀도 (bond 점수, 단계 1~5): 먹이 · 쓰다듬기 · 따른 지시 · 데리고 다닌 시간으로 서버가 쌓는다.
 * 단계가 낮으면 기다려 · 산책해를 잘 안 따르고 (따를지는 지시한 기기가 굴린다), 호출은 늘 듣지만 머뭇거리다 온다.
 */

/** 펫 종류: 개인가, 값. 이름은 shop.ts 의 PETS, 그림은 petart.ts. 도감처럼 번호로 저장하니 새 펫은 맨 뒤에 붙인다 */
export const PET_KINDS: { dog: boolean; price: number }[] = [
  { dog: true, price: 5000 },
  { dog: true, price: 2000 },
  { dog: true, price: 3000 },
  { dog: false, price: 5000 },
  { dog: false, price: 2000 },
  { dog: false, price: 1000 },
  { dog: true, price: 3000 },
  { dog: true, price: 4000 },
  { dog: true, price: 5000 },
];

/** 가진 펫 하나: 종류, 지어 준 이름 ("" = 종류 이름), 마지막으로 먹은 때 (서버 시각 ms), 친밀도 점수 */
export type Pet = { kind: number; name: string; fed: number; bond: number };

/** 친밀도: 단계(1~5)마다 필요한 점수 (마지막 단계 점수까지만 쌓는다) · 기다려 · 산책해를 따를 확률 · 호출하면 머뭇거리는 시간 (초) */
export const BOND_NEED = [0, 20, 60, 130, 240];
export const BOND_MAX = BOND_NEED[BOND_NEED.length - 1];
export const OBEY = [0.3, 0.45, 0.6, 0.8, 0.95];
export const CALL_DELAY = [1.6, 1.2, 0.8, 0.4, 0];
/** 쌓이는 점수: 먹이 · 쓰다듬기 · 따른 지시 · 데리고 다닌 1분. 쓰다듬기 · 지시는 간격(ms)마다 한 번만 (연타 막기) */
export const BOND_FEED = 6;
export const BOND_PAT = 1;
export const BOND_ORDER = 1;
export const BOND_MINUTE = 1;
export const BOND_PAT_GAP = 10_000;
export const BOND_ORDER_GAP = 20_000;
/** 친밀도 단계 1~5 */
export const bondLevel = (p: { bond?: number }) => BOND_NEED.filter((n) => (p.bond ?? 0) >= n).length;
/** 점수 더하기 (BOND_MAX 까지). 단계가 올랐으면 true */
export function addBond(p: Pet, n: number): boolean {
  const before = bondLevel(p);
  p.bond = Math.min(BOND_MAX, p.bond + n);
  return bondLevel(p) > before;
}

/** 먹은 뒤 (접속해 있는 시간으로) 이만큼 지나면 배고프다 (ms) */
export const HUNGRY_AFTER = 30 * 60 * 1000;

/** 사료: 펫샵에서 봉투로 사고 (한 봉투 FOOD_SACK 번), 가방에 남은 횟수로 든다 (씨앗처럼 한 칸에 한 봉투). 가방에 FOOD_HOLD 번까지 */
export const FOOD_PRICE = 1000;
export const FOOD_SACK = 12;
export const FOOD_HOLD = FOOD_SACK * 10;
export const isHungry = (p: Pet, now: number) => now - p.fed > HUNGRY_AFTER;

/**
 * 펫에게 한 지시 (주인 캐릭터 정보에 실어 방 사람들이 같은 모습을 본다, 없으면 따라온다).
 * m: 1 기다려 (x, y 자리에서) · 2 산책해 (x, y 둘레를 돌아다닌다), t: 지시한 마을 시계 (초, 돌아다닐 자리를 정한다)
 */
export type PetOrder = { m: 1 | 2; x: number; y: number; t: number };

/** 이름 글자 수 */
export const NAME_MAX = 8;

/** 이름 다듬기: 앞뒤 빈칸·줄바꿈·제어 글자 빼고 NAME_MAX 글자까지 (말이 안 되면 null) */
export function cleanName(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 40) return null;
  const s = [...v.replace(/[\p{C}]/gu, "").trim()];
  if (s.length > NAME_MAX) return null;
  return s.join("");
}

/** 쓰다듬기: 펫 곁 이만큼 */
export const PAT_R = 48;
