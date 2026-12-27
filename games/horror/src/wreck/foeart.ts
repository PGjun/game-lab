import { drawGlowImage, glowImage } from "@party/fish/glow";
import { type Ctx, el, line, path, rr, TAU } from "./brush";
import type { Listener } from "./listener";

/** 듣는 것: 얼굴 자리에 놋쇠 나팔이 달린 키 큰 선장. 젖은 외투, 무릎까지 오는 팔, 한쪽은 나무다리 */
const COAT = "#1f2a38",
  COAT2 = "#2c3a4b",
  DARK = "#121823",
  SKIN = "#8b9c98",
  SKIN2 = "#6d7f7c",
  BRASS = "#a87c3b",
  BRASS2 = "#d3a859",
  BRASS3 = "#6f4e24";
/** 나팔: (0,0) 이 목. 입이 오른쪽을 본다 */
function horn(c: Ctx, open: number, red: number): void {
  path(c, BRASS3, "M-7 4 Q-9 -13 3 -17 L18 -14 L17 -6 Q4 -9 5 5z");
  path(c, BRASS, "M-5 4 Q-7 -10 4 -14 L18 -12 L17 -8 Q2 -11 2 5z");
  path(c, BRASS, `M14 -15 Q26 -16 36 ${-27 - open * 5} L38 ${7 + open * 5} Q26 -4 14 -5z`);
  path(c, BRASS2, `M14 -15 Q26 -16 36 ${-27 - open * 5} L37 -14 Q26 -12 14 -12z`);
  el(c, 38, -10, 7 + open * 1.5, 18 + open * 5, BRASS2);
  el(c, 39, -10, 5 + open * 1.4, 15 + open * 5, "#241017");
  el(c, 39.5, -10, 3 + open, 9 + open * 4, red > 0.05 ? `rgba(190,40,30,${red})` : "#120609");
}
function hand(c: Ctx, x: number, y: number, a: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  el(c, 0, 2, 4.4, 5.4, SKIN);
  for (let k = -1; k <= 1; k++) line(c, SKIN, 2.2, k * 3, 4, k * 4.4, 11, k * 3.6, 16);
  c.restore();
}
export function drawListener(c: Ctx, f: Listener, t: number, stoop: number): void {
  const rush = f.mode === "rush" && f.t > 0.55,
    hear = f.mode === "hush" || f.mode === "search" || f.mode === "notice",
    walk = Math.min(1, f.moving),
    s = Math.sin(f.step),
    k = Math.cos(f.step),
    breathe = Math.sin(t * 1.3) * 1.2;
  const lean = (rush ? 0.42 : hear ? 0.13 : 0.09) + stoop * 0.5 + (f.stun > 0 ? 0.8 : 0),
    twitch = rush ? Math.sin(t * 40) * 1.4 : 0;
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.face, 1);
  el(c, 0, 0, 25, 4.5, "rgba(3,3,8,0.55)");
  const hip = -58 + Math.abs(k) * 2 * walk + stoop * 9;
  const st = (rush ? 21 : 13) * walk;
  // 다리: 뒤는 나무다리, 앞은 장화
  line(c, DARK, 8, -4, hip, -5 - s * st, -26);
  line(c, "#6d4a35", 5.5, -5 - s * st, -27, -6 - s * st * 1.35, Math.min(-1, -1 - Math.max(0, k) * 9 * walk));
  rr(c, -10 - s * st, -31, 11, 7, 2, BRASS3);
  line(c, DARK, 9, 5, hip, 7 + s * st, -28, 4 + s * st * 1.3, Math.min(-5, -6 - Math.max(0, -k) * 9 * walk));
  rr(c, -3 + s * st * 1.3, Math.min(-9, -9 - Math.max(0, -k) * 9 * walk), 18, 9, 4, "#0c1018");
  c.translate(0, hip);
  c.rotate(lean);
  c.translate(0, breathe * 0.4);
  // 뒤쪽 팔
  const sway = s * 0.35 * walk,
    arm = (x: number, up: number, front: boolean) => {
      const y = -50,
        ex = x + Math.sin(up) * 34,
        ey = y + Math.cos(up) * 34,
        fold = rush ? 0.35 : hear ? 0.5 : 0.12,
        hx = ex + Math.sin(up + fold) * 36,
        hy = ey + Math.cos(up + fold) * 36;
      line(c, front ? COAT2 : DARK, 9, x, y, ex, ey, hx, hy);
      line(
        c,
        front ? "#a0814c" : BRASS3,
        9.6,
        hx - Math.sin(up + fold) * 5,
        hy - Math.cos(up + fold) * 5,
        hx - Math.sin(up + fold) * 3,
        hy - Math.cos(up + fold) * 3,
      );
      hand(c, hx, hy, -(up + fold));
    };
  arm(-6, rush ? 1.35 + s * 0.2 : -sway + 0.05, false);
  // 외투: 넓은 어깨에서 해진 밑단까지
  const flap = Math.sin(t * 2.1) * 2 + (rush ? -13 : -4 * walk);
  path(c, COAT, `M-17 -54 Q-3 -64 13 -55 Q18 -30 15 0 L${20 + flap * 0.3} 27 L12 21 L7 31 L0 23 L-7 32 L-13 23 L${-24 + flap} 30 Q-21 -10 -17 -54z`);
  path(c, COAT2, `M2 -59 Q11 -58 13 -55 Q18 -30 15 0 L${20 + flap * 0.3} 27 L12 21 L7 31 Q6 -12 2 -59z`);
  for (let q = 0; q < 4; q++) el(c, 9, -42 + q * 13, 2, 2, BRASS2);
  path(c, "#33524d", "M-15 -50 q-5 16 -1 28 q4 -9 4 -27z");
  path(c, "#3f625b", "M-8 -55 q-2 20 2 33 q4 -13 3 -34z");
  rr(c, -19, -57, 13, 5, 2, "#a0814c");
  // 목과 나팔
  line(c, SKIN2, 8, 1, -56, 6, -69);
  c.save();
  c.translate(7 + twitch, -70 + (rush ? twitch : 0));
  c.rotate((f.mode === "roam" ? Math.sin(t * 1.1) * 0.12 + 0.12 : 0) + f.head * 0.75 - lean * 0.7);
  horn(c, rush ? 1.5 + Math.sin(t * 30) * 0.5 : hear ? 0.5 : 0, rush ? 0.95 : hear ? 0.35 + Math.sin(t * 5) * 0.12 : 0);
  // 비뚤어진 모자
  c.translate(1, -15);
  c.rotate(-0.24);
  rr(c, -14, -5, 26, 7, 3, DARK);
  path(c, "#a9a493", "M-17 -5 Q-18 -17 0 -17 Q17 -16 14 -5z");
  path(c, "#c9c4b0", "M-4 -17 Q17 -17 14 -5 H-1z");
  el(c, 5, -9, 3.4, 3.4, BRASS2);
  path(c, "#33524d", "M-15 -5 q-6 9 -2 19 q4 -6 6 -18z");
  c.restore();
  arm(7, rush ? 1.55 - s * 0.2 : hear ? 0.75 + Math.sin(f.t * 1.4) * 0.15 : sway + 0.12, true);
  c.restore();
}
/** 화면을 움켜쥐는 큰 손: (0,0) 이 손목, 위로 뻗는다 */
function claw(c: Ctx, k: number, t: number): void {
  c.scale(k, k);
  path(c, DARK, "M-30 120 L-19 10 Q0 -4 19 10 L34 120z");
  path(c, "#a0814c", "M-21 22 Q0 9 21 22 L22 33 Q0 19 -22 33z");
  path(c, SKIN2, "M-15 14 Q-24 -18 -17 -38 Q0 -50 18 -37 Q24 -14 15 14z");
  path(c, SKIN, "M-15 10 Q-23 -18 -16 -37 Q-4 -45 4 -44 Q-9 -20 -5 10z");
  for (let q = 0; q < 4; q++) {
    const x = -14 + q * 9.6,
      b = Math.sin(t * 9 + q) * 2;
    line(c, SKIN2, 8.4, x, -36, x * 1.35, -66 - (q % 3) * 5, x * 1.1 + b, -96 - (q === 1 || q === 2 ? 11 : 0));
    line(c, SKIN, 3.4, x - 2, -38, x * 1.35 - 2, -66 - (q % 3) * 5, x * 1.1 + b - 1.6, -94 - (q === 1 || q === 2 ? 11 : 0));
  }
  line(c, SKIN2, 8.6, 15, -8, 34, -24, 35, -48);
}
/** 잡힌 순간: 나팔 입이 등불 속으로 덮쳐 오고 두 손이 화면을 움켜쥔다 (p 0~1) */
export function drawMaw(c: Ctx, w: number, h: number, p: number, t: number): void {
  c.fillStyle = `rgba(3,2,6,${Math.min(1, p * 16)})`;
  c.fillRect(0, 0, w, h);
  if (p > 0.66) return;
  const q = Math.min(1, p / 0.42),
    z = Math.min(w, h),
    r = z * (0.16 + q * q * 0.6),
    x = w / 2 + Math.sin(t * 71) * z * 0.012 * q,
    y = h * 0.44 + Math.cos(t * 63) * z * 0.012 * q;
  c.save();
  c.translate(x, y);
  c.rotate(-0.1 + Math.sin(t * 47) * 0.03);
  // 어깨와 외투, 뒤로 젖혀진 모자
  path(
    c,
    COAT,
    `M${-r * 2} ${r * 9} L${-r * 1.3} ${r * 2.4} Q${-r * 1.25} ${r * 0.9} 0 ${r * 0.75} Q${r * 1.25} ${r * 0.9} ${r * 1.3} ${r * 2.4} L${r * 2} ${r * 9}z`,
  );
  path(c, "#8d8979", `M${-r * 0.82} ${-r * 0.72} Q${-r * 0.9} ${-r * 1.46} 0 ${-r * 1.46} Q${r * 0.9} ${-r * 1.46} ${r * 0.82} ${-r * 0.72}z`);
  path(c, DARK, `M${-r * 0.9} ${-r * 0.62} Q0 ${-r * 1.14} ${r * 0.9} ${-r * 0.62} L${r * 0.82} ${-r * 0.42} Q0 ${-r * 0.9} ${-r * 0.82} ${-r * 0.42}z`);
  el(c, 0, -r * 1.14, r * 0.13, r * 0.13, BRASS2);
  // 꽃잎처럼 벌어진 나팔: 골마다 밝고 어두운 면
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU,
      b = ((k + 1) / 12) * TAU,
      m = (a + b) / 2,
      lit = Math.sin(m) < 0.15;
    c.fillStyle = lit ? BRASS : "#7f5b2b";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
    c.quadraticCurveTo(Math.cos(m) * r * 1.12, Math.sin(m) * r * 1.12, Math.cos(b) * r * 0.96, Math.sin(b) * r * 0.96);
    c.fill();
    c.fillStyle = lit ? BRASS2 : BRASS3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    c.lineTo(Math.cos(m) * r * 1.0, Math.sin(m) * r * 1.0);
    c.fill();
  }
  const deep = glowImage([
      [0, "rgba(4,1,4,1)"],
      [0.42, "rgba(8,2,5,1)"],
      [0.6, "rgba(56,13,14,0.94)"],
      [0.8, "rgba(60,26,14,0.45)"],
      [1, "rgba(40,20,10,0)"],
    ]),
    pulse = 1 + Math.sin(t * 34) * 0.05;
  drawGlowImage(c, deep, 0, 0, r * 0.98 * pulse);
  c.restore();
  const g = Math.min(1, Math.max(0, (p - 0.1) / 0.22)),
    e = g * g * (3 - 2 * g);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(w / 2 + side * (w * 0.62 - e * w * 0.24), h * (1.12 - e * 0.36));
    c.scale(-side, 1);
    c.rotate(0.42);
    claw(c, z / 215, t + side);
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
