import { seeded } from "../world";
import type { Vec } from "../types";

/** 섬 그림 도구. 귀신의 집처럼 테두리 선 없이, 한 장씩 색이 조금 다른 조각으로 그린다 */
export type C = CanvasRenderingContext2D;
export type Rnd = () => number;
export const dice = (seed: number): Rnd => seeded(seed);
export const pick = <T>(r: Rnd, l: readonly T[]): T => l[Math.floor(r() * l.length)];
export const away = (r: Rnd, k: number) => (r() * 2 - 1) * k;

export const SNOW = { base: "#edf6fc", soft: "#e3f0f9", dent: "#cfe1ef", hi: "#fbfeff", side: "#b9d3e6" };
export const FRESH = { base: "#9fe0ea", deep: "#7fd0e0", hi: "#d6f4f8" };
/** harbor: 강물이 이어지는 항구 안 물. openEdge · deepEdge: 깊이 경계를 부드럽게 잇는 띠 (먼바다와 깊은 바다 · 깊은 바다와 가까운 바다 사이) */
export const SEA = { open: "#2d64a3", deep: "#3f86c4", near: "#6cbbe8", harbor: "#88d0ea", openEdge: "#3675b4", deepEdge: "#559fd6", foam: "#f1fbfd" };
export const SAND = { base: "#f4e3bd", soft: "#edd8ac", wet: "#dfc593" };
export const GRASS = { base: "#b4d98c", soft: "#a6cf7d", blade: "#86b765", edge: "#d6e6bd" };
export const TOWN = { edge: "#e0bd8c", base: "#f6dcb0", stone: ["#efcf9d", "#fbe8c6", "#f1d4a6"] };
/** 물건 그림자: 눈 위 · 풀 위 · 광장 위 */
export const SHADE = { snow: "rgba(96,140,184,0.24)", grass: "rgba(84,128,60,0.28)", warm: "rgba(150,90,50,0.24)" };

export function fill(c: C, col: string | CanvasGradient, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = col;
  c.fill();
}
export function stroke(c: C, col: string, w: number, ...p: number[]) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
}
export function oval(c: C, x: number, y: number, rx: number, ry: number, col: string, turn = 0) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
}
/** 눈밭에 살짝 팬 자국 하나 */
export const dent = (c: C, x: number, y: number, s = 1) => { oval(c, x, y, 8 * s, 2.8 * s, SNOW.dent); oval(c, x - 1, y - 1.6 * s, 8 * s, 2.8 * s, SNOW.hi); };
/** 모서리 둥근 네모 */
export function slab(c: C, col: string, x: number, y: number, w: number, h: number, r: number | number[]) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
/** 반듯하지 않은 덩어리 */
export function lump(r: Rnd, x: number, y: number, rx: number, ry: number, n = 9, rough = 0.18): Vec[] {
  const a0 = r() * 7;
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2, k = 1 + away(r, rough);
    return { x: x + Math.cos(a) * rx * k, y: y + Math.sin(a) * ry * k };
  });
}
/** 점들을 부드럽게 이은 덩어리 */
export function blob(c: C, pts: Vec[], col: string) {
  const n = pts.length, m = (i: number) => ({ x: (pts[i % n].x + pts[(i + 1) % n].x) / 2, y: (pts[i % n].y + pts[(i + 1) % n].y) / 2 });
  const s = m(n - 1);
  c.beginPath();
  c.moveTo(s.x, s.y);
  for (let i = 0; i < n; i++) { const e = m(i); c.quadraticCurveTo(pts[i].x, pts[i].y, e.x, e.y); }
  c.fillStyle = col;
  c.fill();
}
/** 점 사이를 고르게 */
export function even(pts: Vec[], gap: number): Vec[] {
  const out: Vec[] = [];
  let left = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], d = Math.hypot(b.x - a.x, b.y - a.y);
    for (; left < d; left += gap) out.push({ x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d });
    left -= d;
  });
  return out;
}
/** 테두리를 따라가며 자리와 바깥 방향 */
export function along(ring: Vec[], gap: number, each: (p: Vec, out: Vec, i: number) => void) {
  const pts = even(ring, gap), n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    each(p, { x: (b.y - a.y) / d, y: -(b.x - a.x) / d }, i);
  });
}
export function clipped(c: C, path: Path2D, draw: () => void) {
  c.save();
  c.clip(path, "evenodd");
  draw();
  c.restore();
}
/** 앞뒤로 줄 세울 것 하나를 제자리(0,0)에서 그린다 */
export function at(c: C, x: number, y: number, draw: () => void, sx = 1, sy = sx) {
  c.save();
  c.translate(x, y);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  draw();
  c.restore();
}
/** 가늘고 양 끝이 뾰족한 물줄기를 길에 넣는다 (칠은 부르는 쪽에서 한 번에). fat: 가운데 굵기의 절반 */
export function sliver(c: C, pts: readonly Vec[], fat: number): void {
  const n = pts.length - 1;
  const side = (i: number, w: number) => {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, e = (i / n) * 2 - 1, h = w * fat * (1 - e * e);
    c.lineTo(p.x - ((b.y - a.y) / d) * h, p.y + ((b.x - a.x) / d) * h);
  };
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= n; i++) side(i, 1);
  for (let i = n - 1; i > 0; i--) side(i, -1);
  c.closePath();
}
