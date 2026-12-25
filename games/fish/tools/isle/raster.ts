import type { Vec } from "../../src/types";

/** 섬 모양 뽑는 도구: 작은 판에 칠하고 · 흐리고 · 테두리를 선으로 뽑는다 (화면 없이, 어디서 돌려도 같은 결과) */
export const K = 0.5;
export type Frame = { x: number; y: number; w: number; h: number };
/** 판 (한 칸 = 1/K px) */
export class Plate {
  readonly gw: number;
  readonly gh: number;
  readonly a: Uint8Array;
  constructor(readonly f: Frame) {
    this.gw = Math.round(f.w * K);
    this.gh = Math.round(f.h * K);
    this.a = new Uint8Array(this.gw * this.gh);
  }
  /** 1 칠하기 · 0 지우기 */
  ink: 0 | 1 = 1;
  /** 둘레들로 둘러싼 안 (감긴 수가 0 이 아닌 곳) */
  poly(...rings: Vec[][]) {
    const { gw, gh, a, f } = this;
    const rows: { x: number; w: number }[][] = [];
    for (const r of rings) r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      const ay = (p.y - f.y) * K - 0.5, by = (q.y - f.y) * K - 0.5;
      if (ay === by) return;
      const ax = (p.x - f.x) * K - 0.5, bx = (q.x - f.x) * K - 0.5;
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by))), y1 = Math.min(gh - 1, Math.ceil(Math.max(ay, by)) - 1);
      for (let y = y0; y <= y1; y++) (rows[y] ??= []).push({ x: ax + ((bx - ax) * (y - ay)) / (by - ay), w: by > ay ? 1 : -1 });
    });
    rows.forEach((row, y) => {
      row.sort((u, v) => u.x - v.x);
      let n = 0;
      row.forEach((e, i) => {
        n += e.w;
        if (!n || i + 1 >= row.length) return;
        const x0 = Math.max(0, Math.ceil(e.x)), x1 = Math.min(gw - 1, Math.floor(row[i + 1].x));
        if (x1 >= x0) a.fill(this.ink, y * gw + x0, y * gw + x1 + 1);
      });
    });
  }
  box(x: number, y: number, w: number, h: number) {
    this.poly([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]);
  }
  oval(x: number, y: number, a: number, b: number) {
    this.poly(Array.from({ length: 48 }, (_, i) => ({ x: x + Math.cos((i / 48) * 2 * Math.PI) * a, y: y + Math.sin((i / 48) * 2 * Math.PI) * b })));
  }
  /** 굵은 선 (꺾인 곳은 둥글게). round: 끝도 둥글게 */
  line(pts: Vec[], w: number, close = false, round = true) {
    const n = pts.length;
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const p = pts[i], q = pts[(i + 1) % n], d = Math.hypot(q.x - p.x, q.y - p.y);
      if (!d) continue;
      const u = ((q.y - p.y) / d) * (w / 2), v = (-(q.x - p.x) / d) * (w / 2);
      this.poly([{ x: p.x + u, y: p.y + v }, { x: q.x + u, y: q.y + v }, { x: q.x - u, y: q.y - v }, { x: p.x - u, y: p.y - v }]);
      if (round || close || i > 0) this.oval(p.x, p.y, w / 2, w / 2);
      if (round && !close && i === n - 2) this.oval(q.x, q.y, w / 2, w / 2);
    }
  }
  /** 가장자리를 가로 dx · 세로 dy px 만큼 깎는다 */
  shrink(dx: number, dy: number) {
    const { gw, gh, a } = this, rx = Math.round(dx * K), ry = Math.round(dy * K);
    const pass = (n: number, m: number, at: (i: number, j: number) => number, r: number) => {
      const row = new Uint8Array(n);
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) row[i] = a[at(i, j)];
        let last = -1e9;
        for (let i = 0; i < n; i++) { if (!row[i]) last = i; if (i - last <= r) a[at(i, j)] = 0; }
        last = 1e9;
        for (let i = n - 1; i >= 0; i--) { if (!row[i]) last = i; if (last - i <= r) a[at(i, j)] = 0; }
      }
    };
    pass(gw, gh, (i, j) => j * gw + i, rx);
    pass(gh, gw, (i, j) => i * gw + j, ry);
  }
}

