/**
 * 옆에서 자른 배. 갑판 0 은 비 맞는 꼭대기, LOW 는 맨 아래 짐칸. 방은 판마다 새로 짠다. 왼쪽이 뱃머리(먼저 잠긴다). 뱃머리와 한가운데에 한쪽으로 내려가는 계단, 오른쪽 끝에 승강기, 그 밖에 우리 구명정. 갑판으로 나오는 계단만 구명정 옆에 있다: 빈 갑판을 걸을 일이 없다.
 * 배 안 좌표는 늘 똑바르고, 기울기는 중력 방향과 화면 돌리기로만 다룬다.
 */
export type P = { x: number; y: number };
export type Rnd = () => number;
export function random(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T,>(r: Rnd, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export const shuffle = <T,>(r: Rnd, a: readonly T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** 층 높이 · 바닥 두께 · 문 높이 · 층 수 */
export const H = 170,
  THICK = 16,
  DOOR = 108,
  DECKS = 8,
  LOW = DECKS - 1;
/** 배 겉모양이 층마다 뱃머리 쪽으로 물러난 정도 (그림에만) */
export const HULL = [-108, -88, -88, -82, -72, -58, -42, -24] as const;
/** 뱃머리 계단통과 그 오른쪽 벽 · 승강기 통로. 사람이 많을수록 배가 옆으로 길어진다 (sizeShip) */
export const WELL = { x: 2, w: 240 } as const,
  FORE = WELL.x + WELL.w,
  NOSE = WELL.x + WELL.w / 2,
  SHAFT = { x: 2000, w: 92 };
export let STERN = 0,
  LEVER = 0,
  MID = 0,
  BELL = 0;
/** 칸 안 위·아래 버튼판 자리 (칸 왼쪽 끝에서) */
export const PANEL = 75,
  STRAP = 13;
/** 층마다 걸을 수 있는 왼쪽 끝 */
export const BOW = [-108, ...Array<number>(DECKS - 1).fill(WELL.x)] as readonly number[];
/** 구명정: 꼭대기 갑판 옆에 매달려 있다 */
export const BOAT = { x: 0, w: 190 };
export function sizeShip(people: number): void {
  SHAFT.x = people < 2 ? 2000 : people < 3 ? 2350 : 2700;
  STERN = SHAFT.x + SHAFT.w;
  LEVER = SHAFT.x - 38;
  MID = Math.round((FORE + SHAFT.x) / 2);
  BOAT.x = STERN + 26;
  BELL = BOAT.x + BOAT.w - 26;
}
sizeShip(1);
/** 1층 오른쪽 끝 현관의 너비: 여기 계단으로 갑판에 나온다 */
export const PORCH = 400;
/** 가운데 계단홀의 반너비 · 계단 한 줄이 옆으로 뻗은 반너비 · 한 줄 길이 */
export const HALL = 160,
  FLIGHT = 100,
  SLOPE = Math.hypot(FLIGHT * 2, H);

export type Box = { x: number; y: number; w: number; h: number };
export type RoomKind =
  | "lobby"
  | "dining"
  | "pantry"
  | "cabin"
  | "bath"
  | "ball"
  | "lounge"
  | "kitchen"
  | "engine"
  | "hold"
  | "vault"
  | "boiler"
  | "theater"
  | "sick"
  | "laundry"
  | "nursery"
  | "stairs";
export type Room = { kind: RoomKind; deck: number; x: number; w: number };
/** d 층에서 d + 1 층으로: x 가 위쪽 끝, x2 가 아래쪽 끝. 복도 뒤쪽에 있어서 위·아래를 눌러야 오르고, 그냥 걸으면 앞으로 지나간다 */
export type Stair = { x: number; x2: number; d: number };
export const stairX = (l: Stair, y: number): number => l.x + ((y - l.d * H) / H) * (l.x2 - l.x);
export type PropKind =
  | "table"
  | "sofa"
  | "shelf"
  | "bunk"
  | "crate"
  | "crates"
  | "counter"
  | "stove"
  | "engine"
  | "boiler"
  | "tub"
  | "wardrobe"
  | "pillar"
  | "seats"
  | "bed"
  | "washer";
export type Prop = { kind: PropKind; x: number; deck: number; w: number };
/** 올라설 수 있는 판 (아래에서는 지나간다) */
export type Ledge = { x: number; y: number; w: number };
/** 뚫린 바닥. 승강기 쪽 가장자리에 널빤지가 서 있고, 걸치면 바닥처럼 건넌다 (laid: 걸친 지 몇 초, 0 이면 서 있고, 빼기면 세우는 중) */
export type Hole = Ledge & { laid: number };
export const plankX = (h: Hole): number => h.x + h.w + 9;
export type Spot = P & { deck: number; high: boolean };
export type Ship = { rooms: Room[]; stairs: Stair[]; holes: Hole[]; solids: Box[]; ledges: Ledge[]; props: Prop[]; spots: Spot[]; lamps: P[] };

/** 층마다 나올 수 있는 방 [종류, 너비]: 판마다 섞어서 고른다 (위는 손님, 가운데는 선실, 아래는 기계와 짐) */
const LAYERS: readonly (readonly (readonly [RoomKind, number])[])[] = [
  [],
  [
    ["lobby", 460],
    ["dining", 480],
    ["pantry", 340],
    ["lounge", 420],
    ["theater", 520],
  ],
  [
    ["cabin", 340],
    ["bath", 260],
    ["nursery", 380],
    ["sick", 420],
    ["lounge", 420],
    ["cabin", 380],
  ],
  [
    ["ball", 640],
    ["cabin", 340],
    ["theater", 560],
    ["bath", 260],
    ["dining", 460],
  ],
  [
    ["cabin", 340],
    ["sick", 420],
    ["laundry", 380],
    ["nursery", 380],
    ["bath", 260],
    ["cabin", 380],
  ],
  [
    ["kitchen", 460],
    ["laundry", 420],
    ["engine", 560],
    ["pantry", 360],
  ],
  [
    ["engine", 600],
    ["hold", 460],
    ["boiler", 400],
    ["kitchen", 420],
  ],
  [
    ["hold", 460],
    ["vault", 400],
    ["boiler", 420],
    ["hold", 420],
  ],
];
const STANDS: Record<PropKind, { w: number; up: readonly number[] }> = {
  table: { w: 92, up: [36] },
  sofa: { w: 86, up: [26] },
  shelf: { w: 72, up: [44, 88] },
  bunk: { w: 84, up: [22, 74] },
  crate: { w: 44, up: [40] },
  crates: { w: 88, up: [42] },
  counter: { w: 116, up: [44] },
  stove: { w: 62, up: [46] },
  engine: { w: 160, up: [58] },
  boiler: { w: 84, up: [] },
  tub: { w: 74, up: [26] },
  wardrobe: { w: 50, up: [] },
  pillar: { w: 26, up: [] },
  seats: { w: 116, up: [24] },
  bed: { w: 96, up: [30] },
  washer: { w: 54, up: [50] },
};
const FILL: Record<RoomKind, readonly PropKind[]> = {
  lobby: ["sofa", "wardrobe", "shelf"],
  dining: ["table", "table", "counter"],
  pantry: ["shelf", "crate"],
  cabin: ["bunk", "wardrobe", "table"],
  bath: ["tub", "shelf"],
  ball: ["pillar", "sofa", "table", "pillar", "sofa"],
  lounge: ["counter", "table", "shelf"],
  kitchen: ["stove", "table", "shelf"],
  engine: ["engine", "wardrobe", "engine"],
  hold: ["crates", "wardrobe", "crates"],
  vault: ["shelf", "crate", "shelf"],
  boiler: ["boiler", "wardrobe", "crate"],
  theater: ["seats", "seats", "pillar", "seats"],
  sick: ["bed", "shelf", "wardrobe"],
  laundry: ["washer", "wardrobe", "crate"],
  nursery: ["bunk", "wardrobe"],
  stairs: [],
};
export const deckOf = (y: number): number => Math.max(0, Math.min(DECKS - 1, Math.ceil((y - 4) / H)));
export const onBoat = (p: P): boolean => p.x > BOAT.x - 6 && p.y < 30;
export const upOf = (k: PropKind): readonly number[] => STANDS[k].up;

export function buildShip(rnd: Rnd): Ship {
  const s: Ship = { rooms: [], stairs: [], holes: [], solids: [], ledges: [], props: [], spots: [], lamps: [] };
  // 뱃머리 계단통과 가운데 계단홀을 두고 나머지를 방으로 채운다
  const plan = LAYERS.map((pool, d) => {
    if (!d) return [];
    const out: [RoomKind, number][] = [],
      kinds = shuffle(rnd, pool);
    let k = 0;
    const fill = (a: number, b: number) => {
      const n = Math.max(1, Math.round((b - a) / 430)),
        list = Array.from({ length: n }, () => kinds[k++ % kinds.length]),
        sum = list.reduce((q, o) => q + o[1] + 120, 0);
      let x = a;
      list.forEach(([kind, w], i) => {
        x += ((w + 120) / sum) * (b - a);
        out.push([kind, i === n - 1 ? b : Math.round(x)]);
      });
    };
    out.push(["stairs", FORE]);
    fill(FORE, MID - HALL);
    out.push(["stairs", MID + HALL]);
    if (d > 1) fill(MID + HALL, STERN);
    else {
      fill(MID + HALL, SHAFT.x - PORCH);
      out.push(["stairs", STERN]);
    }
    // 아이 방에는 값진 목마가 있어 승강기 쪽에 두지 않는다: 가운데 계단 왼쪽 방과 바꾼다
    const hall = out.findIndex((o) => o[1] === MID + HALL),
      left = out.slice(1, hall).filter((o) => o[0] !== "nursery");
    for (const o of out.slice(hall + 1))
      if (o[0] === "nursery") {
        const to = left.pop();
        if (to) {
          o[0] = to[0];
          to[0] = "nursery";
        }
      }
    return out;
  });
  const walls = plan.map((o) => o.slice(0, -1).map((q) => q[1]));
  s.stairs.push({ d: 0, x: SHAFT.x - 130, x2: SHAFT.x - 130 - FLIGHT * 2 });
  for (const at of [MID, NOSE])
    /* 모두 왼쪽 위에서 오른쪽 아래로: 내려온 자리와 다음 계단이 떨어져 있어, 계속 눌러도 그 층에 멈춘다 */ for (let d = 1; d < DECKS - 1; d++)
      s.stairs.push({ d, x: at - FLIGHT, x2: at + FLIGHT });
  // 뚫린 바닥: 뛰어 건너거나 떨어져 내려간다. 층마다 하나, 긴 배는 가끔 둘
  for (let d = 1; d < DECKS - 1; d++)
    for (let n = STERN > 2300 && rnd() < 0.5 ? 2 : 1, tries = 0; n > 0 && tries < 50; tries++) {
      const x = Math.round(FORE + 90 + rnd() * (LEVER - FORE - 180));
      if (
        Math.abs(x - MID) < HALL + 60 ||
        (d === 1 && x > SHAFT.x - PORCH - 60) ||
        [...walls[d], ...walls[d + 1]].some((q) => Math.abs(q - x) < 70) ||
        s.holes.some((h) => Math.abs(h.y - d * H) <= H && Math.abs(h.x + 32 - x) < 150)
      )
        continue;
      s.holes.push({ x: x - 32, y: d * H, w: 64, laid: 0 });
      n--;
    }
  for (let d = 0; d < DECKS; d++) {
    // 바닥: 뚫린 자리를 뺀 나머지
    const cuts = [...s.holes.filter((h) => h.y === d * H).map((h) => [h.x, h.x + h.w])].sort((a, b) => a[0] - b[0]);
    let x = d ? BOW[d] : BOW[d] - 30;
    for (const [a, b] of [...cuts, [SHAFT.x, 0]]) {
      s.solids.push({ x, y: d * H, w: a - x, h: THICK });
      x = b;
    }
    let from: number = BOW[d];
    for (const [kind, to] of plan[d]) {
      s.rooms.push({ kind, deck: d, x: from, w: to - from });
      if (to < STERN) s.solids.push({ x: to - 7, y: (d - 1) * H + THICK, w: 14, h: H - THICK - DOOR });
      from = to;
    }
  }
  // 승강기 통로 바깥벽 · 뱃머리 벽 · 갑판 왼쪽 끝 난간 · 맨 아래 바닥 · 구명정
  s.solids.push(
    { x: STERN, y: 10, w: 40, h: LOW * H },
    { x: WELL.x - 40, y: 16, w: 40, h: LOW * H },
    { x: BOW[0] - 42, y: -60, w: 12, h: 70 },
    { x: SHAFT.x - 10, y: LOW * H, w: SHAFT.w + 20, h: THICK },
    { x: BOAT.x - 26, y: 0, w: BOAT.w + 34, h: 22 },
    { x: BOAT.x + BOAT.w, y: -60, w: 12, h: 80 },
  );
  for (const r of s.rooms) {
    const list = FILL[r.kind],
      step = r.w / list.length,
      end = Math.min(r.x + r.w, LEVER - 26),
      y = r.deck * H;
    shuffle(rnd, list).forEach((kind, i) => {
      const { w, up } = STANDS[kind],
        x = Math.max(r.x + 16, Math.min(end - w - 14, r.x + step * i + (step - w) * (0.25 + rnd() * 0.5)));
      if (
        s.holes.some((h) => h.y === y && h.x + h.w > x - 30 && h.x < x + w + 30) ||
        s.props.some((q) => q.deck === r.deck && q.x + q.w > x - 34 && q.x < x + w + 34)
      )
        return;
      s.props.push({ kind, x, deck: r.deck, w });
      up.forEach((u, k) => {
        s.ledges.push({ x, y: y - u, w });
        s.spots.push({ x: x + w * (0.3 + rnd() * 0.4), y: y - u, deck: r.deck, high: k > 0 || u > 30 });
      });
    });
    if (r.kind !== "stairs")
      for (let x = r.x + 50 + rnd() * 30; x < end - 30; x += 110 + rnd() * 70)
        if (
          !s.holes.some((h) => h.y === y && x > h.x - 24 && x < h.x + h.w + 24) &&
          !s.props.some((q) => q.deck === r.deck && x > q.x - 14 && x < q.x + q.w + 14)
        )
          s.spots.push({ x, y, deck: r.deck, high: false });
  }
  for (let d = 1; d < DECKS; d++)
    s.lamps.push({ x: MID + (d > 1 ? 132 : -132), y: d * H - 118 }, { x: LEVER, y: d * H - 118 }, { x: NOSE + (d > 1 ? 107 : -107), y: d * H - 118 });
  return s;
}

/** 계단으로 가는 길: 다음에 갈 자리와 탈 계단, 남은 길이. 같은 층이면 곧장. 층마다 가까운 계단을 고른다. toll: 피하고 싶은 계단에 더하는 길이 */
export function route(s: Ship, from: P, to: P, toll?: (l: Stair) => number): { x: number; stair: number; len: number } {
  const a = deckOf(from.y),
    b = deckOf(to.y);
  if (a === b) return { x: to.x, stair: -1, len: Math.abs(to.x - from.x) };
  const down = b > a,
    step = down ? 1 : -1;
  let ways = [{ x: from.x, len: 0, stair: -1 }];
  for (let i = a; i !== b; i += step) {
    const d = down ? i : i - 1,
      next: typeof ways = [];
    s.stairs.forEach((l, k) => {
      if (l.d !== d) return;
      const w = ways.reduce((p, q) => (q.len + Math.abs((down ? l.x : l.x2) - q.x) < p.len + Math.abs((down ? l.x : l.x2) - p.x) ? q : p));
      next.push({ x: down ? l.x2 : l.x, len: w.len + Math.abs((down ? l.x : l.x2) - w.x) + SLOPE + (toll?.(l) ?? 0), stair: w.stair < 0 ? k : w.stair });
    });
    ways = next;
  }
  const w = ways.reduce((p, q) => (q.len + Math.abs(to.x - q.x) < p.len + Math.abs(to.x - p.x) ? q : p)),
    l = s.stairs[w.stair];
  return { x: down ? l.x : l.x2, stair: w.stair, len: w.len + Math.abs(to.x - w.x) };
}
