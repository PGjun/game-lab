import { drawGlowImage, glowImage } from "@party/fish/glow";
import { type Ctx, el, line, path, TAU } from "./brush";
import { drawGood } from "./goodsart";
import type { P } from "./map";
import { BELL_Y, type Thing } from "./things";

/** 배에 사는 것들 그림. (0, 0) 이 발밑. carry 는 안거나 인 물건: 몸과 팔 사이에 그린다 */
const PALE = "#b7c4bd",
  PALE2 = "#94a49e",
  GOWN = "#8c9a94",
  GOWN2 = "#6f7f7b",
  HAIR = "#1c2126",
  HAIR2 = "#2c343a",
  VOID = "#0b0a10";
function palm(c: Ctx, x: number, y: number, a: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  for (let k = -1; k <= 1; k++) line(c, PALE, 1.8, 0, 0, 7, k * 3.6);
  line(c, PALE, 1.8, 0, 0, 2, -5);
  el(c, 0, 0, 3, 3, PALE);
  c.restore();
}
function reachArm(c: Ctx, x: number, y: number, hx: number, hy: number, front: boolean): void {
  const a = Math.atan2(hy - y, hx - x);
  line(c, front ? PALE : PALE2, 3.8, x, y, (x + hx) / 2, (y + hy) / 2 + 3, hx, hy);
  line(c, front ? GOWN : GOWN2, 6.4, x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7 + 1);
  palm(c, hx, hy, a);
}

/** 빈손 아이: 우리만 한 키, 젖은 머리가 눈을 덮고 두 팔이 너무 길다 */
function drawChild(c: Ctx, h: Thing, t: number, carry?: () => void): void {
  const sit = h.mode === "sit" || h.mode === "hug",
    cry = h.mode === "wail",
    mad = h.mode === "angry",
    run = Math.min(1, h.moving),
    s = Math.sin(h.step),
    k = Math.cos(h.step);
  el(c, 0, 0, 17, 3.6, "rgba(3,3,8,0.5)");
  el(c, 2, 1, 21 + Math.sin(t) * 1.5, 2.6, "rgba(70,104,110,0.35)");
  c.scale(h.face, 1);
  if (h.stun > 0) {
    c.translate(0, -4);
    c.rotate(-1.4);
  }
  const rock = sit ? Math.sin(t * (h.mode === "hug" ? 1.5 : 2.6)) * 0.045 : 0,
    down = sit ? 13 : Math.abs(k) * 1.6 * run;
  c.translate(0, down);
  c.rotate(rock + (mad ? 0.2 : cry ? -0.12 : sit ? 0.06 : 0.07));
  if (!sit) {
    const st = (mad ? 8 : 5) * run;
    line(c, PALE2, 4, -3, -14, -3 - s * st, -2 - Math.max(0, k) * 4 * run);
    el(c, -1 - s * st, -1.4 - Math.max(0, k) * 4 * run, 4, 2.2, PALE2);
    line(c, PALE, 4, 3, -14, 3 + s * st, -2 - Math.max(0, -k) * 4 * run);
    el(c, 5 + s * st, -1.4 - Math.max(0, -k) * 4 * run, 4, 2.2, PALE);
  }
  const flap = Math.sin(t * 2.3) + (mad ? -5 : -1.6 * run);
  // 긴 잠옷: 해지고 젖은 밑단
  path(c, GOWN2, `M-7 -26 H7 L11 -9 L7 -11 L3 -7 L-2 -11 L-6 -7 L${-12 + flap} -8z`);
  path(c, GOWN, `M-1 -26 H7 L11 -9 L7 -11 L3 -7 L0 -10z`);
  path(c, "#a9b5ad", "M-6.5 -26.5 Q0 -20 6.5 -26.5 L4 -28 H-4z");
  if (sit) {
    path(c, GOWN, "M-9 -14 Q-2 -25 12 -20 L14 -14 L10 -13z");
    line(c, PALE, 4, 11, -18, 13, -14.5);
    el(c, 15, -14, 4, 2.2, PALE);
  }
  const sleeve = -23,
    bob = Math.sin(t * 3.1) * 1.5;
  if (mad) reachArm(c, -4, sleeve, 27, -37 + s * 4, false);
  else if (cry) reachArm(c, -6, sleeve, -20, -7 + bob, false);
  else if (!sit) reachArm(c, -4, sleeve, 28, -25 - bob, false);
  // 머리: 고개를 떨구고 앉아 있다가, 따라올 때는 이쪽을 본다
  c.save();
  c.translate(sit ? 3 : mad ? 4 : 1, -36);
  c.rotate(sit ? 0.34 : cry ? -0.42 : Math.sin(t * 0.9) * 0.09 - 0.14);
  path(c, HAIR, "M-14 -2 Q-19 12 -14 24 L-10 17 L-7 23 L-5 10 H6 L9 20 L12 8 Q16 0 14 -4z");
  el(c, 0, 0, 13.4, 13, PALE);
  el(c, 0, 5, 9.4, 7, "#c4cfc8");
  if (cry || mad) {
    el(c, 4, 6, mad ? 5 : 5.6, mad ? 6 : 7.4, VOID);
    for (const q of [-2, 9.5]) {
      el(c, q, -3, 3, 3.6, VOID);
      el(c, q + 0.6, -3, 1, 1, "#e8efe9");
    }
  } else {
    for (const q of [-1.5, 8.5]) {
      el(c, q, 1, 2.5, 3, "#39454a");
      el(c, q + 0.5, 0.6, 0.8, 0.8, "#dfe8e2");
    }
    line(c, "#5f6f6c", 1.3, 2, 7.6, 4, 7, 6, 7.6);
    line(c, "rgba(110,160,170,0.75)", 1.6, -1.5, 4, -2, 8.5);
    line(c, "rgba(110,160,170,0.75)", 1.6, 8.5, 4, 9, 8.5);
  }
  path(c, HAIR, "M-14.4 2 Q-17 -15 0 -15.6 Q17 -15 14.4 3 L12 -3 L10 3 L7.5 -4 L5 1.6 L2 -4.6 L-1 2 L-4 -3 L-7 6 L-9 -1z");
  path(c, HAIR2, "M-9 -10 Q-1 -15 8 -11 Q0 -12 -9 -10z");
  c.restore();
  carry?.();
  if (h.mode === "hug") {
    reachArm(c, 5, sleeve + 3, 25, -25, true);
    reachArm(c, 5, sleeve + 5, 20, -17, true);
  } else if (sit) {
    line(c, PALE, 3.8, 5, sleeve, 14, -19, 8, -15);
    line(c, GOWN, 6, 5, sleeve, 10, sleeve + 3);
  } else if (mad) reachArm(c, 6, sleeve, 31, -29 - s * 4, true);
  else if (cry) reachArm(c, 6, sleeve, 20, -9 - bob, true);
  else reachArm(c, 6, sleeve, 32, -20 + bob, true);
}

