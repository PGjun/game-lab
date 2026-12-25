import type { Vec } from "../types";
import { BRIDGE_HW, PIER_HW } from "../decks";
import { area } from "./area";
import { along, away, blob, clipped, dent, dice, fill, FRESH, GRASS, lump, oval, pick, SAND, SEA, slab, SNOW, stroke, TOWN, type C, type Rnd } from "./brush";
import { marks, type Cutter } from "./cut";
import { bankEnds, skipEnds, THICK } from "./bank";
import { HILL, stepStones } from "./hill";
import { PLAN as p } from "./plan";
import { BRIDGES, PIERS } from "./sites";

/**
 * 안 움직이는 땅 한 조각 (terrain.ts 가 구워 둔다): 바다 · 눈땅 · 모래 · 녹은 풀밭 · 부두 · 길 · 광장 · 산.
 * 바닥은 비워 두고 색은 맑고 따뜻하게, 결은 가까이 봐야 보일 만큼만. 모양은 모두 지도(plan.ts)에서 나온다
 */
const QUAY = { gap: "#d3bfa3", cols: ["#e6d6be", "#e9dac4", "#e3d2b9"], side: "#b99c7c", brick: ["#c9ad8c", "#c2a583", "#d0b596"], rim: ["#f3e7d3", "#efe2cc"] };
const land = area("land"), sand = area("sand"), quay = area("quay"), thaw = area("thaw"), trail = area("trail"), plaza = area("plaza");
const W = 4050, TOP = -400, H = 3300;
const [stream, pond] = p.fresh;
/** 연못 가운데 (지도에서 옮기면 그림도 따라간다) */
const POND = { x: pond.reduce((s, v) => s + v.x, 0) / pond.length, y: pond.reduce((s, v) => s + v.y, 0) / pond.length };
const fillPath = (c: C, path: Path2D, col: string | CanvasGradient) => { c.fillStyle = col; c.fill(path, "evenodd"); };
const line = (c: C, path: Path2D, col: string, w: number) => { c.lineCap = c.lineJoin = "round"; c.strokeStyle = col; c.lineWidth = w; c.stroke(path); };
const down = (c: C, path: Path2D, dy: number, col: string) => { c.save(); c.translate(0, dy); fillPath(c, path, col); c.restore(); };
/** 항구 안 물빛: 가운데에서 inner 까지는 고르게, 물길을 지나 outer 에서 섬 둘레 바다색이 된다 */
const HARBOR = { x: 2000, y: 1690, inner: 760, outer: 1140 };
/** 둘레 네 점까지 다 ok 인가 */
const around = (x: number, y: number, dx: number, dy: number, ok: (x: number, y: number) => boolean) =>
  ok(x, y) && ok(x + dx, y) && ok(x - dx, y) && ok(x, y + dy) && ok(x, y - dy);

function wave(c: C, x: number, y: number, w: number, col: string) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x, y - w * 0.3, x + w, y);
  c.quadraticCurveTo(x, y - w * 0.1, x - w, y);
  c.fill();
}

// ---------- 물 ----------
function sea(c: C, k: Cutter) {
  const { x0, y0, x1, y1 } = k.box;
  c.fillStyle = SEA.open;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // 얕은 쪽 둘레에 중간 색 띠를 먼저 긋는다 (안쪽 절반은 얕은 바다가 덮어 바깥 28px 만 보인다)
  for (const [zone, col, edge] of [["deep", SEA.deep, SEA.openEdge], ["shallow", SEA.near, SEA.deepEdge]] as const) {
    line(c, k(zone), edge, 56);
    fillPath(c, k(zone), col);
  }
  if (Math.hypot(Math.max(x0 - HARBOR.x, 0, HARBOR.x - x1), Math.max(y0 - HARBOR.y, 0, HARBOR.y - y1)) < HARBOR.outer) {
    const g = c.createRadialGradient(HARBOR.x, HARBOR.y, HARBOR.inner, HARBOR.x, HARBOR.y, HARBOR.outer);
    g.addColorStop(0, SEA.harbor);
    g.addColorStop(1, SEA.near);
    fillPath(c, k("shallow"), g);
  }
  // 물가의 거품 한 줄 (밀려왔다 빠지는 물결은 water.ts)
  c.save();
  c.clip(k.not("quay"), "evenodd");
  line(c, k("land"), "rgba(241,251,253,0.55)", 16);
  c.restore();
}
function fresh(c: C, k: Cutter) {
  if (k.hits(stream)) {
    // 항구에 닿기 전에 항구 물빛으로 (항구와 만나는 곳에 경계가 안 보이게)
    const g = c.createLinearGradient(1300, 1030, 1480, 1220);
    g.addColorStop(0, FRESH.base);
    g.addColorStop(1, SEA.harbor);
    clipped(c, k("streamInk"), () => {
      c.fillStyle = c.strokeStyle = g;
      c.lineWidth = 70;
      c.lineJoin = "round";
      c.fill(k(stream));
      c.stroke(k(stream));
    });
  }
  if (!k.hits(pond)) return;
  fillPath(c, k(pond), FRESH.base);
  line(c, k(pond), FRESH.base, 70);
  blob(c, lump(dice(23), POND.x, POND.y + 10, 112, 82, 12, 0.06), FRESH.deep);
  for (const [x, y] of [[-62, -55], [58, -15], [-22, 55], [88, 65]]) wave(c, POND.x + x, POND.y + y, 14, "rgba(238,250,252,0.6)");
}

