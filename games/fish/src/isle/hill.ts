import type { Vec } from "../types";
import { area } from "./area";
import { along, away, blob, clipped, dent, dice, fill, FRESH, lump, oval, SAND, slab, sliver, SNOW, stroke, type C } from "./brush";
import { marks, type Cutter } from "./cut";
import { PLAN as p } from "./plan";
import { STEPS } from "./sites";

/** 오르는 산: 눈 덮인 두 단, 낮은 벼랑, 꼭대기 호수, 폭포 바탕 (흐르는 물은 water.ts), 나무 계단 */
const ROCK = { base: "#d0aa8c", grain: ["#e2c1a5", "#bd9576"] };
const WOOD = { base: "#a87850", hi: "#c39467", dim: "#8a5f3d" };

const TIERS = p.hill.map(({ drop }, i) => {
  const name = `tier${i}` as "tier0" | "tier1", { rings } = area(name);
  /** 벼랑이 보이는 (아래쪽을 보는) 가장자리 */
  const edge = () => { const out: Vec[] = []; for (const ring of rings) along(ring, 42, (v, o) => { if (o.y > 0.55) out.push(v); }); return out; };
  /** 바위 결: 벼랑이 휜 대로 따라가는 가늘고 끝이 뾰족한 줄 */
  const face = marks((add) => {
    const r = dice(191 + i);
    for (const ring of rings) {
      const pts: (Vec & { on: boolean })[] = [];
      along(ring, 8, (v, o) => { pts.push({ x: v.x, y: v.y, on: o.y > 0.5 }); });
      [0.48, 0.72].forEach((d, row) => {
        for (let j = Math.floor(r() * 12); j < pts.length;) {
          const n = 5 + Math.floor(r() * 4), seg = pts.slice(j, j + n), dy = drop * d + away(r, 5), fat = 1.2 + r() * 0.8, col = ROCK.grain[(row + (r() < 0.3 ? 1 : 0)) % 2];
          j += n + 7 + Math.floor(r() * 12);
          if (seg.length < 5 || !seg.every((v) => v.on)) continue;
          const m = seg[seg.length >> 1], q = seg.map((v) => ({ x: v.x, y: v.y + dy }));
          add(m.x, m.y + dy, 80, (c) => { c.fillStyle = col; c.beginPath(); sliver(c, q, fat); c.fill(); });
        }
      });
    }
  });
  /** 벼랑 끝에 걸린 눈 */
  const lip = marks((add) => {
    const r = dice(195 + i);
    for (const v of edge()) if (r() < 0.6) {
      const a = 9 + r() * 8;
      add(v.x, v.y + 10, 22, (c) => { oval(c, v.x, v.y + 12, a, 9, SNOW.side); oval(c, v.x, v.y + 7, a, 9, SNOW.base); });
    }
  });
  const soft = marks((add) => {
    const r = dice(199 + i);
    for (let j = 0; j < 9; j++) {
      const [x, y, a, b] = [700 + r() * 900, 330 + r() * 420, 70 + r() * 70, 22 + r() * 18], q = lump(r, x, y, a, b, 9, 0.14);
      add(x, y, 160, (c) => blob(c, q, SNOW.soft));
    }
  });
  /** 아래쪽을 보는 가장자리만 이은 줄 (한 번만 만든다) */
  const run = (min: number) => {
    let path: Path2D | undefined;
    return () => {
      if (path) return path;
      path = new Path2D();
      for (const ring of rings) {
        let on = false;
        along(ring, 8, (v, o) => { const s = o.y > min; if (s && on) path!.lineTo(v.x, v.y); else if (s) path!.moveTo(v.x, v.y); on = s; });
      }
      return path;
    };
  };
  return { name, drop, face, lip, soft, foot: run(0.5), brow: run(0.02) };
});
function tier(c: C, k: Cutter, z: (typeof TIERS)[number]) {
  const top = k(z.name);
  const down = (dx: number, dy: number, col: string) => { c.save(); c.translate(dx, dy); c.fillStyle = col; c.fill(top, "evenodd"); c.restore(); };
  // 벼랑은 같은 모양을 내려 겹친다 (둘레가 완만해 틈이 안 보일 만큼만 띄엄띄엄)
  for (let d = 0; d <= z.drop + 12; d += 12) down(9, d, "#d3e3f0");
  for (let d = 0; d <= z.drop; d += 12) down(0, d, ROCK.base);
  z.face(c, k);
  c.lineCap = c.lineJoin = "round";
  const run = (path: Path2D, dy: number, w: number, col: string) => { c.save(); c.translate(0, dy); c.strokeStyle = col; c.lineWidth = w; c.stroke(path); c.restore(); };
  run(z.foot(), z.drop + 2, 13, SNOW.base);
  run(z.brow(), 7, 22, SNOW.side);
  run(z.brow(), 1, 22, SNOW.base);
  z.lip(c, k);
  c.fillStyle = SNOW.base;
  c.fill(top, "evenodd");
  clipped(c, top, () => z.soft(c, k));
}

