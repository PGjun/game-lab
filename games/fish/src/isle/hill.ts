import type { Vec } from "../types";
import { area } from "./area";
import { along, away, blob, clipped, dice, fill, FRESH, lump, oval, pick, SAND, slab, SNOW, stroke, type C } from "./brush";
import { marks, type Cutter } from "./cut";
import { dent } from "./ground";
import { PLAN as p } from "./plan";
import { STEPS } from "./sites";

/** 오르는 산: 눈 덮인 두 단, 낮은 벼랑, 꼭대기 호수, 폭포 바탕 (흐르는 물은 water.ts), 나무 계단 */
const ROCK = { base: "#d0aa8c", face: ["#deba9c", "#d8b294"], crack: "#b98e70" };
const WOOD = { base: "#a87850", hi: "#c39467", dim: "#8a5f3d" };

const TIERS = p.hill.map(({ drop }, i) => {
  const name = `tier${i}` as "tier0" | "tier1", { rings } = area(name);
  /** 벼랑이 보이는 (아래쪽을 보는) 가장자리 */
  const edge = () => { const out: Vec[] = []; for (const ring of rings) along(ring, 42, (v, o) => { if (o.y > 0.55) out.push(v); }); return out; };
  const face = marks((add) => {
    const r = dice(191 + i);
    for (const v of edge()) {
      const y = v.y + 22 + r() * (drop - 42), w = 15 + r() * 11, h = (9 + r() * 7) * 1.7, col = pick(r, ROCK.face), x = v.x - w + away(r, 6);
      add(v.x, y, 60, (c) => slab(c, col, x, y, w * 2, h, 8));
      if (r() < 0.4) {
        const u = v.x + away(r, 14), d1 = away(r, 5), d2 = away(r, 6);
        add(u, v.y + 37, 20, (c) => stroke(c, ROCK.crack, 2, u, v.y + 26, u + d1, v.y + 38, u + d2, v.y + 48));
      }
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
  for (let d = 0; d <= z.drop + 12; d += 6) down(9, d, "#d3e3f0");
  for (let d = 0; d <= z.drop; d += 6) down(0, d, ROCK.base);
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
  c.lineWidth = 14; c.strokeStyle = SNOW.dent; c.stroke(lake);
  // 눈 테두리는 땅 위에만 (강에 닿는 끝이 물속에 띠로 남지 않게)
  clipped(c, k("land"), () => run(66, SNOW.dent));
  c.fillStyle = FRESH.base; c.fill(lake);
  run(54, FRESH.base);
  clipped(c, lake, () => { blob(c, lump(dice(211), 1085, 248, 128, 46, 12, 0.07), FRESH.deep); c.lineWidth = 9; c.strokeStyle = "#d8f1f6"; c.stroke(lake); });
  run(46, FRESH.base);
  for (const [x, y] of [[1020, 225], [1140, 245], [1070, 280], [1180, 210]]) stroke(c, "rgba(238,250,252,0.75)", 2.4, x, y, x + 22, y);
  for (const [x, y] of STEPS) {
    oval(c, x, y + 5, 18, 9.5, "rgba(241,251,253,0.8)");
    oval(c, x, y + 4, 16, 9, "#b98e70");
    oval(c, x, y, 16, 9, "#e2c1a5");
    oval(c, x - 3, y - 2, 9, 4, "#eed4bd");
  }
  for (const [x, y0, y1] of p.falls) {
    fill(c, FRESH.deep, x - 26, y0 - 2, x + 26, y0 - 2, x + 30, y1 + 6, x - 30, y1 + 6);
    stroke(c, "#e4f6fa", 5, x - 22, y0, x + 22, y0);
  }
}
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
export function bakeHill(c: C, k: Cutter): void {
  if (!k.hits("tier0") && !k.hits("tier1")) return;
  for (const z of TIERS) tier(c, k, z);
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
