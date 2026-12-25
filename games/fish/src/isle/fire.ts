import { drawBaked } from "../bake";
import { oval, SHADE, stroke, type C } from "./brush";
import { CAMPFIRE } from "./sites";

/** 광장 모닥불과 둘러앉는 통나무 토막 의자 */
const RING = Array.from({ length: 14 }, (_, i) => (i / 14) * 6.283).map((a) => [Math.cos(a) * 51, Math.sin(a) * 28] as const);
const stones = (c: C, front: boolean) => RING.filter(([, b]) => b >= 0 === front).forEach(([a, b], i) => {
  oval(c, a, b + 3, 13, 10, "#b08a72");
  oval(c, a, b, 13, 9.5, i % 2 ? "#dcbda3" : "#d0ae93");
  oval(c, a - 3, b - 3, 6, 3, "#ead2bd");
});
const log = (c: C, x0: number, y0: number, x1: number, y1: number) => {
  stroke(c, "#8a5836", 15, x0, y0 + 2, x1, y1 + 2);
  stroke(c, "#ad7547", 11, x0, y0 - 1, x1, y1 - 1);
  for (const [a, b] of [[x0, y0], [x1, y1]]) { oval(c, a, b, 6.4, 7.4, "#efc894"); oval(c, a, b, 3, 3.6, "#d39f66"); }
};
/** 불꽃 한 겹: 혀 끝이 저마다 일렁인다 */
function flame(c: C, w: number, h: number, dy: number, col: string, a: number, b: number) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-w, dy);
  c.quadraticCurveTo(-w * 1.25, -h * 0.34, -w * 0.58 + b, -h * 0.68);
  c.quadraticCurveTo(-w * 0.5, -h * 0.44, -w * 0.24, -h * 0.44);
  c.quadraticCurveTo(-w * 0.24 + a * 0.5, -h * 0.8, w * 0.1 + a, -h);
  c.quadraticCurveTo(w * 0.14 + a * 0.4, -h * 0.66, w * 0.5, -h * 0.5);
  c.quadraticCurveTo(w * 0.62, -h * 0.62, w * 0.66 - b, -h * 0.74);
  c.quadraticCurveTo(w * 1.25, -h * 0.3, w, dy);
  c.quadraticCurveTo(0, dy + w * 0.42, -w, dy);
  c.fill();
}
export function drawCampfire(c: C, t: number): void {
  c.save();
  c.translate(CAMPFIRE.x, CAMPFIRE.y);
  const box = { x: -68, y: -44, w: 140, h: 88 };
  drawBaked(c, "fire-back", box, (k) => {
    oval(k, 3, 5, 62, 34, "rgba(150,90,50,0.22)");
    oval(k, 0, 0, 50, 28, "#8d6248");
    stones(k, false);
    log(k, -32, 8, 24, -8);
    log(k, 32, 8, -24, -8);
  });
  const f = (k: number) => Math.sin(t * 7 + k) * 0.6 + Math.sin(t * 11 + k * 2.3) * 0.4;
  flame(c, 30, 92 + f(0) * 7, 4, "#f58a45", f(1) * 5, f(2) * 3);
  flame(c, 22, 66 + f(3) * 6, 6, "#ffb14e", f(4) * 4, f(5) * 2.5);
  flame(c, 13, 40 + f(6) * 4, 7, "#ffe08a", f(7) * 2.5, f(8) * 1.5);
  drawBaked(c, "fire-front", box, (k) => { log(k, -20, 13, 20, 15); stones(k, true); });
  // 불티
  c.fillStyle = "#ffb14e";
  for (let k = 0; k < 6; k++) {
    const u = (t * 0.55 + k / 6) % 1;
    c.globalAlpha = 1 - u;
    c.beginPath();
    c.arc((k - 2.5) * 10 + Math.sin(k * 12.9 + t * 2) * 12 * u, -52 - u * 86, 2.6 - u, 0, 7);
    c.fill();
  }
  c.restore();
}

/** 동그랗게 자른 통나무 토막 의자 (앉는 자리 규칙은 world.ts 의 SEATS) */
export function drawStool(c: C, x: number, y: number): void {
  c.save();
  c.translate(x, y);
  drawBaked(c, "stool", { x: -28, y: -32, w: 60, h: 48 }, (k) => {
    const R = 21, B = 11, T = 17;
    oval(k, 4, 2, R + 3, B + 1, SHADE.warm);
    k.save();
    k.beginPath();
    k.moveTo(-R, -T);
    k.lineTo(-R, 0);
    k.ellipse(0, 0, R, B, 0, Math.PI, 0, true);
    k.lineTo(R, -T);
    k.closePath();
    k.fillStyle = "#c08a58";
    k.fill();
    k.clip();
    k.fillStyle = "#d19c69"; k.fillRect(-R, -T, 17, T + B);
    k.fillStyle = "#a97547"; k.fillRect(10, -T, R, T + B);
    k.restore();
    oval(k, 0, -T, R, B, "#d9a773");
    oval(k, 0, -T - 0.5, R - 3, B - 2, "#fbe3b8");
    k.lineWidth = 1.5;
    k.strokeStyle = "#ecc88f";
    for (const s of [0.62, 0.3]) { k.beginPath(); k.ellipse(0, -T - 0.5, (R - 3) * s, (B - 2) * s, 0, 0, 7); k.stroke(); }
  });
  c.restore();
}
