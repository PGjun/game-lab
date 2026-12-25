import { drawBaked } from "../bake";
import { oval, SNOW, type C } from "./brush";
import { bow, bulb, BULBS } from "./festive";
import { bulbsAt, glowBulbs, type Bulb } from "./bulbglow";
import { BOATSHOP, COSTUME, DIGSHOP, PETSHOP, SHOP, SUPPLY, type Rect } from "./sites";

/** 가게에 덧입히는 크리스마스 장식 (가게 그림은 그대로): 지붕 눈 · 전나무 줄 · 문에 리스 · 좌판 간판에 산타모자. 좌표는 건물 밑변 가운데가 0 */
type Pt = [number, number];
const RED = "#e8655c", LEAF = "#3f9a6a", TIP = "#66bd88";
const quad = (a: Pt, b: Pt, d: Pt, t: number): Pt => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], u * u * a[1] + 2 * u * t * b[1] + t * t * d[1]]; };
const line = (a: Pt, b: Pt, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const mirror = (l: Pt[]): Pt[] => [...l, ...l.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];

/** 지붕 마루를 따라 얹힌 눈: 도톰하게 이어지고 양 끝으로 갈수록 얇다. 아랫선만 느슨하게 출렁인다 */
function snowcap(c: C, crest: Pt[], r: number) {
  const fine = crest.slice(1).flatMap((q, i) => line(crest[i], q, 4).slice(i ? 1 : 0)), n = fine.length - 1;
  const thick = (i: number) => r * Math.sin((Math.PI * i) / n) ** 0.55 * (1 + 0.24 * Math.sin((i / n) * 20));
  const layer = (down: number, col: string) => {
    c.beginPath();
    fine.forEach(([x, y], i) => c.lineTo(x, y - Math.min(4, thick(i)) + down * 0.4));
    for (let i = n; i >= 0; i--) c.lineTo(fine[i][0], fine[i][1] + thick(i) + down);
    c.closePath(); c.fillStyle = c.strokeStyle = col; c.lineWidth = 3; c.lineJoin = "round"; c.fill(); c.stroke();
  };
  layer(3, SNOW.side); layer(0, SNOW.hi);
}
/** 전나무 줄 방울 자리와 색 */
const garlandBulbs = (half: number, y: number, n = 4): Bulb[] => Array.from({ length: n }, (_, i) => [-half + (i + 0.5) * ((half * 2) / n), y + 11, 24, BULBS[i % 4]] as const);
/** 전나무 줄: 처마를 따라 매끈하게 늘어지고, 늘어진 자리마다 방울 하나. 양 끝에 리본 */
function garland(c: C, half: number, y: number, n: number) {
  const w = (half * 2) / n, sag = 14;
  const run = (col: string, width: number, up: number) => {
    c.strokeStyle = col; c.lineWidth = width; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(-half, y - up);
    for (let i = 0; i < n; i++) c.quadraticCurveTo(-half + (i + 0.5) * w, y + sag - up, -half + (i + 1) * w, y - up);
    c.stroke();
  };
  run(LEAF, 6, 0); run(TIP, 2, 1.4);
  for (const [bx, by, , col] of garlandBulbs(half, y, n)) bulb(c, bx, by, 4.2, col);
  for (const s of [-1, 1]) bow(c, s * half, y, 0.72, RED);
}
function wreath(c: C, x: number, y: number) {
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; oval(c, x + Math.cos(a) * 7.6, y + Math.sin(a) * 7.6, 3.1, 2.4, i % 2 ? LEAF : TIP, a + 0.7); }
  for (const a of [0.2, 1.1, 2.1, 3, 4, 5.3]) oval(c, x + Math.cos(a) * 7.6, y + Math.sin(a) * 7.6, 1.5, 1.5, "#ff7f73");
  bow(c, x, y + 8.5, 0.5, RED);
}
function santaHat(c: C, x: number, y: number) {
  c.save(); c.translate(x, y); c.rotate(-0.32);
  c.fillStyle = RED; c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-8, -20, 4, -21); c.quadraticCurveTo(15, -20, 18, -9); c.quadraticCurveTo(11, -12, 10, 0); c.closePath(); c.fill();
  c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(-13.5, -4, 27, 7.5, 3.75); c.fill();
  oval(c, 18, -7, 4.4, 4.4, "#fffaf0");
  c.restore();
}

