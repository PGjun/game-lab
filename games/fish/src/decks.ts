import { BRIDGES, PIERS } from "./isle/sites";
import type { Vec } from "./types";

/**
 * 물 위의 판자: 잔교 · 다리 (서버도 쓴다). 배가 지나는 바닷길 다리는 가운데가 높이 솟은 아치라서 배가 밑으로 지나고,
 * 배는 그 밑에 서지 못한다 (키 놓기 · 띄우기 금지)
 */
export const PIER_HW = 35;
export const BRIDGE_HW = 40;
/** 다리는 양 끝이 뭍으로 이만큼 더 올라간다 */
export const BRIDGE_IN = 16;
type Deck = { a: Vec; b: Vec; hw: number; len: number; ux: number; uy: number; lift: number };
const deck = (a: Vec, b: Vec, hw: number, more: number, lift: number): Deck => {
  const d = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
  return { a: { x: a.x - ux * more, y: a.y - uy * more }, b: { x: b.x + ux * more, y: b.y + uy * more }, hw, len: d + more * 2, ux, uy, lift };
};
const piers = PIERS.map(({ a, b }) => deck(a, b, PIER_HW, 0, 0));
const bridges = BRIDGES.map(({ a, b, lift }) => deck(a, b, BRIDGE_HW, BRIDGE_IN, lift));
/** 배가 밑으로 지나는 높은 다리 */
const arches = bridges.filter((d) => d.lift > 0);

/** 판자 위 자리: 길이를 따라 간 몫 t (0~1) 와 가운데서 벗어난 거리 */
const along = (d: Deck, p: Vec) => {
  const dx = p.x - d.a.x, dy = p.y - d.a.y;
  return { t: (dx * d.ux + dy * d.uy) / d.len, off: Math.abs(dy * d.ux - dx * d.uy) };
};
const on = (d: Deck, p: Vec, m: number) => {
  const { t, off } = along(d, p);
  return off < d.hw + m && t * d.len > -m && t * d.len < d.len + m;
};
export const onPier = (p: Vec, m = 0) => piers.some((d) => on(d, p, m));
export const onBridge = (p: Vec, m = 0) => bridges.some((d) => on(d, p, m));
/** 잔교나 다리 위인가 */
export const onDeck = (p: Vec, m = 0) => onPier(p, m) || onBridge(p, m);

/** 아치가 t 자리에서 솟은 높이 */
export const archRise = (lift: number, t: number) => (t <= 0 || t >= 1 ? 0 : lift * Math.sin(Math.PI * t) ** 1.25);
/** 발밑 자리가 아치 다리 위면 화면에서 올려 그릴 높이 (아니면 0) */
export function liftAt(feet: Vec): number {
  for (const d of arches) if (on(d, feet, 0)) return archRise(d.lift, along(d, feet).t);
  return 0;
}
/** 다리 어귀에서 옆으로 이만큼 빗나가도 다리로 들어선다 */
const MOUTH = 14;
/**
 * 아치 다리 난간에 막혔을 때 다리를 따라가는 자리. 걷는 바닥은 곧은데 그림은 휘어 있어서, 보이는 다리 방향으로 눌러도
 * 난간에 걸린다: 누른 쪽이 바닥 방향이나 그 자리에서 보이는 방향과 비슷하면 느려지지 않고 다리를 따라간다. 난간 쪽으로 곧장 밀면 null.
 * back: 난간에서 떨어지며 (가운데 쪽으로) 가는 몫 0~1. 1 은 다리 어귀 옆 물가에서 다리로 들어설 때 (다리 쪽을 보고 누를 때만)
 */
export function followArch(feet: Vec, sx: number, sy: number, back: number): Vec | null {
  const d = arches.find((o) => on(o, feet, back === 1 ? MOUTH : 0));
  if (!d) return null;
  const { t } = along(d, feet), e = 0.02, climb = (archRise(d.lift, t + e) - archRise(d.lift, t - e)) / (2 * e * d.len);
  const step = Math.sqrt(sx * sx + sy * sy), sight = Math.sqrt(d.ux * d.ux + (d.uy - climb) * (d.uy - climb)) || 1;
  const flat = (sx * d.ux + sy * d.uy) / step, seen = (sx * d.ux + sy * (d.uy - climb)) / (step * sight);
  const push = Math.abs(seen) > Math.abs(flat) ? seen : flat;
  if (Math.abs(push) < (back === 1 ? 0.7 : 0.2)) return null;
  const go = step * Math.min(1, Math.abs(push) * 1.6), side = (feet.y - d.a.y) * d.ux - (feet.x - d.a.x) * d.uy;
  const inward = side > 0 ? go * back : -go * back, k = Math.sqrt(go * go - inward * inward) * (push > 0 ? 1 : -1);
  return { x: feet.x + d.ux * k + d.uy * inward, y: feet.y + d.uy * k - d.ux * inward };
}

type Edges = { x0: number; x1: number; y0: number; y1: number };
/** 네모가 비스듬한 판자에 닿나: 가로·세로와 판자의 두 방향 가운데 하나라도 벌어져 있으면 안 닿는다. m: 네모를 넓혀 보는 만큼 */
const touches = (list: Deck[], b: Edges, m = 0) => {
  const w = (b.x1 - b.x0) / 2 + m, h = (b.y1 - b.y0) / 2 + m, bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
  return list.some((d) => {
    const dx = bx - (d.a.x + d.b.x) / 2, dy = by - (d.a.y + d.b.y) / 2, ux = Math.abs(d.ux), uy = Math.abs(d.uy), l = d.len / 2;
    return Math.abs(dx) < w + ux * l + uy * d.hw && Math.abs(dy) < h + uy * l + ux * d.hw
      && Math.abs(dx * d.ux + dy * d.uy) < l + w * ux + h * uy && Math.abs(dy * d.ux - dx * d.uy) < d.hw + w * uy + h * ux;
  });
};
/** 네모가 잔교와 겹치나 (배가 잔교 위에 뜨거나 지나가지 않게) */
export const hitsPier = (b: Edges) => touches(piers, b);
/** 네모가 아치 다리 밑이나 바로 곁인가. m: 곁으로 치는 거리 */
export const underArch = (b: Edges, m = 0) => touches(arches, b, m);