/** 부두 물가인가. 다리 곁에서는 다리 밑까지 조금 더 잇는다 (벽 끝이 다리 옆에 드러나지 않게) */
function quayside(v: Vec, o: Vec): boolean {
  const x = v.x - o.x * 14, y = v.y - o.y * 14;
  if (quay.has(x, y)) return true;
  return BRIDGES.some(({ a, b }) => [a, b].some((e) => Math.hypot(e.x - v.x, e.y - v.y) < 90)) && [-34, 34].some((d) => quay.has(x - o.y * d, y + o.x * d));
}
/** 부두 벽: 벽돌 두 줄 */
const walls = marks((add) => {
  const r = dice(37);
  for (const ring of land.rings) {
    const list: { v: Vec; u: Vec }[] = [];
    let last: Vec | null = null;
    along(ring, 15, (v, o) => {
      if (last && o.y > 0 && quayside(v, o)) list.push({ v: last, u: v });
      last = v;
    });
    for (const { v, u } of list) add(v.x, v.y, 45, (c) => stroke(c, QUAY.side, 4, v.x, v.y, u.x, u.y, u.x, u.y + 22, v.x, v.y + 22, v.x, v.y));
    for (const { v, u } of list) add(v.x, v.y, 45, (c) => fill(c, QUAY.side, v.x, v.y, u.x, u.y, u.x, u.y + 22, v.x, v.y + 22));
    list.forEach(({ v, u }, i) => {
      const x = (v.x + u.x) / 2, y = (v.y + u.y) / 2, w = Math.abs(u.x - v.x), lean = (u.y - v.y) / (u.x - v.x);
      if (w < 5) return;
      for (let j = 0; j < 2; j++) if ((i + j) % 2) {
        const col = pick(r, QUAY.brick);
        // 벽이 기운 만큼 벽돌도 기울인다 (비스듬한 벽 밑으로 계단처럼 삐져나오지 않게)
        add(x, y, 45, (c) => {
          c.save();
          c.transform(1, lean, 0, 1, x, y);
          slab(c, col, 1 - w, 2 + j * 10.5, w * 2 - 2, 9, 2.5);
          c.restore();
        });
      }
    });
  }
});
/** 땅의 두께: 눈땅은 눈 쌓인 옆면, 풀밭은 흙 옆면 (모래사장은 물과 바로 만난다) */
function banks(c: C, k: Cutter) {
  const edge = k("land");
  c.save();
  c.clip(k.not("beach"), "evenodd");
  skipEnds(c);
  down(c, edge, 22, "rgba(48,120,150,0.2)");
  // 옆면은 같은 모양을 내려 겹친다: 섬 둘레가 완만해 이만큼 띄엄띄엄 겹쳐도 틈이 안 보인다
  for (const d of [THICK, THICK / 2]) down(c, edge, d, SNOW.side);
  if (k.hits("thaw")) {
    c.clip(k("thaw"), "evenodd");
    for (const [d, col] of [[THICK, "#c79f72"], [9, "#d9b688"], [4.5, "#d9b688"]] as const) down(c, edge, d, col);
  }
  c.restore();
  bankEnds(c, k);
  walls(c, k);
}

