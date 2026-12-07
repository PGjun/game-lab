import { applyView, BLOB_R, drawBlob, fillOutside, type Fx } from "@party/art";
import type { Cam } from "./camera";
import type { Ring } from "./fishing";
import { bugLen, drawBug, drawGlow } from "./bugart";
import { BUGS } from "./bugs";
import { drawEmote } from "./emote";
import { drawHat, drawMeMark, drawShop, drawTree } from "./props";
import { drawRing } from "./ring";
import { drawBubble, drawHeld, drawLine, drawNet, drawShadow } from "./sprites";
import { drawGround } from "./terrain";
import { PART_TIME, type Bug, type Catch, type State, type Vec } from "./types";
import { SHOP, TREES } from "./world";

/** 하루 빛: 아침(살구) · 낮 · 저녁(주황) · 밤(남색). 각 부분 끝 25% 동안 다음 빛으로 (밤 → 아침도) */
const TINTS: [number, number, number, number][] = [
  [255, 190, 140, 0.1],
  [255, 255, 255, 0],
  [255, 140, 80, 0.2],
  [30, 40, 100, 0.4],
];
const NIGHT = [0, 0, 0.35, 1];

function light(time: number) {
  const p = time / PART_TIME;
  const i = Math.floor(p) % 4;
  const k = Math.max(0, (p - Math.floor(p) - 0.75) / 0.25);
  const j = (i + 1) % 4;
  const m = (n: number) => TINTS[i][n] + (TINTS[j][n] - TINTS[i][n]) * k;
  return { tint: `rgba(${m(0) | 0},${m(1) | 0},${m(2) | 0},${m(3)})`, night: NIGHT[i] + (NIGHT[j] - NIGHT[i]) * k };
}

export type Bubble = { who: number; text: string; color: string; t: number };
/** 머리 위로 든 물고기·곤충 (k: 날아오는 정도, t: 남은 시간) */
export type Held = Catch & { from: Vec; k: number; t: number };

/** 그릴 캐릭터 하나 (자리 번호, 보이는 위치, 보는 쪽, 모자, 찌, 든 것, 잠자리채, 감정) */
export type Char = {
  seat: number;
  pos: Vec;
  look: Vec;
  hat: number;
  bob: Vec | null;
  held: Held | null;
  /** 잠자리채: 휘두른 정도 (0~1), 휘두른 쪽 */
  swing: { k: number; dir: Vec } | null;
  emote: { e: number; age: number; left: number } | null;
};

export type Scene = {
  s: State;
  cam: Cam;
  chars: Char[];
  me: number;
  t: number;
  fx: Fx;
  /** 내 찌가 잠긴 정도, 머리 위 "!" */
  dip: number;
  alert: boolean;
  bubbles: Bubble[];
  /** 상점 앞이면 고양이 인사 */
  greet: string | null;
  ring: { ring: Ring; left: number; flash: { kind: string; t: number } | null } | null;
};

const seen = (c: Cam, p: Vec, m = 80) => p.x > c.x0 - m && p.x < c.x0 + c.w + m && p.y > c.y0 - m && p.y < c.y0 + c.h + m;

/** 곤충: 보이는 위치 (나비는 하늘하늘), 보는 쪽, 투명도 */
function bugLook(b: Bug, t: number) {
  const kind = BUGS[b.sp].kind;
  const wob = kind === "butterfly" || kind === "moth" ? Math.sin(t * 2.4 + b.id) * 5 : kind === "firefly" ? Math.sin(t * 1.3 + b.id) * 3 : 0;
  return {
    x: b.x + Math.cos(t * 1.7 + b.id) * (kind === "dragonfly" ? 0 : 3),
    y: b.y - 18 + wob,
    a: Math.atan2(b.ty - b.y, b.tx - b.x),
    alpha: Math.max(0, Math.min(1, b.age * 2, b.life * 1.5)),
    still: b.rest > 0,
  };
}

