/** 포근한 잔디밭 배경: 바깥 잔디, 울타리 안 잔디, 꽃, 나무 울타리 */
import { canvasDpr, type Vec } from "./view";

const cache = new WeakMap<CanvasRenderingContext2D, { outside: CanvasPattern; lawn: CanvasPattern }>();

function patterns(ctx: CanvasRenderingContext2D) {
  let p = cache.get(ctx);
  if (!p) {
    p = { outside: outsidePattern(ctx), lawn: lawnPattern(ctx) };
    cache.set(ctx, p);
  }
  return p;
}

/** 바깥 잔디 (대각선 줄무늬, 페이지 배경과 같은 색) */
function outsidePattern(ctx: CanvasRenderingContext2D): CanvasPattern {
  const c = document.createElement("canvas");
  c.width = c.height = 56;
  const g = c.getContext("2d")!;
  g.fillStyle = "#a7d97e";
  g.fillRect(0, 0, 56, 56);
  g.strokeStyle = "#b4e08c";
  g.lineWidth = 28;
  g.beginPath();
  for (let k = -56; k <= 112; k += 56) {
    g.moveTo(k - 28, 84);
    g.lineTo(k + 56, -28);
  }
  g.stroke();
  return ctx.createPattern(c, "repeat")!;
}

/** 울타리 안 잔디 (바둑판 + 풀 몇 가닥) */
function lawnPattern(ctx: CanvasRenderingContext2D): CanvasPattern {
  const c = document.createElement("canvas");
  c.width = c.height = 100;
  const g = c.getContext("2d")!;
  g.fillStyle = "#bde694";
  g.fillRect(0, 0, 100, 100);
  g.fillStyle = "#b3e089";
  g.fillRect(0, 0, 50, 50);
  g.fillRect(50, 50, 50, 50);
  g.strokeStyle = "#99cf6e";
  g.lineWidth = 2;
  g.lineCap = "round";
  for (const [x, y] of [[14, 32], [66, 18], [36, 80], [84, 70]]) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 3, y - 7);
    g.moveTo(x, y);
    g.lineTo(x + 3, y - 8);
    g.stroke();
  }
  return ctx.createPattern(c, "repeat")!;
}

/** 캔버스 전체를 바깥 잔디로 채운다 (화면 좌표) */
export function fillOutside(ctx: CanvasRenderingContext2D): void {
  const dpr = canvasDpr(ctx.canvas);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = patterns(ctx).outside;
  ctx.fillRect(0, 0, ctx.canvas.width / dpr, ctx.canvas.height / dpr);
}

/** 지금 변환에서 (x,y,w,h) 를 울타리 안 잔디로 채운다 */
export function fillLawn(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = patterns(ctx).lawn;
  ctx.fillRect(x, y, w, h);
}

export type Flower = Vec & { c: string; s: number };
const FLOWER_COLORS = ["#ffffff", "#ffd1e3", "#fff1a6", "#d9c8ff"];

/** 영역 안에 꽃 n 송이 자리를 정한다 */
export function makeFlowers(x: number, y: number, w: number, h: number, n = 22): Flower[] {
  return Array.from({ length: n }, (_, i) => ({
    x: x + 30 + Math.random() * (w - 60),
    y: y + 30 + Math.random() * (h - 60),
    c: FLOWER_COLORS[i % FLOWER_COLORS.length],
    s: 0.8 + Math.random() * 0.5,
  }));
}

export function drawFlowers(ctx: CanvasRenderingContext2D, flowers: Flower[]): void {
  for (const f of flowers) {
    ctx.fillStyle = f.c;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 3.6 * f.s, f.y + Math.sin(a) * 3.6 * f.s, 2.8 * f.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f2b53a";
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.2 * f.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 나무 울타리 (둥근 네모 테두리 + 기둥) */
export function drawFence(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 26): void {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,230,190,0.6)";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.stroke();
  ctx.restore();
  const posts: Vec[] = [];
  for (let px = x + 120; px < x + w - 60; px += 140) posts.push({ x: px, y }, { x: px, y: y + h });
  for (let py = y + 120; py < y + h - 60; py += 130) posts.push({ x, y: py }, { x: x + w, y: py });
  for (const p of posts) {
    ctx.fillStyle = "#8f5f35";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9a66b";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 맞았을 때 화면 가장자리가 붉게 (화면 좌표) */
export function drawHurtFlash(ctx: CanvasRenderingContext2D, amount: number): void {
  if (amount <= 0) return;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
  v.addColorStop(0, "rgba(232,93,106,0)");
  v.addColorStop(1, `rgba(232,93,106,${Math.min(0.6, amount * 1.4)})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, cw, ch);
}
