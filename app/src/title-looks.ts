import { PLAYER_COLORS } from "@party/art";
import { shopStyles, type StylePart } from "../../games/fish/src/economy";
import type { Look } from "./title-cast";

/**
 * 타이틀 배경 사람들 모습: 모자·옷은 어울리는 세트 중에서, 얼굴·머리·색은 옷가게에서 파는 것 중 아무거나 (들어올 때마다 바뀜).
 * 세트는 [모자, 옷] 번호 (shop.ts 의 HATS·OUTFITS 순서, -1 은 없음·기본). 후드 옷(고양이·곰돌이·개구리)은 모자 없이.
 */
type Set = readonly [hat: number, outfit: number];

/** 낚시꾼 차림 */
export const FISHING: Set[] = [
  [3, 3], // 어부 모자 + 낚시 조끼
  [0, 1], // 밀짚모자 + 멜빵바지
  [19, 0], // 데님 볼캡 + 줄무늬 티
  [-1, 14], // 캠핑 셔츠
  [-1, 15], // 개구리 우비
  [-1, 6], // 노란 우비
];
/** 마을 나들이 차림 */
export const TOWN: Set[] = [
  ...FISHING,
  [18, 12], // 수련 머리핀 + 꽃잎 드레스
  [16, 10], // 딸기 베레모 + 딸기 드레스
  [17, 11], // 비행 고글 + 비행 재킷
  [8, 9], // 마법사 모자 + 마법사 로브
  [-1, 5], // 고양이 후드
  [2, 2], // 꽃관 + 원피스
  [1, 18], // 리본 + 세일러복
  [19, 13], // 데님 볼캡 + 야구 점퍼
  [20, 16], // 민트 헤드폰 + 체크 셔츠
  [2, 4], // 꽃관 + 유카타
  [7, -1], // 별 머리핀
  [5, -1], // 토끼 귀
  [4, 17], // 왕관 + 턱시도
  [15, 7], // 별빛 모자 + 별 파자마
];
/** 눈 내리는 숲 차림 */
export const SNOW: Set[] = [
  [-1, 8], // 곰돌이 후드
  [6, 16], // 털모자 + 체크 셔츠
  [6, 3], // 털모자 + 낚시 조끼
  [12, 14], // 산타모자 + 캠핑 셔츠
  [10, 13], // 루돌프 머리띠 + 야구 점퍼
  [13, -1], // 트리 모자
  [14, 2], // 눈꽃 머리핀 + 원피스
];

const any = (n: number) => Math.floor(Math.random() * n);
/** 겹치지 않게 n 개 (모자라면 다시 섞어서) */
function deal<T>(from: readonly T[], n: number): T[] {
  const out: T[] = [];
  while (from.length && out.length < n) {
    const bag = [...from];
    while (bag.length && out.length < n) out.push(bag.splice(any(bag.length), 1)[0]);
  }
  return out;
}

const one = (part: StylePart) => {
  const ids = shopStyles(part);
  return ids[any(ids.length)];
};

/** 사람 n 명 모습: 앞 fishers 명은 낚시꾼 차림 (fishSets), 나머지는 sets */
export function randomLooks(n: number, fishers: number, sets: readonly Set[], fishSets: readonly Set[] = FISHING): Look[] {
  const fishing = deal(fishSets, Math.min(n, fishers));
  const others = deal(sets.filter((s) => !fishing.includes(s)), n - fishing.length);
  return [...fishing, ...others].map(([hat, outfit]) => ({
    hat, outfit, eye: one("eye"), blush: one("blush"), shape: one("shape"), hair: one("hair"), color: any(PLAYER_COLORS.length),
  }));
}
