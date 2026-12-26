/**
 * 랜덤 상자 규칙 (서버와 기기가 같이 쓴다, DOM 없음). 우편 선물로 받아 가방 소모품 탭에 종류마다 한 칸으로 겹치고, 가방에서 하나씩 연다.
 * 소모품 칸 수에 안 들고, 팔기·버리기·창고가 없다. 무엇이 나올지는 열 때 서버가 뽑는다 (economy.ts 의 openBox).
 * 종류 번호는 저장이 쓴다 (Save.boxes): 새 상자는 맨 뒤에만. 그림은 boxart.ts 의 같은 번호.
 */
export const BOX_KINDS: readonly { name: { ko: string; ja: string } }[] = [{ name: { ko: "돈상자", ja: "お金の箱" } }];
export const MONEY_BOX = 0;
/** 종류마다 가질 수 있는 수 */
export const BOX_HOLD = 999;
/** 돈상자에서 나오는 돈과 확률(%), 적은 것부터. 평균 1,000냥 */
export const BOX_ODDS: readonly (readonly [coins: number, percent: number])[] = [[500, 62], [1_000, 24], [2_000, 10], [5_000, 3], [10_000, 1]];
export const BOX_TOP = Math.max(...BOX_ODDS.map(([coins]) => coins));

/** 돈상자 하나에서 나온 돈 (서버만). rnd 는 0 이상 1 미만 */
export function drawCoins(rnd: () => number): number {
  let r = rnd() * 100;
  return BOX_ODDS.find(([, percent]) => (r -= percent) < 0)?.[0] ?? BOX_ODDS[0][0];
}
