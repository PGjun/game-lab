import { DECKS, FORE, H, LOW, pick, SHAFT, type P, type Rnd, type Ship, shuffle } from "./map";

/** 물건 표: r 반너비, m 무게(LIFT 까지는 들고, 넘으면 밀고 끈다), mu 미끄러짐, frag 깨지기 쉬움, loud 소리, sink 가라앉는다 */
export type Mat = "glass" | "wood" | "metal" | "piano" | "clock" | "horn";
export type KindId =
  | "teapot"
  | "candle"
  | "bottle"
  | "vase"
  | "frame"
  | "bowl"
  | "horn"
  | "tuna"
  | "jewel"
  | "clock"
  | "safe"
  | "piano"
  | "helm"
  | "barrel"
  | "trunk"
  | "lamp"
  | "globe"
  | "cage"
  | "violin"
  | "coins"
  | "sail"
  | "cat"
  | "crown"
  | "light"
  | "horse"
  | "parrot"
  | "soldier"
  | "mirror";
export type Kind = { r: number; m: number; mu: number; price: number; frag: number; loud: number; mat: Mat; sink?: boolean };
export const KINDS: Record<KindId, Kind> = {
  teapot: { r: 11, m: 1, mu: 0.4, price: 100, frag: 0.8, loud: 0.8, mat: "glass" },
  candle: { r: 10, m: 1.6, mu: 0.42, price: 150, frag: 0.05, loud: 1.1, mat: "metal" },
  bottle: { r: 7, m: 1, mu: 0.12, price: 120, frag: 0.8, loud: 0.8, mat: "glass" },
  vase: { r: 12, m: 2.6, mu: 0.34, price: 300, frag: 1, loud: 1, mat: "glass" },
  frame: { r: 18, m: 2.2, mu: 0.3, price: 270, frag: 0.35, loud: 0.8, mat: "wood" },
  bowl: { r: 14, m: 3, mu: 0.36, price: 340, frag: 1.1, loud: 1, mat: "glass" },
  horn: { r: 15, m: 4.5, mu: 0.4, price: 390, frag: 0.4, loud: 1.4, mat: "horn" },
  jewel: { r: 15, m: 3.4, mu: 0.42, price: 600, frag: 0.12, loud: 0.9, mat: "wood" },
  tuna: { r: 28, m: 7, mu: 0.3, price: 560, frag: 0.12, loud: 0.9, mat: "wood" },
  clock: { r: 15, m: 10, mu: 0.3, price: 730, frag: 0.4, loud: 1.7, mat: "clock" },
  helm: { r: 20, m: 11, mu: 0.36, price: 1620, frag: 0.05, loud: 1.3, mat: "metal" },
  safe: { r: 20, m: 24, mu: 0.5, price: 1280, frag: 0, loud: 1.4, mat: "metal", sink: true },
  piano: { r: 38, m: 30, mu: 0.14, price: 1900, frag: 0.25, loud: 1.8, mat: "piano" },
  trunk: { r: 16, m: 3.2, mu: 0.44, price: 190, frag: 0.05, loud: 0.8, mat: "wood" },
  lamp: { r: 12, m: 1.8, mu: 0.4, price: 230, frag: 0.9, loud: 0.9, mat: "glass" },
  globe: { r: 13, m: 2.4, mu: 0.24, price: 280, frag: 0.4, loud: 0.8, mat: "wood" },
  cage: { r: 13, m: 1.8, mu: 0.36, price: 240, frag: 0.3, loud: 1.4, mat: "metal" },
  violin: { r: 13, m: 1.2, mu: 0.34, price: 430, frag: 0.75, loud: 1.1, mat: "horn" },
  coins: { r: 12, m: 4.4, mu: 0.55, price: 470, frag: 0.1, loud: 1.4, mat: "metal", sink: true },
  sail: { r: 17, m: 1.8, mu: 0.14, price: 550, frag: 1.15, loud: 0.9, mat: "glass" },
  cat: { r: 11, m: 4, mu: 0.46, price: 870, frag: 0.1, loud: 1.2, mat: "metal", sink: true },
  crown: { r: 13, m: 2, mu: 0.4, price: 1200, frag: 0.3, loud: 1, mat: "metal" },
  light: { r: 26, m: 8, mu: 0.34, price: 1140, frag: 1, loud: 1.5, mat: "glass" },
  horse: { r: 25, m: 6, mu: 0.2, price: 810, frag: 0.15, loud: 1, mat: "wood" },
  // 말썽 부리는 것들 (참치도): 하는 짓은 rascals.ts
  parrot: { r: 10, m: 1.6, mu: 0.4, price: 530, frag: 0.15, loud: 1.2, mat: "wood" },
  soldier: { r: 10, m: 3, mu: 0.4, price: 600, frag: 0.12, loud: 1, mat: "metal" },
  mirror: { r: 13, m: 3.4, mu: 0.36, price: 950, frag: 0.9, loud: 1.1, mat: "glass" },
  // 짐이 아니다: 기울면 굴러다니며 사람도 괴물도 넘어뜨린다
  barrel: { r: 17, m: 12, mu: 0.02, price: 0, frag: 0, loud: 0.22, mat: "wood" },
};
export const LIFT = 4.6;
export type Item = {
  id: number;
  kind: KindId;
  k: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ground: boolean;
  /** 남은 값의 몫 · 건드렸나(아니면 묶여 있다) · 없어졌나 · 잡은 사람 · 그림 기울기 · 다시 다칠 수 있는 때 · 배에 실렸나 */
  hp: number;
  loose: boolean;
  gone: boolean;
  held: number[];
  tilt: number;
  safeT: number;
  loaded: boolean;
  chime: number;
  /** 괴물이 들고 있나 (things 의 번호, 없으면 -1) */
  thief: number;
  wet?: boolean;
  /** 사람이 든 적이 있나: 혼자 구르다 부딪힌 것은 조금만 다친다 */ touched?: boolean;
  /** 말썽 부리는 물건: 다음 짓까지 남은 때 · 가는 쪽 */ fuss?: number;
  way?: number;
};
export const worth = (i: Item): number => Math.round((i.k.price * i.hp) / 10) * 10;
/**
 * 층마다 값의 차례 (1 가장 싼 층 ~ LOW 가장 비싼 층). 판마다 섞는다: 늘 아래가 비싸면 모두 거기부터 턴다.
 * 가장 비싼 층은 선장이 콧노래를 부르며 지킨다 (listener.ts 의 home)
 */
