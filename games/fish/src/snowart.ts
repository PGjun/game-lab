import { drawBaked } from "./bake";
import { oval, SHADE, slab, SNOW, stroke, type C } from "./isle/brush";
import type { Snowman } from "./snowballs";
import type { Vec } from "./types";

/** 눈덩이 그림 (규칙은 snowballs.ts). 공은 크기마다 한 장 구워 두고, 구를 때 도는 자국만 매 프레임 옮긴다 */

/** 공 겉의 자국 자리 (반지름 1 인 공 위) */
export type Dents = [number, number, number][];
export const freshDents = (): Dents => [[0.2, 0.1, 0.97], [-0.7, 0.45, 0.55], [0.62, -0.6, 0.5], [-0.3, -0.85, -0.42], [0.75, 0.6, -0.25], [-0.8, 0.1, -0.58], [0.1, 0.72, -0.68]];
/** (dx, dy) 만큼 구른 만큼 자국을 돌린다 */
export function turnDents(d: Dents, dx: number, dy: number, r: number): void {
  const l = Math.hypot(dx, dy);
  if (l < 0.01) return;
  const ux = dx / l, uy = dy / l, c = Math.cos(l / r), s = Math.sin(l / r);
  for (const q of d) {
    const a = q[0] * ux + q[1] * uy, b = -q[0] * uy + q[1] * ux;
    const a2 = a * c + q[2] * s;
    q[2] = q[2] * c - a * s;
    q[0] = a2 * ux - b * uy;
    q[1] = a2 * uy + b * ux;
  }
}

/** 눈 공 한 장 (가운데가 x, y) */
function paintBall(c: C, x: number, y: number, k: number): void {
  oval(c, x, y, k, k, SNOW.side);
  c.save();
  c.beginPath();
  c.arc(x, y, k, 0, 7);
  c.clip();
  oval(c, x - k * 0.12, y - k * 0.16, k, k, SNOW.soft);
  oval(c, x - k * 0.24, y - k * 0.32, k * 0.84, k * 0.8, SNOW.hi);
  c.restore();
}
/** 구운 공에 자국 (가운데가 x, y) */
function ball(ctx: C, x: number, y: number, r: number, dents?: Dents): void {
  const k = Math.max(3, Math.round(r));
  ctx.save();
  ctx.translate(x, y);
  drawBaked(ctx, `snowball${k}`, { x: -k - 1, y: -k - 1, w: k * 2 + 2, h: k * 2 + 2 }, (c) => paintBall(c, 0, 0, k));
  if (dents) for (const [a, b, z] of dents) if (z > 0.15) oval(ctx, a * k * 0.86, b * k * 0.86, k * 0.15 * (0.4 + z * 0.6), k * 0.1 * (0.4 + z * 0.6), SNOW.dent);
  ctx.restore();
}

/** 바닥 눈덩이 (x, y 바닥에 닿은 곳) */
export function drawSnowball(ctx: C, p: Vec, r: number, dents: Dents): void {
  oval(ctx, p.x + 2, p.y, r * 1.08, r * 0.36, SHADE.snow);
  ball(ctx, p.x, p.y - r * 0.86, r, dents);
}
/** 손에 든 · 날아가는 눈 */
export const drawFlake = (ctx: C, x: number, y: number) => ball(ctx, x, y, 7);

