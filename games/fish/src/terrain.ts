import { drawFlowers, fillLawn, makeFlowers } from "@party/art";
import type { Cam } from "./camera";
import { H, W, type Vec } from "./types";
import {
  BEACH_Y, BRIDGE_HH, BRIDGES, DEEP_Y, PIER, PONDS, RIVER_HW, RIVER_LEN, RIVER_PTS, SEA_Y, riverAt, walkable,
} from "./world";

const TAU = Math.PI * 2;

/** 흙길: 광장에서 다리·선착장·연못으로 */
const PLAZA = { x: 520, y: 1215, r: 105 };
const PATHS: Vec[][] = [
  [{ x: 520, y: 1215 }, { x: 560, y: 900 }, { x: 600, y: 720 }, { x: 760, y: 720 }],
  [{ x: 600, y: 720 }, { x: 560, y: 600 }, { x: 600, y: 300 }, { x: 900, y: 180 }, { x: 1100, y: 180 }],
  [{ x: 520, y: 1215 }, { x: 900, y: 1250 }, { x: 1120, y: 1250 }],
  [{ x: 520, y: 1215 }, { x: 600, y: 1320 }],
  [{ x: 520, y: 1215 }, { x: 380, y: 1150 }],
  [{ x: 760, y: 720 }, { x: 1000, y: 760 }, { x: 1100, y: 980 }],
];

const flowers = makeFlowers(0, 0, W, BEACH_Y, 190).filter((f) => walkable(f) && f.y < BEACH_Y - 12);
/** 작은 꾸밈: 돌, 갈대, 조개 */
const ROCKS: Vec[] = [{ x: 150, y: 600 }, { x: 980, y: 560 }, { x: 700, y: 1290 }, { x: 260, y: 1300 }, { x: 1060, y: 1350 }];
const REEDS: Vec[] = [
  { x: 105, y: 400 }, { x: 118, y: 470 }, { x: 500, y: 360 }, { x: 470, y: 540 }, { x: 95, y: 1020 }, { x: 345, y: 1090 }, { x: 820, y: 440 },
];
const SHELLS: Vec[] = [{ x: 120, y: 1370 }, { x: 330, y: 1385 }, { x: 820, y: 1365 }, { x: 1010, y: 1380 }, { x: 1150, y: 1360 }];

const seen = (c: Cam, x: number, y: number, m = 60) => x > c.x0 - m && x < c.x0 + c.w + m && y > c.y0 - m && y < c.y0 + c.h + m;

