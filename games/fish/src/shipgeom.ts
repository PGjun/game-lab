import type { Vec } from "./types";

/**
 * 중형·대형 선박 크기와 키 자리 (서버도 쓴다: DOM 없음). 그림 좌표는 GPT 시안(540폭 장면)을 그대로 쓰고,
 * 배 기준 좌표의 (0,0) 은 장면의 (270, originY) = 배 가운데 물 높이.
 */
export const SHIP_SIZES = [
  { size: "medium", hull: 0.74, cabin: 0.6, drop: 11, originY: 195 },
  { size: "large", hull: 1.1, cabin: 1, drop: 15, originY: 216 },
] as const;
/** 고래 선체 번호 (hullDesigns 의 number 8): 꼬리 때문에 선실이 조금 앞으로 간다 */
export const WHALE_HULL = 6;
/** 캐릭터 발 높이 (시안 장면에서) · 발에서 가운데까지 (BLOB_R) */
const FEET_Y = 153;
const BLOB_R = 16;
/** 선실마다 키 기둥 x (있는 것만, 선실 번호 - 1) · 선실 오른쪽 끝 */
const HELM_POST: Record<number, number> = { 7: 330 };
const RIGHT_EDGE = [290, 298, 269, 289, 284, 305, 279, 344, 271, 285, 271, 294, 279, 288, 283, 288, 284, 282, 285, 295, 279, 289, 292, 276];

/** 선실마다 문(승강구) 가운데 x (선실 번호 - 1, shipcabin.ts 의 doorX + 13, 문이 따로 없는 14·19·22번은 가운데 218: check-map 이 본다) */
export const DOOR_X = [187, 188, 197, 178, 169, 168, 174, 185, 197, 179, 191, 168, 220, 218, 252, 217, 226, 260, 218, 186, 220, 218, 249, 179];

/** 선실 위치·크기 (시안 장면): 선실 가운데 x, 가로 배율, 세로 배율 */
export function cabinFrame(ship: number, hull = 0) {
  const { cabin, hull: hs } = SHIP_SIZES[ship];
  return { x: 270 + (230 - 270) * cabin - (hull === WHALE_HULL ? 19 * hs : 0), w: Math.max(0.7, cabin), h: Math.max(0.95, cabin) };
}

/** 선실·조종대가 갑판 위로 떠 있는 높이 (시안 장면) */
export const cabinLift = (ship: number) => 16 * SHIP_SIZES[ship].hull;

/** 선실 문 앞 자리 (배 기준 x): 이 곁에 서야 선실에 들어갈 수 있다 */
export function cabinDoorX(cabin: number, ship: number, hull = 0): number {
  const f = cabinFrame(ship, hull);
  return f.x + (DOOR_X[cabin] - 230) * f.w - 270;
}
/** 문에서 이만큼(가로) 안이면 문 앞 */
export const doorReach = (ship: number): number => 13 * cabinFrame(ship).w + 26;

/** 조종 바퀴 자리 (배 기준 x): 키는 바퀴에서 서는 자리까지 어디든 붙으면 잡을 수 있다 */
export function shipWheelX(cabin: number, ship: number, hull = 0): number {
  const f = cabinFrame(ship, hull);
  const post = HELM_POST[cabin];
  return (post !== undefined ? f.x + (post - 230) * f.w : f.x + (RIGHT_EDGE[cabin] - 230) * f.w + 12) - 270;
}

/** 키 자리 (배 기준): 조종대 곁에 서는 자리 */
export function shipHelm(cabin: number, ship: number, hull = 0): Vec {
  const f = cabinFrame(ship, hull);
  const post = HELM_POST[cabin];
  const stand = post !== undefined ? f.x + (post - 230) * f.w - 27 : f.x + (RIGHT_EDGE[cabin] - 230) * f.w + 12 + (ship === 1 ? 46 : 32);
  return { x: stand - 270, y: FEET_Y - BLOB_R - SHIP_SIZES[ship].originY };
}