const DARK = "#5a4a48", TWIG = "#a06a43";
/** 목도리 (목 가운데 0, 0, w 반너비) */
function scarf(c: C, w: number, col: string, dark: string, fringe?: string): void {
  const t = w * 0.46;
  slab(c, dark, w * 0.2, 0, w * 0.5, w * 1.1, w * 0.18);
  if (fringe) slab(c, fringe, w * 0.2, w * 0.78, w * 0.5, w * 0.16, 0);
  slab(c, col, -w, -t / 2, w * 2, t, t / 2);
}
/** 머리 가운데가 0, 0, 머리 반지름 1 인 자리에 그리는 모자 (머리가 크면 모자도 크다) */
const HATS: ((c: C) => void)[] = [
  // 초록 털모자
  (c) => {
    c.fillStyle = "#59b482";
    c.beginPath(); c.moveTo(-0.82, -0.66); c.quadraticCurveTo(-0.68, -1.72, 0, -1.72); c.quadraticCurveTo(0.68, -1.72, 0.82, -0.66); c.closePath(); c.fill();
    slab(c, "#fff3d6", -0.95, -0.9, 1.9, 0.42, 0.21);
    oval(c, 0, -1.78, 0.28, 0.28, "#fff3d6");
  },
  // 신사 모자
  (c) => {
    c.rotate(0.12);
    slab(c, "#4d4a68", -0.6, -1.86, 1.2, 1.2, [0.14, 0.14, 0, 0]);
    slab(c, "#625f82", -0.6, -1.86, 0.8, 1.2, [0.14, 0.14, 0, 0]);
    slab(c, "#e8a33d", -0.6, -1.02, 1.2, 0.24, 0);
    slab(c, "#4d4a68", -1, -0.82, 2, 0.22, 0.11);
  },
  // 귀마개
  (c) => {
    c.strokeStyle = "#e57f9f"; c.lineWidth = 0.15;
    c.beginPath(); c.arc(0, 0, 1.04, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
    for (const s of [-1, 1]) { oval(c, s * 1.02, 0, 0.3, 0.38, "#e57f9f"); oval(c, s * 1.02 - 0.05, -0.05, 0.22, 0.29, "#ffb3c8"); }
  },
  // 양동이
  (c) => {
    c.rotate(-0.16);
    c.fillStyle = "#4b8fc2"; c.beginPath(); c.moveTo(-0.84, -0.62); c.lineTo(-0.6, -1.66); c.lineTo(0.6, -1.66); c.lineTo(0.84, -0.62); c.closePath(); c.fill();
    c.fillStyle = "#6bb0df"; c.beginPath(); c.moveTo(-0.84, -0.62); c.lineTo(-0.6, -1.66); c.lineTo(0.24, -1.66); c.lineTo(0.36, -0.62); c.closePath(); c.fill();
    slab(c, "#8cc6ec", -0.94, -0.74, 1.88, 0.2, 0.1);
  },
  // 눈으로 빚은 고양이 귀
  (c) => {
    for (const s of [-1, 1]) {
      c.fillStyle = s < 0 ? SNOW.hi : SNOW.soft;
      c.beginPath(); c.moveTo(s * 0.92, -0.36); c.quadraticCurveTo(s * 0.95, -1.3, s * 0.8, -1.38); c.quadraticCurveTo(s * 0.6, -1.36, s * 0.2, -0.92); c.closePath(); c.fill();
      c.fillStyle = "#ffc3cd";
      c.beginPath(); c.moveTo(s * 0.8, -0.62); c.lineTo(s * 0.77, -1.16); c.lineTo(s * 0.44, -0.86); c.closePath(); c.fill();
    }
  },
];
/** 얼굴 (모자와 같은 자리) */
function face(c: C, kind: number): void {
  for (const s of [-1, 1]) {
    if (kind === 2) {
      // 웃는 눈
      c.strokeStyle = DARK; c.lineWidth = 0.11; c.lineCap = "round";
      c.beginPath(); c.arc(s * 0.36, -0.02, 0.15, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    } else oval(c, s * 0.36, -0.08, 0.12, 0.15, DARK);
    oval(c, s * 0.6, 0.24, 0.17, 0.11, "#ffc9c2");
  }
  if (kind === 4) {
    oval(c, 0, 0.16, 0.1, 0.07, "#f08a98");
    for (const s of [-1, 1]) for (const v of [0.14, 0.34]) stroke(c, "#8f7f7a", 0.05, s * 0.62, v, s * 1.12, v + (v - 0.24) * 0.8);
    c.strokeStyle = DARK; c.lineWidth = 0.07;
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.11, 0.27, 0.11, 0.2, Math.PI - 0.2); c.stroke(); }
    return;
  }
  c.fillStyle = "#ff9f4f";
  c.beginPath(); c.moveTo(-0.08, 0.02); c.lineTo(0.56, 0.2); c.lineTo(-0.08, 0.32); c.closePath(); c.fill();
  if (kind === 1) {
    // 외알 안경
    c.strokeStyle = "#d29a3a"; c.lineWidth = 0.08;
    c.beginPath(); c.arc(0.36, -0.08, 0.27, 0, 7); c.stroke();
  }
  if (kind === 3) for (const [x, y] of [[-0.34, 0.44], [-0.14, 0.54], [0.1, 0.56], [0.32, 0.48]]) oval(c, x, y, 0.06, 0.06, DARK);
}
/** 눈사람 한 장: 바닥 0, 0, 몸통 r · 머리 h */
function paintMan(c: C, r: number, h: number, kind: number): void {
  const body = -r * 0.86, head = body - r * 0.8 - h * 0.74, neck = body - r * 0.82, w = Math.min(r, h) * 0.8;
  const wide = Math.max(r, h * 0.8);
  oval(c, 4, 0, wide * 1.15, r * 0.36, SHADE.snow);
  // 나뭇가지 팔
  for (const s of [-1, 1]) {
    const x = s * r * 0.8, y = body - r * 0.25, ex = s * r * 1.5, ey = body - r * (s < 0 ? 0.6 : 0.8);
    stroke(c, TWIG, r * 0.12, x, y, ex, ey);
    stroke(c, TWIG, r * 0.08, s * r * 1.25, (y + ey) / 2 - r * 0.08, s * r * 1.32, ey - r * 0.22);
  }
  paintBall(c, 0, body, r);
  if (kind !== 4) for (const v of [-0.2, 0.18]) oval(c, 0, body + r * v, r * 0.09, r * 0.09, kind === 1 ? "#e8a33d" : "#6b5a55");
  paintBall(c, 0, head, h);
  c.save();
  c.translate(0, neck);
  if (kind === 0) scarf(c, w, "#ee7a6d", "#d95f58");
  else if (kind === 2) scarf(c, w, "#a99be0", "#8c7cca", "#e6dfff");
  else if (kind === 3) scarf(c, w, "#ffd166", "#e8b13f", "#fff3d6");
  else if (kind === 1) {
    // 나비넥타이
    c.fillStyle = "#c95364";
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(s * w * 0.6, -w * 0.3); c.lineTo(s * w * 0.6, w * 0.3); c.closePath(); c.fill(); }
    oval(c, 0, 0, w * 0.15, w * 0.17, "#a83e50");
  } else {
    // 방울 목걸이
    slab(c, "#e2606b", -w, -w * 0.13, w * 2, w * 0.26, w * 0.13);
    oval(c, 0, w * 0.2, w * 0.24, w * 0.24, "#ffcf4d");
    oval(c, 0, w * 0.27, w * 0.06, w * 0.08, "#a8772a");
  }
  c.restore();
  c.save();
  c.translate(0, head);
  c.scale(h, h);
  face(c, kind);
  HATS[kind](c);
  c.restore();
}

/** 만든 눈사람: 굴린 크기 그대로의 몸통·머리, 차림 다섯 가지. age: 만들어진 지 지난 초 (통 튀어나온다) */
export function drawSnowman(ctx: C, p: Vec, m: Snowman, age: number): void {
  const pop = age < 0.5 ? 1 - Math.exp(-age * 9) * Math.cos(age * 20) * 0.3 : 1;
  const r = Math.round(m.r), h = Math.round(m.h), w = Math.max(r * 1.7, h * 1.4) + 6, top = r * 1.66 + h * 2.9;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(2 - pop, pop);
  drawBaked(ctx, `snowman${m.k}-${r}-${h}`, { x: -w, y: -top, w: w * 2, h: top + r * 0.4 + 4 }, (c) => paintMan(c, r, h, m.k));
  ctx.restore();
}