export const tiers = (rnd: Rnd): number[] => [
  0,
  ...shuffle(
    rnd,
    Array.from({ length: LOW }, (_, i) => i + 1),
  ),
];
/** 값의 차례마다 나오는 것: 차례가 하나 오를 때마다 평균 값이 오르고, 싼 층에서도 가끔은 좋은 것이 나온다 */
const ODDS: readonly (readonly [KindId, number])[][] = [
  [],
  [
    ["teapot", 4],
    ["bottle", 4],
    ["candle", 3],
    ["trunk", 3],
    ["lamp", 2],
    ["vase", 0.5],
    ["violin", 0.4],
  ],
  [
    ["teapot", 1],
    ["candle", 2],
    ["trunk", 3],
    ["lamp", 3],
    ["cage", 3],
    ["frame", 2],
    ["vase", 1],
    ["jewel", 0.3],
  ],
  [
    ["trunk", 1],
    ["cage", 2],
    ["frame", 3],
    ["globe", 3],
    ["vase", 3],
    ["bowl", 2],
    ["horn", 1],
    ["clock", 0.7],
    ["light", 0.4],
  ],
  [
    ["globe", 1],
    ["vase", 2],
    ["bowl", 3],
    ["horn", 3],
    ["violin", 3],
    ["coins", 1],
    ["sail", 1],
    ["clock", 0.6],
    ["light", 0.5],
  ],
  [
    ["bowl", 1],
    ["horn", 2],
    ["violin", 2],
    ["coins", 3],
    ["tuna", 3],
    ["sail", 2],
    ["jewel", 1],
    ["clock", 1],
    ["cat", 0.5],
  ],
  [
    ["horn", 1],
    ["coins", 2],
    ["tuna", 3],
    ["sail", 3],
    ["jewel", 3],
    ["clock", 1],
    ["cat", 1.5],
    ["crown", 0.5],
  ],
  [
    ["coins", 1],
    ["tuna", 1],
    ["sail", 1],
    ["jewel", 4],
    ["cat", 4],
    ["crown", 3],
  ],
];
/** 같은 층에서는 승강기에서 먼 왼쪽일수록 비싼 것을 놓는다. 이 몫만큼은 섞인다 */
const STRAY = 0.2;
/** 싼 것 · 가운데까지 놓일 수 있는 것의 값 */
const SMALL = KINDS.bowl.price,
  MIDDLE = KINDS.jewel.price;
/**
 * 승강기로 곧장 내려오면 어느 층이든 가깝다: 승강기에서 먼 만큼 값지게 한다.
 * 가까운 데(왼쪽 끝까지의 1/3)는 싼 것만, 가운데까지는 보석함 값까지만. LUCKY 는 금고나 피아노 하나를 가까이 두려는 몫: 자리가 없을 때도 있어 실제로는 네 판에 한 번쯤이다
 */
