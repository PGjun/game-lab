import { fill, line, oval, round } from "./shiputil";

/** 어항(tankscene.ts)·채집통(vivscene.ts) 그림이 같이 쓰는 조각: 가지 · 잎 · 돌 · 나무 받침 */
export type Ctx = CanvasRenderingContext2D;
/** 굽은 길 (3차 곡선: 처음 · 당기는 점 둘 · 끝) */
export type Curve = [x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number];

export const BARK = "#8f684d";
export const BARK_LIGHT = "#ad8260";
export const MOSS = "#88b956";
export const TRIM = "#e3b783";
export const WOOD = "#bc8960";
export const LEG = "#a57556";

/** 길의 u(0~1) 자리와 기울기 */
export const along = (c: Curve, u: number) => {
  const v = 1 - u;
  const mix = (a: number, b: number, d: number, e: number) => v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * d + u * u * u * e;
  const slope = (a: number, b: number, d: number, e: number) => v * v * (b - a) + 2 * v * u * (d - b) + u * u * (e - d);
  return { x: mix(c[0], c[2], c[4], c[6]), y: mix(c[1], c[3], c[5], c[7]), a: Math.atan2(slope(c[1], c[3], c[5], c[7]), slope(c[0], c[2], c[4], c[6])) };
};

/** 밑동에서 끝으로 가늘어지는 가지 */
export function branch(ctx: Ctx, c: Curve, thick: number, thin: number) {
  const steps = 14;
  const side = (s: number) => Array.from({ length: steps + 1 }, (_, i) => {
    const p = along(c, i / steps);
    const r = (thick + (thin - thick) * (i / steps)) / 2 * s;
    return `${(p.x - Math.sin(p.a) * r).toFixed(1)} ${(p.y + Math.cos(p.a) * r).toFixed(1)}`;
  });
  fill(ctx, `M${side(1).join(" L")} L${side(-1).reverse().join(" L")}Z`, BARK);
  oval(ctx, c[6], c[7], thin / 2, thin / 2, BARK);
  const up = Array.from({ length: 9 }, (_, i) => along(c, 0.08 + i * 0.1));
  line(ctx, `M${up.map((p) => `${p.x.toFixed(1)} ${(p.y - thin * 0.3).toFixed(1)}`).join(" L")}`, BARK_LIGHT, Math.max(1, thin * 0.35));
}

export function leaf(ctx: Ctx, x: number, y: number, len: number, a: number, color: string, vein = "") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(len / 10, len / 10);
  fill(ctx, "M0 0 Q4 -4.4 10 0 Q4 4.4 0 0Z", color);
  if (vein) line(ctx, "M1.5 0 H7.5", vein, 0.7);
  ctx.restore();
}

export function stone(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  oval(ctx, x, y, rx, ry, "#8c9c99");
  oval(ctx, x - rx * 0.2, y - ry * 0.4, rx * 0.55, ry * 0.35, "#b1b5a5");
}

/** 유리 아래 나무 받침: 양쪽 발과 낮은 상판 (h: 유리 아래 끝, leg: 발 길이) */
export function stand(ctx: Ctx, w: number, h: number, leg: number) {
  for (const left of [9, w - 21]) round(ctx, left, h + 3, 12, leg, 3, LEG);
  round(ctx, 2, h - 2, w - 4, 9, 4, WOOD);
  round(ctx, 0, h - 2, w, 6, 3, TRIM);
}
