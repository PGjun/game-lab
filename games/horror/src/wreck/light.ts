import { glowImage } from "@party/fish/glow";
import { type Ctx, TAU } from "./brush";
import type { Box, P } from "./map";

/** 어둠: 벽·바닥에 가린 곳은 거의 안 보이고 등불 둘레만 제 색이다. 화면의 1/SHADE 로 그려 늘려 붙인다 (폰) */
const SHADE = 4,
  RAYS = 96;
function cast(near: readonly Box[], x: number, y: number, a: number, reach: number): number {
  const dx = Math.cos(a) || 1e-9,
    dy = Math.sin(a) || 1e-9;
  let best = reach;
  for (const b of near) {
    const x1 = (b.x - x) / dx,
      x2 = (b.x + b.w - x) / dx,
      y1 = (b.y - y) / dy,
      y2 = (b.y + b.h - y) / dy,
      t0 = Math.max(Math.min(x1, x2), Math.min(y1, y2)),
      t1 = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    if (t1 >= t0 && t1 > 0 && t0 < best) best = Math.max(0, t0);
  }
  return best;
}
export function sight(boxes: readonly Box[], eye: P, reach: number): P[] {
  const near = boxes.filter((b) => b.x < eye.x + reach && b.x + b.w > eye.x - reach && b.y < eye.y + reach && b.y + b.h > eye.y - reach),
    ray = (a: number) => cast(near, eye.x, eye.y, a, reach);
  const out: { a: number; d: number }[] = [];
  for (let i = 0; i <= RAYS; i++) {
    const a = (i / RAYS) * TAU;
    out.push({ a, d: ray(a) });
  }
  const full: typeof out = [];
  for (let i = 0; i < RAYS; i++) {
    let p = out[i],
      q = out[i + 1];
    full.push(p);
    if (Math.abs(p.d - q.d) > 18) {
      for (let k = 0; k < 6; k++) {
        const m = (p.a + q.a) / 2,
          d = ray(m);
        if (Math.abs(d - p.d) < Math.abs(d - q.d)) p = { a: m, d };
        else q = { a: m, d };
      }
      full.push(p, q);
    }
  }
  return full.map(({ a, d }) => ({ x: eye.x + Math.cos(a) * (d + 9), y: eye.y + Math.sin(a) * (d + 13) }));
}
const soft = (t: number) => t * t * (3 - 2 * t);
const hole = () => glowImage(Array.from({ length: 9 }, (_, i) => [i / 8, `rgba(0,0,0,${1 - soft(i / 8)})`] as const));
let shade: Ctx | undefined, lit: Ctx | undefined, mask: Ctx | undefined;
/** 그림자 가장자리: 보이는 모양을 조금씩 옮겨 여러 번 겹쳐 흐린다. 작은 그림이라 싸고, 늘려도 계단이 안 진다 */
const EDGE = Array.from({ length: 12 }, (_, i) => {
  const a = i * 2.4,
    r = 1.9 * Math.sqrt((i + 0.5) / 12);
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});
const page = (c: Ctx | undefined, w: number, h: number): Ctx => {
  const q = c ?? document.createElement("canvas").getContext("2d")!;
  if (q.canvas.width !== w || q.canvas.height !== h) {
    q.canvas.width = w;
    q.canvas.height = h;
  }
  return q;
};
export type Glow = P & { r: number; k: number };
/** 어두운 가장자리: 가운데에서 떨어진 몫 → 진하기 */
const RIM = [
  [0, 0],
  [0.45, 0],
  [0.8, 0.72],
  [1, 0.95],
] as const;
/** 그림을 화면의 zoom 배로 덮는다 */
export type Edge = { img: HTMLCanvasElement; zoom: number; k: number };
/** 노래가 멈추면(squeeze) 시야가 조여 온다 */
export const edgeOf = (squeeze: number, title: boolean): Edge => ({
  img: glowImage(RIM.map(([a, k]) => [a, `rgba(2,2,6,${k})`] as const)),
  zoom: (1.45 - squeeze * 0.33) * 1.25,
  k: title ? 0.6 : 0.75 + squeeze * 0.25,
});
/** 어둠 위에 그리는 불빛이 가장자리에 덮이고 남는 몫. x, y 는 화면 가운데에서 끝까지를 1 로 */
export function under(e: Edge, x: number, y: number): number {
  const d = Math.min(1, Math.hypot(x, y) / e.zoom),
    i = Math.max(1, RIM.findIndex(([a]) => a >= d)),
    [a, k] = RIM[i - 1],
    [b, l] = RIM[i];
  return 1 - e.k * (k + ((l - k) * (d - a)) / (b - a));
}
/** see 안에서만 보이는 빛(glows)과, 가려도 새어 나오는 빛(leaks: 비상등·친구 등불). night 0~1 */
export function drawDark(
  ctx: Ctx,
  m: DOMMatrix,
  see: P[],
  glows: readonly Glow[],
  leaks: readonly Glow[],
  night: number,
  open: Box | null,
  edge: Edge,
): void {
  const w = Math.ceil(ctx.canvas.width / SHADE),
    h = Math.ceil(ctx.canvas.height / SHADE),
    d = (shade = page(shade, w, h)),
    g = (lit = page(lit, w, h)),
    e = (mask = page(mask, w, h)),
    k = 1 / SHADE,
    img = hole();
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = "copy";
  d.globalAlpha = 1;
  d.fillStyle = `rgba(4,6,12,${night})`;
  d.fillRect(0, 0, w, h);
  d.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
  d.globalCompositeOperation = "destination-out";
  d.fillStyle = "#000";
  if (open) {
    d.globalAlpha = 0.38;
    d.fillRect(open.x, open.y, open.w, open.h);
  }
  const put = (c: Ctx, q: Glow) => {
    c.globalAlpha = Math.min(1, q.k);
    c.drawImage(img, q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
  };
  for (const q of leaks) put(d, q);
  // 보이는 모양(e)만큼만 빛(g)을 남겨 어둠에서 걷어 낸다
  const area = new Path2D();
  for (const p of see) area.lineTo(p.x, p.y);
  area.closePath();
  e.setTransform(1, 0, 0, 1, 0, 0);
  e.clearRect(0, 0, w, h);
  e.globalCompositeOperation = "lighter";
  e.fillStyle = `rgba(0,0,0,${1 / EDGE.length + 0.002})`;
  for (const [x, y] of EDGE) {
    e.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k + x, m.f * k + y);
    e.fill(area);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, w, h);
  g.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
  for (const q of glows) put(g, q);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "destination-in";
  g.drawImage(e.canvas, 0, 0);
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalAlpha = 1;
  d.drawImage(g.canvas, 0, 0);
  // 가장자리도 이 작은 판에 같이 칠한다: 화면 전체를 한 번 더 덮지 않는다
  d.globalCompositeOperation = "source-over";
  d.globalAlpha = edge.k;
  d.drawImage(edge.img, (w - w * edge.zoom) / 2, (h - h * edge.zoom) / 2, w * edge.zoom, h * edge.zoom);
  d.globalAlpha = 1;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(d.canvas, 0, 0, w * SHADE, h * SHADE);
  ctx.restore();
}
