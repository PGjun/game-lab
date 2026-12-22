/**
 * 공포게임들이 같이 쓰는 건물 셈: 방·문·가구 네모를 받아 걷기 판정, 벽에 막히는 시야, 길 찾기, 문 여닫기를 해 준다. 그림·소리 없음.
 * 바닥 네모(rooms) 위로 FACE 만큼이 그 방의 북쪽 벽면이다 (빛이 닿는 곳). 자리는 모두 CELL 의 배수.
 */
export type P = { x: number; y: number };
export type R = { x: number; y: number; w: number; h: number };

export const CELL = 8;
export const FACE = 64;

/** ns: 위아래 방 사이 (남쪽 방의 벽면에 문짝이 보인다) · ew: 좌우 방 사이. arch 는 문짝 없는 길 */
export type Door<Id extends string = string> = {
  id: string; way: "ns" | "ew"; gap: R; rooms: [Id, Id]; arch: boolean;
  locked: boolean; open: number; hold: number;
  /** 아무도 안 미는데 hold 동안 저절로 열린다 */
  pull: boolean;
};
export const door = <Id extends string>(id: string, way: "ns" | "ew", x: number, y: number, w: number, h: number, rooms: [Id, Id], more: Partial<Door<Id>> = {}): Door<Id> =>
  ({ id, way, gap: { x, y, w, h }, rooms, arch: false, locked: false, open: 0, hold: 0, pull: false, ...more });

export const has = (r: R, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);

/** 건물 하나: 크기 · 방 · 문 · 가구 발자리 */
export type Site<Id extends string> = { w: number; h: number; rooms: Record<Id, R>; doors: Door<Id>[]; blocks: readonly R[] };

/** 문을 미는 것 (나·귀신): 자리, 가려는 쪽, 세게 미는지 */
export type Mover = P & { dir: P; loud: boolean; who: "me" | "ghost" };
export type DoorEvent<Id extends string = string> = (d: Door<Id>, what: "open" | "close", by: Mover | null) => void;

/** 길 찾기 칸 */
const NAV = 16;
export const FAR = 1e9;
/** 걸어서 거리 (칸마다, 못 가면 FAR) */
export type Field = Float32Array;
/** 이만큼 열려야 문 너머가 보인다 */
const SEE_OPEN = 0.3;

