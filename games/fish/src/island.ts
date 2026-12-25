import { area } from "./isle/area";
import { PLAN, type Oval } from "./isle/plan";
import { LIGHTHOUSE } from "./isle/sites";
import type { Vec } from "./types";

/**
 * 섬의 땅과 바다: 이 자리가 무엇인가 (서버도 쓴다). 모양은 지도 하나(isle/plan.ts)에서 나온다.
 * 섬 겉테두리 안쪽 물(항구 · 물길)은 모두 얕은 바다, 겉테두리에서 멀어지면 깊은 바다 · 먼바다
 */
/** 배가 다닐 수 있는 끝 */
export const MAP = { x0: -1300, x1: 4790, y0: -1740, y1: 4390 };
export const inMap = (p: Vec) => p.x >= MAP.x0 && p.x <= MAP.x1 && p.y >= MAP.y0 && p.y <= MAP.y1;

/** 물 위로 나온 돌: 등대 받침 (비탈까지) · 갯바위. 땅 모양에는 없지만 물도 아니다 */
const STONES: Oval[] = [[LIGHTHOUSE.x, LIGHTHOUSE.y + 16, LIGHTHOUSE.a, LIGHTHOUSE.b + 12], ...PLAN.rocks];
const onStone = (x: number, y: number) => STONES.some(([u, v, a, b]) => ((x - u) / a) ** 2 + ((y - v) / b) ** 2 < 1);
/** 뭍인가 (물 · 다리 · 잔교가 아닌 땅. 산 위 호수도 땅 안이다) */
export const onIsland = (p: Vec) => area("land").has(p.x, p.y) || onStone(p.x, p.y);
/** 마을 안인가 (섬 겉테두리 안: 항구 · 물길에 뜬 배도) */
export const inVillage = (p: Vec) => area("hull").has(p.x, p.y);
export const seaDepth = (p: Vec): "sea" | "deep" | "open" =>
  area("shallow").has(p.x, p.y) ? "sea" : area("deep").has(p.x, p.y) ? "deep" : "open";

/** 땅바닥: 모래 · 돌바닥 (부두, 광장, 등대 받침) · 흙길 · 풀 · 눈. 물이면 null */
export type Ground = "sand" | "stone" | "path" | "grass" | "snow";
export function groundAt({ x, y }: Vec): Ground | null {
  if (onStone(x, y)) return "stone";
  if (!area("land").has(x, y)) return null;
  if (area("quay").has(x, y) || area("plaza").has(x, y)) return "stone";
  if (area("sand").has(x, y)) return "sand";
  if (area("dirt").has(x, y)) return "path";
  return area("thaw").has(x, y) ? "grass" : "snow";
}

/** 파도가 치는 물가 점들: 섬 바깥 바다를 보는 곳만 (항구 · 물길 · 강 · 연못가는 잔잔하다) */
let shore: Vec[] | null = null;
/** 섬 바깥 물가까지 거리 (파도 소리 크기용) */
export function shoreDist(p: Vec): number {
  shore ??= area("land").rings.flat().filter((v) => [[24, 0], [-24, 0], [0, 24], [0, -24]].some(([dx, dy]) => !inVillage({ x: v.x + dx, y: v.y + dy })));
  let best = Infinity;
  for (const v of shore) best = Math.min(best, (v.x - p.x) * (v.x - p.x) + (v.y - p.y) * (v.y - p.y));
  return Math.sqrt(best);
}
