import { BLOB_R } from "@party/art/size";
import type { Vec } from "./types";

/**
 * 귀신의 집 자리 (큰 연못 위 외진 풀밭, 북쪽 잔교 길은 비켜서). 서버도 쓴다 (걷기 판정): 그림은 haunthouse.ts.
 * 나무 자리 고르기(world.ts 의 BLOCKS)에는 안 넣는다: 씨앗 나무 배치가 바뀌지 않게 (이 자리에는 원래 나무가 없다, 검사 tools/check-haunt.ts)
 */
/** 문 가운데 발밑. 아래 자리들은 모두 여기서 잰 것 */
export const HAUNT_AT: Vec = { x: 177, y: -161 };
/** 건물 (막힘)과 문 앞 */
const BODY = { x: -104, y: -112, w: 208, h: 112 };
export const HAUNT = {
  x: HAUNT_AT.x + BODY.x, y: HAUNT_AT.y + BODY.y, w: BODY.w, h: BODY.h, front: { x: HAUNT_AT.x, y: HAUNT_AT.y + 38 },
};
export const nearHaunt = (p: Vec) => Math.hypot(p.x - HAUNT.front.x, p.y - HAUNT.front.y) < 60;

/** 마당: 죽은 나무 (크기 · 좌우) · 묘비 (기울기) · 부서진 울타리 (널 수) · 간판 */
export const DEAD_TREES: readonly (Vec & { s: number; flip: number })[] = [{ x: -162, y: 14, s: 1, flip: 1 }, { x: 166, y: -22, s: 0.86, flip: -1 }];
export const GRAVES: readonly (Vec & { a: number; cross: boolean })[] = [{ x: 130, y: 46, a: 0.1, cross: false }, { x: 172, y: 64, a: -0.12, cross: true }];
export const FENCES: readonly (Vec & { n: number })[] = [{ x: -140, y: 64, n: 6 }, { x: 112, y: 94, n: 5 }];
/** 울타리 널 사이 */
export const FENCE_GAP = 13;
export const SIGN: Vec = { x: 54, y: 48 };

/** 걸을 때 막히나 (캐릭터 가운데 기준, 다른 건물과 같은 여유) */
export function hauntBlocks(at: Vec): boolean {
  const p = { x: at.x - HAUNT_AT.x, y: at.y - HAUNT_AT.y };
  if (Math.abs(p.x) > 240 || p.y < -160 || p.y > 140) return false;
  const { x, y, w, h } = BODY, R = BLOB_R;
  if (p.x > x - R * 0.6 && p.x < x + w + R * 0.6 && p.y > y - R && p.y < y + h + R * 0.4) return true;
  const feet = p.y + R;
  return Math.hypot(p.x - SIGN.x, feet - SIGN.y) < 13 || DEAD_TREES.some((o) => Math.hypot(p.x - o.x, feet - o.y) < 17)
    || GRAVES.some((o) => Math.hypot(p.x - o.x, (feet - o.y) * 1.6) < 20)
    || FENCES.some((o) => p.x > o.x - 14 && p.x < o.x + o.n * FENCE_GAP && Math.abs(feet - o.y) < 7);
}