/** 가우스 흐림 (sigma: 칸) */
function blur(src: Uint8Array, gw: number, gh: number, sigma: number): Float32Array {
  const r = Math.ceil(sigma * 3), k = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const sum = k.reduce((a, b) => a + b, 0), w = k.map((v) => v / sum);
  let a = Float32Array.from(src), b = new Float32Array(a.length);
  const pass = (n: number, m: number, at: (i: number, j: number) => number) => {
    const row = new Float32Array(n);
    for (let j = 0; j < m; j++) {
      let first = -1, last = -1;
      for (let i = 0; i < n; i++) { row[i] = a[at(i, j)]; if (row[i]) { if (first < 0) first = i; last = i; } }
      if (first < 0) { for (let i = 0; i < n; i++) b[at(i, j)] = 0; continue; }
      for (let i = 0; i < n; i++) {
        let v = 0;
        if (i >= first - r && i <= last + r) for (let q = Math.max(-r, -i), e = Math.min(r, n - 1 - i); q <= e; q++) v += row[i + q] * w[q + r];
        b[at(i, j)] = v;
      }
    }
    [a, b] = [b, a];
  };
  pass(gw, gh, (i, j) => j * gw + i);
  pass(gh, gw, (i, j) => i * gw + j);
  return a;
}

/** 점 사이를 고르게 */
export function even(pts: Vec[], gap: number): Vec[] {
  const out: Vec[] = [];
  let left = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], d = Math.hypot(b.x - a.x, b.y - a.y);
    for (; left < d; left += gap) out.push({ x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d });
    left -= d;
  });
  return out;
}

/** 칠한 판의 가장자리를 px 만큼 둥글려 선으로. 안쪽이 나아가는 방향의 오른쪽이다 */
export function outline(p: Plate, px: number, gap = 10): Vec[][] {
  const { gw, gh, f } = p, d = blur(p.a, gw, gh, px * K), v = (x: number, y: number) => d[y * gw + x];
  const next = new Map<number, number>();
  // 칸 둘레: 가로 모서리는 짝수, 세로 모서리는 홀수 번호
  const SIDES: Record<number, [string, string][]> = {
    1: [["L", "B"]], 2: [["B", "R"]], 3: [["L", "R"]], 4: [["R", "T"]], 5: [["L", "B"], ["R", "T"]], 6: [["B", "T"]], 7: [["L", "T"]],
    8: [["T", "L"]], 9: [["T", "B"]], 10: [["T", "L"], ["B", "R"]], 11: [["T", "R"]], 12: [["R", "L"]], 13: [["R", "B"]], 14: [["B", "L"]],
  };
  for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
    const q = (v(x, y) > 0.5 ? 8 : 0) | (v(x + 1, y) > 0.5 ? 4 : 0) | (v(x + 1, y + 1) > 0.5 ? 2 : 0) | (v(x, y + 1) > 0.5 ? 1 : 0);
    if (!q || q === 15) continue;
    const i = (y * gw + x) * 2, id: Record<string, number> = { T: i, L: i + 1, R: i + 3, B: i + gw * 2 };
    for (const [a, b] of SIDES[q]) next.set(id[a], id[b]);
  }
  const at = (e: number): Vec => {
    const i = e >> 1, x = i % gw, y = Math.floor(i / gw), up = e & 1, a = v(x, y), b = up ? v(x, y + 1) : v(x + 1, y), t = (0.5 - a) / (b - a || 1);
    return { x: f.x + (x + 0.5 + (up ? 0 : t)) / K, y: f.y + (y + 0.5 + (up ? t : 0)) / K };
  };
  const rings: Vec[][] = [];
  while (next.size) {
    const s = next.keys().next().value!, raw: Vec[] = [];
    for (let e: number | undefined = s; e !== undefined && next.has(e);) { raw.push(at(e)); const n: number = next.get(e)!; next.delete(e); e = n; }
    const ring = even(raw, gap);
    if (ring.length >= 6) rings.push(ring);
  }
  return rings;
}
