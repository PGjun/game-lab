import { BLOB_R } from "@party/art/size";
import type { Vec } from "../types";
import { PLAN, type Oval } from "./plan";

/** 이름 붙은 자리: 가게 · 놀이 · 광장 물건 (서버도 쓴다). 자리를 옮기면 걷는 곳이 바뀌니 `pnpm map` 을 다시 돌린다 */
export type Rect = { x: number; y: number; w: number; h: number };
/** 건물: 밑변 가운데와 크기 → 막히는 네모, front: 말 거는 자리 (밑변에서 reach 만큼 아래) */
const shop = (x: number, y: number, w: number, h: number, reach: number) => ({ x: x - w / 2, y: y - h, w, h, front: { x, y: y + reach } });

// ---------- 북쪽 상점가 ----------
/** 잡화점 · 고양이 상점 · 옷가게 · 펫샵 */
export const SUPPLY = shop(1840, 685, 144, 96, 34);
export const SHOP = shop(2038, 649, 160, 65, 28);
export const COSTUME = shop(2257, 649, 190, 110, 45);
export const PETSHOP = shop(2484, 685, 180, 110, 45);
// ---------- 항구 (배 가게는 북동쪽, 유물가게는 남쪽 부두) ----------
/** 배 가게 (뱃사공) · 유물가게 */
export const BOATSHOP = shop(2549, 1206, 160, 56, 24);
export const DIGSHOP = shop(1715, 2227, 130, 56, 26);
/** 빌린 배가 나오는 자리 (배 가게 앞 항구 물가. 앞에서부터 빈 자리) */
export const BERTHS: Vec[] = [{ x: 2380, y: 1370 }, { x: 2480, y: 1490 }, { x: 2200, y: 1290 }, { x: 2520, y: 1610 }];

// ---------- 광장 ----------
/** 모닥불 (막히는 반너비 · 반높이) 과 둘러앉는 통나무 토막 의자 여섯 */
export const CAMPFIRE = { x: PLAN.fire.x, y: PLAN.fire.y, a: 60, b: 34 };
export const STOOLS: Vec[] = ([[-51, -64], [51, -64], [-118, 7], [118, 7], [-51, 78], [51, 78]] as const)
  .map(([x, y]) => ({ x: CAMPFIRE.x + x, y: CAMPFIRE.y + y }));
/** 개인 창고 상자 (모닥불 아래, 오른쪽 등불 곁) */
export const STASH: Vec = { x: 2235, y: 974 };
/** 수집가와 가방 (몸 가운데 · 가방 밑) */
export const COLLECTOR: Vec = { x: 1865, y: 830 };
export const COLLECTOR_BAG: Vec = { x: COLLECTOR.x + 43, y: COLLECTOR.y + BLOB_R };

// ---------- 상점 뒤 놀이 거리 ----------
/** 빙고 슬롯 · 블랙잭 탁자 (앞 가장자리 가운데: 딜러는 뒤쪽, 손님은 앞쪽) · 뽑기 기계 (테마마다 하나, gacha.ts THEMES 순서. 크리스마스는 이벤트라 광장 모닥불과 눈사람 사이. 뽑기끼리는 가까운 기계 것이 뜬다). 다른 것과는 곁 자리가 안 겹치게 (겹치면 한쪽 버튼만 뜬다) */
export const SLOT: Vec = { x: 1950, y: 340 };
export const BLACKJACK: Vec = { x: 2055, y: 340 };
export const GACHAS: Vec[] = [{ x: 2163, y: 340 }, { x: 2262, y: 340 }, { x: 2382, y: 824 }];

// ---------- 크리스마스 장식 ----------
/** 광장 장식: 전구 줄 기둥 (이웃한 기둥끼리 줄을 잇는다) · 작은 트리 (크기) · 선물 [x, y, 크기, 상자 색, 띠 색] · 눈사람 */
export const POLES: [number, number][] = [[1742, 675], [1939, 639], [2146, 639], [2371, 639], [2600, 675]];
export const LITTLE_TREE = { x: 1772, y: 845, s: 1.06 };
export const GIFTS: [number, number, number, string, string][] = [[1812, 864, 25, "#ef7a6d", "#fff3d6"], [1738, 870, 20, "#6bbf8b", "#ffe08a"]];
export const SNOWMAN: Vec = { x: 2564, y: 797 };
/** 작은 장식: 발이 막히는 반너비 a · 반높이 b, s 크기 */
export type Trinket = Vec & { kind: "logs" | "cocoa" | "sled" | "duck" | "lantern" | "flower"; a: number; b: number; s: number };
export const TRINKETS: Trinket[] = [
  { kind: "logs", x: 1942, y: 663, a: 38, b: 12, s: 1 },
  { kind: "cocoa", x: 1932, y: 972, a: 28, b: 10, s: 1 },
  { kind: "sled", x: 1822, y: 966, a: 44, b: 8, s: 1 },
  ...([[2523, 803, 0.95], [2504, 808, 0.78], [2489, 803, 0.64]] as const).map(([x, y, s]): Trinket => ({ kind: "duck", x, y, a: 11, b: 5, s })),
  ...[2015, 2295].map((x): Trinket => ({ kind: "lantern", x, y: 976, a: 12, b: 6, s: 1 })),
  // 문 있는 가게 앞 양옆
  ...[SUPPLY, COSTUME, PETSHOP].flatMap((r) => [-1, 1].map((k): Trinket => ({ kind: "flower", x: r.x + r.w / 2 + k * (r.w / 2 - 10), y: r.y + r.h + 5, a: 9, b: 5, s: 1 }))),
];