/** 산 위를 흐르는 물 (폭포 구간은 빼고) */
export const FLAT = p.brook.filter((v) => !p.falls.some(([, a, b]) => v.y > a && v.y < b));
function water(c: C, k: Cutter) {
  const lake = k("lake");
  const run = (w: number, col: string) => {
    let last: Vec | null = null;
    for (const v of FLAT) { if (last && Math.hypot(v.x - last.x, v.y - last.y) < 40) stroke(c, col, w, last.x, last.y, v.x, v.y); last = v; }
  };
  // 눈 테두리는 땅 위에만 (강에 닿는 끝이 물속에 띠로 남지 않게)
  clipped(c, k("land"), () => run(66, SNOW.dent));
  c.fillStyle = FRESH.base; c.fill(lake);
  run(54, FRESH.base);
  run(46, FRESH.base);
  // 아래 연못처럼: 가운데가 깊고, 위쪽 물가는 눈이 두툼하게 내려온 둑
  clipped(c, lake, () => {
    blob(c, lump(dice(211), 1085, 254, 122, 42, 12, 0.07), FRESH.deep);
    const shore = k.not("lake");
    for (const [d, col] of [[22, "rgba(48,120,150,0.2)"], [15, SNOW.side], [7.5, SNOW.side]] as const) {
      c.save(); c.translate(0, d); c.fillStyle = col; c.fill(shore, "evenodd"); c.restore();
    }
  });
  for (const [x, y0, y1] of p.falls) {
    fill(c, FRESH.deep, x - 26, y0 - 2, x + 26, y0 - 2, x + 30, y1 + 6, x - 30, y1 + 6);
    // 물이 넘어가는 턱
    c.fillStyle = "#e4f6fa";
    c.beginPath();
    sliver(c, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((e) => ({ x: x + e * 26, y: y0 + e * e * 2 })), 2.2);
    c.fill();
  }
}
/** 디딤돌 */
export const stepStones = marks((add) => {
  for (const [x, y] of STEPS) add(x, y, 24, (c) => {
    oval(c, x, y + 5, 18, 9.5, "rgba(241,251,253,0.8)");
    oval(c, x, y + 4, 16, 9, "#b98e70");
    oval(c, x, y, 16, 9, "#e2c1a5");
    oval(c, x - 3, y - 2, 9, 4, "#eed4bd");
  });
});
function stairs(c: C, a: Vec, b: Vec) {
  const top = Math.min(a.y, b.y) - 4, end = Math.max(a.y, b.y) + 4, x = a.x, w = 27, n = Math.round((end - top) / 13), h = (end - top) / n;
  fill(c, "#c9dcea", x - w, end - 8, x + w + 14, end - 8, x + w + 12, end + 8, x - w + 4, end + 8);
  for (let i = 0; i < n; i++) {
    const y = top + i * h;
    c.fillStyle = WOOD.dim;
    c.fillRect(x - w, y + 4, w * 2, h);
    slab(c, i % 3 === 1 ? "#b28259" : WOOD.base, x - w - 2, y, w * 2 + 4, h - 4, 3);
  }
  for (const s of [-1, 1]) {
    const px = x + s * (w + 3);
    stroke(c, WOOD.hi, 4.4, px, top - 18, px, end - 16);
    for (const y of [top, (top + end) / 2, end]) { slab(c, WOOD.dim, px - 4, y - 22, 8, 25, 3); oval(c, px, y - 22, 5.6, 3.2, SNOW.hi); }
  }
}
function paths(c: C, k: Cutter) {
  for (const w of p.ways) if (w.kind === "climb") {
    c.beginPath();
    for (const v of w.pts) c.lineTo(v.x, v.y);
    c.lineCap = c.lineJoin = "round"; c.lineWidth = 30; c.strokeStyle = SAND.base;
    c.stroke();
  }
  water(c, k);
  for (const w of p.ways) if (w.kind === "stairs") stairs(c, w.pts[0], w.pts[w.pts.length - 1]);
  for (const [x, y] of [[760, 560], [900, 690], [1010, 670], [1290, 640], [1560, 560], [890, 470], [1340, 390], [1390, 470]]) dent(c, x, y);
}
/** 산을 그리는 차례 (조각에 산이 걸칠 때만) */
export const HILL = [...TIERS.map((z) => (c: C, k: Cutter) => tier(c, k, z)), paths].map((step) => (c: C, k: Cutter) => { if (k.hits("tier0") || k.hits("tier1")) step(c, k); });
