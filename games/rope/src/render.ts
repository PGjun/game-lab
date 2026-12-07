import { drawBoss, drawBossHp } from "./boss-sprite";
import type { Fx } from "./fx";
import { drawEnemy, drawItem, drawPlayer, drawRope } from "./sprites";
import { H, W, type State, type Vec } from "./types";

/** 게임 화면(W×H)을 캔버스 가운데에 맞춘 배율·위치 */
export type View = { scale: number; ox: number; oy: number };

/** 위쪽 HUD 자리만큼 비워 둔다 */
const TOP = 64;
const PAD = 16;

export function fit(canvas: HTMLCanvasElement): View {
  const dpr = devicePixelRatio || 1;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  const scale = Math.max(0.1, Math.min((cw - PAD * 2) / W, (ch - TOP - PAD) / H));
  return { scale, ox: (cw - W * scale) / 2, oy: TOP + (ch - TOP - PAD - H * scale) / 2 };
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

let patterns: { outside: CanvasPattern; lawn: CanvasPattern } | null = null;

/** 울타리 안에 핀 꽃 (위치는 처음 한 번 정함) */
const FLOWER_COLORS = ["#ffffff", "#ffd1e3", "#fff1a6", "#d9c8ff"];
const flowers = Array.from({ length: 22 }, (_, i) => ({
  x: 30 + Math.random() * (W - 60),
  y: 30 + Math.random() * (H - 60),
  c: FLOWER_COLORS[i % FLOWER_COLORS.length],
  s: 0.8 + Math.random() * 0.5,
}));

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, s: number) {
  ctx.fillStyle = color;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 3.6 * s, y + Math.sin(a) * 3.6 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#f2b53a";
  ctx.beginPath();
  ctx.arc(x, y, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** 나무 울타리 */
function drawFence(ctx: CanvasRenderingContext2D) {
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.stroke();
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,230,190,0.6)";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.stroke();
  ctx.setLineDash([]);
  // 기둥
  const posts: Vec[] = [];
  for (let x = 120; x < W - 60; x += 140) posts.push({ x, y: 0 }, { x, y: H });
  for (let y = 120; y < H - 60; y += 130) posts.push({ x: 0, y }, { x: W, y });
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

export type Scene = { s: State; me: 0 | 1; t: number; fx: Fx; looks: [Vec, Vec] };

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  const dpr = devicePixelRatio || 1;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  patterns ??= { outside: outsidePattern(ctx), lawn: lawnPattern(ctx) };

  // 바깥 잔디
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = patterns.outside;
  ctx.fillRect(0, 0, cw / dpr, ch / dpr);

  const sh = fx.shakeOffset();
  const k = dpr * view.scale;
  ctx.setTransform(k, 0, 0, k, dpr * view.ox + sh.x * k, dpr * view.oy + sh.y * k);

  // 울타리 안
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.clip();
  ctx.fillStyle = patterns.lawn;
  ctx.fillRect(0, 0, W, H);
  for (const f of flowers) drawFlower(ctx, f.x, f.y, f.c, f.s);
  if (s.effects.slow > 0) {
    ctx.fillStyle = "rgba(170,215,255,0.25)";
    ctx.fillRect(0, 0, W, H);
  }

  for (const it of s.items) drawItem(ctx, it, t);
  const [a, b] = s.players;
  drawRope(ctx, a, b, s.effects.rope > 0, t);
  const slow = s.effects.slow > 0;
  for (const e of s.enemies) drawEnemy(ctx, e, t, slow);
  if (s.boss) drawBoss(ctx, s.boss, t, slow);
  s.players.forEach((p, i) =>
    drawPlayer(ctx, p, i as 0 | 1, t, {
      look: sc.looks[i],
      me: i === sc.me,
      hurt: fx.hurt[i],
      shield: s.effects.shield > 0,
    }),
  );
  fx.draw(ctx);
  ctx.restore();
  drawFence(ctx);
  if (s.boss && s.boss.mode !== "enter") drawBossHp(ctx, s.boss);

  // 맞았을 때 붉은 테두리
  if (fx.flash > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
    v.addColorStop(0, "rgba(232,93,106,0)");
    v.addColorStop(1, `rgba(232,93,106,${fx.flash * 1.4})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, cw, ch);
  }
}
