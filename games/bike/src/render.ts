import {
  applyView, drawFence, drawFlowers, drawHurtFlash, fillLawn, fillOutside, fitView, makeFlowers,
  type Fx, type View,
} from "@party/art";
import { drawBike, drawObj } from "./sprites";
import { BIKE_Y, H, ROAD_L, ROAD_R, W, steererOf, type ObjKind, type State } from "./types";

export const fit = (canvas: HTMLCanvasElement): View => fitView(canvas, W, H, 100);

/** 길 옆 풀밭 꽃 (세로로 반복) */
const flowers = [...makeFlowers(-30, 0, ROAD_L + 60, H, 8), ...makeFlowers(ROAD_R - 30, 0, W - ROAD_R + 60, H, 8)];
/** 납작한 것부터 그린다 */
const LAYER: Record<ObjKind, number> = { puddle: 0, boost: 0, log: 1, rock: 2, apple: 3 };

export type Scene = { s: State; x: number; me: 0 | 1; t: number; fx: Fx; blink: number };

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  fillOutside(ctx);
  applyView(ctx, view, fx.shakeOffset());

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.clip();

  // 풀밭 (달린 만큼 아래로 흐름)
  const off = s.dist % 100;
  ctx.save();
  ctx.translate(0, off);
  fillLawn(ctx, 0, -100, W, H + 100);
  ctx.restore();
  const fo = s.dist % H;
  for (const dy of [fo, fo - H]) {
    ctx.save();
    ctx.translate(0, dy);
    drawFlowers(ctx, flowers);
    ctx.restore();
  }

  // 흙길 + 바퀴 자국
  ctx.fillStyle = "#d9b77a";
  ctx.fillRect(ROAD_L - 4, 0, ROAD_R - ROAD_L + 8, H);
  ctx.fillStyle = "#f0d9a6";
  ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);
  ctx.strokeStyle = "rgba(200,165,110,0.5)";
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 30]);
  ctx.lineDashOffset = -s.dist;
  for (const lx of [W / 2 - 60, W / 2 + 60]) {
    ctx.beginPath();
    ctx.moveTo(lx, -10);
    ctx.lineTo(lx, H + 10);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const objs = [...s.objs].sort((a, b) => LAYER[a.kind] - LAYER[b.kind]);
  for (const o of objs) drawObj(ctx, o, t);

  drawBike(ctx, { x: sc.x, y: BIKE_Y }, t, {
    front: steererOf(s.game), me: sc.me, air: s.air, dist: s.dist, blink: sc.blink,
  });
  fx.draw(ctx);
  ctx.restore();
  drawFence(ctx, 0, 0, W, H);

  drawHurtFlash(ctx, fx.flash);
}
