import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEAD_TREES, FENCE_GAP, FENCES, GRAVES, HAUNT, HAUNT_AT, SIGN } from "../../src/hauntsite";
import { BRIDGE_HW, PIER_HW } from "../../src/decks";
import { areaOf, type Area } from "../../src/isle/area";
import { PLAN as p } from "../../src/isle/plan";
import { BLOCKS, BOATSHOP, BRIDGES, COSTUME, DIGSHOP, LIGHTHOUSE, PETSHOP, PIERS, SHOP, STEP_ROWS, STEPS, SUPPLY, TABLE_BLOCK, type Rect } from "../../src/isle/sites";
import type { Vec } from "../../src/types";
import { outline, Plate, type Frame } from "./raster";

/**
 * 지도(plan.ts · sites.ts)에서 섬 모양을 뽑아 src/isle/shapes.ts 에 적는다: `pnpm map`.
 * --check 를 붙이면 적지 않고 지금 것과 같은지만 본다 (pnpm check)
 */
/** 물가에서 이만큼까지 얕은 바다, 그다음 깊은 바다, 그 밖은 먼바다 */
const DEEP_AT = 260, OPEN_AT = 580;
/** 두 물가에서 잰 띠가 만나 꺾이는 안쪽 모서리를 이만큼 둥글게 */
const SOFT = 300;
const ISLE: Frame = { x: 0, y: -400, w: 4050, h: 3700 };
const AROUND: Frame = { x: -860, y: -1300, w: 5300, h: 5340 };

const shapes: [string, Area][] = [];
function shape(name: string, round: number, paint: (c: Plate) => void, f = ISLE): Area {
  const c = new Plate(f);
  paint(c);
  const a = areaOf(outline(c, round));
  shapes.push([name, a]);
  return a;
}
const REACH = OPEN_AT + SOFT;
for (const v of p.coast) if (v.x - REACH < AROUND.x || v.y - REACH < AROUND.y || v.x + REACH > AROUND.x + AROUND.w || v.y + REACH > AROUND.y + AROUND.h)
  throw new Error(`섬이 바다 틀(AROUND)보다 크다: ${Math.round(v.x)}, ${Math.round(v.y)}`);
const seas = [...p.basins, ...p.waters];
const erase = (c: Plate, draw: () => void) => { c.ink = 0; draw(); c.ink = 1; };
const trails = (c: Plate, w: number) => { for (const v of p.ways) if (v.kind === "trail") c.line(v.pts, w); };

// ---------- 땅 ----------
const land = shape("land", 16, (c) => { c.poly(p.coast); erase(c, () => { for (const q of [...seas, ...p.fresh]) c.poly(q); }); });
const sand = shape("sand", 26, (c) => {
  for (const q of p.sand) for (let i = 1; i < q.length; i++) c.line([q[i - 1], q[i]], q[i].w);
  c.poly(p.cove);
});
const quay = shape("quay", 20, (c) => { for (const [q, w] of p.quays) { c.line(q, w + 44, true); c.poly(q); } });
shape("plaza", 16, (c) => c.poly(p.plaza));
shape("trail", 9, (c) => trails(c, 30));
/** 흙길과 모래사장은 한 덩이: 만나는 곳에 선이 없고 모서리가 둥글게 벌어진다. 귀신의 집 문 앞까지 */
const dirt = shape("dirt", 12, (c) => {
  c.poly(...sand.rings);
  trails(c, 34);
  const { x, y } = HAUNT_AT;
  c.poly([{ x: x - 44, y: y - 16 }, { x: x + 44, y: y - 16 }, { x: x + 14, y: y + 83 }, { x: x - 14, y: y + 83 }]);
});
shape("beach", 6, (c) => { c.poly(...sand.rings); for (const r of sand.rings) c.line(r, 40, true); });

