import {
  applyView, drawBlob, drawFence, drawFlowers, drawHurtFlash, fillLawn, fillOutside, fitView, makeFlowers,
  type Fx, type View,
} from "@party/art";
import { drawBoss, drawBossHp } from "./boss-sprite";
import type { Hurt } from "./fx";
import { drawEnemy, drawItem, drawRope } from "./sprites";
import { H, W, type State, type Vec } from "./types";

export const fit = (canvas: HTMLCanvasElement): View => fitView(canvas, W, H);

/** 울타리 안에 핀 꽃 (위치는 처음 한 번 정함) */
const flowers = makeFlowers(0, 0, W, H);

export type Scene = { s: State; me: 0 | 1; t: number; fx: Fx; hurt: Hurt; looks: [Vec, Vec] };

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  fillOutside(ctx);
  applyView(ctx, view, fx.shakeOffset());

  // 울타리 안
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.clip();
  fillLawn(ctx, 0, 0, W, H);
  drawFlowers(ctx, flowers);
  const slow = s.effects.slow > 0;
  if (slow) {
    ctx.fillStyle = "rgba(170,215,255,0.25)";
    ctx.fillRect(0, 0, W, H);
  }

  for (const it of s.items) drawItem(ctx, it, t);
  const [a, b] = s.players;
  drawRope(ctx, a, b, s.effects.rope > 0, t);
  for (const e of s.enemies) drawEnemy(ctx, e, t, slow);
  if (s.boss) drawBoss(ctx, s.boss, t, slow);
  s.players.forEach((p, i) =>
    drawBlob(ctx, p, i as 0 | 1, t, {
      look: sc.looks[i],
      me: i === sc.me,
      blink: sc.hurt[i],
      ring: s.effects.shield > 0 ? "#46be8c" : undefined,
    }),
  );
  fx.draw(ctx);
  ctx.restore();
  drawFence(ctx, 0, 0, W, H);
  if (s.boss && s.boss.mode !== "enter") drawBossHp(ctx, s.boss);

  drawHurtFlash(ctx, fx.flash);
}
