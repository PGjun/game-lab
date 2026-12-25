import { drawBaked, type Box } from "../bake";
import { BRIDGE_IN, archRise, BRIDGE_HW, PIER_HW } from "../decks";
import type { Vec } from "../types";
import { fill, oval, slab, SNOW, type C } from "./brush";
import { BRIDGES, PIERS } from "./sites";

/** 나무다리 · 잔교. 바닥은 한 장 구워 붙이고, 난간은 토막마다 사람과 앞뒤를 맞춘다. 걷는 자리 셈은 decks.ts */
export const WOOD = { plank: ["#c98f5c", "#c08552", "#d09a68"], side: "#94603a", rail: "#dca873", post: "#a56c42" };
/** 난간을 나누는 토막 수 */
const SPANS = 6;

type Span = ReturnType<typeof span>;
function span({ a: a0, b: b0, lift }: (typeof BRIDGES)[number], id: number) {
  const d = Math.hypot(b0.x - a0.x, b0.y - a0.y), ux = (b0.x - a0.x) / d, uy = (b0.y - a0.y) / d;
  const a = { x: a0.x - ux * BRIDGE_IN, y: a0.y - uy * BRIDGE_IN }, len = d + BRIDGE_IN * 2;
  /** 앞쪽(화면 아래)이 s = 1 이 되게 */
  const flip = ux < 0 ? -1 : 1, nx = -uy * flip, ny = ux * flip;
  /** 솟기 전 땅 자리 */
  const foot = (t: number, s: number): Vec => ({ x: a.x + ux * len * t + nx * BRIDGE_HW * s, y: a.y + uy * len * t + ny * BRIDGE_HW * s });
  const q = (t: number, s: number, z = 0): [number, number] => { const v = foot(t, s); return [v.x, v.y - archRise(lift, t) - z]; };
  const strip = (c: C, s: number, z0: number, z1: number, col: string, t0 = 0, t1 = 1) => {
    const g: number[] = [], n = Math.max(1, Math.round((len / 12) * (t1 - t0)));
    for (let i = 0; i <= n; i++) g.push(...q(t0 + ((t1 - t0) * i) / n, s, z0));
    for (let i = n; i >= 0; i--) g.push(...q(t0 + ((t1 - t0) * i) / n, s, z1));
    fill(c, col, ...g);
  };
  const ends = [foot(0, -1), foot(0, 1), foot(1, -1), foot(1, 1)];
  const box: Box = {
    x: Math.min(...ends.map((p) => p.x)) - 14, y: Math.min(...ends.map((p) => p.y)) - (lift ? 60 : 8),
    w: Math.max(...ends.map((p) => p.x)) - Math.min(...ends.map((p) => p.x)) + 28, h: Math.max(...ends.map((p) => p.y)) - Math.min(...ends.map((p) => p.y)) + (lift ? 90 : 26),
  };
  return { id, lift, len, foot, q, strip, box };
}
const spans = BRIDGES.map(span);

