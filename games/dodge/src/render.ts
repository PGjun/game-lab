import {
  applyView, drawBlob, drawFence, drawFlowers, drawHurtFlash, fillLawn, fillOutside, fitView, makeFlowers,
  type Fx, type View,
} from "@party/art";
import { drawAim, drawAmmo, drawBall, drawPath, drawStar } from "./sprites";
import { AMMO, ARENA, H, STAR_R, W, dodgerOf, type Ball, type State, type Vec } from "./types";

export const fit = (canvas: HTMLCanvasElement): View => fitView(canvas, W, H);

const flowers = makeFlowers(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 16);

export type Scene = {
  s: State;
  /** 그릴 공 (손님은 이미 맞은 공을 뺀다) */
  balls: Ball[];
  me: 0 | 1;
  t: number;
  fx: Fx;
  looks: [Vec, Vec];
  /** 피하는 쪽 깜빡임 (맞은 뒤) */
  blink: number;
  /** 내 조준 방향 (던지는 쪽일 때) */
  aim: Vec | null;
};

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  const d = dodgerOf(s.round);
  fillOutside(ctx);
  applyView(ctx, view, fx.shakeOffset());

  drawPath(ctx);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 22);
  ctx.clip();
  fillLawn(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  drawFlowers(ctx, flowers);
  for (const st of s.stars) drawStar(ctx, st, STAR_R, t);
  ctx.restore();
  drawFence(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 22);

  const a = 1 - d;
  if (sc.aim && sc.me === a && s.phase === "play") drawAim(ctx, s.players[a], sc.aim);

  s.players.forEach((p, i) =>
    drawBlob(ctx, p, i as 0 | 1, t, { look: sc.looks[i], me: i === sc.me, blink: i === d ? sc.blink : 0 }),
  );
  if (s.phase === "play") drawAmmo(ctx, s.players[a], s.ammo, AMMO);
  for (const b of sc.balls) drawBall(ctx, b, t);
  fx.draw(ctx);

  drawHurtFlash(ctx, fx.flash);
}