const SHELL = "#c2563f",
  SHELL2 = "#8e3a30",
  SHELL3 = "#e08a62";
function claw(c: Ctx, x: number, y: number, a: number, k: number, open: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(k, k);
  el(c, 4, 0, 7, 5.6, SHELL);
  path(c, SHELL, `M6 -4 Q18 ${-11 - open * 5} 21 ${-1 - open * 4} Q14 ${-4 - open * 2} 8 1z`);
  path(c, SHELL2, `M6 4 Q16 ${8 + open * 4} 20 ${1 + open * 3} Q13 ${2 + open} 8 0z`);
  el(c, 2, -2, 3, 1.8, SHELL3);
  c.restore();
}
/** 도둑게: 보석함을 등딱지로 쓴다. 숨어 있을 때도 가끔 다리 끝이 나온다 */
function drawCrab(c: Ctx, h: Thing, t: number, carry?: () => void): void {
  const hide = h.mode === "chest",
    peek = hide ? Math.max(0, Math.sin(t * 0.8 + h.id * 2) - 0.86) * 7 : 1,
    up = hide ? peek * 3 : 8 + Math.abs(Math.sin(h.step * 2)) * 1.6 * h.moving,
    wave = Math.sin(t * 5);
  el(c, 0, 0, 18, 3.6, "rgba(3,3,8,0.5)");
  if (h.mode === "flip") {
    c.translate(0, -30);
    c.rotate(Math.PI + Math.sin(t * 7) * 0.09);
    c.translate(0, 0);
  }
  const flip = h.mode === "flip";
  if (peek > 0.02)
    for (const side of [-1, 1])
      for (let q = 0; q < 3; q++) {
        const w = flip ? Math.sin(t * 13 + q * 1.7 + side) * 5 : Math.sin(h.step * 2 + q * 2.1 + (side > 0 ? 1 : 0)) * 4 * h.moving,
          x = side * (7 + q * 4),
          out = side * (14 + q * 5) * Math.min(1, peek),
          foot = flip ? 9 + w : -Math.max(0, w) * 0.6;
        line(c, q === 1 ? SHELL : SHELL2, 3.2, x, -up - 1, x + out * 0.55, -up - 7 * Math.min(1, peek), x + out * 0.72 + (flip ? 0 : w), foot);
      }
  if (!hide) {
    el(c, 0, -up - 1, 15, 5.5, SHELL2);
    const e = h.face * 6;
    for (const q of [-3.5, 3.5]) {
      line(c, SHELL2, 2, e + q, -up - 4, e + q * 1.5, -up - 9 + (flip ? 14 : 0));
    }
  }
  c.save();
  c.translate(0, -up);
  drawGood(c, "jewel", 0, 0, hide ? 0 : Math.sin(h.step * 2) * 0.05 * h.moving, false);
  c.restore();
  if (hide) {
    if (peek > 0.3)
      for (const q of [-4, 4]) {
        el(c, q, -up - 14, 1.7, 1.7, "#120b10");
        el(c, q + 0.5, -up - 14.5, 0.6, 0.6, "#fff0c4");
      }
    return;
  }
  const e = h.face * 7;
  for (const q of [-5, 5]) {
    line(c, SHELL, 2.2, e + q * 0.6, -up - 3, e + q, -up - 12);
    el(c, e + q, -up - 13.5, 3.4, 3.4, "#f0e4cc");
    el(c, e + q + h.face, -up - 13.5, 1.6, 1.6, "#1a1016");
  }
  carry?.();
  const lift = h.item ? -0.95 : h.mode === "flee" && h.t < 0.7 ? -0.5 : -0.1;
  claw(c, 15, -up - 4, lift - (h.item ? 0.35 : 0) + wave * 0.05, h.face > 0 ? 1.15 : 0.8, h.mode === "flee" && h.t < 0.7 ? 1 : 0.35 + wave * 0.2);
  c.save();
  c.scale(-1, 1);
  claw(c, 15, -up - 4, lift - (h.item ? 0.35 : 0) - wave * 0.05, h.face > 0 ? 0.8 : 1.15, h.mode === "flee" && h.t < 0.7 ? 1 : 0.35 - wave * 0.2);
  c.restore();
}

