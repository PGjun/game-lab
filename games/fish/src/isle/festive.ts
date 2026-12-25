import { drawBaked } from "../bake";
import { oval, SHADE, SNOW, stroke, type C } from "./brush";
import { pine } from "./plants";
import { GIFTS, LITTLE_TREE, POLES, SNOWMAN } from "./sites";
import { glowBulbs, type Bulb } from "./bulbglow";

/** 모닥불 광장의 크리스마스 장식: 꼬마전구 줄 · 작은 트리 · 선물 · 눈사람. 자리는 sites.ts, 가게에 붙는 장식은 shopdress.ts */
const WARM = SHADE.warm;
export const BULBS = ["#ff7f73", "#ffd35c", "#6cc98b", "#6db9ee"];
/** 전구 줄을 거는 지팡이 사탕 기둥 높이 */
const POLE_H = 196;

export function bow(c: C, x: number, y: number, s: number, col: string) {
  c.fillStyle = col;
  for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 8 * s, y - 13 * s, x + k * 15 * s, y - 6 * s); c.quadraticCurveTo(x + k * 15 * s, y + 6 * s, x, y); c.fill(); }
  oval(c, x, y, 3.8 * s, 3.8 * s, "#ffd9cd");
}
export function bulb(c: C, x: number, y: number, r: number, col: string) {
  c.globalAlpha = 0.28; oval(c, x, y, r * 2.1, r * 2.1, col); c.globalAlpha = 1;
  oval(c, x, y, r, r * 1.25, col);
  oval(c, x - r * 0.3, y - r * 0.45, r * 0.3, r * 0.4, "#fffdf2");
}
function pole(c: C, x: number, y: number) {
  const h = POLE_H;
  oval(c, x + 3, y + 1, 13, 5, WARM);
  c.save();
  c.beginPath(); c.roundRect(x - 5, y - h, 10, h + 2, 5); c.clip();
  c.fillStyle = "#fffaf0"; c.fillRect(x - 6, y - h - 2, 12, h + 6);
  for (let v = y - h - 8; v < y + 8; v += 17) stroke(c, "#ee6f65", 6.5, x - 9, v + 7, x + 9, v - 4);
  c.restore();
  bow(c, x, y - h + 13, 1, "#4fae78");
  oval(c, x, y - h - 1, 7.5, 5, SNOW.hi);
}
type Pt = readonly [number, number];
const ropeOf = ([x0, y0]: Pt, [x1, y1]: Pt) => { const a = y0 - POLE_H + 5, b = y1 - POLE_H + 5; return { x0, x1, a, b, mx: (x0 + x1) / 2, my: (a + b) / 2 + 36 }; };
/** 줄에 매달린 전구 자리와 색 */
const ropeBulbs = (p: Pt, q: Pt, turn: number): Bulb[] => {
  const { x0, x1, a, b, mx, my } = ropeOf(p, q), n = 10;
  return Array.from({ length: n - 1 }, (_, k) => {
    const i = k + 1, t = i / n, u = 1 - t;
    return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * a + 2 * u * t * my + t * t * b + 8, 24, BULBS[(i + turn) % 4]] as const;
  });
};
function lights(c: C, p: Pt, q: Pt, bulbs: readonly Bulb[]) {
  const { x0, x1, a, b, mx, my } = ropeOf(p, q);
  c.strokeStyle = "#5c9a74"; c.lineWidth = 2.4; c.lineCap = "round";
  c.beginPath(); c.moveTo(x0, a); c.quadraticCurveTo(mx, my, x1, b); c.stroke();
  for (const [x, y, , col] of bulbs) {
    c.fillStyle = "#4b8462"; c.beginPath(); c.roundRect(x - 2.4, y - 9.5, 4.8, 5, 1.5); c.fill();
    bulb(c, x, y, 4.5, col);
  }
}
function star(c: C, x: number, y: number, R: number) {
  c.fillStyle = "#ffcf4d"; c.beginPath();
  for (let i = 0; i < 10; i++) { const k = i % 2 ? R * 0.5 : R, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.closePath(); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = "#ffcf4d"; c.stroke(); c.fill();
  oval(c, x - R * 0.2, y - R * 0.2, R * 0.22, R * 0.22, "#fff0b8");
}
const TREE_BALLS = [[-9, -96], [10, -78], [-20, -70], [-3, -66], [21, -50], [-27, -40], [-8, -42], [9, -30], [31, -24], [-17, -20]] as const;
function littleTree(c: C, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  pine(c, 0, false);
  for (const [w, v] of [[17, -88], [28, -60], [37, -32]]) { c.strokeStyle = "#ffe39a"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(-w, v - 2); c.quadraticCurveTo(0, v + 13, w, v - 4); c.stroke(); }
  TREE_BALLS.forEach(([u, v], i) => {
    oval(c, u, v, 5, 5, BULBS[i % 4]); oval(c, u - 1.6, v - 1.7, 1.5, 1.5, "#fffdf2");
  });
  star(c, 0, -128, 12);
  c.restore();
}
export function gift(c: C, x: number, y: number, s: number, box: string, band: string) {
  const h = s * 0.82, l = x - s / 2;
  oval(c, x + 3, y, s * 0.62, s * 0.2, WARM);
  c.save(); c.beginPath(); c.roundRect(l, y - h, s, h, 3); c.clip();
  c.fillStyle = box; c.fillRect(l, y - h, s, h);
  c.fillStyle = "rgba(90,40,30,0.13)"; c.fillRect(x + s * 0.24, y - h, s, h); c.fillRect(l, y - h + s * 0.26, s, 2.5);
  c.fillStyle = band; c.fillRect(x - s * 0.1, y - h, s * 0.2, h);
  c.restore();
  c.fillStyle = box; c.beginPath(); c.roundRect(l - 2, y - h - 2, s + 4, s * 0.26, 3); c.fill();
  c.fillStyle = "rgba(255,255,255,0.2)"; c.beginPath(); c.roundRect(l - 2, y - h - 2, s + 4, s * 0.12, 3); c.fill();
  c.fillStyle = band; c.fillRect(x - s * 0.1, y - h - 2, s * 0.2, s * 0.26);
  for (const k of [-1, 1]) oval(c, x + k * s * 0.17, y - h - s * 0.15, s * 0.19, s * 0.12, band, k * -0.5);
}
function snowman(c: C, x: number, y: number) {
  oval(c, x + 5, y + 1, 33, 10, SHADE.snow);
  stroke(c, "#a06a43", 3.6, x - 20, y - 36, x - 38, y - 48); stroke(c, "#a06a43", 3.6, x + 20, y - 36, x + 38, y - 50);
  // 손가락 가지
  stroke(c, "#a06a43", 2.6, x - 31, y - 43, x - 33, y - 54); stroke(c, "#a06a43", 2.6, x + 31, y - 44.5, x + 33, y - 56);
  const ball = (v: number, a: number, b: number) => { oval(c, x, v, a, b, "#d6e6f4"); c.save(); c.beginPath(); c.ellipse(x, v, a, b, 0, 0, 7); c.clip(); oval(c, x - a * 0.16, v - b * 0.14, a, b, "#fdfeff"); c.restore(); };
  ball(y - 23, 28, 25); ball(y - 61, 21, 20);
  for (const v of [-20, -31]) oval(c, x, y + v, 2.8, 2.8, "#6b5a55");
  // 목도리
  c.fillStyle = "#d95f58"; c.beginPath(); c.roundRect(x + 5, y - 45, 10, 23, 4); c.fill();
  c.fillStyle = "#ee7a6d"; c.beginPath(); c.roundRect(x - 19, y - 49, 38, 10, 5); c.fill();
  for (const s of [-1, 1]) { oval(c, x + s * 7.5, y - 64, 2.5, 3.2, "#5a4a48"); oval(c, x + s * 12.5, y - 57, 3.6, 2.3, "#ffc9c2"); }
  c.fillStyle = "#ff9f4f"; c.beginPath(); c.moveTo(x - 2, y - 61.5); c.lineTo(x + 11, y - 57.5); c.lineTo(x - 2, y - 55.5); c.closePath(); c.fill();
  // 털모자
  c.fillStyle = "#59b482"; c.beginPath(); c.moveTo(x - 17, y - 75); c.quadraticCurveTo(x - 14, y - 98, x, y - 98); c.quadraticCurveTo(x + 14, y - 98, x + 17, y - 75); c.closePath(); c.fill();
  c.fillStyle = "#fff3d6"; c.beginPath(); c.roundRect(x - 20, y - 80, 40, 9, 4.5); c.fill();
  oval(c, x, y - 99, 6, 6, "#fff3d6");
}

/** 전구 줄 하나의 가운데 (밤 불빛 자리) */
export const LIGHT_ROPES = POLES.slice(1).map(([x, y], i) => ({ x: (x + POLES[i][0]) / 2, y: (y + POLES[i][1]) / 2 - POLE_H + 30 }));
const baked = (c: C, key: string, x: number, y: number, w: number, h: number, paint: (k: C) => void) => drawBaked(c, key, { x, y, w, h }, paint);
const ROPES = POLES.slice(1).map((q, i) => ropeBulbs(POLES[i], q, i * 2));
const TREE_BULBS = TREE_BALLS.map(([x, y], i): Bulb => [x, y, 20, BULBS[i % 4]]).concat([[0, -128, 42, "#ffcf4d"]]).map(([x, y, r, col]): Bulb => [LITTLE_TREE.x + x * LITTLE_TREE.s, LITTLE_TREE.y + y * LITTLE_TREE.s, r * LITTLE_TREE.s, col]);
/** 빛나는 전구 자리 (밤 불빛) */
export const FESTIVE_BULBS: readonly Bulb[] = [...ROPES.flat(), ...TREE_BULBS];
/** 앞뒤 (y) 로 줄 세울 것들. t: 빛이 숨 쉬는 시각 (움직임을 줄이면 0) */
export const festive = (c: C, t: number): { x: number; y: number; draw: () => void }[] => [
  ...POLES.slice(1).map((q, i) => {
    const p = POLES[i], x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]) - POLE_H - 4;
    return { x: (p[0] + q[0]) / 2, y: q[1] - 1, draw: () => { baked(c, `rope${i}`, x - 6, y, Math.abs(p[0] - q[0]) + 12, 84, (k) => lights(k, p, q, ROPES[i])); glowBulbs(c, ROPES[i], t); } };
  }),
  ...POLES.map(([x, y]) => ({ x, y, draw: () => { c.save(); c.translate(x, y); baked(c, "pole", -18, -POLE_H - 12, 36, POLE_H + 20, (k) => pole(k, 0, 0)); c.restore(); } })),
  { x: LITTLE_TREE.x, y: LITTLE_TREE.y, draw: () => { baked(c, "little-tree", LITTLE_TREE.x - 64, LITTLE_TREE.y - 160, 128, 180, (k) => littleTree(k, LITTLE_TREE.x, LITTLE_TREE.y, LITTLE_TREE.s)); glowBulbs(c, TREE_BULBS, t); } },
  ...GIFTS.map(([x, y, s, a, b], i) => ({ x, y, draw: () => baked(c, `gift${i}`, x - s, y - s * 1.5, s * 2, s * 1.8, (k) => gift(k, x, y, s, a, b)) })),
  { x: SNOWMAN.x, y: SNOWMAN.y, draw: () => baked(c, "snowman", SNOWMAN.x - 46, SNOWMAN.y - 110, 92, 126, (k) => snowman(k, SNOWMAN.x, SNOWMAN.y)) },
];
