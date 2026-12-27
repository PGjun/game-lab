import { drawBaked } from "@party/fish/bake";
import { drawGlowImage, glowImage } from "@party/fish/glow";
import { type Ctx, el, line, TAU } from "./brush";
import { drawDollMark } from "./dollart";
import { LIFT, worth } from "./goods";
import { topOf } from "./goodsart";
import { H, type P } from "./map";
import type { Player, Sim } from "./sim";

/** 그림 위에 얹는 표시들: 계단 화살표 · 물건 값 · 남은 숨 · 기울 쪽 · 인형이 된 친구가 있는 쪽 */
/** 갈 수 있는 쪽: 계단 끝에 서면 위·아래 화살표가 뜬다 */
export function drawArrows(ctx: Ctx, s: Sim, me: Player, t: number): void {
  if (me.taken <= 0 && !me.out && me.stair < 0 && me.down <= 0 && (me.ground || me.swim)) {
    const heavy = me.hold && me.hold.k.m > LIFT,
      up = !heavy && s.ship.stairs.some((l) => Math.abs(l.x2 - me.x) < 32 && Math.abs((l.d + 1) * H - me.y) < 26),
      down = !heavy && s.ship.stairs.some((l) => Math.abs(l.x - me.x) < 32 && Math.abs(l.d * H - me.y) < 26),
      at = me.x + 30,
      bob = Math.sin(t * 4) * 1.5;
    for (const [on, q] of [
      [up, -1],
      [down, 1],
    ] as const)
      if (on) {
        const y = me.y - 34 + q * (10 + bob);
        line(ctx, "rgba(8,10,18,0.75)", 7, at - 7, y - q * 3.5, at, y + q * 3.5, at + 7, y - q * 3.5);
        line(ctx, "#f0dcae", 3.4, at - 7, y - q * 3.5, at, y + q * 3.5, at + 7, y - q * 3.5);
      }
  }
}
/** 값 글자: 테두리까지 한 번 구워 두고 붙인다. 글꼴이 아직 안 왔으면 굽지 않는다 */
function drawValue(ctx: Ctx, v: number, dear: boolean, hurt: boolean): void {
  const font = `${dear ? 19 : 14}px Jua, sans-serif`,
    write = (c: Ctx) => {
      const word = v.toLocaleString();
      c.textAlign = "center";
      c.lineJoin = "round";
      c.font = font;
      c.strokeStyle = "rgba(8,10,18,0.85)";
      c.lineWidth = 4;
      c.strokeText(word, 0, 0);
      c.fillStyle = hurt ? "#ec9a86" : dear ? "#ffd766" : "#e6dcc4";
      c.fillText(word, 0, 0);
    };
  if (document.fonts.check(font, "0")) drawBaked(ctx, `wreck:tag:${v}:${dear}:${hurt}`, { x: -40, y: -20, w: 80, h: 27 }, write);
  else write(ctx);
}
/** 값: 가까이 가면 보인다. 비싼 것은 크게 반짝인다. 보석함인 척하는 게도 값을 속인다 */
export function drawTags(ctx: Ctx, s: Sim, me: Player, t: number, th: number): void {
  const amber = glowImage([
    [0, "rgba(255,168,84,1)"],
    [0.4, "rgba(255,140,70,0.35)"],
    [1, "rgba(255,130,60,0)"],
  ]);
  if (me.taken <= 0 && !me.out && me.nook < 0) {
    const tags = [
      ...s.items.filter((i) => !i.gone && !i.loaded && !i.held.length && i.thief < 0 && i.k.price),
      ...s.things.flatMap((h) => (h.fake && h.mode === "chest" ? [h.fake] : [])),
    ]
      .map((i) => ({ i, d: Math.abs(i.x - me.x) }))
      .filter((q) => q.d < 96 && q.i.y - me.y < 30 && me.y - q.i.y < 90)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);
    for (const { i, d } of tags) {
      const v = worth(i),
        dear = v >= 600,
        y = i.y - topOf(i.kind) - (dear ? 11 : 8) - (dear ? Math.abs(Math.sin(t * 3)) * 2 : 0);
      ctx.globalAlpha = Math.min(1, (96 - d) / 26) * (d === tags[0].d ? 1 : 0.7);
      ctx.save();
      ctx.translate(i.x, y);
      ctx.rotate(-th);
      if (dear) {
        ctx.globalCompositeOperation = "lighter";
        drawGlowImage(ctx, amber, 0, -5, 34, 0.4 * ctx.globalAlpha);
        ctx.globalCompositeOperation = "source-over";
      }
      drawValue(ctx, v, dear, i.hp < 0.99);
      if (dear) {
        const a = t * 1.6 + i.id,
          r = Math.max(0, Math.sin(a * 2)) * 4.5,
          sx = Math.cos(Math.floor(a / Math.PI) * 2.4) * 20;
        line(ctx, "#fff3c4", 1.5, sx - r, -11, sx + r, -11);
        line(ctx, "#fff3c4", 1.5, sx, -11 - r, sx, -11 + r);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
/** 둥근 눈금: k 는 남은 몫 (0~1) */
export function drawRing(ctx: Ctx, x: number, y: number, k: number, col: string): void {
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(8,14,24,0.7)";
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, 11, -TAU / 4, -TAU / 4 + TAU * Math.max(0, Math.min(1, k)));
  ctx.stroke();
}
/** 곧 어느 쪽으로 기우나: 위 가운데 작은 배가 그쪽으로 쏠리고, 남은 때만큼 둘레가 줄어든다 */
export function drawOmen(ctx: Ctx, x: number, y: number, dpr: number, s: Sim, t: number, omen: number): void {
  const side = Math.sign(s.sea.push),
    hot = s.sea.next < 1.2,
    col = hot ? "#ec7d68" : "#e2bf78";
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dpr, dpr);
  el(ctx, 0, 0, 27, 27, "rgba(8,10,18,0.78)");
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.arc(0, 0, 27, -TAU / 4, -TAU / 4 + TAU * Math.max(0, 1 - omen));
  ctx.stroke();
  ctx.save();
  ctx.rotate(side * (0.12 + omen * 0.42) + Math.sin(t * 24) * 0.05 * omen);
  ctx.fillStyle = "#e9dfc6";
  ctx.beginPath();
  ctx.moveTo(-17, 1);
  ctx.lineTo(17, 1);
  ctx.quadraticCurveTo(14, 11, 8, 11);
  ctx.lineTo(-9, 11);
  ctx.quadraticCurveTo(-15, 9, -17, 1);
  ctx.fill();
  ctx.fillRect(-9, -6, 17, 5);
  ctx.fillRect(-4, -14, 5, 7);
  ctx.restore();
  const push = 38 + (0.5 + 0.5 * Math.sin(t * (hot ? 16 : 8))) * 6;
  line(ctx, col, 5, side * push, -9, side * (push + 9), 0, side * push, 9);
  ctx.restore();
}
/** 인형이 된 친구가 어디 있나: 화면 밖이면 가장자리에서 그쪽을 가리킨다. q 는 화면 자리, bare 는 아무도 안 안았나 */
export function drawDollSign(ctx: Ctx, q: P, W: number, HH: number, dpr: number, t: number, bare: boolean): void {
  const e = 44 * dpr,
    x = Math.max(e, Math.min(W - e, q.x)),
    y = Math.max(74 * dpr, Math.min(HH - e, q.y));
  if (Math.hypot(q.x - x, q.y - y) > 4) drawDollMark(ctx, x, y, dpr * (1 + Math.sin(t * 4) * 0.05), Math.atan2(q.y - y, q.x - x));
  else if (bare) drawDollMark(ctx, q.x, q.y - (46 + Math.sin(t * 4) * 3) * dpr, dpr * 0.62, null);
}
