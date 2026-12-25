import { drawBaked } from "./bake";
import { oval, SHADE, SNOW, type C } from "./isle/brush";
import { snowman } from "./isle/festive";
import { TOP } from "./snowballs";
import type { Vec } from "./types";

/** 눈덩이 그림 (규칙은 snowballs.ts). 공은 크기마다 한 장 구워 두고, 구를 때 도는 자국만 매 프레임 옮긴다 */

/** 공 겉의 자국 자리 (반지름 1 인 공 위) */
export type Dents = [number, number, number][];
export const freshDents = (): Dents => [[0.2, 0.1, 0.97], [-0.7, 0.45, 0.55], [0.62, -0.6, 0.5], [-0.3, -0.85, -0.42], [0.75, 0.6, -0.25], [-0.8, 0.1, -0.58], [0.1, 0.72, -0.68]];
/** (dx, dy) 만큼 구른 만큼 자국을 돌린다 */
export function turnDents(d: Dents, dx: number, dy: number, r: number): void {
  const l = Math.hypot(dx, dy);
  if (l < 0.01) return;
  const ux = dx / l, uy = dy / l, c = Math.cos(l / r), s = Math.sin(l / r);
  for (const q of d) {
    const a = q[0] * ux + q[1] * uy, b = -q[0] * uy + q[1] * ux;
    const a2 = a * c + q[2] * s;
    q[2] = q[2] * c - a * s;
    q[0] = a2 * ux - b * uy;
    q[1] = a2 * uy + b * ux;
  }
}

/** 공만 (가운데가 x, y) */
function ball(ctx: C, x: number, y: number, r: number, dents?: Dents): void {
  const k = Math.max(3, Math.round(r));
  ctx.save();
  ctx.translate(x, y);
  drawBaked(ctx, `snowball${k}`, { x: -k - 1, y: -k - 1, w: k * 2 + 2, h: k * 2 + 2 }, (c) => {
    oval(c, 0, 0, k, k, SNOW.side);
    c.save();
    c.beginPath();
    c.arc(0, 0, k, 0, 7);
    c.clip();
    oval(c, -k * 0.12, -k * 0.16, k, k, SNOW.soft);
    oval(c, -k * 0.24, -k * 0.32, k * 0.84, k * 0.8, SNOW.hi);
    c.restore();
  });
  if (dents) for (const [a, b, z] of dents) if (z > 0.15) oval(ctx, a * k * 0.86, b * k * 0.86, k * 0.15 * (0.4 + z * 0.6), k * 0.1 * (0.4 + z * 0.6), SNOW.dent);
  ctx.restore();
}

/** 바닥 눈덩이 (x, y 바닥에 닿은 곳) */
export function drawSnowball(ctx: C, p: Vec, r: number, dents: Dents): void {
  oval(ctx, p.x + 2, p.y, r * 1.08, r * 0.36, SHADE.snow);
  ball(ctx, p.x, p.y - r * 0.86, r, dents);
}
/** 손에 든 · 날아가는 눈 */
export const drawFlake = (ctx: C, x: number, y: number) => ball(ctx, x, y, 7);

/** 만든 눈사람 (광장 눈사람과 같은 그림, 굴린 크기만큼). age: 만들어진 지 지난 초 (통 튀어나온다) */
export function drawSnowman(ctx: C, p: Vec, r: number, age: number): void {
  const s = r / TOP, pop = age < 0.5 ? 1 - Math.exp(-age * 9) * Math.cos(age * 20) * 0.3 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s * (2 - pop), s * pop);
  drawBaked(ctx, "made-snowman", { x: -44, y: -108, w: 88, h: 122 }, (c) => snowman(c, 0, 0));
  ctx.restore();
}