// ---------- 나무 ----------
/** kind: 0 둥근 나무 · 1 전나무 · 2 사과나무. x, y 는 밑동, snowy: 눈 덮인 땅, v: 모양이 조금씩 다르게 (0~7) */
export type Tree = Vec & { kind: 0 | 1 | 2; s: number; snowy: boolean; v: number };
/** 크리스마스트리: 몸 가운데 (밑동은 아래로 28 × s) */
export const OLD_TREE = { ...PLAN.xmas, s: 2.2 };
export const TREES: Tree[] = [
  // 전나무는 크리스마스트리 둘레를 비운다
  ...PLAN.pines.filter(([x, y]) => (x - OLD_TREE.x) ** 2 + (y - OLD_TREE.y) ** 2 > 100 * 100)
    .map(([x, y], i): Tree => ({ x, y: y + 16, kind: 1, s: 0.92 + ((i * 37) % 31) / 100, snowy: true, v: (i * 5) % 8 })),
  ...PLAN.trees.map(([x, y], i): Tree => ({ x, y: y + 34, kind: 2, s: 1, snowy: false, v: i % 2 })),
  ...PLAN.shade.map(([x, y, fruit], i): Tree => ({ x, y, kind: fruit ? 2 : 0, s: [1.25, 1.05, 1.15][i % 3], snowy: false, v: i % 2 })),
];
/** 사과가 떨어지는 나무 */
export const FRUIT_TREES = TREES.filter((t) => t.kind === 2);

/** 등대: 둥근 콘크리트 받침 (반너비 · 반높이) 위에 선다 */
export const LIGHTHOUSE = { ...PLAN.light, a: 94, b: 54 };
/** 물을 건너는 디딤돌 줄 (왼쪽부터): 산 위 물길 · 폭포 바로 아래 강 */
export const STEP_ROWS: [number, number][][] = [[[1078, 506], [1110, 502], [1142, 506]], [[1076, 714], [1108, 710], [1140, 714]]];
export const STEPS = STEP_ROWS.flat();

/** 발이 막히는 둥근 것들 [x, y, 반너비, 반높이] (건물 네모 · 귀신의 집은 따로) */
export const BLOCKS: Oval[] = [
  [STASH.x, STASH.y, 22, 14], [SLOT.x, SLOT.y, 22, 14], ...GACHAS.map((g): Oval => [g.x, g.y, 26, 14]),
  [COLLECTOR.x, COLLECTOR.y + BLOB_R - 2, 20, 10], [COLLECTOR_BAG.x, COLLECTOR_BAG.y - 2, 18, 8],
  [CAMPFIRE.x, CAMPFIRE.y, CAMPFIRE.a, CAMPFIRE.b],
  ...STOOLS.map((p): Oval => [p.x, p.y, 21, 11]),
  ...POLES.map(([x, y]): Oval => [x, y, 8, 5]),
  [LITTLE_TREE.x, LITTLE_TREE.y, 18, 10],
  ...GIFTS.map(([x, y, s]): Oval => [x, y - 4, s * 0.55, 8]),
  [SNOWMAN.x, SNOWMAN.y, 24, 12],
  ...TRINKETS.map((o): Oval => [o.x, o.y - 2, o.a, o.b]),
  ...PLAN.lamps.map(([x, y]): Oval => [x, y - 2, 9, 6]),
  ...PLAN.stumps.map(([x, y]): Oval => [x, y - 4, 26, 13]),
  ...PLAN.rocks.map(([x, y, a, b]): Oval => [x, y + b * 0.2, a, b * 0.6]),
  ...TREES.map((t): Oval => [t.x, t.y, 15, 9]),
  // 크리스마스트리와 그 앞 선물상자
  [OLD_TREE.x, OLD_TREE.y + 72, 48, 20],
];
/** 막히는 네모 (블랙잭 탁자) */
export const TABLE_BLOCK: Rect = { x: BLACKJACK.x - 43, y: BLACKJACK.y - 44, w: 86, h: 50 };

/** 다리: 양 끝과 가운데가 솟는 높이. 배가 지나는 바닷길(arch)은 높은 아치, 폭포 강(bridge)은 평평하게 (0) */
export type Bridge = { a: Vec; b: Vec; lift: number };
export const BRIDGES: Bridge[] = PLAN.ways.filter((v) => v.kind === "bridge" || v.kind === "arch").map(({ kind, pts }) => {
  const a = pts[0], b = pts[pts.length - 1];
  return { a, b, lift: kind === "arch" ? 74 : 0 };
});
export const PIERS = PLAN.piers.map(([x, y, u, v]) => ({ a: { x, y }, b: { x: u, y: v } }));