/** 장어: 지나온 길(trail, 앞이 머리)을 따라 몸이 이어진다 */
export function drawEel(c: Ctx, h: Thing, trail: readonly P[], t: number): void {
  if (trail.length < 4) return;
  const hunt = h.mode === "hunt",
    n = trail.length,
    w = (i: number) => (i < 3 ? 11 + i : 14 * (1 - i / n) ** 0.7 + 2.5),
    at = (i: number): P => {
      const p = trail[i],
        q = trail[Math.min(n - 1, i + 1)],
        o = trail[Math.max(0, i - 1)],
        dx = q.x - o.x,
        dy = q.y - o.y,
        m = Math.hypot(dx, dy) || 1,
        a = Math.sin(t * (hunt ? 9 : 4.5) - i * 0.62) * Math.min(1, i / 4) * 7;
      return { x: p.x - (dy / m) * a, y: p.y + (dx / m) * a };
    };
  const body = trail.map((_, i) => at(i)),
    edge = (k: number, more: number): P[] =>
      body.map((p, i) => {
        const q = body[Math.min(n - 1, i + 1)],
          o = body[Math.max(0, i - 1)],
          dx = q.x - o.x,
          dy = q.y - o.y,
          m = Math.hypot(dx, dy) || 1,
          r = w(i) * k + more * Math.sin((i / n) * Math.PI);
        return { x: p.x - (dy / m) * r, y: p.y + (dx / m) * r };
      });
  const fill = (f: string, a: P[], b: P[]) => {
      c.fillStyle = f;
      c.beginPath();
      for (const p of a) c.lineTo(p.x, p.y);
      for (const p of [...b].reverse()) c.lineTo(p.x, p.y);
      c.closePath();
      c.fill();
    },
    flipY = trail[0].x < trail[3].x ? 1 : -1;
  // 등지느러미 → 몸 → 배
  fill("#1c3a3c", edge(0.6 * flipY, 9 * flipY), body);
  fill("#2a4a46", edge(0.7, 0), edge(-0.7, 0));
  fill("#7d8f6b", edge(-0.66 * flipY, 0), edge(-0.2 * flipY, 0));
  for (let i = 4; i < n - 3; i += 3) el(c, body[i].x, body[i].y, w(i) * 0.22, w(i) * 0.22, "#3b615a");
  const a = Math.atan2(body[0].y - body[2].y, body[0].x - body[2].x),
    open = hunt ? 0.35 + Math.abs(Math.sin(t * 5)) * 0.35 : 0.1;
  c.save();
  c.translate(body[0].x, body[0].y);
  c.rotate(a);
  if (Math.cos(a) < 0) c.scale(1, -1);
  c.save();
  c.rotate(open * 0.7);
  path(c, "#223d3a", "M-9 1 Q8 12 27 6 L26 1 L-6 -2z");
  for (let q = 0; q < 6; q++) path(c, "#e7e3cd", `M${3 + q * 4} 4 l1.6 -7 l2 7z`);
  c.restore();
  c.save();
  c.rotate(-open * 0.55);
  if (open > 0.2) path(c, "#4a141a", "M-7 3 L26 3 L6 -3z");
  path(c, "#2a4a46", "M-10 -9 Q8 -16 28 -3 Q30 1 25 2 L-8 5z");
  path(c, "#3b615a", "M-8 -8 Q8 -14 24 -4 Q8 -8 -8 -4z");
  for (let q = 0; q < 6; q++) path(c, "#e7e3cd", `M${4 + q * 4} 0 l1.6 8 l2 -8z`);
  el(c, 8, -6, 4.2, 4.2, "#d9e6b0");
  el(c, 9.4, -6, 1.3, 3.2, "#10160f");
  c.restore();
  c.restore();
}
/** 해파리 등: 천장 고리에 매달린 등인 줄 알지만 다리가 늘었다 줄었다 한다. (0, 0) 이 천장 */
function drawJelly(c: Ctx, h: Thing, t: number, tilt: number): void {
  const off = h.stun > 0,
    pump = Math.sin(t * 1.35 + h.phase),
    w = 18 + pump * 1.6,
    b = BELL_Y;
  c.rotate(-tilt * 0.8);
  line(c, "#3d4754", 2, 0, 0, 0, b - 12);
  el(c, 0, 1, 6, 3, "#3d4754");
  c.strokeStyle = "#6b7480";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, b - 14, 3.4, 0, TAU);
  c.stroke();
  for (let q = -2; q <= 2; q++) {
    const L = h.len * (1 - Math.abs(q) * 0.09);
    c.strokeStyle = off ? "#4a5a66" : q % 2 ? "#8fd6d6" : "#d99fc4";
    c.lineWidth = q % 2 ? 1.8 : 2.6;
    c.lineCap = "round";
    c.beginPath();
    for (let k = 0; k <= 8; k++) {
      const v = k / 8;
      c.lineTo(q * 5.4 + Math.sin(t * 3 + v * 5 + q) * 3.4 * v, b + 4 + L * v + 6 * v);
    }
    c.stroke();
    if (!off) el(c, q * 5.4 + Math.sin(t * 3 + 5 + q) * 3.4, b + 10 + L, 2, 2, "#e9fbff");
  }
  const col = off ? ["#3c4a56", "#53626e", "#2f3a45"] : ["#4fa3ad", "#93dcdc", "#d99fc4"];
  path(
    c,
    col[0],
    `M${-w} ${b + 5} Q${-w - 1} ${b - 14} 0 ${b - 14} Q${w + 1} ${b - 14} ${w} ${b + 5} Q${w * 0.75} ${b + 10} ${w * 0.5} ${b + 5} Q${w * 0.25} ${b + 10} 0 ${b + 5} Q${-w * 0.25} ${b + 10} ${-w * 0.5} ${b + 5} Q${-w * 0.75} ${b + 10} ${-w} ${b + 5}z`,
  );
  path(c, col[1], `M${-w + 4} ${b} Q${-w + 4} ${b - 11} -1 ${b - 11} Q${-w + 10} ${b - 6} ${-w + 9} ${b + 1}z`);
  el(c, 0, b - 1, 6.5, 4.6, col[2]);
  if (!off) el(c, 0, b - 2, 3, 2.2, "#fff4f4");
}
export function drawThing(c: Ctx, h: Thing, t: number, tilt: number, carry?: () => void): void {
  c.save();
  c.translate(h.x, h.y);
  if (h.kind === "child") drawChild(c, h, t, carry);
  else if (h.kind === "crab") drawCrab(c, h, t, carry);
  else if (h.kind === "jelly") drawJelly(c, h, t, tilt);
  c.restore();
}

