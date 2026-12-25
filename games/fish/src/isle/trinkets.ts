import { drawBaked, type Box } from "../bake";
import { oval, SHADE, SNOW, stroke, type C } from "./brush";
import { bow, gift } from "./festive";
import { TRINKETS, type Trinket } from "./sites";

/** 광장의 작은 장식: 장작더미 · 코코아 탁자 · 선물 썰매 · 눈오리 · 등불 · 가게 앞 포인세티아 (자리는 sites.ts) */
const WARM = SHADE.warm;

function logs(c: C) {
  oval(c, 4, 0, 44, 10, WARM);
  for (const [x, y] of [[-24, -10], [0, -10], [24, -10], [-12, -28], [12, -28]]) {
    oval(c, x, y, 12.5, 11.5, "#a8714a"); oval(c, x, y, 10, 9.2, "#efcb98");
    c.strokeStyle = "#d3a26c"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + 0.5, y, 5.4, 4.8, 0, 0, 7); c.stroke();
  }
  const cap = (up: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(-25, -33 + up); c.quadraticCurveTo(-24, -43 + up, -11, -43 + up); c.quadraticCurveTo(0, -39 + up, 12, -43 + up); c.quadraticCurveTo(25, -43 + up, 25, -33 + up); c.quadraticCurveTo(18, -36 + up, 11, -35 + up); c.quadraticCurveTo(0, -29 + up, -11, -35 + up); c.quadraticCurveTo(-19, -36 + up, -25, -33 + up); c.fill(); };
  cap(2.5, SNOW.side); cap(0, SNOW.hi);
}
export function mug(c: C, x: number, y: number, col: string) {
  c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.arc(x + 7, y - 6, 3.4, 0, 7); c.stroke();
  c.fillStyle = col; c.beginPath(); c.roundRect(x - 7, y - 12, 14, 13, [2, 2, 5, 5]); c.fill();
  oval(c, x, y - 12, 7, 2.8, "#fffaf0"); oval(c, x, y - 11.8, 5.6, 2, "#8d5a3c");
  oval(c, x - 1.8, y - 12.6, 2.2, 1.6, "#ffffff"); oval(c, x + 2, y - 12.1, 2, 1.5, "#fff1e6");
}
export const MUGS = [[-14, -33, "#5bb07f"], [12, -36, "#6db0e0"]] as const;
/** 김 한 가닥: 구불구불 올라가며 옅어진다 (k 0~1 로 어긋나게) */
function wisp(c: C, x: number, y: number, t: number, k: number) {
  const base = c.globalAlpha, u = (t * 0.32 + k) % 1, v = y - u * 18, w = 3.4 * Math.sin(t * 2 + k * 6);
  c.strokeStyle = "#ffffff"; c.lineWidth = 2.2; c.lineCap = "round";
  c.globalAlpha = base * 0.85 * Math.sin(Math.PI * u);
  c.beginPath(); c.moveTo(x, v); c.bezierCurveTo(x - w, v - 4, x + w, v - 7, x + w * 0.4, v - 11); c.stroke();
  c.globalAlpha = base;
}
/** 코코아 김: 컵마다 두 가닥이 번갈아 */
const steam = (c: C, t: number) => MUGS.forEach(([x, y], m) => { for (const k of [0, 0.5]) wisp(c, x, y - 15, t, k + m * 0.27); });
function cocoa(c: C) {
  oval(c, 4, 1, 34, 10, WARM);
  c.fillStyle = "#a06a43"; c.beginPath(); c.roundRect(-5, -24, 10, 24, 2); c.fill(); oval(c, 0, -1, 15, 5, "#a06a43");
  // 늘어진 식탁보
  c.fillStyle = "#e8655c"; c.beginPath(); c.moveTo(-33, -34); c.lineTo(-31, -20);
  for (let i = 0; i < 6; i++) { const x = -31 + i * 10.33, dip = 7 * Math.sin(((i + 0.5) / 6) * Math.PI); c.quadraticCurveTo(x + 5.2, -11 + dip, x + 10.33, -20 + 7 * Math.sin(((i + 1) / 6) * Math.PI)); }
  c.lineTo(33, -34); c.closePath(); c.fill();
  oval(c, 0, -34, 33, 12, "#f28177"); oval(c, 0, -34.5, 27, 9.2, "#fff6e4");
  for (const [x, y, col] of MUGS) mug(c, x, y, col);
  oval(c, 2, -28.5, 9, 3.4, "#ffffff"); oval(c, -1.5, -30, 3.8, 2.4, "#d99a58"); oval(c, 4.5, -29.6, 3.8, 2.4, "#e4ab6a");
}
function sled(c: C) {
  oval(c, 2, 2, 50, 9, WARM);
  const run = (up: number, col: string) => { c.strokeStyle = col; c.lineWidth = 4.4; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(-40, -up); c.lineTo(32, -up); c.bezierCurveTo(50, -up, 53, -24 - up, 40, -23 - up); c.stroke(); };
  run(8, "#c44f49"); run(0, "#e8655c");
  for (const x of [-28, 0, 26]) stroke(c, "#c44f49", 4, x, -2, x, -15);
  c.fillStyle = "#a9744a"; c.beginPath(); c.roundRect(-42, -19, 82, 7, 3); c.fill();
  c.fillStyle = "#cf9a68"; c.beginPath(); c.roundRect(-42, -23, 82, 7, 3); c.fill();
  gift(c, -22, -21, 27, "#6bbf8b", "#ffe08a"); gift(c, 10, -21, 24, "#ef7a6d", "#fff3d6"); gift(c, -5, -42, 18, "#6fb4e6", "#fff3d6");
}
/** 눈오리 */
function duck(c: C) {
  oval(c, 1, 0, 14, 4, WARM);
  const body = (dy: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(-15, -15 + dy); c.quadraticCurveTo(-9, -12 + dy, -2, -13 + dy); c.quadraticCurveTo(12, -14 + dy, 12, -6 + dy); c.quadraticCurveTo(10, 1 + dy, 0, 1 + dy); c.quadraticCurveTo(-14, 1 + dy, -15, -15 + dy); c.fill(); };
  body(0, SNOW.side); oval(c, 6, -18, 7.6, 7.2, SNOW.side);
  body(-1.6, SNOW.hi); oval(c, 5.4, -19, 7.2, 6.8, SNOW.hi);
  c.fillStyle = "#ffa952"; c.beginPath(); c.ellipse(13.6, -17.4, 4, 2.2, 0.1, 0, 7); c.fill();
  oval(c, 8, -20.4, 1.4, 1.8, "#5a4a48"); oval(c, 4.6, -16.6, 2, 1.3, "#ffcdc6");
}
function lantern(c: C) {
  const g = c.createRadialGradient(0, -20, 4, 0, -20, 46);
  g.addColorStop(0, "rgba(255,205,105,0.55)"); g.addColorStop(1, "rgba(255,215,130,0)");
  c.fillStyle = g; c.fillRect(-46, -66, 92, 92);
  oval(c, 2, 1, 15, 5, WARM);
  c.strokeStyle = "#7c5a48"; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -45, 5, 0, 7); c.stroke();
  c.fillStyle = "#ffe7a3"; c.beginPath(); c.roundRect(-9, -33, 18, 29, 2); c.fill();
  oval(c, 0, -15, 4.2, 7.5, "#ffb648"); oval(c, 0, -13, 2.2, 4.4, "#fff6cf");
  c.fillStyle = "#7c5a48"; for (const x of [-11, 8]) c.fillRect(x, -34, 3, 31);
  c.beginPath(); c.roundRect(-13, -5, 26, 6, 2.5); c.fill();
  c.beginPath(); c.moveTo(-14, -32); c.lineTo(-6, -42); c.lineTo(6, -42); c.lineTo(14, -32); c.closePath(); c.fill();
  c.fillStyle = SNOW.hi; c.beginPath(); c.moveTo(-12.5, -34.5); c.quadraticCurveTo(-8, -45, 0, -44.5); c.quadraticCurveTo(8, -45, 12.5, -34.5); c.quadraticCurveTo(8, -37.5, 5, -35.5); c.quadraticCurveTo(0, -38.5, -5, -35.5); c.quadraticCurveTo(-9, -37.5, -12.5, -34.5); c.fill();
  bow(c, 0, -31, 0.55, "#e8655c");
}
function flower(c: C) {
  oval(c, 2, 0, 12, 4, WARM);
  c.fillStyle = "#fff3dc"; c.beginPath(); c.moveTo(-9, -13); c.lineTo(9, -13); c.lineTo(6.5, 1); c.lineTo(-6.5, 1); c.closePath(); c.fill();
  c.fillStyle = "#e9cfa6"; c.beginPath(); c.moveTo(3, -13); c.lineTo(9, -13); c.lineTo(6.5, 1); c.lineTo(2, 1); c.closePath(); c.fill();
  for (const [x, y, a] of [[-10, -16, 0.4], [10, -16, -0.4], [-7, -24, 1], [8, -24, -1], [0, -14, 0]]) oval(c, x, y, 7, 3.6, "#4f9f68", a);
  for (const [n, R, col] of [[6, 6.6, "#dd554f"], [5, 3.8, "#f47c70"]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R; oval(c, Math.cos(a) * R, -20 + Math.sin(a) * R * 0.85, 5.2 * (R / 6.6) + 1, 2.7, col, a); }
  oval(c, 0, -20, 2.2, 2, "#ffd76a");
}

const ART: Record<Trinket["kind"], { box: Box; paint: (c: C) => void }> = {
  logs: { box: { x: -44, y: -48, w: 96, h: 62 }, paint: logs },
  cocoa: { box: { x: -36, y: -72, w: 78, h: 86 }, paint: cocoa },
  sled: { box: { x: -52, y: -72, w: 108, h: 86 }, paint: sled },
  duck: { box: { x: -20, y: -30, w: 40, h: 38 }, paint: duck },
  lantern: { box: { x: -48, y: -68, w: 96, h: 96 }, paint: lantern },
  flower: { box: { x: -20, y: -36, w: 40, h: 44 }, paint: flower },
};
/** 등불 불빛 자리 */
export const LANTERN_LIGHTS = TRINKETS.filter((o) => o.kind === "lantern").map((o) => ({ x: o.x, y: o.y - 18 }));
export function drawTrinket(c: C, o: Trinket, t: number): void {
  const { box, paint } = ART[o.kind];
  c.save();
  c.translate(o.x, o.y);
  c.scale(o.s, o.s);
  drawBaked(c, o.kind, box, paint, 1 / o.s);
  if (o.kind === "cocoa") steam(c, t);
  c.restore();
}
