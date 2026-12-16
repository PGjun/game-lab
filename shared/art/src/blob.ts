import { BLOB_R } from "./size";
import type { Vec } from "./view";

export { BLOB_R };

const TAU = Math.PI * 2;

/** 플레이어 색: [몸, 테두리] — 앞 8개는 자리 번호 순 (0=방장 분홍, 1=하늘, 2~7=여럿이 하는 게임), 뒤 8개는 낚시 마을에서 고르는 색. 저장이 번호를 쓰니 새 색은 맨 뒤에 */
export const PLAYER_COLORS: [string, string][] = [
  ["#ff8fc7", "#c4588f"],
  ["#7cc8ff", "#3f8fcf"],
  ["#ffd66e", "#c99a2e"],
  ["#7fe0b5", "#3fa57a"],
  ["#c3a6ff", "#8466d1"],
  ["#ffb27d", "#d0763f"],
  ["#b8e36a", "#7da332"],
  ["#fff3dc", "#c4ab84"],
  ["#ff7b7b", "#c84a4a"],
  ["#7a92ff", "#4a5fc9"],
  ["#5fd3cf", "#2e9a96"],
  ["#e48ad8", "#a8509c"],
  ["#c9a07a", "#8f6644"],
  ["#c5cad4", "#858b99"],
  ["#5f6db0", "#3a4478"],
  ["#62c46e", "#378a42"],
];

export type BlobLook = {
  /** 눈이 보는 방향 */
  look: Vec;
  /** 내 캐릭터 (머리 위 화살표) */
  me: boolean;
  /** 깜빡임 남은 시간 (맞은 뒤) */
  blink?: number;
  /** 둘레 고리 색 (방패 등) */
  ring?: string;
};

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 동글동글한 캐릭터 (눈은 움직이는 쪽을 본다) */
export function drawBlob(ctx: CanvasRenderingContext2D, p: Vec, i: number, t: number, o: BlobLook): void {
  const [body, edge] = PLAYER_COLORS[i % PLAYER_COLORS.length];
  const R = BLOB_R;
  const r = R * (1 + Math.sin(t * 7 + i) * 0.04);

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + R + 3, R * 0.8, 4, 0, 0, TAU);
  ctx.fill();

  const blink = o.blink ?? 0;
  if (blink > 0 && Math.floor(blink * 14) % 2 === 0) ctx.globalAlpha = 0.35;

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

  if (o.ring) {
    ctx.strokeStyle = o.ring;
    ctx.globalAlpha = 0.65 + Math.sin(t * 10) * 0.25;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R + 7, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 내 캐릭터 표시 (머리 위 화살표)
  if (o.me) {
    const y = p.y - R - 12 + Math.sin(t * 5) * 2;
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

/** 움직인 쪽으로 눈이 가게: 이전 위치와 비교해 look 을 갱신 */
export function updateLook(look: Vec, prev: Vec, now: Vec): Vec {
  const dx = now.x - prev.x;
  const dy = now.y - prev.y;
  const d = Math.hypot(dx, dy);
  return d > 0.3 ? { x: dx / d, y: dy / d } : look;
}