const LUCKY = 0.42,
  way = (x: number): number => (SHAFT.x - x) / (SHAFT.x - FORE),
  cap = (x: number): number => (way(x) < 0.34 ? SMALL : way(x) < 0.5 ? MIDDLE : Infinity);
const CHEAP: readonly KindId[] = ["trunk", "lamp", "cage", "frame", "globe", "vase", "bowl"];
export function stock(rnd: Rnd, ship: Ship, people: number, tier: readonly number[]): Item[] {
  const items: Item[] = [],
    free = shuffle(rnd, ship.spots);
  let id = 1;
  const put = (kind: KindId, p: P): void => {
    items.push({
      id: id++,
      kind,
      k: KINDS[kind],
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      ground: true,
      hp: 1,
      loose: false,
      gone: false,
      held: [],
      tilt: 0,
      safeT: 0,
      loaded: false,
      chime: 6,
      thief: -1,
    });
  };
  const take = (deck: number, floor: boolean): P | undefined => {
    const i = free.findIndex((s) => s.deck === deck && (!floor || !s.high));
    return i < 0 ? undefined : free.splice(i, 1)[0];
  };
  const lucky = rnd() < LUCKY ? pick(rnd, [0, 1, 3]) : -1,
    big = [
      ["piano", LOW],
      ["safe", 6],
      ["helm", LOW],
      ["safe", 5],
    ] as const;
  for (const [n, [kind, rank]] of big.entries()) {
    // 크고 비싼 것은 가운데보다 왼쪽에 (그 층에 자리가 없으면 다른 층)
    const spots = free.filter((q) => tier[q.deck] === rank && !q.high),
      at =
        spots.find((q) => (n === lucky ? way(q.x) < 0.34 : way(q.x) >= 0.5)) ??
        free.filter((q) => tier[q.deck] > 2 && !q.high && way(q.x) >= (tier[q.deck] > 4 ? 0.4 : 0.5)).sort((a, b) => tier[b.deck] - tier[a.deck])[0] ??
        spots.sort((a, b) => a.x - b.x)[0];
    if (at) {
      free.splice(free.indexOf(at), 1);
      put(kind, at);
    }
  }
  // 말썽 부리는 것은 셋 가운데 둘만: 무엇이 있는지 판마다 다르다
  for (const [kind, low, high] of shuffle(rnd, [
    ["parrot", 2, 4],
    ["soldier", 3, 5],
    ["mirror", 4, 6],
  ] as const).slice(0, 2)) {
    const i = free.findIndex((q) => tier[q.deck] >= low && tier[q.deck] <= high && KINDS[kind].price <= cap(q.x));
    if (i >= 0) put(kind, free.splice(i, 1)[0]);
  }
  // 아이 방에는 흔들 목마가 하나 있다 (바닥이 비어 있으면)
  for (const r of ship.rooms)
    if (r.kind === "nursery") {
      const i = free.findIndex((q) => q.y === r.deck * H && q.x > r.x && q.x < r.x + r.w);
      if (i >= 0) put("horse", free.splice(i, 1)[0]);
    }
  for (let n = 0; n < 7; n++) {
    const p = take(1 + Math.floor(rnd() * LOW), true);
    if (p) put("barrel", p);
  }
  const each = [0, 3, 3, 4, 4, 5, 5, 6].map((n) => n + Math.ceil(people * 0.8));
  for (let d = 1; d < DECKS; d++) {
    const odds = ODDS[tier[d]],
      sum = odds.reduce((a, o) => a + o[1], 0),
      got: { kind: KindId; p: P }[] = [];
    for (let n = 0; n < each[tier[d]]; n++) {
      let q = rnd() * sum;
      const kind = (odds.find((o) => (q -= o[1]) < 0) ?? pick(rnd, odds))[0],
        p = take(d, KINDS[kind].m > LIFT);
      if (p) got.push({ kind, p });
    }
    // 자리는 그대로 두고 물건만 바꿔 놓는다. 무거운 것은 바닥 자리끼리만
    for (const low of [true, false]) {
      const set = got.filter((g) => KINDS[g.kind].m > LIFT === low && (KINDS[g.kind].price > cap(g.p.x) || rnd() >= STRAY)),
        kinds = set.map((g) => g.kind).sort((a, b) => KINDS[b].price - KINDS[a].price);
      set.sort((a, b) => a.p.x - b.p.x).forEach((g, i) => (g.kind = kinds[i]));
    }
    for (const g of got)
      put(
        KINDS[g.kind].price <= cap(g.p.x)
          ? g.kind
          : way(g.p.x) < 0.34
            ? pick(rnd, CHEAP)
            : pick(
                rnd,
                odds.filter((o) => KINDS[o[0]].price <= MIDDLE && KINDS[o[0]].m <= LIFT),
              )[0],
        g.p,
      );
  }
  return items;
}
