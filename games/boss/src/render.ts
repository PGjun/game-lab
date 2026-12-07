import {
  applyView, drawBlob, drawFence, drawFlowers, drawHurtFlash, fillLawn, fillOutside, fitView, makeFlowers,
  type Fx, type View,
} from "@party/art";
import {
  drawApple, drawBoss, drawChargeWarn, drawSlamWarn, drawSpike, drawSpin, drawSword, drawSwing,
} from "./sprites";
import { H, SPIN_REACH, SWING_REACH, W, heroOf, raging, type Spike, type State, type Vec } from "./types";

export const fit = (canvas: HTMLCanvasElement): View => fitView(canvas, W, H);

const flowers = makeFlowers(0, 0, W, H);

/** 화면에만 보이는 베기 궤적 */
export type SwingMark = { x: number; y: number; dx: number; dy: number; life: number; spin?: boolean };

export type Scene = {
  s: State;
  /** 그릴 가시 (용사 화면은 이미 맞은 가시를 뺀다) */
  spikes: Spike[];
  me: 0 | 1;
  t: number;
  fx: Fx;
  look: Vec;
  /** 용사가 칼을 든 방향 */
  face: Vec;
  /** 용사 깜빡임 (맞은 뒤) */
  blink: number;
  /** 용사 방패 */
  shield: boolean;
  /** 보스가 막 맞았나 (하얗게) */
  bossFlash: boolean;
  swings: SwingMark[];
};

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  const h = heroOf(s.round);
  const b = (1 - h) as 0 | 1;
  const hero = s.players[h];
  const boss = s.players[b];
  fillOutside(ctx);
  applyView(ctx, view, fx.shakeOffset());

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.clip();
  fillLawn(ctx, 0, 0, W, H);
  drawFlowers(ctx, flowers);
  for (const a of s.apples) drawApple(ctx, a, t);
  if (s.slam) drawSlamWarn(ctx, s.slam.x, s.slam.y, s.slam.t);
  if (s.charge) drawChargeWarn(ctx, boss, { x: s.charge.dx, y: s.charge.dy }, s.charge.t);

  // 위에 있는 쪽을 먼저 (겹칠 때 자연스럽게)
  const drawHero = () => {
    drawBlob(ctx, hero, h, t, {
      look: sc.look, me: h === sc.me, blink: sc.blink, ring: sc.shield ? "#4a9be0" : undefined,
    });
    drawSword(ctx, hero, sc.face);
  };
  const drawBossNow = () => drawBoss(ctx, boss, b, t, { flash: sc.bossFlash, rage: raging(s), me: b === sc.me });
  if (hero.y < boss.y) {
    drawHero();
    drawBossNow();
  } else {
    drawBossNow();
    drawHero();
  }
  for (const w of sc.swings) {
    if (w.spin) drawSpin(ctx, w, w.life, SPIN_REACH);
    else drawSwing(ctx, w, { x: w.dx, y: w.dy }, w.life, SWING_REACH);
  }
  for (const k of sc.spikes) drawSpike(ctx, k);
  fx.draw(ctx);
  ctx.restore();
  drawFence(ctx, 0, 0, W, H);

  drawHurtFlash(ctx, fx.flash);
}
