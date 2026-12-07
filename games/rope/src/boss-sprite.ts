import { Crown } from "lucide";
import { iconImage } from "@party/ui";
import { BOSS_R, type Boss } from "./types";

const TAU = Math.PI * 2;
const crown = iconImage(Crown, "#8a5a00", "#ffd36e", 1.8);

/** 왕관 쓴 큰 가시공. 돌진 예고 때는 번쩍이며 방향선을 보여준다. */
export function drawBoss(ctx: CanvasRenderingContext2D, b: Boss, t: number, slow: boolean): void {
  const warn = b.mode === "warn";

  // 돌진 예고선
  if (warn) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,80,110,${0.5 + Math.sin(t * 30) * 0.3})`;
    ctx.lineWidth = 6;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(b.x + b.dirX * BOSS_R, b.y + b.dirY * BOSS_R);
    ctx.lineTo(b.x + b.dirX * 260, b.y + b.dirY * 260);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + BOSS_R + 6, BOSS_R * 0.8, 8, 0, 0, TAU);
  ctx.fill();

  if (b.inv > 0 && Math.floor(b.inv * 14) % 2 === 0) ctx.globalAlpha = 0.4;
  const flash = warn && Math.floor(t * 12) % 2 === 0;

  // 가시
  const spikes = 14;
  const rot = t * (b.mode === "dash" ? 8 : 1.2);
  ctx.fillStyle = flash ? "#ffffff" : slow ? "#4f7fd0" : "#a3245f";
  ctx.beginPath();
  for (let k = 0; k < spikes * 2; k++) {
    const a = rot + (k / (spikes * 2)) * TAU;
    const r = k % 2 === 0 ? BOSS_R + 11 : BOSS_R - 2;
    const x = b.x + Math.cos(a) * r;
    const y = b.y + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // 몸
  const g = ctx.createRadialGradient(b.x - 12, b.y - 14, 4, b.x, b.y, BOSS_R);
  g.addColorStop(0, flash ? "#ffffff" : slow ? "#cdeaff" : "#ff8ac0");
  g.addColorStop(1, flash ? "#ffb3c6" : slow ? "#3d64b0" : "#6e1240");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BOSS_R, 0, TAU);
  ctx.fill();

  // 화난 눈·입
  ctx.fillStyle = "#ffffff";
  for (const sx of [-13, 13]) {
    ctx.beginPath();
    ctx.ellipse(b.x + sx, b.y - 4, 8, 9, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#1a0b20";
  for (const sx of [-13, 13]) {
    ctx.beginPath();
    ctx.arc(b.x + sx * 0.9, b.y - 2, 4, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = "#1a0b20";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(b.x - 24, b.y - 18);
  ctx.lineTo(b.x - 6, b.y - 10);
  ctx.moveTo(b.x + 24, b.y - 18);
  ctx.lineTo(b.x + 6, b.y - 10);
  ctx.moveTo(b.x - 12, b.y + 18);
  ctx.lineTo(b.x - 6, b.y + 13);
  ctx.lineTo(b.x, b.y + 18);
  ctx.lineTo(b.x + 6, b.y + 13);
  ctx.lineTo(b.x + 12, b.y + 18);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const cs = 34;
  ctx.drawImage(crown, b.x - cs / 2, b.y - BOSS_R - cs + 6, cs, cs);
}

/** 체력 바: 머리 위 (천장에 붙으면 발 아래) */
export function drawBossHp(ctx: CanvasRenderingContext2D, b: Boss): void {
  const w = 110;
  const h = 12;
  let y = b.y - BOSS_R - 44;
  if (y < 6) y = b.y + BOSS_R + 16;
  const x = b.x - w / 2;
  ctx.fillStyle = "rgba(10,6,30,0.75)";
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 9);
  ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#ff8fc7");
  g.addColorStop(1, "#ff4d6d");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, (w * b.hp) / b.maxHp), h, 6);
  ctx.fill();
  // 칸 나누기
  ctx.strokeStyle = "rgba(10,6,30,0.75)";
  ctx.lineWidth = 2;
  for (let i = 1; i < b.maxHp; i++) {
    const lx = x + (w * i) / b.maxHp;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx, y + h);
    ctx.stroke();
  }
}
