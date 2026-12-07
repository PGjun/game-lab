import { applyView, BLOB_R, drawBlob, fillOutside, type Fx } from "@party/art";
import type { Cam } from "./camera";
import type { Ring } from "./fishing";
import { drawHat, drawMeMark, drawShop, drawTree } from "./props";
import { drawRing } from "./ring";
import { drawAim, drawBubble, drawHeld, drawLine, drawShadow } from "./sprites";
import { drawGround } from "./terrain";
import { PART_TIME, type State, type Vec } from "./types";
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

export type Bubble = { who: 0 | 1; text: string; color: string; t: number };
/** 머리 위로 든 물고기 (k: 날아오는 정도, t: 남은 시간) */
export type Held = { sp: number; size: number; from: Vec; k: number; t: number };

export type Scene = {
  s: State;
  cam: Cam;
  /** 보이는 위치 (나는 내 화면 위치, 상대는 부드럽게) */
  pos: [Vec, Vec];
  bobs: [Vec | null, Vec | null];
  hats: [number, number];
  me: 0 | 1;
  /** 상대가 방에 없음 (혼자 낚시) */
  alone: boolean;
  looks: [Vec, Vec];
  t: number;
  fx: Fx;
  /** 내 찌가 잠긴 정도, 머리 위 "!", 던질 자리 */
  dip: number;
  alert: boolean;
  aim: Vec | null;
  held: [Held | null, Held | null];
  bubbles: Bubble[];
  /** 상점 앞이면 고양이 인사 */
  greet: string | null;
  ring: { ring: Ring; left: number; flash: { kind: string; t: number } | null } | null;
};

const seen = (c: Cam, p: Vec, m = 80) => p.x > c.x0 - m && p.x < c.x0 + c.w + m && p.y > c.y0 - m && p.y < c.y0 + c.h + m;

export function draw(ctx: CanvasRenderingContext2D, sc: Scene): void {
  const { s, t, fx, cam } = sc;
  fillOutside(ctx);
  applyView(ctx, cam, fx.shakeOffset());

  drawGround(ctx, cam, t);
  for (const f of s.fish) if (seen(cam, f)) drawShadow(ctx, f, t);
  if (sc.aim) drawAim(ctx, sc.aim, t);

  // 앞뒤 (y) 순서로: 나무 · 상점 · 캐릭터
  const items: { y: number; draw: () => void }[] = [];
  for (const tr of TREES) if (seen(cam, tr)) items.push({ y: tr.y + 28, draw: () => drawTree(ctx, tr, t) });
  items.push({ y: SHOP.y + SHOP.h, draw: () => drawShop(ctx, t) });
  for (const i of [0, 1] as const) {
    if (sc.alone && i !== sc.me) continue;
    const p = sc.pos[i];
    items.push({
      y: p.y + BLOB_R,
      draw: () => {
        drawBlob(ctx, p, i, t, { look: sc.looks[i], me: false });
        if (sc.hats[i] >= 0) drawHat(ctx, p, sc.hats[i], t);
        const bob = sc.bobs[i];
        if (bob) drawLine(ctx, p, bob, t, i === sc.me ? sc.dip : 0);
        if (i === sc.me && !sc.held[i]) drawMeMark(ctx, p, sc.hats[i] >= 0, t);
      },
    });
  }
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

  for (const i of [0, 1] as const) {
    const h = sc.held[i];
    if (h && !(sc.alone && i !== sc.me)) drawHeld(ctx, h.from, sc.pos[i], h.sp, h.size, h.k, t);
  }
  if (sc.alert) {
    const p = sc.pos[sc.me];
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

  // 하루 빛 + 밤에는 캐릭터·상점 둘레가 따뜻하게
  const { tint, night } = light(s.time);
  ctx.fillStyle = tint;
  ctx.fillRect(cam.x0, cam.y0, cam.w, cam.h);
  if (night > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = (p: Vec, r: number) => {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,200,120,${0.22 * night})`);
      g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    };
    sc.pos.forEach((p, i) => (!sc.alone || i === sc.me) && glow(p, 90));
    glow({ x: SHOP.x + SHOP.w / 2, y: SHOP.y }, 150);
    ctx.restore();
  }

  for (const b of sc.bubbles) if (!sc.alone || b.who === sc.me) drawBubble(ctx, sc.pos[b.who], b.text, b.color, fx.font, Math.min(1, b.t * 2));
  if (sc.greet) drawBubble(ctx, { x: SHOP.x + SHOP.w / 2, y: SHOP.y - 80 }, sc.greet, "#ffb27d", fx.font, 1);

  if (sc.ring) drawRing(ctx, sc.ring.ring, sc.ring.left, sc.ring.flash);
}
