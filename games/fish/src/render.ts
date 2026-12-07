import { applyView, drawBlob, drawFence, fillOutside, fitView, type Fx, type View } from "@party/art";
import type { Ring } from "./fishing";
import { drawRing } from "./ring";
import { drawBubble, drawIsland, drawLine, drawShadow } from "./sprites";
import { H, PART_TIME, W, type State, type Vec } from "./types";

export const fit = (canvas: HTMLCanvasElement): View => fitView(canvas, W, H);

/** 하루 빛: 아침(살구) · 낮 · 저녁(주황) · 밤(남색) — 사이는 부드럽게 */
const TINTS: [number, number, number, number][] = [
  [255, 190, 140, 0.1],
  [255, 255, 255, 0],
  [255, 140, 80, 0.2],
  [30, 40, 100, 0.38],
];
function tint(time: number): string {
  const p = Math.min(3.999, time / PART_TIME);
  const i = Math.floor(p);
  const k = Math.max(0, (p - i - 0.8) / 0.2); // 끝 20% 동안 다음 빛으로
  const a = TINTS[i];
  const b = TINTS[Math.min(3, i + 1)];
  const m = (j: number) => a[j] + (b[j] - a[j]) * k;
  return `rgba(${m(0) | 0},${m(1) | 0},${m(2) | 0},${m(3)})`;
}

export type Bubble = { who: 0 | 1; text: string; color: string; t: number };

export type Scene = {
  s: State;
  /** 보이는 위치 (나는 내 화면 위치, 상대는 부드럽게) */
  pos: [Vec, Vec];
  bobs: [Vec | null, Vec | null];
  me: 0 | 1;
  looks: [Vec, Vec];
  t: number;
  fx: Fx;
  /** 내 찌가 잠긴 정도, 머리 위 "!" */
  dip: number;
  alert: boolean;
  bubbles: Bubble[];
  ring: { ring: Ring; left: number; flash: { kind: string; t: number } | null } | null;
};

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  fillOutside(ctx);
  applyView(ctx, view, fx.shakeOffset());

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.clip();
  drawIsland(ctx, t);
  for (const f of s.fish) drawShadow(ctx, f, t);

  const order = sc.pos[0].y < sc.pos[1].y ? [0, 1] : [1, 0];
  for (const i of order as (0 | 1)[]) {
    drawBlob(ctx, sc.pos[i], i, t, { look: sc.looks[i], me: i === sc.me });
    const bob = sc.bobs[i];
    if (bob) drawLine(ctx, sc.pos[i], bob, t, i === sc.me ? sc.dip : 0);
  }
  if (sc.alert) {
    const p = sc.pos[sc.me];
    ctx.font = `30px ${fx.font}`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeText("!", p.x, p.y - 44);
    ctx.fillStyle = "#e85d6a";
    ctx.fillText("!", p.x, p.y - 44);
  }
  fx.draw(ctx);

  ctx.fillStyle = tint(s.time);
  ctx.fillRect(0, 0, W, H);
  for (const b of sc.bubbles) drawBubble(ctx, sc.pos[b.who], b.text, b.color, fx.font, Math.min(1, b.t * 2));
  ctx.restore();
  drawFence(ctx, 0, 0, W, H);

  if (sc.ring) drawRing(ctx, sc.ring.ring, sc.ring.left, sc.ring.flash);
}