// ---------- 눈 · 풀 ----------
const open = (x: number, y: number) => land.has(x, y) && ![sand, thaw, quay, plaza, trail].some((z) => z.has(x, y));
const grassy = (x: number, y: number) => land.has(x, y) && thaw.has(x, y) && ![sand, quay, trail].some((z) => z.has(x, y));
const snowSoft = marks((add) => {
  const r = dice(53);
  for (let i = 0; i < 60; i++) {
    const [x, y, a, b] = [100 + r() * 3650, -320 + r() * 3200, 90 + r() * 130, 34 + r() * 40];
    const q = lump(r, x, y, a, b, 9, 0.14);
    add(x, y, 260, (c) => blob(c, q, SNOW.soft));
  }
});
const dents = marks((add) => {
  const r = dice(54);
  for (let i = 0; i < 260; i++) {
    const x = 80 + r() * 3650, y = -340 + r() * 3330;
    if (!around(x, y, 26, 20, open)) continue;
    const s = 0.8 + r() * 0.5;
    add(x, y, 14, (c) => dent(c, x, y, s));
  }
});
function snow(c: C, k: Cutter) {
  fillPath(c, k("land"), SNOW.base);
  clipped(c, k("land"), () => {
    snowSoft(c, k);
    line(c, k("land"), SNOW.hi, 9);
  });
  dents(c, k);
}
const meadowSoft = marks((add) => {
  const r = dice(89);
  for (let i = 0; i < 34; i++) {
    const [x, y, a, b] = [450 + r() * 2350, 1920 + r() * 1020, 70 + r() * 100, 26 + r() * 30];
    const q = lump(r, x, y, a, b, 9, 0.14);
    add(x, y, 200, (c) => blob(c, q, GRASS.soft));
  }
});
const blade = (c: C, x: number, y: number) => { for (const [a, b, h] of [[-4, -7, 7], [0, 0, 10], [4, 7, 7]]) stroke(c, GRASS.blade, 2, x + a * 0.5, y, x + b * 0.8, y - h); };
function flower(c: C, col: string, x: number, y: number) {
  stroke(c, GRASS.blade, 1.8, x, y + 9, x, y);
  for (let i = 0; i < 5; i++) oval(c, x + Math.cos(i * 1.257 - 1.57) * 4.3, y + Math.sin(i * 1.257 - 1.57) * 4.1, 3.2, 3.2, col);
  oval(c, x, y, 2.5, 2.5, "#f4a94a");
}
const sprouts = marks((add) => {
  const r = dice(90);
  for (let i = 0; i < 520; i++) {
    const x = 450 + r() * 2350, y = 1920 + r() * 1020;
    if (around(x, y, 16, 14, grassy)) add(x, y, 14, (c) => blade(c, x, y));
  }
  for (const [u, v] of p.flowers) for (let i = 0; i < 4; i++) {
    const x = u + away(r, 28), y = v + away(r, 20), col = pick(r, ["#ffffff", "#ffc4d3", "#ffe08a", "#cdb9f0"]);
    if (around(x, y, 12, 12, (a, b) => land.has(a, b) && thaw.has(a, b))) add(x, y, 14, (c) => flower(c, col, x, y));
  }
});
function meadow(c: C, k: Cutter) {
  if (!k.hits("thaw")) return;
  clipped(c, k("land"), () => {
    fillPath(c, k("thaw"), GRASS.base);
    clipped(c, k("thaw"), () => {
      meadowSoft(c, k);
      line(c, k("land"), GRASS.edge, 7);
    });
    // 연못가 모래
    c.save();
    c.beginPath();
    c.rect(POND.x - 255, POND.y - 205, 510, 400);
    c.clip();
    line(c, k("land"), "#ead9b4", 16);
    c.restore();
  });
  sprouts(c, k);
}