function strokePath(ctx: CanvasRenderingContext2D, pts: Vec[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
}

/** 땅·물 (나무·가게·캐릭터 밑). 물결은 t 로 흐른다 */
export function drawGround(ctx: CanvasRenderingContext2D, c: Cam, t: number): void {
  fillLawn(ctx, 0, 0, W, H);

  // 흙길 + 광장
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [w, col] of [[46, "#e3c98f"], [36, "#efdcae"]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    for (const p of PATHS) strokePath(ctx, p);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(PLAZA.x, PLAZA.y, PLAZA.r - (46 - w) / 2, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU;
    ctx.beginPath();
    ctx.arc(PLAZA.x + Math.cos(a) * 62, PLAZA.y + Math.sin(a) * 62, 7, 0, TAU);
    ctx.fill();
  }

  drawFlowers(ctx, flowers.filter((f) => seen(c, f.x, f.y)));
  for (const r of ROCKS) if (seen(c, r.x, r.y)) rock(ctx, r);

  // 모래사장
  ctx.fillStyle = "#f3dfae";
  ctx.beginPath();
  ctx.moveTo(0, BEACH_Y);
  for (let x = 0; x < W; x += 60) ctx.quadraticCurveTo(x + 30, BEACH_Y - 10, x + 60, BEACH_Y);
  ctx.lineTo(W, SEA_Y + 20);
  ctx.lineTo(0, SEA_Y + 20);
  ctx.fill();
  for (const s of SHELLS) if (seen(c, s.x, s.y)) shell(ctx, s);

  river(ctx, c, t);
  sea(ctx, c, t);
  pier(ctx);
  for (const b of BRIDGES) if (seen(c, b.x, b.y, 120)) bridge(ctx, b);
  for (const p of PONDS) if (seen(c, p.x, p.y, Math.max(p.rx, p.ry) + 20)) pond(ctx, p, t);
  for (const r of REEDS) if (seen(c, r.x, r.y)) reed(ctx, r, t);
}

function river(ctx: CanvasRenderingContext2D, c: Cam, t: number) {
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = RIVER_HW * 2 + 14;
  strokePath(ctx, RIVER_PTS);
  ctx.strokeStyle = "#7cc4ef";
  ctx.lineWidth = RIVER_HW * 2 + 2;
  strokePath(ctx, RIVER_PTS);
  ctx.strokeStyle = "#93d3f5";
  ctx.lineWidth = RIVER_HW * 2 - 12;
  strokePath(ctx, RIVER_PTS);
  // 흐르는 물살
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let k = 0; k < 34; k++) {
    const s = (t * 38 + k * 67) % RIVER_LEN;
    const off = ((k * 37) % 56) - 28;
    const a = riverAt(s, off);
    if (!seen(c, a.x, a.y) || a.y > SEA_Y) continue;
    const b = riverAt(s + 14, off);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function sea(ctx: CanvasRenderingContext2D, c: Cam, t: number) {
  const g = ctx.createLinearGradient(0, SEA_Y, 0, H);
  const k = (y: number) => (y - SEA_Y) / (H - SEA_Y);
  g.addColorStop(0, "#9adcf6");
  g.addColorStop(k(DEEP_Y - 30), "#6cbbe8");
  g.addColorStop(k(DEEP_Y + 30), "#3f86c4");
  g.addColorStop(1, "#356fb0");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, SEA_Y);
  for (let x = 0; x < W; x += 50) ctx.quadraticCurveTo(x + 25, SEA_Y + Math.sin(t * 1.5 + x) * 4, x + 50, SEA_Y);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  // 물가 거품
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x < W; x += 50) {
    const y = SEA_Y + 3 + Math.sin(t * 1.5 + x) * 3;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 25, y + 6, x + 50, y);
  }
  ctx.stroke();
  // 깊은 바다 경계 (점선)
  ctx.setLineDash([10, 14]);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.moveTo(0, DEEP_Y);
  ctx.lineTo(W, DEEP_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  // 반짝이는 잔물결
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 40; k++) {
    const x = (k * 131 + t * 10) % W;
    const y = SEA_Y + 30 + ((k * 53) % (H - SEA_Y - 40));
    if (!seen(c, x, y)) continue;
    ctx.beginPath();
    ctx.arc(x, y, 9, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}

function pier(ctx: CanvasRenderingContext2D) {
  const e = PIER.end;
  ctx.fillStyle = "rgba(30,60,90,0.25)";
  ctx.fillRect(PIER.x + 6, SEA_Y, PIER.w, e.y - SEA_Y + 8);
  ctx.fillRect(e.x + 6, e.y + 8, e.w, e.h);
  // 기둥
  ctx.fillStyle = "#7a4f2c";
  for (let y = SEA_Y + 40; y < e.y; y += 70) {
    ctx.fillRect(PIER.x - 6, y, 8, 14);
    ctx.fillRect(PIER.x + PIER.w - 2, y, 8, 14);
  }
  for (const x of [e.x - 6, e.x + e.w - 2]) for (const y of [e.y + 4, e.y + e.h - 16]) ctx.fillRect(x, y, 8, 14);
  // 판자
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(PIER.x, PIER.top, PIER.w, e.y - PIER.top);
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = PIER.top + 14; y < e.y; y += 14) {
    ctx.moveTo(PIER.x, y);
    ctx.lineTo(PIER.x + PIER.w, y);
  }
  for (let x = e.x + 15; x < e.x + e.w; x += 15) {
    ctx.moveTo(x, e.y);
    ctx.lineTo(x, e.y + e.h);
  }
  ctx.stroke();
  ctx.strokeRect(PIER.x, PIER.top, PIER.w, e.y - PIER.top);
  ctx.strokeRect(e.x, e.y, e.w, e.h);
}

function bridge(ctx: CanvasRenderingContext2D, b: Vec) {
  const x = b.x - RIVER_HW - 16;
  const w = (RIVER_HW + 16) * 2;
  const y = b.y - BRIDGE_HH;
  ctx.fillStyle = "rgba(30,60,90,0.22)";
  ctx.fillRect(x + 4, y + 8, w, BRIDGE_HH * 2);
  ctx.fillStyle = "#c48b55";
  ctx.fillRect(x, y, w, BRIDGE_HH * 2);
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = x + 13; px < x + w; px += 13) {
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + BRIDGE_HH * 2);
  }
  ctx.stroke();
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(x - 2, y - 5, w + 4, 6);
  ctx.fillRect(x - 2, y + BRIDGE_HH * 2 - 1, w + 4, 6);
}

