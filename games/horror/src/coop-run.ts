import { roomAt, type P, type Spot, SPOTS } from "./house";
import { type Drawing, newRun } from "./puzzle";
import type { Mark } from "./crayon";

/**
 * 같이 하는 공포 방탈출의 "모두에게 같은 것": 단서·잠금·갇힌 사람·나간 사람. 앞장(lead) 기기 하나만 바꾸고, 바뀔 때마다 통째로 돌린다.
 * 때는 모두 이 판의 시계(초)로 적는다: 앞장이 바뀌어도 이것만 있으면 이어진다.
 */
/** 스위치 수 · 구할 때 · 문 돌리는 데 드는 초 (한 사람 기준) · 열린 문이 닫히기까지 */
export const SWITCHES = 5;
export const FREE_T = 2.4;
export const TURN_T = 9;
export const DOOR_STAY = 60;
/** 혼자 남았을 때 놓아도 전기가 붙어 있는 초 */
const LATCH = 25;
/** 방문이 열리고 귀신이 나타나기까지 · 열쇠를 집고 화내기까지 */
export const WAKE_AFTER = 9;
export const RAGE_AFTER = 4.4;

export type Shared = {
  /** 시작할 때 있던 자리들 (순서 = 모습) · 끊긴 자리 · 저마다 깨어난 곳 (seats 순서, START 번호: 짝수는 아이 방 · 홀수는 창고) */
  seats: number[]; left: number[]; start: number[];
  /** 아이 방 그림의 촛불 = 창고 스위치 답 · 지금 스위치 */
  candles: boolean[]; fuses: boolean[];
  drawings: Record<string, Drawing>; slots: Mark[]; code: number[];
  handleAt: string; opened: string[]; handle: boolean;
  /** 두 방이 열린 때 · 현관 열쇠를 집은 때 · 현관문이 열린 때 (-1 아직) */
  open: number; key: number; door: number;
  /** 전기가 한 번이라도 들어왔다 (텔레비전이 켜지고 그림 속 사람이 없어진다) · 혼자일 때 붙어 있는 때까지 */
  tv: boolean; latch: number;
  /** 갇힌 사람 [자리, 갇힌 곳] · 나간 사람 */
  cells: [number, string][]; out: number[];
  over: boolean;
};

/** 남이 보내 주는 모습 · 귀신이 알 수 있는 모습 */
export type Pose = P & { ang: number; light: boolean; running: boolean; moving: boolean; hidden: Spot | null; busy: Spot | null };

/** 갇힐 수 있는 곳 (옷장들) */
export const CELLS: readonly Spot[] = SPOTS.filter((s) => ["hide-child", "hide-hall", "hide-bed", "hide-living", "hide-store"].includes(s.id));
const START: readonly P[] = [{ x: 112, y: 196 }, { x: 936, y: 632 }, { x: 156, y: 240 }, { x: 960, y: 672 }];
/** 깨어난 쪽 (0 아이 방 · 1 창고) */
const sideOf = (s: Pick<Shared, "seats" | "start">, seat: number): number => s.start[s.seats.indexOf(seat)] % 2;
export const startOf = (s: Shared, seat: number): P => ({ ...START[s.start[s.seats.indexOf(seat)]] });
/** 두 방에 반씩 무작위로 나눈다. 앞 판이 있으면 파티장(첫째)은 이번엔 반대쪽 방에서 깬다 */
function scatter(n: number, last: number[] | null, rnd: () => number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // 셋이면 어느 방에 둘이 갈지도 바뀐다
  const flip = last ? (order[0] % 2 === last[0] % 2 ? 1 : 0) : rnd() < 0.5 ? 1 : 0;
  return order.map((k) => k ^ flip);
}

export function newShared(seats: number[], last: number[] | null = null, rnd: () => number = Math.random): Shared {
  const run = newRun(rnd);
  // 2~4개 켜진 무늬
  let candles: boolean[];
  do candles = Array.from({ length: SWITCHES }, () => rnd() < 0.55);
  while (candles.filter(Boolean).length < 2 || candles.every(Boolean));
  return {
    seats, left: [], start: scatter(seats.length, last, rnd), candles, fuses: candles.map(() => false),
    drawings: run.drawings, slots: run.slots, code: run.code, handleAt: run.keyAt, opened: [], handle: false,
    open: -1, key: -1, door: -1, tv: false, latch: -1, cells: [], out: [], over: false,
  };
}

/** 기기가 앞장에게 부탁하는 일 */
export type Deed =
  | { a: "flip"; i: number } | { a: "lever" } | { a: "search"; id: string } | { a: "code"; n: number[] } | { a: "free"; id: string } | { a: "leave" };
