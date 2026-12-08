import type { Vec } from "./types";
import { doorOf, HALL, type House } from "./world";

const TAU = Math.PI * 2;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** 집 창 자리 (밤에 불빛) */
export function houseWindows(h: House): Vec[] {
  const d = doorOf(h);
  const wy = h.y + h.h - 34;
  const left = { x: h.x + h.w * 0.2, y: wy };
  const right = { x: h.x + h.w * 0.8, y: wy };
  return [left, right].filter((w) => Math.abs(w.x - d.x) > 26);
}

/** 창 하나: 나무틀 + 십자 살 (밤엔 따뜻한 노랑) */
function windowBox(ctx: CanvasRenderingContext2D, p: Vec, night: number, r = 0) {
  ctx.fillStyle = "#8f5f35";
  ctx.beginPath();
  if (r) ctx.arc(p.x, p.y, r + 3, 0, TAU);
  else ctx.roundRect(p.x - 13, p.y - 12, 26, 24, 5);
  ctx.fill();
  ctx.fillStyle = night > 0.3 ? "#ffe39a" : "#bfe6ff";
  ctx.beginPath();
  if (r) ctx.arc(p.x, p.y, r, 0, TAU);
  else ctx.roundRect(p.x - 10, p.y - 9, 20, 18, 3);
  ctx.fill();
  ctx.strokeStyle = "#8f5f35";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - (r || 9));
  ctx.lineTo(p.x, p.y + (r || 9));
  ctx.moveTo(p.x - (r || 10), p.y);
  ctx.lineTo(p.x + (r || 10), p.y);
  ctx.stroke();
  if (night <= 0.3) {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(p.x - 7, p.y - 6, 4, 4);
  }
}