/** 문 있는 가게: 간판 자리(가려지면 안 되는 네모)를 비우고 눈을 얹는다 */
function house(c: C, caps: Pt[][], r: number, sign: [number, number, number, number], half: number, eave: number) {
  c.save();
  const keep = new Path2D(); keep.rect(-200, -240, 400, 300); keep.roundRect(...sign, 10);
  c.clip(keep, "evenodd");
  for (const l of caps) snowcap(c, l, r);
  c.restore();
  garland(c, half, eave, 4);
  wreath(c, 0, -25);
}
/** 좌판: 차양 위 눈 · 차양 줄 · 간판 산타모자 */
function stall(c: C, w: number, h: number) {
  const top = -h - 58;
  snowcap(c, line([-w / 2 + 12, top], [w / 2 - 12, top], 14), 6);
  garland(c, w / 2 + 8, top + 21, 4);
  santaHat(c, -25, top - 44);
}
/** 빛나는 곳: 줄 방울, 문 있는 가게는 리스도 */
const houseBulbs = (half: number, eave: number): Bulb[] => [...garlandBulbs(half, eave), [0, -25, 22, "#ffb066"]];
const stallBulbs = (w: number, h: number): Bulb[] => garlandBulbs(w / 2 + 8, -h - 37);
const DRESS: { at: Rect; paint: (c: C) => void; bulbs: Bulb[] }[] = [
  { at: SUPPLY, bulbs: houseBulbs(74, -70), paint: (c) => house(c, [mirror([0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t) => quad([-81, -68], [-63, -101], [-10, -124], t)).concat([[0, -127]]))], 9, [-24, -115, 48, 40], 74, -70) },
  { at: COSTUME, bulbs: houseBulbs(99, -82), paint: (c) => house(c, [-1, 1].map((s) => [...line([s * 74, -108], [s * 38, -140], 5), ...line([s * 38, -140], [s * 16, -112], 4).slice(1)]), 7.5, [-29, -129, 58, 40], 99, -82) },
  { at: PETSHOP, bulbs: houseBulbs(94, -80), paint: (c) => house(c, [mirror([0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t) => quad([-100, -78], [-86, -136], [0, -142], t)))], 9, [-28, -136, 56, 38], 94, -80) },
  { at: SHOP, bulbs: stallBulbs(160, 65), paint: (c) => stall(c, 160, 65) },
  { at: BOATSHOP, bulbs: stallBulbs(160, 56), paint: (c) => stall(c, 160, 56) },
  { at: DIGSHOP, bulbs: stallBulbs(130, 56), paint: (c) => stall(c, 130, 56) },
];
/** 빛나는 전구 자리 (밤 불빛) */
export const DRESS_BULBS: readonly Bulb[] = DRESS.flatMap(({ at, bulbs }) => bulbsAt(bulbs, at.x + at.w / 2, at.y + at.h));
/** 가게 그림 위에 덧입힌다 (한 장 구워 붙이고 전구 빛만 매 프레임) */
export function drawDress(c: C, shop: Rect, t: number): void {
  const i = DRESS.findIndex((o) => o.at === shop);
  c.save();
  c.translate(shop.x + shop.w / 2, shop.y + shop.h);
  drawBaked(c, `dress${i}`, { x: -120, y: -190, w: 240, h: 200 }, DRESS[i].paint);
  glowBulbs(c, DRESS[i].bulbs, t);
  c.restore();
}
