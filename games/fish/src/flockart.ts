import type { Flock } from "./ambient";
import { drawBaked } from "./bake";

/**
 * 먼바다 새 떼 (어군): 물 위 그림자·물 튐은 물고기 층에, 맴도는 갈매기는 사람·배 위에.
 * 갈매기는 날갯짓 몇 장을 구워 두고 붙인다 (매 프레임 다시 그리지 않는다).
 */

/** 한 떼의 갈매기 수 · 맴도는 둘레 · 물 위 높이 · 나타나고 사라지는 시간 (초) */
const GULLS = 7;
const RING: [number, number] = [36, 92];
const LIFT = 70;
const FADE = 8;
/** 날갯짓 장 수 */
const FRAMES = 4;
const WING = [-9, -4, 2, -3];

const alphaOf = (f: Flock) => Math.max(0, Math.min(1, f.age / FADE, f.left / FADE));

/** 갈매기 하나 (가운데 0,0, 왼쪽을 본다) */
function paintGull(c: CanvasRenderingContext2D, frame: number) {
  const w = WING[frame];
  c.lineCap = "round";
  c.lineJoin = "round";
  // 날개 (끝은 검은 회색)
  for (const side of [-1, 1]) {
    c.fillStyle = "#e6ecef";
    c.beginPath();
    c.moveTo(-2, 0);
    c.quadraticCurveTo(side * 6, w - 2, side * 14, w);
    c.quadraticCurveTo(side * 8, w + 3, 2, 2);
    c.closePath();
    c.fill();
    c.fillStyle = "#4f5961";
    c.beginPath();
    c.moveTo(side * 10, w - 0.5);
    c.lineTo(side * 14, w);
    c.lineTo(side * 10.5, w + 2.2);
    c.closePath();
    c.fill();
  }
  // 몸·머리·부리
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.ellipse(0, 1, 6, 2.6, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(-5, 0, 2.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f2a83a";
  c.beginPath();
  c.moveTo(-7, -0.2);
  c.lineTo(-9.6, 0.6);
  c.lineTo(-7, 1.2);
  c.closePath();
  c.fill();
  c.fillStyle = "#c9d3d8";
  c.beginPath();
  c.moveTo(5, 0);
  c.lineTo(9, -1);
  c.lineTo(8.5, 2.4);
  c.closePath();
  c.fill();
}

/** 갈매기 i 의 지금 자리 (물 위, 높이 빼기 전) · 가는 쪽 · 날갯짓 장 */
function gullAt(f: Flock, i: number, t: number) {
  const r = RING[0] + ((i * 37) % 11) / 10 * (RING[1] - RING[0]);
  const dir = i % 3 === 0 ? -1 : 1;
  const speed = (0.5 + (i % 4) * 0.08) * dir;
  const a = t * speed + i * 2.4 + f.x * 0.01;
  const x = f.x + Math.cos(a) * r;
  const y = f.y + Math.sin(a) * r * 0.55;
  // 오른쪽으로 날면 -sin(a)*dir > 0
  const face = -Math.sin(a) * dir >= 0 ? 1 : -1;
  const frame = Math.floor((t * 6 + i * 1.7) % FRAMES);
  return { x, y, face, frame, bob: Math.sin(t * 1.3 + i) * 5 };
}

/** 물 위: 갈매기 그림자 · 물고기가 튀는 물보라 */
export function drawFlockWater(ctx: CanvasRenderingContext2D, flocks: readonly Flock[], t: number, seen: (p: { x: number; y: number }) => boolean): void {
  for (const f of flocks) {
    if (!seen(f)) continue;
    const a = alphaOf(f);
    if (a <= 0) continue;
    ctx.fillStyle = `rgba(20,50,80,${0.14 * a})`;
    for (let i = 0; i < GULLS; i++) {
      const g = gullAt(f, i, t);
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, 7, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 물보라: 자리마다 1.6초에 한 번 퐁
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * a})`;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const cyc = t / 1.6 + i * 0.37;
      const n = Math.floor(cyc);
      const k = cyc - n;
      if (k > 0.45) continue;
      const h = ((n * 73 + i * 151) % 997) / 997;
      const v = ((n * 191 + i * 37) % 991) / 991;
      const x = f.x + (h * 2 - 1) * 70;
      const y = f.y + (v * 2 - 1) * 40;
      const s = Math.sin((k / 0.45) * Math.PI);
      ctx.globalAlpha = 1 - k / 0.45;
      ctx.beginPath();
      ctx.moveTo(x - 6 - s * 3, y);
      ctx.quadraticCurveTo(x - 3, y - 6 * s, x, y - 2 * s);
      ctx.quadraticCurveTo(x + 3, y - 6 * s, x + 6 + s * 3, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 8 + s * 6, 2.5 + s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/** 하늘: 맴도는 갈매기 (사람·배 위로) */
export function drawFlockSky(ctx: CanvasRenderingContext2D, flocks: readonly Flock[], t: number, seen: (p: { x: number; y: number }) => boolean): void {
  for (const f of flocks) {
    if (!seen(f)) continue;
    const a = alphaOf(f);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    for (let i = 0; i < GULLS; i++) {
      const g = gullAt(f, i, t);
      ctx.save();
      ctx.translate(g.x, g.y - LIFT + g.bob);
      ctx.scale(-g.face, 1);
      drawBaked(ctx, `gull:${g.frame}`, { x: -16, y: -12, w: 32, h: 20 }, (c) => paintGull(c, g.frame));
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
