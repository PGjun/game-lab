/**
 * 펫 규칙 (서버 village.ts 와 기기가 같이 쓴다).
 * 펫샵에서 사고, 가진 펫 중 하나를 데리고 다닌다 (바꾸기·이름 짓기도 펫샵에서).
 * 배고픔은 마지막으로 먹은 때(fed, 서버 시각 ms)에서 셈한다: 서버가 시간마다 계산하지 않는다.
 * 물고기를 버리면 데리고 다니는 펫이 먹는다 (먹은 때는 서버가 정한다). 움직임은 각 기기가 그린다 (petctl.ts).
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

/** 가진 펫 하나: 종류, 지어 준 이름 ("" = 종류 이름), 마지막으로 먹은 때 (서버 시각 ms) */
export type Pet = { kind: number; name: string; fed: number };

/** 먹은 뒤 이만큼 지나면 배고프다 (ms) */
export const HUNGRY_AFTER = 30 * 60 * 1000;
export const isHungry = (p: Pet, now: number) => now - p.fed > HUNGRY_AFTER;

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