/** 다리 바닥: 옆면 · 물에 박은 기둥 · 널 */
function deck(c: C, { len, lift, q, strip }: Span) {
  // 기둥은 가운데를 비운다 (배가 지나가게)
  if (lift) for (const t of [0.2, 0.8]) for (const s of [-0.8, 0.8]) {
    const [x, y] = q(t, s), foot = y + archRise(lift, t) + 12;
    oval(c, x, foot, 12, 5, "rgba(241,251,253,0.8)");
    slab(c, WOOD.side, x - 6, y, 12, foot - y, 3);
  }
  strip(c, 1, 1, -10, WOOD.side);
  for (let i = 0, n = Math.round(len / 12); i < n; i++) {
    const t0 = i / n + 0.0014, t1 = (i + 1) / n - 0.0014;
    fill(c, WOOD.side, ...q(t0 - 0.003, -1), ...q(t1 + 0.003, -1), ...q(t1 + 0.003, 1), ...q(t0 - 0.003, 1));
    fill(c, WOOD.plank[(i * 7) % 3], ...q(t0, -1), ...q(t1, -1), ...q(t1, 1), ...q(t0, 1));
  }
}
/** 난간 한 토막 (기둥은 앞 토막이 가진다. 마지막 토막은 끝 기둥도) */
function rail(c: C, o: Span, s: number, k: number) {
  const post = (i: number) => { const [x, y] = o.q(i / SPANS, s); slab(c, WOOD.post, x - 4, y - 27, 8, 30, 3); };
  const cap = (i: number) => { const [x, y] = o.q(i / SPANS, s); oval(c, x, y - 28, 6.4, 3.6, SNOW.hi); };
  const mine = k === SPANS - 1 ? [k, k + 1] : [k];
  mine.forEach(post);
  o.strip(c, s, 15, 11, WOOD.post, k / SPANS, (k + 1) / SPANS);
  o.strip(c, s, 26, 20, WOOD.rail, k / SPANS, (k + 1) / SPANS);
  mine.forEach(cap);
}
function railBox({ q }: Span, s: number, k: number): Box {
  const pts = [0, 0.25, 0.5, 0.75, 1].map((u) => q((k + u) / SPANS, s)), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x = Math.min(...xs) - 9, y = Math.min(...ys) - 34;
  return { x, y, w: Math.max(...xs) + 9 - x, h: Math.max(...ys) + 8 - y };
}
const inView = (seen: (r: Box) => boolean) => spans.filter((o) => seen(o.box));
/** 평평한 다리(강 위)나 아치 다리의 바닥 */
export function drawBridges(c: C, arch: boolean, seen: (r: Box) => boolean): void {
  for (const o of inView(seen)) if (o.lift > 0 === arch) drawBaked(c, `bridge${o.id}`, o.box, (k) => deck(k, o));
}
/** 앞뒤 (y) 로 줄 세울 난간 토막들 */
export function bridgeRails(c: C, seen: (r: Box) => boolean): { y: number; draw: () => void }[] {
  return inView(seen).flatMap((o) => [-1, 1].flatMap((s) => Array.from({ length: SPANS }, (_, k) => ({
    // 뒤 난간은 다리 위 사람보다 먼저, 앞 난간은 나중에
    y: (s < 0 ? Math.min : Math.max)(o.foot(k / SPANS, s).y, o.foot((k + 1) / SPANS, s).y),
    draw: () => drawBaked(c, `rail${o.id}${s}${k}`, railBox(o, s, k), (x) => rail(x, o, s, k)),
  }))));
}

function pier(c: C, a: Vec, b: Vec, joins: (p: Vec) => boolean) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, n = Math.round(d / 12);
  const q = (t: number, s: number, dy = 0): [number, number] => [a.x + ux * d * t - uy * PIER_HW * s, a.y + uy * d * t + ux * PIER_HW * s + dy];
  for (const dy of [9, 6, 3]) fill(c, WOOD.side, ...q(0, -1, dy), ...q(1, -1, dy), ...q(1, 1, dy), ...q(0, 1, dy));
  for (let i = 0; i < n; i++) { const g = 0.9 / d; fill(c, WOOD.plank[(i * 7) % 3], ...q(i / n + g, -1), ...q((i + 1) / n - g, -1), ...q((i + 1) / n - g, 1), ...q(i / n + g, 1)); }
  for (const t of d > 200 ? [0.35, 0.68, 0.98] : [0.96]) for (const s of [-1, 1]) {
    const [x, y] = q(t, s);
    if (joins({ x, y })) continue;
    slab(c, WOOD.post, x - 5, y - 16, 10, 26, 3);
    oval(c, x, y - 16, 6.6, 3.8, SNOW.hi);
  }
}
/** 다른 잔교와 이어지는 자리인가 (기둥이 지나는 길을 막지 않게 뺀다) */
function onLine({ a, b }: (typeof PIERS)[number], p: Vec) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, dx = p.x - a.x, dy = p.y - a.y;
  const t = dx * ux + dy * uy;
  return t > -8 && t < d + 8 && Math.abs(dy * ux - dx * uy) < PIER_HW + 8;
}
/** 잔교 (물고기 그림자 위에) */
export function drawPiers(c: C, seen: (r: Box) => boolean): void {
  PIERS.forEach(({ a, b }, i) => {
    const m = PIER_HW + 8, box = { x: Math.min(a.x, b.x) - m, y: Math.min(a.y, b.y) - m - 14, w: Math.abs(a.x - b.x) + m * 2, h: Math.abs(a.y - b.y) + m * 2 + 24 };
    if (seen(box)) drawBaked(c, `pier${i}`, box, (k) => pier(k, a, b, (p) => PIERS.some((o, j) => j !== i && onLine(o, p))));
  });
}
