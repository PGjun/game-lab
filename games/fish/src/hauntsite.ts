import type { Vec } from "./types";

/**
 * 귀신의 집 자리 (동쪽 외진 눈밭, 놀이 거리 끝). 서버도 쓴다: 그림은 haunthouse.ts, 막히는 곳은 걷는 곳 모양에 들어 있다 (자리를 바꾸면 `pnpm map`)
 */
/** 문 가운데 발밑. 아래 자리들은 모두 여기서 잰 것 */
export const HAUNT_AT: Vec = { x: 3120, y: 1262 };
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