// ---------- 부두 · 모래 · 길 · 광장 ----------
/** 어긋나게 깐 돌: 네모 안에 줄줄이, 한 장씩 색이 다르다 */
const paving = marks((add) => {
  const r = dice(101), w = 46, h = 27, gap = 1.5;
  for (let y = quay.box.y0 - 10, j = 0; y < quay.box.y1; y += h, j++) for (let x = quay.box.x0 - 40 - (j % 2) * w * 0.5 - r() * 8; x < quay.box.x1;) {
    const ww = w * (0.72 + r() * 0.6), col = pick(r, QUAY.cols), sk = away(r, 1.3), t = away(r, 1), at = x;
    const mx = x + ww / 2, my = y + h / 2;
    if (quay.has(mx, my) || quay.has(mx + 20, my) || quay.has(mx - 20, my)) add(mx, my, 40, (c) => slab(c, col, at + gap / 2, y + gap / 2 + t, ww - gap, h - gap, [4 + sk, 5, 4, 5 - sk]));
    x += ww;
  }
});
/** 부두 가장자리 돌 */
const rim = marks((add) => {
  const r = dice(102);
  for (const ring of land.rings) along(ring, 30, (v, o) => {
    if (!quayside(v, o)) return;
    const x = v.x - o.x * 6, y = v.y - o.y * 6, a = Math.atan2(o.y, o.x) + Math.PI / 2, col = pick(r, QUAY.rim);
    add(x, y, 24, (c) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      slab(c, QUAY.gap, -15.6, -7, 31, 16, 3);
      slab(c, col, -14.6, -7, 29, 13, 4);
      c.restore();
    });
  });
});
function wharf(c: C, k: Cutter) {
  if (!k.hits("quay")) return;
  clipped(c, k("land"), () => {
    fillPath(c, k("quay"), QUAY.gap);
    clipped(c, k("quay"), () => paving(c, k));
  });
  rim(c, k);
}
/** 모래사장 파도 거품: 모래 끝으로 갈수록 가늘어진다 */
const surf = marks((add) => {
  const runs: Vec[][] = [];
  for (const ring of land.rings) {
    let on = false;
    along(ring, 7, (v, o, i) => {
      const s = sand.has(v.x - o.x * 14, v.y - o.y * 14), d = 8 + Math.sin(i * 0.11) * 5;
      if (s && !on) runs.push([]);
      if (s) runs[runs.length - 1].push({ x: v.x + o.x * d, y: v.y + o.y * d });
      on = s;
    });
  }
  for (const q of runs) for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], w = Math.min(17, 2 + i * 0.9, 2 + (q.length - i) * 0.9);
    add(b.x, b.y, 24, (c) => stroke(c, SEA.foam, w, a.x, a.y, b.x, b.y));
  }
});
const onSand = (x: number, y: number) => sand.has(x, y) && land.has(x, y);
const sandSoft = marks((add) => {
  const r = dice(71);
  for (let i = 0; i < 170; i++) {
    const x = 380 + r() * 3350, y = -320 + r() * 3210, a = 40 + r() * 50, b = 12 + r() * 12;
    if (!Array.from({ length: 16 }, (_, j) => j * 0.393).every((t) => onSand(x + Math.cos(t) * a * 1.2, y + Math.sin(t) * b * 1.2))) continue;
    const q = lump(r, x, y, a, b, 9, 0.15);
    add(x, y, 110, (c) => blob(c, q, SAND.soft));
  }
});
function shell(c: C, col: string) {
  oval(c, 1, 3, 6, 2.4, "rgba(170,130,80,0.3)");
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, 4);
  c.quadraticCurveTo(-7, 0, -5, -4);
  c.quadraticCurveTo(0, -7, 5, -4);
  c.quadraticCurveTo(7, 0, 0, 4);
  c.fill();
  for (const u of [-2.6, 0, 2.6]) stroke(c, "rgba(214,150,130,0.7)", 0.8, 0, 3, u, -4);
}
const grains = marks((add) => {
  const r = dice(72);
  for (let i = 0; i < 800; i++) {
    const x = 380 + r() * 3350, y = -320 + r() * 3210;
    if (!around(x, y, 14, 14, onSand)) continue;
    if (r() < 0.8) { add(x, y, 3, (c) => oval(c, x, y, 1.7, 1.3, "#d9c08f")); continue; }
    const a = away(r, 1.2), col = pick(r, ["#fff6ec", "#ffd9cf", "#fbe6d2"]);
    add(x, y, 10, (c) => { c.save(); c.translate(x, y); c.rotate(a); shell(c, col); c.restore(); });
  }
});
function beach(c: C, k: Cutter) {
  if (!k.hits("dirt")) return;
  surf(c, k);
  clipped(c, k("land"), () => {
    // 흙길은 부두 돌바닥 밑으로 들어간다
    c.clip(k.not("quay"), "evenodd");
    fillPath(c, k("dirt"), SAND.base);
    clipped(c, k("dirt"), () => {
      sandSoft(c, k);
      line(c, k("land"), SAND.wet, 40);
      grains(c, k);
    });
  });
}
/** 덜 녹고 남은 눈: 풀과 흙길 위에 도톰하게 얹힌다 */
function drifts(c: C, k: Cutter) {
  if (!k.hits("drift")) return;
  clipped(c, k("land"), () => { for (const [dy, col] of [[9, "rgba(84,128,60,0.22)"], [5, SNOW.side], [0, SNOW.hi]] as const) down(c, k("drift"), dy, col); });
}
const scuffs = marks((add) => {
  const r = dice(131);
  for (const w of p.ways) if (w.kind === "trail") w.pts.forEach((v, i) => {
    if (i % 3 !== 1 || sand.has(v.x, v.y) || !around(v.x, v.y, 14, 10, (x, y) => !quay.has(x, y))) return;
    const x = v.x + away(r, 6), y = v.y + away(r, 6), a = 6 + r() * 3, b = 3 + r() * 1.5;
    add(x, y, 10, (c) => oval(c, x, y, a, b, SAND.soft));
  });
});
const pavers = marks((add) => {
  const r: Rnd = dice(151), { x: fx, y: fy } = p.fire;
  for (let y = plaza.box.y0 + 14, j = 0; y < plaza.box.y1; y += 38, j++) for (let x = plaza.box.x0 + (j % 2) * 36; x < plaza.box.x1 - 40; x += 72) {
    if (Math.hypot(x - fx, (y - fy) * 1.35) <= 170) continue;
    const u = x + away(r, 12), v = y + away(r, 7), col = pick(r, TOWN.stone), w = (12 + r() * 5) * 1.5;
    add(u, v, 26, (c) => slab(c, col, u - 10.5, v - 6.75, w, 13.5, 6));
  }
  add(fx, fy, 160, (c) => { oval(c, fx, fy, 154, 111, TOWN.edge); oval(c, fx, fy, 148, 106, "#fdebca"); });
  for (const [R, n, w] of [[126, 27, 11], [92, 19, 11]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.283, x = fx + Math.cos(a) * R, y = fy + Math.sin(a) * R * 0.74, col = pick(r, TOWN.stone.filter((q) => q !== "#fbe8c6"));
    add(x, y, 20, (c) => { c.save(); c.translate(x, y); c.rotate(a + 1.57); slab(c, col, -w, -6, w * 2, 12, 5); c.restore(); });
  }
  // 모닥불 온기가 번진 바닥
  add(fx, fy, 250, (c) => {
    c.save();
    c.translate(fx, fy);
    c.scale(1, 0.74);
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 250);
    g.addColorStop(0, "rgba(255,170,70,0.5)");
    g.addColorStop(0.5, "rgba(255,190,100,0.2)");
    g.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = g;
    c.fillRect(-250, -250, 500, 500);
    c.restore();
  });
});
function square(c: C, k: Cutter) {
  if (!k.hits("plaza")) return;
  clipped(c, k("land"), () => {
    // 광장 테두리는 흙길이 들어오는 입구에서 끊는다
    clipped(c, k.not("trail"), () => line(c, k("plaza"), TOWN.edge, 12));
    fillPath(c, k("plaza"), TOWN.base);
    clipped(c, k("plaza"), () => pavers(c, k));
  });
}
/** 물에 진 다리 · 잔교 그림자 */
const deckShade = marks((add) => {
  for (const [list, w, dx, dy] of [[BRIDGES, BRIDGE_HW * 2 - 4, 10, 18], [PIERS, PIER_HW * 2 - 2, 3, 20]] as const) for (const { a, b } of list) {
    const r = Math.hypot(b.x - a.x, b.y - a.y) / 2 + 50;
    add((a.x + b.x) / 2, (a.y + b.y) / 2, r, (c) => {
      c.lineCap = "butt";
      c.lineWidth = w;
      c.strokeStyle = "rgba(44,120,160,0.2)";
      c.beginPath();
      c.moveTo(a.x + dx, a.y + dy);
      c.lineTo(b.x + dx, b.y + dy);
      c.stroke();
    });
  }
});

/** 조각 하나를 그리는 차례 (terrain.ts 가 몇 프레임에 나눠 부른다). 하나하나는 그리기 상태를 남기지 않고, c 는 마을 좌표로 맞춰 둔다 */
type Step = (c: C, k: Cutter) => void;
const LAND: Step[] = [
  sea, fresh, banks, snow, meadow, wharf, beach, (c, k) => clipped(c, k("land"), () => scuffs(c, k)), drifts, square,
  ...HILL, stepStones, (c, k) => clipped(c, k.not("land"), () => deckShade(c, k)),
];
export const groundSteps = ({ box: b }: Cutter): readonly Step[] => (b.x1 < 0 || b.y1 < TOP || b.x0 > W || b.y0 > H ? [sea] : LAND);