function pond(ctx: CanvasRenderingContext2D, p: { x: number; y: number; rx: number; ry: number }, t: number) {
  ctx.fillStyle = "#cfc6b4";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx + 9, p.ry + 9, 0, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, Math.max(p.rx, p.ry));
  g.addColorStop(0, "#5fb0e2");
  g.addColorStop(1, "#9ad8f5");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
  ctx.fill();
  // 연잎 + 꽃
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4 + 0.5;
    const lx = p.x + Math.cos(a) * p.rx * 0.62;
    const ly = p.y + Math.sin(a) * p.ry * 0.62 + Math.sin(t * 0.8 + k) * 1.5;
    ctx.fillStyle = "#6fbf4f";
    ctx.beginPath();
    ctx.arc(lx, ly, 13, a, a + TAU - 0.5);
    ctx.lineTo(lx, ly);
    ctx.fill();
    if (k % 2 === 0) {
      ctx.fillStyle = "#ffc4dc";
      ctx.beginPath();
      ctx.arc(lx - 3, ly - 3, 4.5, 0, TAU);
      ctx.fill();
    }
  }
}

function rock(ctx: CanvasRenderingContext2D, r: Vec) {
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(r.x + 3, r.y + 8, 16, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b9b2a4";
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 16, 11, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#d6d0c4";
  ctx.beginPath();
  ctx.ellipse(r.x - 4, r.y - 3, 7, 4, -0.3, 0, TAU);
  ctx.fill();
}

function reed(ctx: CanvasRenderingContext2D, r: Vec, t: number) {
  ctx.strokeStyle = "#5f9e45";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let k = -1; k <= 1; k++) {
    const sway = Math.sin(t * 1.4 + r.x + k) * 2.5;
    ctx.beginPath();
    ctx.moveTo(r.x + k * 5, r.y + 8);
    ctx.quadraticCurveTo(r.x + k * 6, r.y - 6, r.x + k * 7 + sway, r.y - 16 - Math.abs(k) * -3);
    ctx.stroke();
    ctx.fillStyle = "#9a6b3f";
    ctx.beginPath();
    ctx.ellipse(r.x + k * 7 + sway, r.y - 16 - Math.abs(k) * -3, 2.6, 5, 0, 0, TAU);
    ctx.fill();
  }
}

function shell(ctx: CanvasRenderingContext2D, s: Vec) {
  ctx.fillStyle = "#ffd9cc";
  ctx.beginPath();
  ctx.arc(s.x, s.y, 6, Math.PI, TAU);
  ctx.lineTo(s.x + 6, s.y);
  ctx.fill();
  ctx.strokeStyle = "#e8a99a";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let k = -2; k <= 2; k++) {
    ctx.moveTo(s.x, s.y + 1);
    ctx.lineTo(s.x + k * 2.6, s.y - 5);
  }
  ctx.stroke();
}
