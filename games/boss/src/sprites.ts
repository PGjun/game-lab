import { drawBurr, PLAYER_COLORS } from "@party/art";
import { APPLE_R, BOSS_R, CHARGE_GO, SLAM_R, SLAM_WIND, SPIKE_R, type Apple, type Spike, type Vec } from "./types";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 보스: 왕관 쓴 큰 밤송이. 발밑 고리는 플레이어 색 */
export function drawBoss(
  ctx: CanvasRenderingContext2D, p: Vec, i: 0 | 1, t: number, o: { flash: boolean; rage: boolean; me: boolean },
): void {
  const R = BOSS_R;
  ctx.fillStyle = "rgba(70,50,20,0.25)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + R + 6, R * 0.9, 8, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PLAYER_COLORS[i][0];
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + R + 6, R * 0.95, 10, 0, 0, TAU);
  ctx.stroke();

  if (o.rage) {
    ctx.globalAlpha = 0.3 + Math.sin(t * 12) * 0.15;
    ctx.fillStyle = "#e85d6a";
    circle(ctx, p.x, p.y, R * 1.55);
    ctx.globalAlpha = 1;
  }
  drawBurr(ctx, p.x, p.y, R, t * 0.6, false, o.flash);

  // 왕관
  const cy = p.y - R - 8;
  ctx.fillStyle = "#f2b53a";
  ctx.strokeStyle = "#c9902a";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(p.x - 20, cy + 10);
  ctx.lineTo(p.x - 22, cy - 10);
  ctx.lineTo(p.x - 10, cy);
  ctx.lineTo(p.x, cy - 14);
  ctx.lineTo(p.x + 10, cy);
  ctx.lineTo(p.x + 22, cy - 10);
  ctx.lineTo(p.x + 20, cy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e85d6a";
  circle(ctx, p.x, cy + 2, 3.5);

  if (o.me) {
    const y = cy - 22 + Math.sin(t * 5) * 2;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#8f5f35";
    ctx.beginPath();
    ctx.moveTo(p.x - 6, y - 6);
    ctx.lineTo(p.x + 6, y - 6);
    ctx.lineTo(p.x, y + 1);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
}

/** 용사의 작은 나무칼 (dir 쪽으로) */
export function drawSword(ctx: CanvasRenderingContext2D, p: Vec, dir: Vec): void {
  const a = Math.atan2(dir.y, dir.x);
  ctx.save();
  ctx.translate(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16);
  ctx.rotate(a);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.strokeStyle = "#e8eef5";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.lineTo(19, 0);
  ctx.stroke();
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(2, -6);
  ctx.lineTo(2, 6);
  ctx.stroke();
  ctx.restore();
}

/** 베기 궤적 (life: 1 → 0) */
export function drawSwing(ctx: CanvasRenderingContext2D, p: Vec, dir: Vec, life: number, reach: number): void {
  const a = Math.atan2(dir.y, dir.x);
  ctx.save();
  ctx.globalAlpha = life;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8 * life + 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(p.x, p.y, 16 + reach * 0.8, a - 1 + (1 - life) * 0.6, a + 1 - (1 - life) * 0.6);
  ctx.stroke();
  ctx.restore();
}

/** 회전 베기 (둥근 바람, life: 1 → 0) */
export function drawSpin(ctx: CanvasRenderingContext2D, p: Vec, life: number, reach: number): void {
  ctx.save();
  ctx.globalAlpha = life;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10 * life + 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 16 + reach * (1.1 - life * 0.3), 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,143,199,0.7)";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = life * 60;
  ctx.stroke();
  ctx.restore();
}

/** 내려찍기 예고: 둘레가 점점 차오른다 */
export function drawSlamWarn(ctx: CanvasRenderingContext2D, x: number, y: number, left: number): void {
  const k = 1 - Math.max(0, left) / SLAM_WIND;
  ctx.save();
  ctx.fillStyle = "rgba(232,93,106,0.15)";
  circle(ctx, x, y, SLAM_R);
  ctx.fillStyle = "rgba(232,93,106,0.3)";
  circle(ctx, x, y, SLAM_R * k);
  ctx.strokeStyle = "rgba(232,93,106,0.8)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(x, y, SLAM_R, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** 돌진 예고: 모으는 동안 화살표 */
export function drawChargeWarn(ctx: CanvasRenderingContext2D, p: Vec, d: Vec, left: number): void {
  if (left <= CHARGE_GO) return;
  const a = Math.atan2(d.y, d.x);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a);
  ctx.globalAlpha = 0.5 + Math.sin(left * 40) * 0.2;
  ctx.fillStyle = "#e85d6a";
  ctx.beginPath();
  ctx.moveTo(BOSS_R + 10, -14);
  ctx.lineTo(BOSS_R + 120, -14);
  ctx.lineTo(BOSS_R + 120, -26);
  ctx.lineTo(BOSS_R + 160, 0);
  ctx.lineTo(BOSS_R + 120, 26);
  ctx.lineTo(BOSS_R + 120, 14);
  ctx.lineTo(BOSS_R + 10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 가시 (날아가는 쪽으로 뾰족) */
export function drawSpike(ctx: CanvasRenderingContext2D, k: Spike): void {
  const a = Math.atan2(k.vy, k.vx);
  const r = SPIKE_R;
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(a);
  ctx.fillStyle = "#7a5230";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(r * 1.8, 0);
  ctx.lineTo(-r, -r * 0.9);
  ctx.lineTo(-r * 0.5, 0);
  ctx.lineTo(-r, r * 0.9);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/** 사과 (사라지기 2초 전부터 깜빡) */
export function drawApple(ctx: CanvasRenderingContext2D, a: Apple, t: number): void {
  if (a.life < 2 && Math.floor(t * 8) % 2 === 0) return;
  const y = a.y + Math.sin(t * 3 + a.id) * 3;
  const r = APPLE_R;
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#ffffff";
  circle(ctx, a.x, y, r + 8 + Math.sin(t * 5) * 3);
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(a.x - r * 0.4, y - r * 0.4, r * 0.1, a.x, y, r);
  g.addColorStop(0, "#ffb3b8");
  g.addColorStop(1, "#d9404f");
  ctx.fillStyle = g;
  circle(ctx, a.x, y, r);
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(a.x, y - r + 2);
  ctx.lineTo(a.x + 2, y - r - 5);
  ctx.stroke();
  ctx.fillStyle = "#6fbf4f";
  ctx.beginPath();
  ctx.ellipse(a.x + 7, y - r - 3, 6, 3, -0.5, 0, TAU);
  ctx.fill();
}