/** 난수 (씨앗으로 정해진다) */
function dice(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const away = (r: () => number, k: number) => (r() * 2 - 1) * k;
/** 반듯하지 않은 덩어리 */
function lump(r: () => number, x: number, y: number, rx: number, ry: number, n: number, rough: number): Vec[] {
  const a0 = r() * 7;
  const q = Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2, k = 1 + away(r, rough);
    return { x: x + Math.cos(a) * rx * k, y: y + Math.sin(a) * ry * k };
  });
  // 가운뎃점을 지나는 둥근 선으로
  return q.flatMap((b, i) => {
    const a = q[(i + n - 1) % n], d = q[(i + 1) % n], s = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, e = { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2 };
    return [0, 0.2, 0.4, 0.6, 0.8].map((t) => ({ x: (1 - t) ** 2 * s.x + 2 * t * (1 - t) * b.x + t * t * e.x, y: (1 - t) ** 2 * s.y + 2 * t * (1 - t) * b.y + t * t * e.y }));
  });
}
/** 눈 부스러기가 길 · 모래 · 부두 · 물가 · 나무에 걸려 잘려 보이지 않는 자리인지 */
const lies = (x: number, y: number, a: number, b: number) =>
  Array.from({ length: 24 }, (_, i) => (i / 24) * 6.283).every((t) => {
    const u = x + Math.cos(t) * (a + 14), v = y + Math.sin(t) * (b + 14);
    return land.has(u, v) && !dirt.has(u, v) && !quay.has(u, v);
  }) && [...p.shade, ...p.stumps].every(([u, v]) => Math.abs(u - x) > a + 34 || v < y - b - 14 || v - 112 > y + b);
/** 덜 녹고 남은 눈: 긴 덩이에 작은 덩이가 붙고 곁에 부스러기 몇 개 */
const drift = shape("drift", 5, (c) => {
  const r = dice(67);
  for (const [x, y, a, b] of p.drifts) {
    c.poly(lump(r, x, y, a, b, 11, 0.24));
    for (const s of [-1, 1]) c.poly(lump(r, x + s * a * (0.35 + r() * 0.3), y + away(r, b * 0.8), a * 0.5, b * 0.85, 9, 0.24));
    for (let i = 0; i < 3; i++) {
      const t = r() * 6.3, u = x + Math.cos(t) * (a + 26 + r() * 20), v = y + Math.sin(t) * (b + 24 + r() * 12), w = 9 + r() * 9;
      if (lies(u, v, w, 9)) c.oval(u, v, w, 6 + r() * 4);
    }
  }
});
shape("thaw", 5, (c) => { for (const q of p.thaw) c.poly(q); erase(c, () => c.poly(...drift.rings)); });

// ---------- 물 ----------
const [stream, pond] = p.fresh;
shape("pond", 16, (c) => { c.poly(pond); c.line(pond, 24, true); });
/** 폭포 강: 항구 바다와 만나는 데까지 */
const notSea = (c: Plate, w: number) => erase(c, () => { for (const q of seas) { c.poly(q); if (w) c.line(q, w, true); } });
shape("stream", 6, (c) => { c.poly(stream); c.line(stream, 24, true); notSea(c, 0); });
/** 강물 색을 칠할 곳 (항구 물가에서 조금 물러난다) */
shape("streamInk", 20, (c) => { c.poly(p.coast); notSea(c, 60); });
const lake = shape("lake", 16, (c) => c.poly(p.lake));
/** 산 위에서 흐르는 물 (폭포 비탈은 빼고) */
shape("brook", 4, (c) => {
  c.line(p.brook.filter((v) => v.y < p.falls[p.falls.length - 1][2] + 14), 54, false, false);
  erase(c, () => { for (const [x, y0, y1] of p.falls) c.box(x - 60, y0, 120, y1 - y0); c.poly(...lake.rings); });
});
const tiers = p.hill.map(({ top, drop }, i) => ({ drop, z: shape(`tier${i}`, 26, (c) => c.poly(top)) }));
/** 섬 겉테두리 (안쪽 물은 모두 얕은 바다) · 얕은 바다 · 깊은 바다 끝 */
shape("hull", 2, (c) => c.poly(p.coast));
/** 물가에서 at 까지: SOFT 만큼 더 불렸다가 도로 깎는다 (볼록한 곳은 그대로, 뾰족하게 파인 곳만 둥글어진다) */
const band = (name: string, at: number) => {
  const big = new Plate(AROUND);
  big.poly(p.coast);
  big.line(p.coast, (at + SOFT) * 2, true);
  const rings = outline(big, 4);
  shape(name, 4, (c) => { c.poly(...rings); erase(c, () => { for (const r of rings) c.line(r, SOFT * 2, true); }); }, AROUND);
};
band("shallow", DEEP_AT);
band("deep", OPEN_AT);