/** 굴뚝 연기 (뭉게뭉게 올라가며 흐려짐) */
function smoke(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  for (let k = 0; k < 4; k++) {
    const ph = (t * 0.25 + k / 4) % 1;
    ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - ph)})`;
    circle(ctx, x + Math.sin(ph * 5 + k) * 6 + ph * 10, y - ph * 60, 5 + ph * 9);
  }
}

/**
 * 오두막 (앞에서 조금 위로 본 모습): 둥근 지붕 + 기와 줄, 벽, 둥근 문, 창, 굴뚝 연기.
 * 막히는 칸(h.x~, h.y~)에 맞춰 그린다. night: 밤 정도 (창 불빛)
 */
export function drawHouse(ctx: CanvasRenderingContext2D, h: House, t: number, night: number): void {
  const { x, y, w } = h;
  const bottom = y + h.h;
  const wallTop = y + h.h * 0.32;
  // 그림자
  ctx.fillStyle = "rgba(70,50,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 8, bottom + 4, w * 0.6, 12, 0, 0, TAU);
  ctx.fill();
  // 벽 (아래 굽도리)
  ctx.fillStyle = h.wall;
  ctx.beginPath();
  ctx.roundRect(x + 6, wallTop, w - 12, bottom - wallTop, 6);
  ctx.fill();
  ctx.fillStyle = "rgba(143,95,53,0.25)";
  ctx.fillRect(x + 6, bottom - 10, w - 12, 10);
  // 굴뚝 (지붕 뒤)
  const cx = h.chim > 0 ? x + w * 0.76 : x + w * 0.24;
  ctx.fillStyle = "#b5745a";
  ctx.fillRect(cx - 9, y - 34, 18, 30);
  ctx.fillStyle = "#8f5040";
  ctx.fillRect(cx - 11, y - 38, 22, 7);
  smoke(ctx, cx, y - 44, t + x * 0.01);
  // 지붕: 처마가 벽 위로 둥글게
  const ry = wallTop + 10;
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - 12, ry);
  ctx.quadraticCurveTo(x - 4, y - 18, x + w / 2, y - 26);
  ctx.quadraticCurveTo(x + w + 4, y - 18, x + w + 12, ry);
  ctx.quadraticCurveTo(x + w / 2, ry + 12, x - 12, ry);
  ctx.fill();
  // 기와 줄
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 3;
  for (let k = 1; k < 4; k++) {
    const ly = ry - k * 13;
    ctx.beginPath();
    for (let px = x - 12; px < x + w + 12; px += 16) ctx.arc(px + 8, ly, 8, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.35, y - 6, w * 0.22, 7, -0.15, 0, TAU);
  ctx.fill();
  ctx.restore();
  // 문 (둥근 윗부분) + 손잡이 + 발판
  const d = doorOf(h);
  ctx.fillStyle = "#a8703f";
  ctx.beginPath();
  ctx.roundRect(d.x - 12, bottom - 34, 24, 34, [12, 12, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = "#7a4f2c";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f2b53a";
  circle(ctx, d.x + 6, bottom - 16, 2.2);
  ctx.fillStyle = "#d9c3a0";
  ctx.beginPath();
  ctx.roundRect(d.x - 16, bottom - 2, 32, 7, 3);
  ctx.fill();
  for (const wp of houseWindows(h)) windowBox(ctx, wp, night);
}

/**
 * 게임장: 줄무늬 큰 지붕(물결 처마) · 깃발 줄 · 주사위 간판 · 두 짝 문 · 둥근 창.
 * 막히는 칸(HALL)에 맞춰 그린다
 */
export function drawHall(ctx: CanvasRenderingContext2D, t: number, night: number): void {
  const { x, y, w, h } = HALL;
  const bottom = y + h;
  const mid = x + w / 2;
  ctx.fillStyle = "rgba(70,50,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(mid + 8, bottom + 4, w * 0.6, 14, 0, 0, TAU);
  ctx.fill();
  // 벽
  const wallTop = y + 34;
  ctx.fillStyle = "#fff3dc";
  ctx.beginPath();
  ctx.roundRect(x + 4, wallTop, w - 8, bottom - wallTop, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(143,95,53,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = x + 22; px < x + w - 8; px += 18) {
    ctx.moveTo(px, wallTop + 30);
    ctx.lineTo(px, bottom - 4);
  }
  ctx.stroke();
  // 둥근 창 둘
  for (const sx of [-1, 1]) windowBox(ctx, { x: mid + sx * 66, y: bottom - 44 }, night, 13);
  // 두 짝 문 (위 둥근)
  ctx.fillStyle = "#c0504d";
  ctx.beginPath();
  ctx.roundRect(mid - 24, bottom - 48, 48, 48, [24, 24, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = "#8f3a38";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mid, bottom - 46);
  ctx.lineTo(mid, bottom);
  ctx.stroke();
  ctx.fillStyle = "#f2b53a";
  circle(ctx, mid - 6, bottom - 20, 2.4);
  circle(ctx, mid + 6, bottom - 20, 2.4);
  // 지붕: 줄무늬 + 물결 처마
  const ey = wallTop + 18;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 14, ey);
  ctx.quadraticCurveTo(x, y - 36, mid, y - 48);
  ctx.quadraticCurveTo(x + w, y - 36, x + w + 14, ey);
  for (let px = x + w + 14; px > x - 14; px -= 22) ctx.arc(px - 11, ey, 11, 0, Math.PI);
  ctx.closePath();
  ctx.clip();
  for (let k = 0, px = x - 14; px < x + w + 14; px += 22, k++) {
    ctx.fillStyle = k % 2 ? "#fff8e6" : "#7fcfa8";
    ctx.fillRect(px, y - 52, 22, ey - y + 66);
  }
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.32, y - 18, w * 0.2, 8, -0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
  // 꼭대기 깃발 (펄럭)
  ctx.fillStyle = "#8f5f35";
  ctx.fillRect(mid - 2, y - 82, 4, 38);
  const wave = Math.sin(t * 4) * 4;
  ctx.fillStyle = "#ff8fa3";
  ctx.beginPath();
  ctx.moveTo(mid + 2, y - 82);
  ctx.quadraticCurveTo(mid + 14, y - 78 + wave, mid + 28, y - 74 + wave);
  ctx.lineTo(mid + 2, y - 64);
  ctx.fill();
  // 깃발 줄 (처마 아래로 늘어짐)
  const flags = ["#ff8fa3", "#ffd84d", "#7cc8ff", "#86dbad", "#d9a8ff"];
  ctx.strokeStyle = "rgba(143,95,53,0.6)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 6, ey + 4);
  ctx.quadraticCurveTo(mid, ey + 30, x + w + 6, ey + 4);
  ctx.stroke();
  for (let k = 1; k < 10; k++) {
    const u = k / 10;
    const fx = x - 6 + (w + 12) * u;
    const fy = ey + 4 + 4 * 26 * u * (1 - u) * 1.0;
    ctx.fillStyle = flags[k % flags.length];
    ctx.beginPath();
    ctx.moveTo(fx - 6, fy);
    ctx.lineTo(fx + 6, fy);
    ctx.lineTo(fx, fy + 11 + Math.sin(t * 3 + k) * 1.5);
    ctx.fill();
  }
  // 간판: 주사위
  const sy = y - 6;
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#c48b55";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(mid - 30, sy - 22, 60, 40, 10);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(mid, sy - 2);
  ctx.rotate(Math.sin(t * 1.5) * 0.08);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#e85d6a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-13, -13, 26, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e85d6a";
  for (const [dx, dy] of [[-6, -6], [6, 6], [0, 0], [6, -6], [-6, 6]]) circle(ctx, dx, dy, 2.6);
  ctx.restore();
}

/** 게임장 창 (밤 불빛) */
export const hallWindows = (): Vec[] => [-1, 1].map((sx) => ({ x: HALL.x + HALL.w / 2 + sx * 66, y: HALL.y + HALL.h - 44 }));
