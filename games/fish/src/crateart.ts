import { drawBaked } from "./bake";
import { CRATE_STAY } from "./crates";
import type { SeaCrate } from "./cratectl";

/**
 * 먼바다 나무 상자 그림 (표류물 시안에서 옮김). 상자는 닫힘 · 열림 두 장을 한 번 구워 붙이고,
 * 매 프레임은 흔들림 · 물결 고리 · 가라앉기까지 남은 고리만 그린다.
 */

const TAU = Math.PI * 2;
const CREAM = "#fff5d8";
/** 바다에 떠 있는 상자 길이 (px) */
const LEN = 30;

/** 상자 (가운데 0,0, 100칸). open: 뚜껑이 들린 정도 0~1 */
function paintCrate(ctx: CanvasRenderingContext2D, open: number) {
  const shape = (d: string, c: string) => {
    ctx.fillStyle = c;
    ctx.fill(new Path2D(d));
  };
  const stroke = (d: string, c: string, w: number) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D(d));
  };
  const oval = (x: number, y: number, rx: number, ry: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  shape("M-44 -34 L44 -34 L41 30 L-41 30Z", "#7a4e2c");
  shape("M-37 -22 L37 -22 L36 25 L-36 25Z", "#c48a4f");
  ctx.save();
  ctx.translate(0, -open * 10);
  ctx.rotate(-open * 0.25);
  shape("M-44 -34 L44 -34 L41 -23 L-41 -23Z", "#a26b3c");
  ctx.restore();
  stroke("M-36 -5 L36 -5 M-36 11 L36 11", "#8a5a33", 3);
  stroke("M-31 21 L31 -17", "#a26b3c", 7);
  stroke("M-30 -18 L-6 -18", "#e8b87c", 3);
  for (const [u, v] of [[-38, -28], [38, -28], [-36, 24], [36, 24]]) {
    oval(u, v, 6, 5, "#5b5f66");
    oval(u, v, 1.8, 1.8, CREAM);
  }
  stroke("M30 25 Q36 33 29 41", "#4f8b4c", 4);
}

/** 바다 위 상자 하나: 물그림자 · 흔들리는 상자 · 물에 잠긴 아랫부분 · (닫혀 가라앉는 중이면) 남은 시간 고리 */
export function drawSeaCrate(ctx: CanvasRenderingContext2D, c: SeaCrate, t: number): void {
  // 나타날 때 · 가라앉을 때 흐려진다
  const fade = Math.max(0, Math.min(1, c.age, c.sink ?? c.left));
  if (fade <= 0) return;
  const ph = t * 1.8 + c.x * 0.01;
  const bob = Math.sin(ph) * 1;
  ctx.globalAlpha = fade;
  ctx.fillStyle = "rgba(20,60,90,0.22)";
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + LEN * 0.2, LEN * 0.5, LEN * 0.15, 0, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.rotate(Math.sin(ph * 0.7) * 0.04);
  const s = LEN / 100;
  drawBaked(ctx, `crate:${c.open ? 1 : 0}`, { x: -50 * s, y: -50 * s, w: 100 * s, h: 100 * s }, (g) => {
    g.scale(s, s);
    paintCrate(g, c.open ? 1 : 0);
  });
  ctx.restore();
  ctx.fillStyle = "rgba(70,150,190,0.38)";
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + LEN * 0.22 + bob * 0.3, LEN * 0.52, LEN * 0.16, 0, 0, TAU);
  ctx.fill();
  if (c.sink !== null && c.sink <= CRATE_STAY) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y - LEN * 0.85, 5, -Math.PI / 2, -Math.PI / 2 + TAU * (c.sink / CRATE_STAY));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
