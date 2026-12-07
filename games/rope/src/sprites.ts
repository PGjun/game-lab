import { drawBurr, PLAYER_COLORS } from "@party/art";
import { iconImage } from "@party/ui";
import { ITEM_LOOK } from "./look";
import { ENEMY_R, ITEM_R, type Enemy, type Item, type ItemKind, type Vec } from "./types";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 둘을 잇는 털실 (꼬임 무늬가 천천히 흐른다) */
export function drawRope(ctx: CanvasRenderingContext2D, a: Vec, b: Vec, long: boolean, t: number): void {
  const line = (dy: number) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + dy);
    ctx.lineTo(b.x, b.y + dy);
    ctx.stroke();
  };
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, PLAYER_COLORS[0][0]);
  g.addColorStop(1, PLAYER_COLORS[1][0]);
  const w = long ? 10 : 8;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(70,50,20,0.22)";
  ctx.lineWidth = w + 2;
  line(4);
  if (long) {
    ctx.shadowColor = "#f2b53a";
    ctx.shadowBlur = 14;
  }
  ctx.strokeStyle = long ? "#f2b53a" : g;
  ctx.lineWidth = w;
  line(0);
  ctx.shadowBlur = 0;
  ctx.lineCap = "butt";
  ctx.setLineDash([3, 5]);
  ctx.lineDashOffset = -t * 18;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  line(0);
  ctx.restore();
}

/** 데굴데굴 굴러오는 심술 밤송이 */
export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, t: number, slow: boolean): void {
  drawBurr(ctx, e.x, e.y, ENEMY_R, t * 2 + e.id, slow, false);
}

const itemImages = Object.fromEntries(
  Object.entries(ITEM_LOOK).map(([k, v]) => [k, iconImage(v.icon, "#ffffff", v.fill ? "#ffffff" : "none", 2.4)]),
) as Record<ItemKind, HTMLImageElement>;

/** 둥둥 떠 있는 아이템 (사라지기 2초 전부터 깜빡) */
export function drawItem(ctx: CanvasRenderingContext2D, it: Item, t: number): void {
  if (it.life < 2 && Math.floor(t * 8) % 2 === 0) return;
  const { color } = ITEM_LOOK[it.kind];
  const y = it.y + Math.sin(t * 3 + it.id) * 4;
  const pulse = Math.sin(t * 5 + it.id) * 3;

  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#ffffff";
  circle(ctx, it.x, y, ITEM_R + 8 + pulse);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  circle(ctx, it.x, y, ITEM_R);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(it.x, y, ITEM_R, 0, TAU);
  ctx.stroke();
  const s = ITEM_R * 1.15;
  ctx.drawImage(itemImages[it.kind], it.x - s / 2, y - s / 2, s, s);
}