/** 일이 된 뒤 모두가 알 것 */
export type News = "open" | "wrong" | "handle" | "nothing" | "power" | "safe" | "freed" | "door" | "out" | "over" | "caught";

export const cellOf = (s: Shared, seat: number): Spot | null => {
  const id = s.cells.find(([w]) => w === seat)?.[1];
  return id ? SPOTS.find((q) => q.id === id) ?? null : null;
};
export const heldIn = (s: Shared, id: string): number => s.cells.find(([, c]) => c === id)?.[0] ?? -1;
/** 아직 이어져 있는 사람 · 집 안을 다닐 수 있는 사람 */
export const present = (s: Shared): number[] => s.seats.filter((w) => !s.left.includes(w));
export const loose = (s: Shared): number[] => present(s).filter((w) => !s.out.includes(w) && !cellOf(s, w));
/** 전기: 누가 손잡이를 쥐고 있는 동안만 */
export const powered = (s: Shared, clock: number, poses: Iterable<Pose>): boolean => {
  if (!s.handle || s.key >= 0) return false;
  if (clock < s.latch) return true;
  for (const p of poses) if (p.busy?.id === "fuse") return true;
  return false;
};

/** 부탁받은 일을 판에 적는다 (앞장만). 바뀐 것이 없으면 null */
export function doDeed(s: Shared, who: number, d: Deed, clock: number, pose: Pose, power: boolean): News | "ok" | null {
  if (s.over || !loose(s).includes(who)) return null;
  const near = (id: string) => { const q = SPOTS.find((w) => w.id === id); return !!q && Math.hypot(q.x - pose.x, q.y - pose.y) < q.r + 40; };
  switch (d.a) {
    case "flip":
      if (s.open >= 0 || !near("fuse") || !(d.i in s.fuses)) return null;
      s.fuses[d.i] = !s.fuses[d.i];
      return "ok";
    case "lever":
      if (s.open >= 0 || !near("fuse")) return null;
      if (s.fuses.some((v, i) => v !== s.candles[i])) return "wrong";
      s.open = clock;
      return "open";
    case "search":
      if (s.opened.includes(d.id) || !d.id.startsWith("search-") || !near(d.id)) return null;
      s.opened.push(d.id);
      if (d.id !== s.handleAt) return "nothing";
      s.handle = true;
      return "handle";
    case "code":
      if (s.key >= 0 || !power || !near("safe")) return null;
      if (d.n.length !== s.code.length || d.n.some((v, i) => v !== s.code[i])) return "wrong";
      s.key = clock;
      return "safe";
    case "free": {
      if (heldIn(s, d.id) < 0 || !near(d.id)) return null;
      s.cells = s.cells.filter(([, c]) => c !== d.id);
      return "freed";
    }
    case "leave":
      if (s.door < 0 || !near("exit")) return null;
      s.out.push(who);
      return "out";
  }
}

/** 잡힌 사람을 가둘 곳: 비어 있고, 다른 사람들한테서 먼 옷장 */
export function lockUp(s: Shared, who: number, poses: ReadonlyMap<number, Pose>, away: (a: P, b: P) => number): Spot {
  const others = loose(s).filter((w) => w !== who).map((w) => poses.get(w)).filter((p): p is Pose => !!p);
  const from = poses.get(who)!;
  let best = CELLS[0], score = -Infinity;
  for (const c of CELLS) {
    if (heldIn(s, c.id) >= 0 || others.some((p) => p.hidden?.id === c.id)) continue;
    const d = Math.min(...others.map((p) => away(p, c)), 700);
    const v = d + Math.random() * 160 - (c.room === roomAt(from) ? 200 : 0);
    if (v > score) { score = v; best = c; }
  }
  s.cells.push([who, best.id]);
  return best;
}

/** 때가 되어 저절로 바뀌는 것 (앞장만, 매 프레임). hold: 손잡이를 쥔 사람이 있나 */
export function settle(s: Shared, clock: number, power: boolean, hold: boolean): News | "ok" | null {
  if (s.over) return null;
  const here = present(s);
  // 한쪽 방에 아무도 안 남으면 (끊김) 알려 줄 사람이 없으니 그냥 열린다
  if (s.open < 0 && [0, 1].some((side) => !here.some((w) => sideOf(s, w) === side))) { s.open = clock; return "open"; }
  if (power && !s.tv) { s.tv = true; return "power"; }
  if (hold && here.length === 1 && s.handle && s.key < 0 && s.latch < clock + LATCH - 5) { s.latch = clock + LATCH; return "ok"; }
  if (!loose(s).length || (s.door >= 0 && clock > s.door + DOOR_STAY)) { s.over = true; return "over"; }
  return null;
}