/** 아이에게 안긴 순간 (p 0~1): 젖은 얼굴이 코앞까지 와서 고개를 들고, 작은 손이 양쪽에서 감싼다 */
export function drawEmbrace(c: Ctx, w: number, h: number, p: number, t: number): void {
  c.fillStyle = `rgba(3,3,7,${Math.min(1, p * 6)})`;
  c.fillRect(0, 0, w, h);
  if (p > 0.7) return;
  const q = Math.min(1, p / 0.45),
    e = q * q * (3 - 2 * q),
    z = Math.min(w, h),
    r = z * (0.17 + e * 0.27),
    up = Math.min(1, Math.max(0, (p - 0.2) / 0.16));
  c.save();
  c.translate(w / 2 + Math.sin(t * 60) * z * 0.004 * q, h * (0.56 - e * 0.1));
  c.rotate(0.12 - up * 0.2);
  c.scale(r / 14, r / 14);
  path(c, GOWN2, "M-16 60 Q-15 12 0 11 Q15 12 16 60z");
  path(c, HAIR, "M-15 -3 Q-22 20 -17 44 L-12 30 L-9 40 L-6 10 H7 L10 36 L14 24 L17 40 Q20 14 15 -3z");
  el(c, 0, 0, 13.6, 13.4, PALE);
  el(c, 0, 5, 10, 7.4, "#c4cfc8");
  const gape = up * 5.4;
  el(c, 0, 7.2, 2.6 + up * 1.6, 0.8 + gape, VOID);
  for (const x of [-5, 5]) {
    el(c, x, -1, 3.4, 1.4 + up * 3, VOID);
    el(c, x, -1 + up * 0.4, 0.9 * up, 0.9 * up, "#f1f6f1");
    line(c, "rgba(30,40,46,0.7)", 1.1, x, 2 + up, x - 0.4, 7, x + 0.3, 11);
  }
  path(c, HAIR, "M-14.6 3 Q-17 -16 0 -16 Q17 -16 14.6 4 L12.4 -5 L10.6 2 L8 -6 L5.4 -2.6 L2 -8 L-1.4 -2 L-4 -7 L-7 0 L-9.6 -5z");
  c.restore();
  const g = Math.min(1, Math.max(0, (p - 0.24) / 0.2)),
    k = g * g * (3 - 2 * g);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(w / 2 + side * w * (0.72 - k * 0.34), h * (0.8 - k * 0.14));
    c.scale(-side * (z / 330), z / 330);
    c.rotate(-0.35);
    line(c, GOWN2, 58, -190, 90, -70, 34);
    line(c, PALE2, 34, -84, 40, -8, 4);
    el(c, 8, 0, 26, 24, PALE);
    for (let f = 0; f < 4; f++) line(c, f % 2 ? PALE : "#c4cfc8", 13, 14, -14 + f * 10, 46 + (f % 3) * 4, -26 + f * 15, 66 - f * 3, -20 + f * 14);
    line(c, PALE, 13, 2, -14, 16, -44);
    c.restore();
  }
  drawGlowImage(
    c,
    glowImage([
      [0, "rgba(2,2,6,0)"],
      [0.5, "rgba(2,2,6,0.1)"],
      [0.85, "rgba(2,2,6,0.8)"],
      [1, "rgba(2,2,6,0)"],
    ]),
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.72,
  );
}
/** 장어에게 물린 순간: 검은 물 아래에서 이빨이 위아래로 닫힌다 */
export function drawBite(c: Ctx, w: number, h: number, p: number, t: number): void {
  c.fillStyle = `rgba(4,14,18,${Math.min(1, p * 6)})`;
  c.fillRect(0, 0, w, h);
  if (p > 0.68) {
    c.fillStyle = "#020305";
    c.fillRect(0, 0, w, h);
    return;
  }
  const q = Math.min(1, p / 0.5),
    near = 0.4 + Math.min(1, p / 0.28) * 0.6,
    shut = Math.max(0, (q - 0.5) / 0.5) ** 2,
    cx = w / 2 + Math.sin(t * 57) * w * 0.006,
    gap = h * (0.36 - shut * 0.37) * near + h * 0.01,
    z = Math.min(w, h);
  drawGlowImage(
    c,
    glowImage([
      [0, "rgba(96,20,28,0.95)"],
      [0.5, "rgba(56,14,22,0.7)"],
      [1, "rgba(20,10,16,0)"],
    ]),
    cx,
    h / 2,
    z * 0.7 * near,
  );
  for (const side of [-1, 1]) {
    c.save();
    c.translate(cx, h / 2);
    c.scale(1, side);
    const W2 = w * 0.78 * (0.6 + near * 0.6),
      n = 7;
    path(c, side < 0 ? "#21413e" : "#1a3432", `M${-W2} ${h} V${gap + z * 0.24} Q0 ${gap - z * 0.02} ${W2} ${gap + z * 0.24} V${h}z`);
    path(
      c,
      "#7a2a34",
      `M${-W2 * 0.9} ${gap + z * 0.22} Q0 ${gap - z * 0.02} ${W2 * 0.9} ${gap + z * 0.22} Q0 ${gap + z * 0.05} ${-W2 * 0.9} ${gap + z * 0.22}z`,
    );
    for (let k = 0; k < n; k++) {
      const u = ((k + (side < 0 ? 0.5 : 0.02)) / n) * 2 - 1,
        x = u * W2 * 0.72,
        y = gap + z * 0.012 + u * u * z * 0.13,
        L = z * (0.19 - Math.abs(u) * 0.06) * (k % 2 ? 0.8 : 1),
        b = z * 0.034;
      path(
        c,
        "#ece7d0",
        `M${x - b} ${y + z * 0.03} Q${x - b * 0.3} ${y - L * 0.5} ${x - u * b} ${y - L} Q${x + b * 0.6} ${y - L * 0.4} ${x + b} ${y + z * 0.03}z`,
      );
      path(
        c,
        "#bcb898",
        `M${x + b * 0.2} ${y + z * 0.03} Q${x + b * 0.5} ${y - L * 0.4} ${x - u * b} ${y - L} Q${x + b * 0.6} ${y - L * 0.4} ${x + b} ${y + z * 0.03}z`,
      );
    }
    if (side < 0)
      for (const e of [-1, 1]) {
        el(c, e * W2 * 0.42, gap + z * 0.3, z * 0.062, z * 0.062, "#d9e6b0");
        el(c, e * W2 * 0.42, gap + z * 0.3, z * 0.018, z * 0.05, "#10160f");
      }
    c.restore();
  }
  for (let k = 0; k < 14; k++) {
    const a = (k * 0.618) % 1;
    el(c, a * w, h * (1.05 - ((p * 1.6 + k * 0.37) % 1.1)), z * (0.006 + (k % 4) * 0.004), z * (0.006 + (k % 4) * 0.004), "rgba(150,205,210,0.35)");
  }
}
/** 만난 것 칸에 쓸 작은 그림: 발밑이 가운데 아래 */
export function faceCanvas(draw: (c: Ctx) => void, w: number, up: number, size: number): HTMLCanvasElement {
  const c = document.createElement("canvas"),
    k = Math.min(size / w, size / up) * 2;
  c.width = c.height = size * 2;
  c.style.width = c.style.height = `${size}px`;
  const g = c.getContext("2d")!;
  g.setTransform(k, 0, 0, k, size, size * 2 - 5 * k);
  draw(g);
  return c;
}