export type Plan<Id extends string> = ReturnType<typeof createPlan<Id>>;
export function createPlan<Id extends string>(site: Site<Id>) {
  const { doors, blocks, rooms } = site;
  const ids = Object.keys(rooms) as Id[];
  const GX = site.w / CELL, GY = site.h / CELL;
  const NX = Math.ceil(site.w / NAV), NY = Math.ceil(site.h / NAV);
  /** 1 = 빛이 못 지나는 칸 */
  const wall = new Uint8Array(GX * GY);
  let corners: P[] = [];
  let shut = "";
  const nav = new Uint8Array(NX * NY);

  function buildSight(): void {
    wall.fill(1);
    const carve = (r: R, v: 0 | 1) => {
      for (let j = r.y / CELL; j < (r.y + r.h) / CELL; j++) for (let i = r.x / CELL; i < (r.x + r.w) / CELL; i++) wall[j * GX + i] = v;
    };
    for (const id of ids) {
      const r = rooms[id];
      carve({ x: r.x, y: r.y - FACE, w: r.w, h: r.h + FACE }, 0);
    }
    for (const d of doors) {
      carve(d.gap, 0);
      if (d.arch || d.open >= SEE_OPEN) continue;
      // 닫힌 문: 양쪽에서 문짝이 보이게 가는 줄만 막는다
      if (d.way === "ns") carve({ ...d.gap, h: CELL }, 1);
      else carve({ ...d.gap, x: d.gap.x + CELL, w: CELL }, 1);
    }
    corners = [];
    for (let j = 1; j < GY; j++) for (let i = 1; i < GX; i++) {
      const a = wall[(j - 1) * GX + i - 1], b = wall[(j - 1) * GX + i], c = wall[j * GX + i - 1], d = wall[j * GX + i];
      const n = a + b + c + d;
      if (n === 1 || n === 3 || (n === 2 && a === d)) corners.push({ x: i * CELL, y: j * CELL });
    }
  }

  const onFloor = (x: number, y: number) =>
    ids.some((id) => has(rooms[id], x, y)) || doors.some((d) => !d.locked && has(d.gap, x, y));
  /** 발 자리 p 에 설 수 있나 (half: 몸 반폭) */
  function free(p: P, half = 10): boolean {
    const x0 = p.x - half, x1 = p.x + half, y0 = p.y - 7, y1 = p.y + 2;
    if (!onFloor(x0, y0) || !onFloor(x1, y0) || !onFloor(x0, y1) || !onFloor(x1, y1)) return false;
    return !blocks.some((b) => x1 > b.x && x0 < b.x + b.w && y1 > b.y && y0 < b.y + b.h);
  }
  /** 문틀 모서리에 살짝 걸렸을 때 비켜 주는 자리 (walkOn 의 round): 문으로 들어갈 때는 문 가운데 쪽, 막 나와 꺾을 때는 방 쪽 */
  function thread(p: P, _next: P, sx: number, sy: number): P | null {
    const len = Math.hypot(sx, sy);
    const shift = (off: number, max: number) => (off && Math.abs(off) < max ? Math.sign(off) * Math.min(len, Math.abs(off)) : 0);
    /** 문 밖으로 나가는 가까운 쪽까지 (a: 앞쪽 끝, b: 뒤쪽 끝) */
    const out = (v: number, a: number, b: number) => (v <= a || v >= b ? 0 : v - a < b - v ? a - v : b - v);
    for (const d of doors) {
      const g = d.gap;
      if (d.locked) continue;
      if (d.way === "ns") {
        if (p.x < g.x - 8 || p.x > g.x + g.w + 8 || p.y < g.y - 12 || p.y > g.y + g.h + 16) continue;
        const across = Math.abs(sx) > Math.abs(sy);
        const k = across ? shift(out(p.y, g.y - 2.5, g.y + g.h + 7.5), 12) : shift(clamp(p.x, g.x + 10.5, g.x + g.w - 10.5) - p.x, 18);
        if (k) return across ? { x: p.x, y: p.y + k } : { x: p.x + k, y: p.y };
      } else {
        if (p.y < g.y - 11 || p.y > g.y + g.h + 16 || p.x < g.x - 18 || p.x > g.x + g.w + 18) continue;
        const across = Math.abs(sy) > Math.abs(sx);
        const k = across ? shift(out(p.x, g.x - 10.5, g.x + g.w + 10.5), 12) : shift(clamp(p.y, g.y + 7.5, g.y + g.h - 2.5) - p.y, 18);
        if (k) return across ? { x: p.x + k, y: p.y } : { x: p.x, y: p.y + k };
      }
    }
    return null;
  }
  const center = (i: number): P => ({ x: (i % NX) * NAV + NAV / 2, y: Math.floor(i / NX) * NAV + NAV / 2 });
  function buildNav(): void {
    for (let i = 0; i < nav.length; i++) nav[i] = free(center(i), 9) ? 1 : 0;
  }
  buildSight();
  buildNav();

  /** (ox, oy) 에서 (dx, dy) 쪽으로 벽까지 거리 (최대 max) */
  function cast(ox: number, oy: number, dx: number, dy: number, max: number): number {
    let i = Math.floor(ox / CELL), j = Math.floor(oy / CELL);
    if (wall[j * GX + i]) return 0;
    const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1;
    const tx = dx ? CELL / Math.abs(dx) : FAR, ty = dy ? CELL / Math.abs(dy) : FAR;
    let nx = dx ? ((dx > 0 ? (i + 1) * CELL : i * CELL) - ox) / dx : FAR;
    let ny = dy ? ((dy > 0 ? (j + 1) * CELL : j * CELL) - oy) / dy : FAR;
    for (;;) {
      const t = Math.min(nx, ny);
      if (t >= max) return max;
      if (nx < ny) { i += si; nx += tx; } else { j += sj; ny += ty; }
      if (i < 0 || j < 0 || i >= GX || j >= GY || wall[j * GX + i]) return t;
    }
  }
  function sees(a: P, b: P): boolean {
    const d = dist(a, b);
    if (d < 1) return true;
    // 발 바로 위에서 잰다 (벽에 붙어 서도 벽 안이 안 되게)
    return cast(a.x, a.y - 4, (b.x - a.x) / d, (b.y - a.y) / d, d) >= d - 0.5;
  }

  /** 곧게 걸어갈 수 있나 */
  function straight(a: P, b: P): boolean {
    const n = Math.ceil(dist(a, b) / 6);
    for (let i = 1; i <= n; i++) if (!free({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }, 9)) return false;
    return true;
  }
  /** 가장 가까운 걸을 수 있는 칸 */
  function cellOf(p: P): number {
    const ci = Math.floor(p.x / NAV), cj = Math.floor(p.y / NAV);
    let best = -1, bd = FAR;
    for (let r = 0; r < 5 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= NX || j >= NY || !nav[j * NX + i]) continue;
      const c = j * NX + i;
      // 벽 너머 칸을 고르지 않게 보이는 칸을 먼저
      const d = dist(center(c), p) + (sees(p, center(c)) ? 0 : 500);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  const queue = new Int32Array(NX * NY * 8);
  /** to 까지 걸어서 거리 지도 */
  function field(to: P, out: Field = new Float32Array(NX * NY)): Field {
    out.fill(FAR);
    const s = cellOf(to);
    if (s < 0) return out;
    let head = 0, tail = 0;
    out[s] = 0;
    queue[tail++] = s;
    while (head < tail) {
      const c = queue[head++];
      const i = c % NX, j = (c - i) / NX;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= NX || b >= NY) continue;
        const n = b * NX + a;
        if (!nav[n] || (di && dj && (!nav[j * NX + a] || !nav[b * NX + i]))) continue;
        const d = out[c] + (di && dj ? 22.6 : 16);
        if (d < out[n] - 0.1 && tail < queue.length) { out[n] = d; queue[tail++] = n; }
      }
    }
    return out;
  }
  const at = (f: Field, p: P): number => { const c = cellOf(p); return c < 0 ? FAR : f[c]; };
  /** 거리 지도를 따라 다음에 향할 자리 (곧게 갈 수 있는 데까지 앞질러 본다) */
  function toward(f: Field, p: P, goal: P): P {
    if (dist(p, goal) < 60 && straight(p, goal)) return goal;
    let c = cellOf(p);
    if (c < 0) return goal;
    let best = center(c);
    for (let k = 0; k < 9; k++) {
      const i = c % NX, j = (c - i) / NX;
      let n = c;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= NX || b >= NY || (di && dj && (!nav[j * NX + a] || !nav[b * NX + i]))) continue;
        if (f[b * NX + a] < f[n]) n = b * NX + a;
      }
      if (n === c) return straight(p, goal) ? goal : best;
      c = n;
      if (straight(p, center(c))) best = center(c);
      else if (k > 0) break;
    }
    return best;
  }

  function pushes(d: Door<Id>, m: Mover): boolean {
    const g = d.gap;
    if (d.way === "ns") {
      if (m.x < g.x - 6 || m.x > g.x + g.w + 6) return false;
      if (m.y < g.y) return m.y > g.y - 26 && m.dir.y > 0.3;
      if (m.y > g.y + g.h) return m.y < g.y + g.h + 26 && m.dir.y < -0.3;
      return m.x > g.x && m.x < g.x + g.w;
    }
    if (m.y < g.y - 8 || m.y > g.y + g.h + 8) return false;
    if (m.x < g.x) return m.x > g.x - 30 && m.dir.x > 0.3;
    if (m.x > g.x + g.w) return m.x < g.x + g.w + 30 && m.dir.x < -0.3;
    return true;
  }
  /** 문: 밀면 열리고, 떠나면 스스로 닫힌다 */
  function moveDoors(dt: number, movers: readonly Mover[], on: DoorEvent<Id>): void {
    for (const d of doors) {
      if (d.arch || d.locked) continue;
      const by = movers.find((m) => pushes(d, m));
      if (by) {
        if (d.open === 0) on(d, "open", by);
        d.hold = 1.1;
        d.open = Math.min(1, d.open + dt * (by.loud ? 9 : 4));
      } else if ((d.hold -= dt) > 0) {
        if (!d.pull) continue;
        if (d.open === 0) on(d, "open", null);
        d.open = Math.min(1, d.open + dt * 0.7);
      } else if (d.open > 0) {
        d.pull = false;
        d.open = Math.max(0, d.open - dt * 2.4);
        if (d.open === 0) on(d, "close", null);
      }
    }
    const now = doors.map((d) => (d.arch || d.open >= SEE_OPEN ? 1 : 0)).join("");
    if (now !== shut) { shut = now; buildSight(); }
  }

  return {
    doors, free, thread, cast, sees, field, at, toward, moveDoors,
    corners: (): readonly P[] => corners,
    door: (id: string): Door<Id> => doors.find((d) => d.id === id)!,
    unlock(id: string): void {
      doors.find((d) => d.id === id)!.locked = false;
      buildNav();
    },
    /** 방 안에서 설 수 있는 아무 자리 */
    somewhere(id: Id): P {
      const r = rooms[id];
      for (let i = 0; i < 60; i++) {
        const p = { x: r.x + 24 + Math.random() * (r.w - 48), y: r.y + 30 + Math.random() * (r.h - 44) };
        if (free(p, 12)) return p;
      }
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    },
  };
}
