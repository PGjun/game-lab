import { drawBoss, drawBossHp } from "./boss-sprite";
import type { Fx } from "./fx";
import { drawEnemy, drawItem, drawPlayer, drawRope } from "./sprites";
import { H, W, type State, type Vec } from "./types";

/** 게임 화면(W×H)을 캔버스 가운데에 맞춘 배율·위치 */
export type View = { scale: number; ox: number; oy: number };

/** 위쪽 HUD 자리만큼 비워 둔다 */
const TOP = 64;
const PAD = 12;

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

const stars = Array.from({ length: 110 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 0.4 + Math.random() * 1.3,
  p: Math.random() * 6,
}));

export type Scene = { s: State; me: 0 | 1; t: number; fx: Fx; looks: [Vec, Vec] };

export function draw(ctx: CanvasRenderingContext2D, view: View, sc: Scene): void {
  const { s, t, fx } = sc;
  const dpr = devicePixelRatio || 1;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;

  // 배경 하늘 + 별
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createRadialGradient(cw / 2, ch * 0.3, 0, cw / 2, ch * 0.3, Math.max(cw, ch));
  bg.addColorStop(0, "#2a2168");
  bg.addColorStop(1, "#0c0a24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);
  ctx.fillStyle = "#ffffff";
  for (const st of stars) {
    ctx.globalAlpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + st.p));
    ctx.beginPath();
    ctx.arc(st.x * cw, st.y * ch, st.r * dpr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const sh = fx.shakeOffset();
  const k = dpr * view.scale;
  ctx.setTransform(k, 0, 0, k, dpr * view.ox + sh.x * k, dpr * view.oy + sh.y * k);

  // 경기장
  ctx.fillStyle = "rgba(8,6,28,0.55)";
  ctx.strokeStyle = s.effects.slow > 0 ? "rgba(111,207,255,0.5)" : "rgba(255,255,255,0.12)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 24);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();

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
  if (s.boss && s.boss.mode !== "enter") drawBossHp(ctx, s.boss);

  // 맞았을 때 붉은 테두리
  if (fx.flash > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
    v.addColorStop(0, "rgba(255,60,100,0)");
    v.addColorStop(1, `rgba(255,60,100,${fx.flash * 1.4})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, cw, ch);
  }
}
