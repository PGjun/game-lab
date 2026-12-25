import { drawGlowImage, glowImage } from "../glow";
import type { C } from "./brush";

/** 크리스마스 전구 · 방울 · 별이 제 색으로 은은하게 빛난다 (구운 빛 그림만 붙인다). 밤에는 render.ts 의 STILL_LIGHTS 가 그 둘레 어둠을 걷는다 */
/** 자리, 빛 반지름, 색 */
export type Bulb = readonly [x: number, y: number, r: number, col: string];

export function glowBulbs(c: C, list: readonly Bulb[], t: number): void {
  list.forEach(([x, y, r, col], i) => {
    const img = glowImage([[0, "#fffbe6"], [0.12, `${col}f0`], [0.4, `${col}78`], [1, `${col}00`]]);
    drawGlowImage(c, img, x, y, r, 0.72 + 0.22 * Math.sin(t * 1.3 + i * 2.4));
  });
}
/** 물건 자리 (x, y) 를 더해 마을 자리로 */
export const bulbsAt = (list: readonly Bulb[], x: number, y: number): Bulb[] => list.map(([u, v, r, col]) => [x + u, y + v, r, col]);
