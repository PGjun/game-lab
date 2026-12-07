import { drawFlowers, fillLawn, makeFlowers } from "@party/art";
import { H, W, type Shadow, type Vec } from "./types";
import { BEACH_Y, BRIDGE, POND, RIVER, SEA_Y, walkable } from "./world";

const TAU = Math.PI * 2;

const flowers = makeFlowers(0, 0, W, H, 40).filter((f) => walkable(f) && f.y < BEACH_Y - 10);
const TREES: Vec[] = [{ x: 60, y: 70 }, { x: 410, y: 60 }, { x: 700, y: 90 }, { x: 740, y: 330 }, { x: 330, y: 200 }, { x: 60, y: 400 }];

/** 섬: 잔디, 꽃, 나무, 연못, 강, 다리, 모래사장, 바다 (물결은 t 로 흐른다) */
export function drawIsland(ctx: CanvasRenderingContext2D, t: number): void {
  fillLawn(ctx, 0, 0, W, H);
  drawFlowers(ctx, flowers);

  // 모래사장
  ctx.fillStyle = "#f3dfae";
  ctx.fillRect(0, BEACH_Y, W, H - BEACH_Y);
  ctx.fillStyle = "#e8cf94";
  ctx.beginPath();
  ctx.moveTo(0, BEACH_Y);
  for (let x = 0; x <= W; x += 40) ctx.quadraticCurveTo(x + 20, BEACH_Y - 6, x + 40, BEACH_Y);
  ctx.lineTo(W, BEACH_Y + 6);
  ctx.lineTo(0, BEACH_Y + 6);
  ctx.fill();

  // 바다
  const g = ctx.createLinearGradient(0, SEA_Y, 0, H);
  g.addColorStop(0, "#8fd3f4");
  g.addColorStop(1, "#4f9fd6");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, SEA_Y);
  for (let x = 0; x <= W; x += 50) ctx.quadraticCurveTo(x + 25, SEA_Y + Math.sin(t * 1.5 + x) * 4, x + 50, SEA_Y);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 50) {
    const y = SEA_Y + 2 + Math.sin(t * 1.5 + x) * 3;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 25, y + 5, x + 50, y);
  }
  ctx.stroke();
  waves(ctx, t, 0, SEA_Y + 25, W, H - SEA_Y - 30, 9);

  // 강 (바다로 흐른다)
  ctx.fillStyle = "#7cc4ef";
  ctx.fillRect(RIVER.x - 5, 0, RIVER.w + 10, RIVER.bottom + 4);
  ctx.fillStyle = "#93d3f5";
  ctx.fillRect(RIVER.x, 0, RIVER.w, RIVER.bottom + 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(RIVER.x, 0, RIVER.w, RIVER.bottom);
  ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 8; k++) {
    const y = ((t * 40 + k * 70) % (RIVER.bottom + 40)) - 20;
    const x = RIVER.x + 12 + ((k * 23) % (RIVER.w - 24));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 14);
    ctx.stroke();
  }
  ctx.restore();

  // 다리
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(RIVER.x - 12, BRIDGE.y, RIVER.w + 24, BRIDGE.h);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  for (let x = RIVER.x - 12; x <= RIVER.x + RIVER.w + 12; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, BRIDGE.y);
    ctx.lineTo(x, BRIDGE.y + BRIDGE.h);
    ctx.stroke();
  }
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(RIVER.x - 12, BRIDGE.y - 4, RIVER.w + 24, 5);
  ctx.fillRect(RIVER.x - 12, BRIDGE.y + BRIDGE.h - 1, RIVER.w + 24, 5);

  // 연못 (테두리 돌 + 연잎)
  ctx.fillStyle = "#cfc6b4";
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx + 8, POND.ry + 8, 0, 0, TAU);
  ctx.fill();
  const pg = ctx.createRadialGradient(POND.x, POND.y, 10, POND.x, POND.y, POND.rx);
  pg.addColorStop(0, "#6fb9e6");
  pg.addColorStop(1, "#9ad8f5");
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, TAU);
  ctx.fill();
  for (const [lx, ly] of [[-70, -40], [80, 30], [-30, 55]]) {
    ctx.fillStyle = "#6fbf4f";
    ctx.beginPath();
    ctx.arc(POND.x + lx, POND.y + ly, 12, 0.4, TAU - 0.1);
    ctx.lineTo(POND.x + lx, POND.y + ly);
    ctx.fill();
  }

  // 나무
  for (const tr of TREES) {
    ctx.fillStyle = "rgba(70,50,20,0.22)";
    ctx.beginPath();
    ctx.ellipse(tr.x + 4, tr.y + 26, 26, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#8f5f35";
    ctx.fillRect(tr.x - 5, tr.y + 4, 10, 22);
    ctx.fillStyle = "#6fbf4f";
    ctx.beginPath();
    ctx.arc(tr.x, tr.y - 6, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#8fd06a";
    ctx.beginPath();
    ctx.arc(tr.x - 8, tr.y - 14, 13, 0, TAU);
    ctx.fill();
  }
}

/** 바다 잔물결 */
function waves(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, w: number, h: number, n: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  for (let k = 0; k < n; k++) {
    const wx = x + ((k * 97 + t * 12) % w);
    const wy = y + ((k * 37) % h);
    ctx.beginPath();
    ctx.arc(wx, wy, 8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}

/** 크기(cm) → 그림자 길이 */
export const shadowLen = (size: number) => Math.min(62, 14 + Math.sqrt(size) * 3.4);

/** 물속 물고기 그림자 (헤엄치는 쪽을 본다) */
export function drawShadow(ctx: CanvasRenderingContext2D, f: Shadow, t: number): void {
  const len = shadowLen(f.size);
  const a = f.biting ? -Math.PI / 2 : Math.atan2(f.ty - f.y, f.tx - f.x);
  const wig = Math.sin(t * (f.biting ? 18 : 6) + f.id) * 0.12;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(a + wig);
  ctx.fillStyle = "rgba(30,60,90,0.38)";
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, len / 5, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 2, 0);
  ctx.lineTo(-len / 2 - len / 5, -len / 6);
  ctx.lineTo(-len / 2 - len / 5, len / 6);
  ctx.fill();
  ctx.restore();
}

/** 낚싯줄 + 찌. dip: 찌가 잠긴 정도 (0~1) */
export function drawLine(ctx: CanvasRenderingContext2D, from: Vec, bob: Vec, t: number, dip: number): void {
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(from.x + 10, from.y - 22);
  ctx.quadraticCurveTo((from.x + bob.x) / 2, Math.min(from.y, bob.y) - 40, bob.x, bob.y);
  ctx.stroke();
  // 낚싯대
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x + 4, from.y);
  ctx.lineTo(from.x + 10, from.y - 22);
  ctx.stroke();

  // 물결
  const k = (t * 0.7) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bob.x, bob.y + 2, 8 + k * 14 + dip * 10, 3 + k * 5 + dip * 4, 0, 0, TAU);
  ctx.stroke();
  // 찌 (빨강·하양), 잠기면 아래로 작게
  const y = bob.y + Math.sin(t * 3) * 1.5 + dip * 4;
  const r = 6 * (1 - dip * 0.55);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#e85d6a";
  ctx.beginPath();
  ctx.arc(bob.x, y, r, Math.PI, TAU);
  ctx.fill();
}

/** 머리 위 말풍선 */
export function drawBubble(ctx: CanvasRenderingContext2D, p: Vec, text: string, color: string, font: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `16px ${font}`;
  const w = ctx.measureText(text).width + 20;
  const x = p.x - w / 2;
  const y = p.y - 62;
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 13);
  ctx.moveTo(p.x - 6, y + 26);
  ctx.lineTo(p.x, y + 33);
  ctx.lineTo(p.x + 6, y + 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5c3f24";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, p.x, y + 14);
  ctx.restore();
}
