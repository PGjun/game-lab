import { Crown } from "lucide";
import { drawBurr } from "@party/art";
import { iconImage } from "@party/ui";
import { BOSS_R, type Boss } from "./types";

const TAU = Math.PI * 2;
const crown = iconImage(Crown, "#8f5f35", "#f2b53a", 1.8);

/** 왕관 쓴 왕밤송이. 돌진 예고 때는 번쩍이며 방향선을 보여준다. */
export function drawBoss(ctx: CanvasRenderingContext2D, b: Boss, t: number, slow: boolean): void {
  const warn = b.mode === "warn";

  // 돌진 예고선
  if (warn) {
    ctx.save();
    ctx.strokeStyle = `rgba(232,93,106,${0.6 + Math.sin(t * 30) * 0.3})`;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.setLineDash([2, 16]);
    ctx.beginPath();
    ctx.moveTo(b.x + b.dirX * (BOSS_R + 20), b.y + b.dirY * (BOSS_R + 20));
    ctx.lineTo(b.x + b.dirX * 260, b.y + b.dirY * 260);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(70,50,20,0.25)";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + BOSS_R + 10, BOSS_R * 0.85, 9, 0, 0, TAU);
  ctx.fill();

  if (b.inv > 0 && Math.floor(b.inv * 14) % 2 === 0) ctx.globalAlpha = 0.4;
  const flash = warn && Math.floor(t * 12) % 2 === 0;
  drawBurr(ctx, b.x, b.y, BOSS_R, t * (b.mode === "dash" ? 8 : 0.8), slow, flash);

  // 이를 악문 입
  ctx.strokeStyle = "#3b2614";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(b.x - 12, b.y + 16);
  ctx.lineTo(b.x - 6, b.y + 11);
  ctx.lineTo(b.x, b.y + 16);
  ctx.lineTo(b.x + 6, b.y + 11);
  ctx.lineTo(b.x + 12, b.y + 16);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const cs = 38;
  ctx.drawImage(crown, b.x - cs / 2, b.y - BOSS_R - cs + 2, cs, cs);
}

/** 체력 바: 머리 위 (천장에 붙으면 발 아래) */
export function drawBossHp(ctx: CanvasRenderingContext2D, b: Boss): void {
  const w = 110;
  const h = 12;
  let y = b.y - BOSS_R - 52;
  if (y < 10) y = b.y + BOSS_R + 22;
  const x = b.x - w / 2;
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 10);
  ctx.fill();
  ctx.stroke();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#ff9fb8");
  g.addColorStop(1, "#e85d6a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, (w * b.hp) / b.maxHp), h, 6);
  ctx.fill();
  // 칸 나누기
  ctx.strokeStyle = "#fff8e6";
  ctx.lineWidth = 2;
  for (let i = 1; i < b.maxHp; i++) {
    const lx = x + (w * i) / b.maxHp;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx, y + h);
    ctx.stroke();
  }
}