export function draw(ctx: CanvasRenderingContext2D, sc: Scene): void {
  const { s, t, fx, cam } = sc;
  fillOutside(ctx);
  applyView(ctx, cam, fx.shakeOffset());

  drawGround(ctx, cam, t);
  for (const f of s.fish) if (seen(cam, f)) drawShadow(ctx, f, t);
  // 곤충 그림자 (땅)
  ctx.fillStyle = "rgba(60,40,20,0.16)";
  for (const b of s.bugs) {
    if (!seen(cam, b)) continue;
    ctx.globalAlpha = bugLook(b, t).alpha;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 앞뒤 (y) 순서로: 나무 · 상점 · 캐릭터
  const items: { y: number; draw: () => void }[] = [];
  for (const tr of TREES) if (seen(cam, tr)) items.push({ y: tr.y + 28, draw: () => drawTree(ctx, tr, t) });
  items.push({ y: SHOP.y + SHOP.h, draw: () => drawShop(ctx, t) });
  for (const c of sc.chars) {
    if (!seen(cam, c.pos)) continue;
    const mine = c.seat === sc.me;
    items.push({
      y: c.pos.y + BLOB_R,
      draw: () => {
        drawBlob(ctx, c.pos, c.seat, t, { look: c.look, me: false });
        if (c.hat >= 0) drawHat(ctx, c.pos, c.hat, t);
        if (c.bob) drawLine(ctx, c.pos, c.bob, t, mine ? sc.dip : 0);
        if (c.swing) drawNet(ctx, c.pos, c.swing.dir, c.swing.k);
        if (mine && !c.held) drawMeMark(ctx, c.pos, c.hat >= 0, t);
      },
    });
  }
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

  // 곤충 (나무·사람 위로 난다)
  for (const b of s.bugs) {
    if (!seen(cam, b)) continue;
    const l = bugLook(b, t);
    ctx.globalAlpha = l.alpha;
    drawBug(ctx, b.sp, l.x, l.y, bugLen(b.sp, b.size), l.a, l.still ? 0.2 : t + b.id);
  }
  ctx.globalAlpha = 1;

  for (const c of sc.chars) if (c.held) drawHeld(ctx, c.held.from, c.pos, c.held, c.held.k, t);
  const meChar = sc.chars.find((c) => c.seat === sc.me);
  if (sc.alert && meChar) {
    const p = meChar.pos;
    ctx.font = `34px ${fx.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#ffffff";
    const y = p.y - 44 - Math.abs(Math.sin(t * 14)) * 4;
    ctx.strokeText("!", p.x, y);
    ctx.fillStyle = "#e85d6a";
    ctx.fillText("!", p.x, y);
  }
  fx.draw(ctx);

  // 하루 빛 + 밤에는 캐릭터·상점 둘레가 따뜻하게, 반딧불이가 반짝
  const { tint, night } = light(s.time);
  ctx.fillStyle = tint;
  ctx.fillRect(cam.x0, cam.y0, cam.w, cam.h);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (night > 0.02) {
    const glow = (p: Vec, r: number) => {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,200,120,${0.22 * night})`);
      g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    };
    sc.chars.forEach((c) => glow(c.pos, 90));
    glow({ x: SHOP.x + SHOP.w / 2, y: SHOP.y }, 150);
  }
  for (const b of s.bugs) {
    if (!seen(cam, b)) continue;
    const l = bugLook(b, t);
    drawGlow(ctx, b.sp, l.x, l.y, t, b.id, l.alpha * (0.35 + 0.65 * night));
  }
  ctx.restore();

  const at = (seat: number) => sc.chars.find((c) => c.seat === seat)?.pos;
  for (const b of sc.bubbles) {
    const p = at(b.who);
    if (p) drawBubble(ctx, p, b.text, b.color, fx.font, Math.min(1, b.t * 2));
  }
  for (const c of sc.chars) {
    if (c.emote) drawEmote(ctx, c.pos, c.emote.e, c.emote.age, c.emote.left, sc.bubbles.some((b) => b.who === c.seat) ? 34 : 0);
  }
  if (sc.greet) drawBubble(ctx, { x: SHOP.x + SHOP.w / 2, y: SHOP.y - 80 }, sc.greet, "#ffb27d", fx.font, 1);

  if (sc.ring) drawRing(ctx, sc.ring.ring, sc.ring.left, sc.ring.flash);
}
