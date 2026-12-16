import type { Vec } from "./types";

/**
 * 중형·대형 선박 크기와 키 자리 (서버도 쓴다: DOM 없음). 그림 좌표는 GPT 시안(540폭 장면)을 그대로 쓰고,
 * 배 기준 좌표의 (0,0) 은 장면의 (270, originY) = 배 가운데 물 높이.
 */
export const SHIP_SIZES = [
  { size: "medium", hull: 0.74, cabin: 0.6, originY: 195 },
  { size: "large", hull: 1.1, cabin: 1, originY: 216 },
] as const;
/** 캐릭터 발 높이 (시안 장면에서) · 발에서 가운데까지 (BLOB_R) */
const FEET_Y = 153;
const BLOB_R = 16;
/** 선실마다 키 기둥 x (있는 것만, 선실 번호 - 1) · 선실 오른쪽 끝 */
const HELM_POST: Record<number, number> = { 7: 330 };
const RIGHT_EDGE = [290, 298, 269, 289, 284, 305, 279, 344, 271, 285, 271, 294, 279, 288, 283, 288, 284, 282, 285, 295, 279, 289, 292, 276];

/** 선실 위치·크기 (시안 장면): 선실 가운데 x, 가로 배율, 세로 배율 */
export function cabinFrame(ship: number) {
  const scale = SHIP_SIZES[ship].cabin;
  return { x: 270 + (230 - 270) * scale, w: Math.max(0.7, scale), h: Math.max(0.95, scale) };
}

/** 키 자리 (배 기준): 조종대 곁에 서는 자리 */
export function shipHelm(cabin: number, ship: number): Vec {
  const f = cabinFrame(ship);
  const post = HELM_POST[cabin];
  const stand = post !== undefined ? f.x + (post - 230) * f.w - 27 : f.x + (RIGHT_EDGE[cabin] - 230) * f.w + 12 + (ship === 1 ? 46 : 32);
  return { x: stand - 270, y: FEET_Y - BLOB_R - SHIP_SIZES[ship].originY };
}
