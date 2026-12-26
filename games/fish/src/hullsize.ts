/**
 * 배가 땅·잔교에 걸리는 네모 (서버도 쓴다: DOM 없음). 배 그림에서 잰 선체 크기로 셈하고 손으로 맞추지 않는다.
 * 서버는 그림을 못 보니 잰 값을 표로 둔다: 배·선체를 새로 넣거나 그림을 고치면 개발 서버의 /hull-size.html 에서 다시 재서 HULL_SIZES 를 바꾼다.
 */
/** 배 자리 기준 px: 선체 위 끝 · 바닥 · 바닥에서 60% 높이의 반 너비 */
export type HullSize = readonly [top: number, bottom: number, half: number];
/** 배 종류 번호마다 (100 은 구명보트), 꾸밀 수 있는 배는 선체 번호 순서 */
export const HULL_SIZES: Record<number, HullSize[]> = {
  0: [[-27, 24.5, 62.75]],
  1: [[-24, 18, 70.75]],
  2: [[-59, 39, 95.75]],
  3: [
    [-70.5, 8, 117], [-72.5, 12, 119.25], [-72, 10, 120], [-70.5, 6.5, 118.25], [-70, 8.5, 114.5], [-67.5, 1, 123.5],
    [-73, 15, 122.25], [-70.5, 9, 121.75], [-71, 9, 115.75], [-69, 12, 126], [-70.5, 14.5, 125], [-71, 13.5, 119.75],
    [-73, 15, 117.5], [-62.5, 2, 129], [-66, 9.5, 112.75], [-62, 10.5, 126.5], [-71, 13, 118], [-71.5, 8.5, 118.25],
  ],
  4: [
    [-105.5, 15.5, 174.75], [-108.5, 22, 177.75], [-107.5, 19, 180], [-106, 13.5, 177.75], [-105, 16.5, 170.75], [-100.5, 5.5, 185],
    [-109, 26, 182.75], [-106, 18, 182], [-106.5, 18, 173.5], [-101.5, 22, 191], [-105.5, 26, 189.75], [-106.5, 24.5, 179.25],
    [-109.5, 26.5, 176.25], [-93, 7, 183.25], [-98.5, 18, 169.5], [-92, 20, 190], [-105.5, 23, 175], [-107, 16.5, 176.5],
  ],
  100: [[-21.5, 16.5, 42]],
};

/** 기준: 중형 선박 기본 선체. 선체 위쪽 40% 는 위쪽 땅에 겹치고 (나머지 5분의 3 이 네모), 옆은 이 반 너비까지 */
const [TOP, BOTTOM, HALF] = HULL_SIZES[3][0];
const LAP = 0.4;
const SIDE = 92 / HALF;
/** 배 바닥과 아래쪽 땅 사이 */
const GAP = 6;

export type LandBox = { w: number; y0: number; y1: number };
/** 땅에 겹치는 몫은 선체 높이를 따른다: 기준보다 낮은 배는 낮은 만큼 덜 겹친다 */
export function landBoxOf([top, bottom, half]: HullSize): LandBox {
  const high = bottom - top, tall = Math.min(1, high / (BOTTOM - TOP));
  return { w: Math.round(half * (1 - (1 - SIDE) * tall)), y0: Math.round(top + high * LAP * tall), y1: Math.round(bottom + GAP) };
}
const BOXES = new Map(Object.entries(HULL_SIZES).map(([kind, list]) => [Number(kind), list.map(landBoxOf)]));
/** 배 자리 기준 네모 (w: 반 너비) */
export const landBox = (kind: number, hull: number): LandBox => {
  const list = BOXES.get(kind) ?? BOXES.get(0)!;
  return list[hull] ?? list[0];
};
