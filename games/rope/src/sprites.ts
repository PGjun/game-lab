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
  ctx.fillStyle = "rgba(255,110,150,0.45)";
  circle(ctx, p.x - 8, p.y + 5, 3.2);
  circle(ctx, p.x + 8, p.y + 5, 3.2);

  // 눈
  const lx = o.look.x * 2.5;
  const ly = o.look.y * 2.5;
  ctx.fillStyle = "#ffffff";
  for (const sx of [-5.5, 5.5]) {
    ctx.beginPath();
    ctx.ellipse(p.x + sx + lx * 0.5, p.y - 2 + ly * 0.5, 3.6, 4.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#2b1037";
  for (const sx of [-5.5, 5.5]) circle(ctx, p.x + sx + lx, p.y - 1.5 + ly, 2.1);
  ctx.globalAlpha = 1;

  if (o.shield) {
    ctx.strokeStyle = `rgba(95,224,176,${0.55 + Math.sin(t * 10) * 0.25})`;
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
    ctx.fill();
  }
}

/** 둘을 잇는 줄 (빛이 흐른다) */
export function drawRope(ctx: CanvasRenderingContext2D, a: Vec, b: Vec, long: boolean, t: number): void {
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, PLAYER_COLORS[0][0]);
  g.addColorStop(1, PLAYER_COLORS[1][0]);
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowColor = long ? "#ffc94d" : "rgba(255,255,255,0.7)";
  ctx.shadowBlur = long ? 18 : 10;
  ctx.strokeStyle = long ? "#ffc94d" : g;
  ctx.lineWidth = long ? 7 : 6;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.setLineDash([3, 16]);
  ctx.lineDashOffset = -t * 70;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** 가시 달린 심술쟁이 적 */
export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, t: number, slow: boolean): void {
  const spikes = 9;
  const rot = t * 2 + e.id;
  ctx.fillStyle = slow ? "#4f7fd0" : "#7a45d6";
  ctx.beginPath();
  for (let k = 0; k < spikes * 2; k++) {
    const a = rot + (k / (spikes * 2)) * TAU;
    const r = k % 2 === 0 ? ENEMY_R + 5 : ENEMY_R - 1;
    const x = e.x + Math.cos(a) * r;
    const y = e.y + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const g = ctx.createRadialGradient(e.x - 4, e.y - 4, 2, e.x, e.y, ENEMY_R);
  g.addColorStop(0, slow ? "#bfe6ff" : "#c9a4ff");
  g.addColorStop(1, slow ? "#4f7fd0" : "#5a2bb0");
  ctx.fillStyle = g;
  circle(ctx, e.x, e.y, ENEMY_R);

  // 화난 눈
  ctx.fillStyle = "#ffffff";
  circle(ctx, e.x - 4.5, e.y - 1, 3);
  circle(ctx, e.x + 4.5, e.y - 1, 3);
  ctx.fillStyle = "#1a0b33";
  circle(ctx, e.x - 4.5, e.y - 0.5, 1.6);
  circle(ctx, e.x + 4.5, e.y - 0.5, 1.6);
  ctx.strokeStyle = "#1a0b33";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(e.x - 8, e.y - 6);
  ctx.lineTo(e.x - 2, e.y - 3.5);
  ctx.moveTo(e.x + 8, e.y - 6);
  ctx.lineTo(e.x + 2, e.y - 3.5);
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

  ctx.globalAlpha = 0.25;
  ctx.fillStyle = color;
  circle(ctx, it.x, y, ITEM_R + 8 + pulse);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  circle(ctx, it.x, y, ITEM_R);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(it.x, y, ITEM_R, 0, TAU);
  ctx.stroke();
  const s = ITEM_R * 1.15;
  ctx.drawImage(itemImages[it.kind], it.x - s / 2, y - s / 2, s, s);
}