// ---------- 걷는 곳 (발이 닿는 자리) ----------
const way = (c: Plate, kinds: string, w: number) => { for (const v of p.ways) if (kinds.includes(v.kind)) c.line(v.pts, w, false, false); };
shape("walk", 5, (c) => {
  c.poly(...land.rings);
  // 발 너비만큼 물가에서 물러난다
  c.shrink(14, 3);
  for (const { z, drop } of tiers) {
    erase(c, () => { for (let d = 0; d <= drop; d += 6) c.poly(...z.rings.map((r) => r.map((v) => ({ x: v.x, y: v.y + d })))); });
    c.poly(...z.rings);
    erase(c, () => { for (const r of z.rings) c.line(r, 12, true); });
  }
  erase(c, () => {
    c.poly(...lake.rings);
    c.line(p.brook, 60, false, false);
    // 건물: 옆으로 몸 반폭, 아래로 발이 벽에 안 묻히게
    for (const s of [SUPPLY, SHOP, COSTUME, PETSHOP, BOATSHOP, DIGSHOP, HAUNT] as Rect[]) c.box(s.x - 9, s.y, s.w + 18, s.h + 20);
    c.box(TABLE_BLOCK.x, TABLE_BLOCK.y, TABLE_BLOCK.w, TABLE_BLOCK.h);
    for (const b of BLOCKS) c.oval(...b);
    for (const o of [SIGN, ...DEAD_TREES, ...GRAVES]) c.oval(HAUNT_AT.x + o.x, HAUNT_AT.y + o.y, 13, 8);
    for (const o of FENCES) c.box(HAUNT_AT.x + o.x - 6, HAUNT_AT.y + o.y - 6, o.n * FENCE_GAP, 10);
  });
  c.oval(LIGHTHOUSE.x, LIGHTHOUSE.y + 6, LIGHTHOUSE.a - 8, LIGHTHOUSE.b - 6);
  erase(c, () => c.oval(LIGHTHOUSE.x, LIGHTHOUSE.y - 6, 52, 20));
  for (const [x, y] of STEPS) c.oval(x, y, 19, 13);
  // 디딤돌 줄 양 끝은 물러난 물가를 지나 뭍까지 잇는다
  for (const row of STEP_ROWS) for (const [[x, y], out] of [[row[0], -18], [row[row.length - 1], 18]] as const) c.oval(x + out, y, 19, 13);
  way(c, "stairs", 46);
  way(c, "climb", 30);
  for (const { a, b } of BRIDGES) c.line([a, b], BRIDGE_HW * 2 - 16);
  // 잔교는 물러난 물가를 지나 뭍 안쪽까지 잇는다
  for (const { a, b } of PIERS) { const d = 34 / Math.hypot(b.x - a.x, b.y - a.y); c.line([{ x: a.x - (b.x - a.x) * d, y: a.y - (b.y - a.y) * d }, b], PIER_HW * 2 - 12, false, false); }
});

// ---------- 적기 ----------
const pack = (ring: Vec[]) => {
  const q = ring.map((v) => ({ x: Math.round(v.x * 4), y: Math.round(v.y * 4) }));
  let s = `${q[0].x},${q[0].y}:`;
  for (let i = 1; i < q.length; i++) for (const d of [q[i].x - q[i - 1].x, q[i].y - q[i - 1].y]) {
    if (Math.abs(d) > 45) throw new Error(`점 사이가 너무 멀다 (${d})`);
    const c = d + 80;
    s += String.fromCharCode(c >= 92 ? c + 1 : c);
  }
  return s;
};
const body = `/** \`pnpm map\` 이 지도(plan.ts · sites.ts)에서 뽑은 섬 모양. 손으로 고치지 않는다 (읽는 곳: area.ts) */
export const SHAPES = {
${shapes.map(([n, a]) => `  ${n}: ${JSON.stringify(a.rings.map(pack).join(" "))},`).join("\n")}
};
export type ShapeName = keyof typeof SHAPES;
`;
const file = fileURLToPath(new URL("../../src/isle/shapes.ts", import.meta.url));
const old = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
if (process.argv.includes("--check")) {
  if (old !== body) {
    console.error("섬 모양이 지도와 다르다: pnpm map 을 돌린다");
    process.exit(1);
  }
} else {
  writeFileSync(file, body);
  console.log(shapes.map(([n, a]) => `${n} ${a.rings.length}개 ${a.rings.reduce((s, r) => s + r.length, 0)}점`).join(" · "), `\n${(body.length / 1024).toFixed(0)}KB`);
}
