import type { Vec } from "../types";
import { area } from "./area";
import { along, SNOW, type C } from "./brush";
import { marks } from "./cut";

/** 땅의 두께: 눈땅 · 풀밭 옆면은 물 위로 이만큼 내려온다. 모래사장은 두께가 없어, 만나는 데서 서서히 얇아진다 */
export const THICK = 15;
/** 얇아지기 시작하는 거리 */
const FADE = 90;
/** 아래를 보는 물가에서 두께가 끝나는 자리 · 거기서 두꺼운 쪽 물가 점들 */
const ENDS: { at: Vec; pts: Vec[] }[] = [];
for (const ring of area("land").rings) {
  const pts: (Vec & { down: boolean; beach: boolean })[] = [];
  along(ring, 4, (v, o) => { pts.push({ x: v.x, y: v.y, down: o.y > 0, beach: area("beach").has(v.x, v.y) }); });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    if (p.beach === q.beach || !p.down) return;
    const step = p.beach ? 1 : -1, at = p.beach ? p : q, run: Vec[] = [];
    for (let j = p.beach ? i : i + 1; run.length < pts.length; j += step) {
      const v = pts[(j + pts.length) % pts.length];
      run.push(v);
      if (Math.hypot(v.x - at.x, v.y - at.y) > FADE + 2) break;
    }
    ENDS.push({ at, pts: run });
  });
}
/** 이 물가의 두께 몫 (모래에 닿으면 0, 멀면 1) */
export function thickAt(v: Vec): number {
  if (area("beach").has(v.x, v.y)) return 0;
  let k = 1;
  for (const { at } of ENDS) k = Math.min(k, Math.hypot(v.x - at.x, v.y - at.y) / FADE);
  return k * k * (3 - 2 * k);
}
/** 얇아지는 구간은 고른 두께에서 뺀다 */
export function skipEnds(c: C): void {
  const p = new Path2D();
  p.rect(-2000, -2000, 9000, 9000);
  for (const { at, pts } of ENDS) { const far = pts[pts.length - 1].x > at.x ? 1 : -1; p.rect(Math.min(at.x, at.x + far * FADE), at.y - 70, FADE, 140); }
  c.clip(p, "evenodd");
}
/** 얇아지는 구간의 옆면 */
export const bankEnds = marks((add) => {
  for (const { at, pts } of ENDS) add(at.x, at.y, FADE + 30, (c) => {
    const far = pts[pts.length - 1], grass = area("thaw").has(far.x, far.y - 14);
    const layer = (deep: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      for (const v of pts) c.lineTo(v.x, v.y - 6);
      for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i].x, pts[i].y + deep * thickAt(pts[i]));
      c.fill();
    };
    layer(22, "rgba(48,120,150,0.2)");
    layer(THICK, grass ? "#c79f72" : SNOW.side);
    if (grass) layer(9, "#d9b688");
  });
});
