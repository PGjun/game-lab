import { iconImage } from "@party/ui";
import { ITEM_LOOK, PLAYER_COLORS } from "./look";
import { ENEMY_R, ITEM_R, PLAYER_R, type Enemy, type Item, type ItemKind, type Vec } from "./types";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export type PlayerLook = { look: Vec; me: boolean; hurt: number; shield: boolean };

/** 동글동글한 캐릭터 (눈은 움직이는 쪽을 본다) */
export function drawPlayer(ctx: CanvasRenderingContext2D, p: Vec, i: 0 | 1, t: number, o: PlayerLook): void {
  const [body, edge] = PLAYER_COLORS[i];
  const r = PLAYER_R * (1 + Math.sin(t * 7 + i) * 0.04);

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R + 3, PLAYER_R * 0.8, 4, 0, 0, TAU);
  ctx.fill();

  if (o.hurt > 0 && Math.floor(o.hurt * 14) % 2 === 0) ctx.globalAlpha = 0.35;

  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.2, p.x, p.y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, body);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  circle(ctx, p.x, p.y, r);

  // 볼
  ctx.fillStyle = "rgba(255,95,140,0.75)";
  circle(ctx, p.x - 8.5, p.y + 5, 3.8);
  circle(ctx, p.x + 8.5, p.y + 5, 3.8);

  // 눈
  const lx = o.look.x * 2.5;
  const ly = o.look.y * 2.5;
  ctx.fillStyle = "#ffffff";
  for (const sx of [-5.5, 5.5]) {
    ctx.beginPath();
    ctx.ellipse(p.x + sx + lx * 0.5, p.y - 2 + ly * 0.5, 3.6, 4.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#3b2614";
  for (const sx of [-5.5, 5.5]) circle(ctx, p.x + sx + lx, p.y - 1.5 + ly, 2.1);
  ctx.globalAlpha = 1;

  if (o.shield) {
    ctx.strokeStyle = `rgba(70,190,140,${0.65 + Math.sin(t * 10) * 0.25})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7, 0, TAU);
    ctx.stroke();
  }

  // 내 캐릭터 표시 (머리 위 화살표)
  if (o.me) {
    const y = p.y - PLAYER_R - 12 + Math.sin(t * 5) * 2;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(p.x - 6, y - 6);
    ctx.lineTo(p.x + 6, y - 6);
    ctx.lineTo(p.x, y + 1);
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#8f5f35";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fill();
  }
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

/** 밤송이 몸 (보스도 같이 씀): 가시 → 밤 → 밝은 엉덩이 → 화난 눈 */
export function drawBurr(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, slow: boolean, flash: boolean,
): void {
  const spikes = Math.round(r * 1.3);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = flash ? "#ffffff" : slow ? "#7aa6c9" : "#7a5230";
  ctx.lineWidth = Math.max(2, r * 0.17);
  ctx.beginPath();
  for (let k = 0; k < spikes; k++) {
    const a = rot + (k / spikes) * TAU;
    ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.lineTo(x + Math.cos(a) * (r + r * 0.45), y + Math.sin(a) * (r + r * 0.45));
  }
  ctx.stroke();

  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  g.addColorStop(0, flash ? "#ffffff" : slow ? "#e2f2ff" : "#eab577");
  g.addColorStop(1, flash ? "#ffc1c8" : slow ? "#6f9cc4" : "#8a5426");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = slow ? "rgba(230,245,255,0.8)" : "rgba(246,222,176,0.9)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.85, r * 0.42, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 화난 눈
  const ex = r * 0.35;
  const er = r * 0.24;
  ctx.fillStyle = "#ffffff";
  circle(ctx, x - ex, y - r * 0.1, er);
  circle(ctx, x + ex, y - r * 0.1, er);
  ctx.fillStyle = "#3b2614";
  circle(ctx, x - ex, y - r * 0.05, er * 0.55);
  circle(ctx, x + ex, y - r * 0.05, er * 0.55);
  ctx.strokeStyle = "#3b2614";
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y - r * 0.48);
  ctx.lineTo(x - r * 0.15, y - r * 0.28);
  ctx.moveTo(x + r * 0.62, y - r * 0.48);
  ctx.lineTo(x + r * 0.15, y - r * 0.28);
  ctx.stroke();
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
