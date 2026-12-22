import { BLOB_R } from "@party/art/size";
import type { Habitat } from "./bugs";
import type { Zone } from "./fishes";
import { hauntBlocks } from "./hauntsite";
import {
  BEACH_Y, BOULDERS, BREAKWATER, COAST, DEEP_RING, DEEP_Y, LIGHTHOUSE, LOTS, MAP, NEW_LANTERNS, NEW_PATHS,
  inPoly, LAWN, NORTH_BAY, NORTH_FOREST, NORTH_PIER, OLD_TREE, onIsland, onLawn, OPEN_RING, OPEN_Y, PALMS, SEA_Y, seaDepth, SHALLOW, WET_EDGE, WRECK,
} from "./island";
import { walkOn } from "./slide";
import { CAST_REACH, H, MAX_PLAYERS, PICK_R, W, type Vec } from "./types";

export { BEACH_Y, DEEP_Y, OPEN_Y, SEA_Y };

/**
 * 마을 지도 (구역별로)
 *  가운데: 모닥불 광장 (통나무 의자), 바로 위 게임장, 왼쪽 큰길가 펫샵
 *  왼쪽 위: 꽃밭과 큰 연못 (나비), 왼쪽 아래: 작은 숲과 빈터 연못
 *  오른쪽 위: 숲과 숲 연못 (숲 곤충, 밤엔 반딧불이)
 *  오른쪽: 굽이치는 강 (다리 둘), 건너편 아래 과수원
 *  아래: 모래사장 · 냥이 상점 · 배 가게 (동쪽 모래사장, 뱃사공) · 선착장 (끝에 돛단배 장식, 그 앞은 깊은 바다). 바다는 배로 나갈 수 있게 넓게
 *  왼쪽 큰길은 지도 끝까지: 나중에 왼쪽으로 땅(집·텃밭)을 붙인다
 * 서버(village.ts)도 이 파일을 쓴다: 나무 자리 등은 정해진 씨앗으로 만들어 어디서나 같다.
 */
type Ellipse = { x: number; y: number; rx: number; ry: number };
type Rect = { x: number; y: number; w: number; h: number };

/** 꽃밭 연못, 숲 연못, 남서쪽 숲 빈터 연못 */
export const PONDS: Ellipse[] = [
  { x: 430, y: 470, rx: 260, ry: 170 },
  { x: 1360, y: 470, rx: 130, ry: 85 },
  { x: 380, y: 1620, rx: 110, ry: 70 },
];
/** 연못 둘레 돌 테두리 폭 */
export const POND_RIM = 9;
/** 연잎을 띄우는 연못 수 (앞에서부터) */
export const LILY_PONDS = 3;
/** 강: 북쪽 만에서 숲을 지나 남쪽 바다로 (앞뒤 끝은 바다 속) */
export const RIVER_PTS: Vec[] = [
  NORTH_BAY, { x: 1430, y: -420 }, { x: 1620, y: -160 }, { x: 1640, y: 260 }, { x: 1800, y: 560 }, { x: 1800, y: 860 }, { x: 1620, y: 1120 },
  { x: 1620, y: 1420 }, { x: 1720, y: 1700 }, { x: 1720, y: 1920 }, { x: 1560, y: 2180 },
];
export const RIVER_HW = 45;
/** 다리는 강이 곧게 내려오는 곳에 가로로: 숲 길, 동쪽 큰길 */
export const BRIDGES: Vec[] = [{ x: 1800, y: 700 }, { x: 1620, y: 1180 }];
export const BRIDGE_HH = 24;
/** 선착장 끝에 매어 둔 돛단배 장식 (가운데, 길이) */
export const SAILBOAT = { x: 1150, y: 2392, len: 130 };
/** 선착장: 길 + 끝 마루 */
export const PIER = { x: 960, w: 70, top: 2030, end: { x: 920, y: 2345, w: 150, h: 70 } };
/** 서쪽 모래사장에서 내려와 선착장 끝 마루로 이어지는 판자길 */
const WEST_PIER_X = 433;
const WEST_PIER_LINK_X = 255;
const WEST_PIER_TOP = SEA_Y - 48;
export const WEST_PIER = {
  stem: { x: WEST_PIER_X, y: WEST_PIER_TOP, w: PIER.w, h: PIER.end.y - WEST_PIER_TOP + 1 },
  link: { x: WEST_PIER_LINK_X, y: PIER.end.y, w: PIER.end.x - WEST_PIER_LINK_X + 1, h: PIER.end.h },
};

/** 구역: 꽃밭 (나비), 숲 (숲 곤충) */
export const MEADOW: Rect = { x: 40, y: 110, w: 900, h: 720 };
export const FOREST: Ellipse = { x: 1720, y: 380, rx: 560, ry: 400 };

/** 모닥불 광장 */
export const PLAZA = { x: 1000, y: 1150, r: 165 };
/** 광장 남서쪽 풀밭의 수집가 자리 */
export const COLLECTOR = { x: 795, y: 1304 };
export const COLLECTOR_BAG = { x: COLLECTOR.x + 43, y: COLLECTOR.y + BLOB_R };
export const nearCollector = (p: Vec, slack = 0) => Math.hypot(p.x - COLLECTOR.x, p.y - COLLECTOR.y) <= 60 + slack;
export const CAMPFIRE = { x: 1000, y: 1150, r: 24 };
/** 개인 창고 상자 (모닥불 12시 쪽, 광장 북쪽 길이 들어오는 돌바닥) */
export const STASH = { x: 1000, y: 1054 };
export const nearStash = (p: Vec, slack = 0) => Math.hypot(p.x - STASH.x, p.y - STASH.y) <= 48 + slack;
/** 빙고 슬롯 기계 (블랙잭 탁자 왼편 풀밭, 광장 길 바로 위, 발밑 가운데). 곁 자리가 블랙잭 손님 자리·게임장 문 앞과 안 겹치게 (겹치면 그 버튼이 먼저 뜬다) */
export const SLOT = { x: 1135, y: 915 };
export const nearSlot = (p: Vec, slack = 0) => Math.hypot(p.x - SLOT.x, p.y - (SLOT.y - 10)) <= 52 + slack;
/** 뽑기 기계 (광장 왼쪽 위 풀밭, 모닥불 북서쪽, 발밑 가운데) */
export const GACHA = { x: 850, y: 1000 };
export const nearGacha = (p: Vec, slack = 0) => Math.hypot(p.x - GACHA.x, p.y - (GACHA.y - 10)) <= 56 + slack;
/** 고양이 상점 (모래사장 위쪽 경계): 가판대(막힘)와 말 거는 자리 */
export const SHOP = { x: 700, y: BEACH_Y - 65, w: 160, h: 65, front: { x: 780, y: BEACH_Y + 28 } };
/** 배 가게 (동쪽 모래사장, 뱃사공): 가판대(막힘)와 말 거는 자리. 빌리거나 띄운 배는 그 앞바다에 나온다 (boats.ts) */
export const BOATSHOP = { x: 1275, y: BEACH_Y, w: 160, h: 56, front: { x: 1355, y: BEACH_Y + 80 } };
/** 게임장 (광장 오른쪽 위, 문까지 광장 길이 이어진다): 건물(막힘)과 문 앞 */
export const HALL = { x: 1336, y: 790, w: 210, h: 120, front: { x: 1441, y: 955 } };
/** 펫샵 (광장 왼쪽 큰길가): 건물(막힘)과 문 앞 */
export const PETSHOP = { x: 470, y: 930, w: 180, h: 110, front: { x: 560, y: 1085 } };
/** 옷가게 (광장 오른쪽 아래): 건물(막힘)과 문 앞 */
export const COSTUME = { x: 1150, y: 1250, w: 190, h: 110, front: { x: 1245, y: 1405 } };
/** 잡화점 (북쪽 갈림길 위 잔디, 두 갈래길 사이): 건물(막힘)과 말 거는 자리 */
export const SUPPLY = { x: 928, y: 560, w: 144, h: 96, front: { x: 1000, y: 690 } };
/** 블랙잭 탁자 (게임장 왼편, 앞 가장자리 가운데): 딜러는 평평한 뒤쪽, 손님은 둥근 앞쪽 길 위에 선다.
 *  나무 자리 고르기(BLOCKS)에는 안 넣는다: 씨앗 나무 배치가 바뀌지 않게 (걷기만 막는다 BJ_BLOCK) */
export const BLACKJACK = { x: 1240, y: 912 };
const BJ_BLOCK: Rect = { x: BLACKJACK.x - 43, y: BLACKJACK.y - 44, w: 86, h: 44 };
/** 손님 자리 (몸 가운데, 발은 길 위): 탁자 앞 가운데 (곁 자리가 게임장 문 앞·슬롯 곁과 안 겹치게) */
export const BJ_GUEST = { x: BLACKJACK.x, y: BLACKJACK.y + 26 };
export const nearBlackjack = (p: Vec, slack = 0) => Math.hypot(p.x - BJ_GUEST.x, p.y - BJ_GUEST.y) <= 52 + slack;
/** 유물가게 (펫샵과 같은 서쪽 큰길가, 펫샵 서쪽으로 떨어져): 가판대(막힘)와 말 거는 자리. 나무 자리 고르기(BLOCKS)에는 안 넣는다: 씨앗 나무 배치가 바뀌지 않게 */
export const DIGSHOP = { x: 170, y: 984, w: 130, h: 56, front: { x: 235, y: 1066 } };
const NEAR_R = 72;
const SHOP_FRONT_REACH = 42;
const SHOP_SIDE_MARGIN = 10;

/** 흙길: 광장에서 네 방향 큰길 + 가지길 */
export const PATHS: Vec[][] = [
  // 북쪽: 광장 → 갈림길 → 꽃밭 연못 / 숲 → 숲 다리 → 동쪽 숲
  [{ x: 1000, y: 985 }, { x: 1000, y: 760 }],
  [{ x: 1000, y: 760 }, { x: 820, y: 700 }, { x: 690, y: 640 }],
  [{ x: 1000, y: 760 }, { x: 1180, y: 690 }, { x: 1360, y: 640 }, { x: 1560, y: 700 }, { x: 1800, y: 700 }, { x: 2000, y: 690 }, { x: 2020, y: 687 }],
  // 광장 → 블랙잭 탁자 앞 → 게임장 문 밑
  [{ x: 1000, y: 958 }, { x: 1441, y: 955 }, { x: 1441, y: 908 }],
  // 서쪽: 지도 끝까지 (나중에 넓힐 땅으로), 펫샵 앞
  [{ x: 835, y: 1150 }, { x: 0, y: 1150 }],
  [{ x: 560, y: 1150 }, { x: 560, y: 1085 }],
  // 동쪽: 다리 → 과수원
  [{ x: 1165, y: 1150 }, { x: 1400, y: 1170 }, { x: 1620, y: 1180 }, { x: 1850, y: 1170 }, { x: 2200, y: 1160 }],
  // 남쪽: 바닷가 · 선착장
  [{ x: 1000, y: 1315 }, { x: 1000, y: 1700 }, { x: 995, y: 2040 }],
  // 남쪽 큰길 → 옷가게 앞
  [{ x: 1000, y: 1405 }, { x: 1245, y: 1405 }, { x: 1245, y: 1360 }],
  // 넓힌 땅
  ...NEW_PATHS,
];
/** 양옆에 가로수를 심는 큰길 (PATHS 의 번호): 서쪽 · 남쪽 */
const AVENUES = [4, 7];

/** 의자: 앉으면 face 쪽을 본다. log: 모닥불 통나무 (아니면 나무 벤치) */
export type Bench = Vec & { face: Vec; log: boolean };
const ringAt = (a: number, r: number): Vec => ({ x: CAMPFIRE.x + Math.cos(a) * r, y: CAMPFIRE.y + Math.sin(a) * r });
export const BENCHES: Bench[] = [
  ...[0.25, 0.75, 1.25, 1.75].map((k) => {
    const a = k * Math.PI;
    return { ...ringAt(a, 96), face: { x: -Math.cos(a), y: -Math.sin(a) }, log: true };
  }),
  { x: 520, y: 690, face: { x: 0, y: -1 }, log: false },
  { x: 1360, y: 598, face: { x: 0, y: -1 }, log: false },
  { x: 1180, y: 2060, face: { x: 0, y: 1 }, log: false },
];
/** 의자 반 길이 (자리 둘이 양쪽에) */
export const BENCH_HALF = 28;
/** 앉는 자리 (의자마다 둘): 자리, 보는 쪽, 일어서면 설 곳 */
export const SEATS = BENCHES.flatMap((b) => {
  const side = { x: -b.face.y, y: b.face.x };
  return [-1, 1].map((s) => {
    const p = { x: b.x + side.x * 15 * s, y: b.y + side.y * 15 * s };
    return { ...p, face: b.face, stand: { x: p.x + b.face.x * 34, y: p.y + b.face.y * 34 } };
  });
});

/** 등불 (밤에 켜진다): 큰길을 따라 */
export const LANTERNS: Vec[] = [
  { x: 1045, y: 1450 }, { x: 955, y: 1730 }, { x: 955, y: 2010 }, { x: 1045, y: 2010 },
  { x: 760, y: 1195 }, { x: 430, y: 1105 }, { x: 150, y: 1195 },
  { x: 1300, y: 1205 }, { x: 1500, y: 1130 }, { x: 1900, y: 1210 },
  { x: 955, y: 880 }, { x: 820, y: 745 }, { x: 1180, y: 735 }, { x: 1560, y: 745 },
  ...NEW_LANTERNS,
];

/** 처음 서는 자리 (자리 번호마다): 광장 아래쪽 두 줄 */
export const SPAWN: Vec[] = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: 940 + (i % 5) * 40, y: 1345 + Math.floor(i / 5) * 34 }));

// ---------- 강 (꺾인 선 + 폭) ----------
const SEGS = RIVER_PTS.slice(1).map((b, i) => {
  const a = RIVER_PTS[i];
  return { a, b, len: Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) };
});
export const RIVER_LEN = SEGS.reduce((s, g) => s + g.len, 0);

/** 강 양끝 너머는 하구의 x를 그대로 연장한다. 겨울 지형과 나무 배치 공용. */
function eastOfRiver(p: Vec): boolean {
  if (p.y <= NORTH_BAY.y) return p.x > NORTH_BAY.x;
  for (const { a, b } of SEGS) {
    if (p.y <= b.y) return p.x > a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y);
  }
  return p.x > RIVER_PTS[RIVER_PTS.length - 1].x;
}

// 깊은 숲 크기를 기준으로 트리 둘레에 완만하게 굽은 눈밭을 만든다.
export const SNOW_EDGE = Array.from({ length: 160 }, (_, i) => {
  const a = i * Math.PI / 80;
  const r = 0.94 + 0.05 * Math.sin(5 * a) + 0.03 * Math.cos(9 * a) + 0.02 * Math.sin(17 * a);
  return {
    x: OLD_TREE.x + NORTH_FOREST.rx * r * Math.cos(a),
    y: OLD_TREE.y + NORTH_FOREST.ry * r * Math.sin(a),
  };
});

export const inWinterForest = (p: Vec) => eastOfRiver(p) && inPoly(p, SNOW_EDGE);

/** 강 가운데 선에서 가장 가까운 자리: 거리, 강을 따라 간 길이 */
function riverNear(p: Vec): { d: number; s: number } {
  let best = { d: Infinity, s: 0 };
  let acc = 0;
  for (const g of SEGS) {
    const dx = g.b.x - g.a.x;
    const dy = g.b.y - g.a.y;
    const k = Math.max(0, Math.min(1, ((p.x - g.a.x) * dx + (p.y - g.a.y) * dy) / (g.len * g.len)));
    const ex = p.x - (g.a.x + dx * k);
    const ey = p.y - (g.a.y + dy * k);
    const d = Math.sqrt(ex * ex + ey * ey);
    if (d < best.d) best = { d, s: acc + g.len * k };
    acc += g.len;
  }
  return best;
}

/** 강을 따라 s 만큼 간 곳에서 옆으로 off 만큼 */
export function riverAt(s: number, off: number): Vec {
  let rest = Math.max(0, Math.min(RIVER_LEN, s));
  for (const g of SEGS) {
    if (rest <= g.len) {
      const ux = (g.b.x - g.a.x) / g.len;
      const uy = (g.b.y - g.a.y) / g.len;
      return { x: g.a.x + ux * rest - uy * off, y: g.a.y + uy * rest + ux * off };
    }
    rest -= g.len;
  }
  return { ...RIVER_PTS[RIVER_PTS.length - 1] };
}

/** 꺾인 선까지 거리 */
function lineDist(p: Vec, pts: Vec[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const ex = p.x - (a.x + dx * k);
    const ey = p.y - (a.y + dy * k);
    best = Math.min(best, Math.sqrt(ex * ex + ey * ey));
  }
  return best;
}

/** 흙길 위인가 (가운데 선에서 m 안) */
export const onPath = (p: Vec, m: number) => PATHS.some((pts) => lineDist(p, pts) < m);

// ---------- 어디인가 ----------
const inEllipse = (p: Vec, e: Ellipse, k = 1) => {
  const u = (p.x - e.x) / (e.rx * k);
  const v = (p.y - e.y) / (e.ry * k);
  return u * u + v * v < 1;
};
const pondOf = (p: Vec, k = 1) => PONDS.findIndex((e) => inEllipse(p, e, k));
const inRect = (p: Vec, r: Rect, m: number) => p.x > r.x - m && p.x < r.x + r.w + m && p.y > r.y - m && p.y < r.y + r.h + m;
export const onBridge = (p: Vec) =>
  BRIDGES.some((b) => Math.abs(p.y - b.y) < BRIDGE_HH && Math.abs(p.x - b.x) < RIVER_HW + 16);
/** 판자·돌 길 (선착장 · 서쪽 판자길 · 북쪽 잔교 · 방파제) */
const DECKS: Rect[] = [
  { x: PIER.x, y: PIER.top, w: PIER.w, h: PIER.end.y + PIER.end.h - PIER.top }, PIER.end, WEST_PIER.stem, WEST_PIER.link,
  NORTH_PIER.stem, NORTH_PIER.end, BREAKWATER.stem, BREAKWATER.end,
];
export const onPier = (p: Vec) => DECKS.some((r) => inRect(p, r, 0));
/** 네모가 판자·돌 길과 겹치나 (배가 잔교·방파제 위에 뜨거나 지나가지 않게) */
export const hitsDeck = (b: { x0: number; x1: number; y0: number; y1: number }) =>
  DECKS.some((r) => b.x0 < r.x + r.w && b.x1 > r.x && b.y0 < r.y + r.h && b.y1 > r.y);
const inRiver = (p: Vec, m = 0) => riverNear(p).d < RIVER_HW - m;

/** 이 점은 어느 물인가 (물이 아니면 null) */
/** 바다인가 (zoneAt 이 바다 깊이 셋 중 하나를 돌려주는 곳과 같다, 깊이를 안 따져 가볍다: 배 자리 찾기용) */
export const atSea = (p: Vec): boolean => inMap(p) && !onPier(p) && !onIsland(p);
const inMap = (p: Vec) => p.x >= MAP.x0 && p.x <= MAP.x1 && p.y >= MAP.y0 && p.y <= H;

export function zoneAt(p: Vec): Zone | null {
  if (!inMap(p) || onPier(p)) return null;
  if (!onIsland(p)) return seaDepth(p);
  if (pondOf(p) >= 0) return "pond";
  if (inRiver(p) && !onBridge(p)) return "river";
  return null;
}


/** 물고기 그림자가 있을 수 있는 곳 (가장자리에서 조금 안쪽, 선착장·돛단배 밑은 빼고) */
export function insideZone(z: Zone, p: Vec): boolean {
  const nearPier =
    (p.x > PIER.end.x - 30 && p.x < PIER.end.x + PIER.end.w + 30 && p.y < PIER.end.y + PIER.end.h + 25) ||
    (Math.abs(p.x - SAILBOAT.x) < SAILBOAT.len / 2 + 20 && Math.abs(p.y - SAILBOAT.y) < 40);
  const inX = p.x > MAP.x0 + 20 && p.x < MAP.x1 - 20;
  const nearDeck = DECKS.some((r) => inRect(p, r, 30));
  if (z === "sea" || z === "deep" || z === "open") {
    // 같은 바다가 둘레 20 안에 다 있어야 (뭍·다른 깊이 가장자리에 붙지 않게)
    const same = [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => zoneAt({ x: p.x + dx, y: p.y + dy }) === z);
    return same && inX && p.y < H - 30 && !nearPier && !nearDeck;
  }
  if (z === "pond") return pondOf(p, 0.8) >= 0;
  const r = riverNear(p);
  return onIsland(p, 20) && r.d < RIVER_HW - 14 && !BRIDGES.some((b) => Math.abs(p.y - b.y) < BRIDGE_HH + 22);
}

type MarineZone = "sea" | "deep" | "open";

/**
 * 물고기 자리를 흩는 띠: inner 경계에서 guide 경계 쪽으로 from ~ to 만큼 (음수면 반대쪽 바깥).
 * 얕은 바다는 던져서 닿는 물가 쪽, 먼바다는 배가 다니는 넓은 바깥. 띠 안 어디든 고르게 무작위로 (줄·간격 없이).
 */
const MARINE_BANDS: Record<MarineZone, { inner: Vec[]; guide: Vec[]; from: number; to: number }> = {
  sea: { inner: COAST, guide: SHALLOW[0], from: 0.35, to: 1.4 },
  deep: { inner: DEEP_RING, guide: OPEN_RING, from: 0.15, to: 0.85 },
  open: { inner: OPEN_RING, guide: DEEP_RING, from: -0.4, to: -3 },
};
/** 띠 안쪽 경계의 꼭짓점까지 누적 길이 (처음 쓸 때 한 번) */
const bandLens: Partial<Record<MarineZone, number[]>> = {};
function bandLengths(zone: MarineZone): number[] {
  const { inner } = MARINE_BANDS[zone];
  const out = [0];
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length];
    out.push(out[i] + Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)));
  }
  return out;
}
/** 띠 위 한 점: 둘레를 따라 s (0~1), 띠를 가로질러 f (0~1) */
function bandPoint(zone: MarineZone, s: number, f: number): Vec {
  const { inner, guide, from, to } = MARINE_BANDS[zone];
  const lens = (bandLens[zone] ??= bandLengths(zone));
  const at = s * lens[inner.length];
  let lo = 0, hi = inner.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lens[mid] <= at) lo = mid;
    else hi = mid;
  }
  const j = (lo + 1) % inner.length;
  const u = (at - lens[lo]) / (lens[lo + 1] - lens[lo] || 1);
  const x = inner[lo].x + (inner[j].x - inner[lo].x) * u;
  const y = inner[lo].y + (inner[j].y - inner[lo].y) * u;
  const gx = guide[lo].x + (guide[j].x - guide[lo].x) * u;
  const gy = guide[lo].y + (guide[j].y - guide[lo].y) * u;
  const k = from + (to - from) * f;
  return { x: Math.round(x + (gx - x) * k), y: Math.round(y + (gy - y) * k) };
}

/** 연못 하나 고르기 (넓은 연못일수록 자주) */
const PONDS_AREA = PONDS.map((e) => e.rx * e.ry);
const PONDS_SUM = PONDS_AREA.reduce((a, b) => a + b, 0);
function pickPond(rnd: () => number): number {
  let r = rnd() * PONDS_SUM;
  for (let i = 0; i < PONDS.length; i++) if ((r -= PONDS_AREA[i]) <= 0) return i;
  return 0;
}
/** 연못들을 넓이 몫대로 이어 붙인 줄 위 u (0~1) → 연못 번호와 그 안 가로 자리 (-1~1) */
function pondLane(u: number): { k: number; v: number } {
  let r = u * PONDS_SUM;
  for (let k = 0; k < PONDS.length - 1; k++) {
    if (r < PONDS_AREA[k]) return { k, v: (r / PONDS_AREA[k]) * 2 - 1 };
    r -= PONDS_AREA[k];
  }
  const last = PONDS.length - 1;
  return { k: last, v: Math.min(1, r / PONDS_AREA[last]) * 2 - 1 };
}
/** 강 물고기가 사는 구간 (양끝 바다 속은 빼고, 처음 쓸 때 한 번) */
let riverSpan: [number, number] | null = null;
function riverRange(): [number, number] {
  if (riverSpan) return riverSpan;
  let a = -1, b = 0;
  for (let s = 0; s <= RIVER_LEN; s += 20) {
    if (!insideZone("river", riverAt(s, 0))) continue;
    if (a < 0) a = s;
    b = s;
  }
  return (riverSpan = [Math.max(0, a), b]);
}
/** 맴도는 둘레 (붙박이 자리에서) · 한 구간에 갈 수 있는 거리 */
const FISH_ROAM: Record<Zone, number> = { sea: 78, deep: 78, open: 78, pond: 90, river: 160 };
const FISH_LEG: Record<Zone, number> = { sea: 120, deep: 120, open: 120, pond: 150, river: 200 };

/**
 * 물고기가 맴돌 붙박이 자리. lane: 그 물고기가 맡은 몫 (0~1, 뽑을 때마다 조금씩 다르게).
 * 바다는 띠 둘레를, 강은 물길을, 연못은 넓이 몫대로 이어 붙인 가로를 몫대로 나눈다: 고르게 퍼지고 한곳에 너무 몰리지 않는다.
 * rnd: 정해진 씨앗의 난수 (모든 기기·서버가 같은 자리를 얻는다. 그래서 여기선 sin·cos 같은 기기마다 다를 수 있는 셈을 안 쓴다)
 */
export function fishStart(z: Zone, lane: () => number, rnd: () => number): Vec {
  for (let i = 0; i < 12; i++) {
    const u = lane();
    let p: Vec;
    if (z === "pond") {
      const { k, v } = pondLane(u);
      const e = PONDS[k];
      p = { x: e.x + v * e.rx * 0.85, y: e.y + (rnd() * 2 - 1) * e.ry * 0.7 };
    } else if (z === "river") {
      const [a, b] = riverRange();
      p = riverAt(a + u * (b - a), (rnd() * 2 - 1) * (RIVER_HW - 16));
    } else p = bandPoint(z, u, rnd());
    if (insideZone(z, p)) return p;
  }
  return randomIn(z, rnd);
}

/** 다음 갈 곳: 붙박이 자리 둘레에서, 지금 자리에서 너무 멀지 않게 (못 찾으면 제자리) */
export function fishStep(z: Zone, anchor: Vec, from: Vec, rnd: () => number): Vec {
  const roam = FISH_ROAM[z];
  const leg = FISH_LEG[z];
  const along = z === "river" ? riverNear(anchor).s : 0;
  for (let attempt = 0; attempt < 8; attempt++) {
    const p = z === "river"
      ? riverAt(along + (rnd() * 2 - 1) * roam, (rnd() * 2 - 1) * (RIVER_HW - 16))
      : { x: anchor.x + (rnd() * 2 - 1) * roam, y: anchor.y + (rnd() * 2 - 1) * roam };
    if ((p.x - from.x) ** 2 + (p.y - from.y) ** 2 > leg ** 2 || !insideZone(z, p)) continue;
    // 바다는 물가가 굽어서, 가는 길 가운데도 같은 바다여야 한다
    if (z !== "pond" && z !== "river" && !insideZone(z, { x: (p.x + from.x) / 2, y: (p.y + from.y) / 2 })) continue;
    return p;
  }
  return from;
}

/** 붙박이 자리를 못 찾을 때: 그 물 아무 데 */
function randomIn(z: Zone, rnd: () => number): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec;
    if (z === "sea" || z === "deep" || z === "open") {
      const [y0, y1] = z === "sea" ? [SEA_Y, DEEP_Y] : z === "deep" ? [DEEP_Y, OPEN_Y] : [OPEN_Y, H];
      p = { x: MAP.x0 + 40 + rnd() * (MAP.x1 - MAP.x0 - 80), y: y0 + rnd() * (y1 - y0) };
    } else if (z === "pond") {
      const e = PONDS[pickPond(rnd)];
      p = { x: e.x + (rnd() * 2 - 1) * e.rx, y: e.y + (rnd() * 2 - 1) * e.ry };
    } else {
      p = riverAt(rnd() * RIVER_LEN, (rnd() * 2 - 1) * (RIVER_HW - 16));
    }
    if (insideZone(z, p)) return p;
  }
  if (z === "pond") return { x: PONDS[0].x, y: PONDS[0].y };
  if (z === "river") return riverAt(RIVER_LEN * 0.3, 0);
  return { x: W * 0.25, y: z === "sea" ? (SEA_Y + DEEP_Y) / 2 : z === "deep" ? (DEEP_Y + OPEN_Y) / 2 : (OPEN_Y + H) / 2 };
}

// ---------- 나무 (정해진 씨앗으로: 숲은 빽빽하게, 마을 가운데는 비우고 큰길가에 가로수, 과수원은 줄 맞춰) ----------
/** kind: 0 둥근 나무 · 1 소나무 · 2 열매 달린 둥근 나무 (과수원) · 3 야자수 (해변). s: 크기 */
export type Tree = Vec & { kind: number; s: number };

/** 씨앗으로 정해지는 난수 (0~1) */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 나무 덩어리: 자리, 그루 수, [둥근 나무, 소나무] 비율, 가운데 비울 정도 (0~1), soft: 가장자리로 갈수록 듬성듬성 (둥근 테두리가 안 보이게) */
const GROVES: (Ellipse & { n: number; mix: [number, number]; hole?: number; soft?: boolean })[] = [
  // 숲: 소나무 위주
  { ...FOREST, n: 80, mix: [2, 5] },
  // 꽃밭 둘레 (위·왼쪽 가장자리)와 꽃밭 안 그늘 나무 몇 그루
  { x: 450, y: 60, rx: 470, ry: 60, n: 12, mix: [1, 3] },
  { x: 60, y: 700, rx: 60, ry: 460, n: 9, mix: [1, 3] },
  { x: 720, y: 300, rx: 200, ry: 160, n: 3, mix: [1, 0] },
  // 남서쪽 작은 숲 (가운데 빈터에 연못), 왼쪽 가장자리, 바닷가 쪽
  { x: 380, y: 1620, rx: 330, ry: 300, n: 30, mix: [2, 3], hole: 0.45 },
  { x: 50, y: 1500, rx: 50, ry: 330, n: 6, mix: [1, 2] },
  { x: 1380, y: 1760, rx: 190, ry: 100, n: 6, mix: [3, 1] },
  // 넓힌 땅: 깊은 숲 (빽빽, 가운데 빈터는 큰 나무), 북동 숲 (여러 덩어리), 바닷가 숲띠, 듬성듬성
  { ...NORTH_FOREST, n: 230, mix: [2, 5], soft: true },
  { x: 3150, y: -720, rx: 420, ry: 330, n: 60, mix: [2, 3], soft: true },
  { x: 3400, y: -1050, rx: 260, ry: 170, n: 18, mix: [1, 3], soft: true },
  { x: 2780, y: -380, rx: 260, ry: 220, n: 22, mix: [2, 2], soft: true },
  { x: 2750, y: 400, rx: 200, ry: 300, n: 16, mix: [3, 1], soft: true },
  { x: 1100, y: -330, rx: 380, ry: 150, n: 18, mix: [2, 1], soft: true },
  { x: 2000, y: -650, rx: 300, ry: 200, n: 24, mix: [2, 3], soft: true },
  { x: 2600, y: -720, rx: 300, ry: 180, n: 22, mix: [2, 2], soft: true },
  { x: 250, y: -500, rx: 260, ry: 130, n: 12, mix: [2, 2], soft: true },
  { x: -300, y: -330, rx: 300, ry: 200, n: 22, mix: [1, 2], soft: true },
  { x: -430, y: 520, rx: 170, ry: 420, n: 24, mix: [2, 1], soft: true },
  { x: -200, y: 300, rx: 200, ry: 180, n: 8, mix: [3, 1], soft: true },
  { x: -250, y: 1580, rx: 220, ry: 200, n: 12, mix: [3, 1], soft: true },
  { x: 2430, y: 1420, rx: 260, ry: 200, n: 14, mix: [3, 1], soft: true },
];

/** 과수원 (강 건너): 줄 맞춰 심은 열매나무 */
const ORCHARD = { x: 1880, y: 1400, cols: 4, rows: 5, gap: 85 };

/** 가로수 자리: 큰길 양옆에 AVENUE_GAP 마다 마주 보게 */
const AVENUE_GAP = 210;
const AVENUE_OFF = 78;
function avenueSpots(): Vec[] {
  const out: Vec[] = [];
  for (const k of AVENUES) {
    const pts = PATHS[k];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      for (let d = AVENUE_GAP / 2; d < len; d += AVENUE_GAP) {
        for (const side of [-1, 1]) out.push({ x: a.x + ux * d - uy * AVENUE_OFF * side, y: a.y + uy * d + ux * AVENUE_OFF * side });
      }
    }
  }
  return out;
}

const BLOCKS: (Rect & { front: Vec })[] = [SHOP, HALL, PETSHOP, COSTUME, BOATSHOP, SUPPLY];
/** 막히는 네모 (말 거는 곳 없음): 등대 · 난파선 */
const WALLS: Rect[] = [LIGHTHOUSE, WRECK.block];
const inEllipseRaw = (p: Vec, e: Ellipse) => ((p.x - e.x) / e.rx) ** 2 + ((p.y - e.y) / e.ry) ** 2 < 1;

/** 두 점 거리 (기기마다 같게 sqrt 로) */
const dist = (a: Vec, b: Vec) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/** 나무 그림 (잎 반폭 34, 위아래 반높이 40 에 크기를 곱함) 이 연못 돌 테두리에 닿는가 */
const touchesPond = (t: Tree) =>
  PONDS.some((o) => inEllipseRaw(t, { x: o.x, y: o.y, rx: o.rx + POND_RIM + 34 * t.s, ry: o.ry + POND_RIM + 40 * t.s }));

/** 나무를 심어도 되는 곳: 물·길·건물·광장·의자·등불에서 떨어진 뭍 (꽃밭 가운데는 비움) */
function roomForTree(p: Vec, trees: Tree[]): boolean {
  if (!onLawn(p, 50)) return false;
  if (LOTS.some((l) => inEllipseRaw(p, l)) || dist(p, OLD_TREE) < 190) return false;
  if (BOULDERS.some((b) => dist(p, b) < b.r + 50) || inRect(p, WRECK.block, 60) || inRect(p, LIGHTHOUSE, 60)) return false;
  if (pondOf(p, 1.3) >= 0 || riverNear(p).d < RIVER_HW + 50) return false;
  if (onPath(p, 54)) return false;
  if (dist(p, PLAZA) < PLAZA.r + 60) return false;
  if (BLOCKS.some((r) => inRect(p, r, 56))) return false;
  if (BENCHES.some((b) => dist(p, b) < 70)) return false;
  if (LANTERNS.some((l) => dist(p, l) < 50)) return false;
  // 야자수는 모래 위에 따로: 풀밭 나무가 바로 옆에 붙지 않게
  return trees.every((t) => dist(p, t) > (t.kind === 3 ? 170 : 64));
}

export const TREES: Tree[] = (() => {
  const rnd = seeded(20261208);
  const out: Tree[] = [{ ...OLD_TREE, kind: 0, s: 2.2 }];
  for (const p of PALMS) out.push({ ...p, kind: 3, s: 0.95 + rnd() * 0.15 });
  for (const p of avenueSpots()) if (roomForTree(p, out)) out.push({ ...p, kind: 0, s: 0.95 + rnd() * 0.1 });
  for (let j = 0; j < ORCHARD.rows; j++) {
    for (let i = 0; i < ORCHARD.cols; i++) {
      const p = { x: ORCHARD.x + i * ORCHARD.gap + (rnd() - 0.5) * 8, y: ORCHARD.y + j * ORCHARD.gap + (rnd() - 0.5) * 8 };
      if (roomForTree(p, out)) out.push({ ...p, kind: 2, s: 0.9 + rnd() * 0.1 });
    }
  }
  const groveStart = out.length;
  for (const g of GROVES) {
    let placed = 0;
    for (let tries = 0; tries < g.n * 30 && placed < g.n; tries++) {
      const u = rnd() * 2 - 1;
      const v = rnd() * 2 - 1;
      const p = { x: g.x + u * g.rx, y: g.y + v * g.ry };
      const kind = rnd() * (g.mix[0] + g.mix[1]) < g.mix[0] ? 0 : 1;
      const s = 0.85 + rnd() * 0.35;
      const d2 = u * u + v * v;
      if (d2 > 1 || d2 < (g.hole ?? 0) ** 2) continue;
      // 가장자리는 듬성듬성 · 큰 나무 빈터는 들쭉날쭉하게 (난수로: 기기마다 같다)
      if (g.soft && (rnd() < (d2 - 0.35) / 0.65 || dist(p, OLD_TREE) < 200 + rnd() * 110)) continue;
      if (!roomForTree(p, out)) continue;
      out.push({ ...p, kind, s });
      placed++;
    }
  }
  // 배치가 끝난 뒤 일반 둥근 나무와 가로수를 빼야 과수원과 소나무 자리가 유지된다.
  // 첫 나무는 깊은 숲의 크리스마스트리 자리다. 눈밭 경계에 걸친 소나무는 기존처럼 제외한다.
  const snowStray = (t: Vec & { s: number }) => inWinterForest(t) && !inWinterForest({ x: t.x, y: t.y + 28 * t.s });
  return out.filter((t, i) => (i === 0 || t.kind !== 0) && !touchesPond(t) && !(i >= groveStart && snowStray(t)));
})();

// ---------- 걷기 ----------
const R = BLOB_R;
// 물가 판정은 발로 한다: 발은 캐릭터 중심보다 R 아래. 물이 위에 있든 아래에 있든 발이 물가에 닿게.
// 발 둘레: 위아래는 신발 끝 FOOT_H, 옆은 몸 반폭 FOOT_W
const FOOT_H = 2;
const FOOT_W = R + 2;
const FOOT_REACH = R + FOOT_H;
const feetOnIsland = (p: Vec) => {
  const y = p.y + R;
  return onIsland({ x: p.x, y: y + FOOT_H }) && onIsland({ x: p.x, y: y - FOOT_H }) && onIsland({ x: p.x - FOOT_W, y }) && onIsland({ x: p.x + FOOT_W, y });
};
/** 연못 둑 (캐릭터 중심 기준): 물 타원을 R 만큼 위로 올리고 발 둘레만큼 넓힌 것 */
const POND_BANKS = PONDS.map((p) => ({ x: p.x, y: p.y - R, rx: p.rx + FOOT_W, ry: p.ry + FOOT_H }));
type Round = Vec & { r: number };
const ROUND_OBSTACLES: Round[] = [
  { ...COLLECTOR, r: 20 },
  { x: COLLECTOR_BAG.x, y: COLLECTOR_BAG.y - 6, r: 22 },
  { x: STASH.x, y: STASH.y - 8, r: 24 },
  { x: SLOT.x, y: SLOT.y - 8, r: 22 },
  { x: GACHA.x, y: GACHA.y - 8, r: 30 },
  ...TREES.map((t) => ({ x: t.x, y: t.y + 14, r: (t.kind === 3 ? 9 : 14) * t.s + R * 0.7 })),
  { x: CAMPFIRE.x, y: CAMPFIRE.y, r: CAMPFIRE.r + R * 0.6 },
  ...BOULDERS.map((b) => ({ x: b.x, y: b.y + 6, r: b.r + R * 0.6 })),
];
/** 둥근 장애물을 칸으로 나눠 둔다 (나무가 많아서 다 훑지 않게) */
const GRID = 160;
const grid = new Map<string, Round[]>();
for (const o of ROUND_OBSTACLES) {
  for (let i = Math.floor((o.x - o.r) / GRID); i <= Math.floor((o.x + o.r) / GRID); i++) {
    for (let j = Math.floor((o.y - o.r) / GRID); j <= Math.floor((o.y + o.r) / GRID); j++) {
      const k = `${i},${j}`;
      const list = grid.get(k);
      if (list) list.push(o);
      else grid.set(k, [o]);
    }
  }
}
const roundObstacleAt = (p: Vec) =>
  grid.get(`${Math.floor(p.x / GRID)},${Math.floor(p.y / GRID)}`)?.find((o) => Math.hypot(p.x - o.x, p.y - o.y) < o.r);
const pondBankAt = (p: Vec) => POND_BANKS.find((pond) => inEllipse(p, pond));
const blockedByThings = (p: Vec) =>
  !!roundObstacleAt(p) || hauntBlocks(p) ||
  [...BLOCKS, ...WALLS, DIGSHOP, BJ_BLOCK].some((r) => p.x > r.x - R * 0.6 && p.x < r.x + r.w + R * 0.6 && p.y > r.y - R && p.y < r.y + r.h + R * 0.4);

/** 걸어갈 수 있나 (물 밖, 섬 안, 나무·건물·모닥불·등불·바위 밖. 의자는 지나간다. 다리·선착장·잔교·방파제는 된다). extra: 더 막는 것 (놓인 장식품) */
export function walkable(p: Vec, extra?: (p: Vec) => boolean): boolean {
  if (p.x < MAP.x0 + R || p.x > MAP.x1 - R || p.y < MAP.y0 + R) return false;
  const pierIn = (q: Vec) => onPier({ x: q.x - R * 0.5, y: q.y }) && onPier({ x: q.x + R * 0.5, y: q.y });
  if (!feetOnIsland(p)) return pierIn(p) && onPier({ x: p.x, y: p.y + FOOT_REACH }) && !blockedByThings(p) && !extra?.(p);
  if (pondBankAt(p)) return false;
  if (riverNear(p).d < RIVER_HW + R * 0.6) {
    const onDeck = BRIDGES.some((b) => Math.abs(p.x - b.x) < RIVER_HW + 30 && Math.abs(p.y - b.y) <= BRIDGE_HH - R * 0.5);
    if (!onDeck) return false;
  }
  return !blockedByThings(p) && !extra?.(p);
}

/** 섬 걷기 (사람 공용 걷기 walkOn 에 섬의 땅을 넘긴다): 둥근 장애물과 연못 둑은 모양대로 돌고, 나머지 벽은 둘레를 재서 미끄러진다 */
export function walk(p: Vec, dir: Vec, speed: number, dt: number, extra?: (p: Vec) => boolean): void {
  walkOn(p, dir, speed, dt, (q) => walkable(q, extra), roundSlide);
}

/** 둥근 장애물·연못 둑에 막혔을 때: 둑 위의 접선까지는 가고, 안으로 들어가는 성분만 없앤 자리 (아니면 null) */
function roundSlide(p: Vec, next: Vec, sx: number, sy: number): Vec | null {
  const obstacle = pondBankAt(next) ?? roundObstacleAt(next);
  if (!obstacle) return null;
  const rx = "r" in obstacle ? obstacle.r : obstacle.rx;
  const ry = "r" in obstacle ? obstacle.r : obstacle.ry;
  const ox = p.x - obstacle.x;
  const oy = p.y - obstacle.y;
  const radial = Math.hypot(ox / rx, oy / ry);
  if (radial < 1) return null;
  const gx = ox / (rx * rx);
  const gy = oy / (ry * ry);
  const length = Math.hypot(gx, gy);
  const nx = gx / length;
  const ny = gy / length;
  const gap = (ox * nx + oy * ny) * (1 - 1 / radial);
  const correction = Math.max(0, -(sx * nx + sy * ny) - gap);
  return { x: next.x + correction * nx, y: next.y + correction * ny };
}

/**
 * 보낼 위치 (정수): 반올림한 자리가 막혔으면(물가·나무에 딱 붙어 있을 때) 내림·올림 중 갈 수 있는 쪽으로.
 * 그래야 서버가 기억한 자리가 늘 걸을 수 있는 곳이다
 */
export function roundWalkable(p: Vec): Vec {
  const r = { x: Math.round(p.x), y: Math.round(p.y) };
  if (walkable(r)) return r;
  for (const x of [Math.floor(p.x), Math.ceil(p.x)]) {
    for (const y of [Math.floor(p.y), Math.ceil(p.y)]) if (walkable({ x, y })) return { x, y };
  }
  return r;
}

const DIRS8 = [[1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71], [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71]] as const;
/** 막힌 자리 곁에서 가장 가까운 걸을 수 있는 곳 (max 안, 정수). 없으면 null */
export function nearWalkable(p: Vec, max: number): Vec | null {
  if (walkable(p)) return { x: p.x, y: p.y };
  for (let r = 2; r <= max; r += 2) {
    for (const [dx, dy] of DIRS8) {
      const q = { x: Math.round(p.x + dx * r), y: Math.round(p.y + dy * r) };
      if (walkable(q)) return q;
    }
  }
  return null;
}

const MARINE = new Set<Zone | null>(["sea", "deep", "open"]);
/** 같은 물인가: 바다는 깊이가 달라도 이어진 한 물 */
const sameWater = (a: Zone | null, b: Zone | null) => a === b || (MARINE.has(a) && MARINE.has(b));

/**
 * 던질 자리 (모두 내 위치에서 잼): 보는 쪽(±30°)으로 CAST_REACH 안에 물이 있어야 한다 (물가에 서기).
 * 찌는 그 방향으로 내게서 throw 만큼 앞. 물이 좁아서(강) 그 전에 끝나면 물 한가운데. 바다는 깊이가 바뀌어도 그대로 날아간다.
 */
export function castTarget(p: Vec, dir: Vec, throw_: number): Vec | null {
  const base = Math.atan2(dir.y, dir.x);
  for (const da of [0, 0.26, -0.26, 0.52, -0.52]) {
    const ux = Math.cos(base + da);
    const uy = Math.sin(base + da);
    const at = (d: number) => ({ x: p.x + ux * d, y: p.y + uy * d });
    let s0 = -1;
    for (let d = 4; d <= CAST_REACH; d += 3) {
      if (zoneAt(at(d))) {
        s0 = d;
        break;
      }
    }
    if (s0 < 0) continue;
    const z = zoneAt(at(s0));
    let s1 = s0;
    while (s1 < throw_ + 40 && sameWater(zoneAt(at(s1 + 4)), z)) s1 += 4;
    const narrow = s1 < throw_ + 40;
    return at(narrow ? Math.min(throw_, (s0 + s1) / 2) : Math.max(throw_, s0 + 20));
  }
  return null;
}

// ---------- 곤충이 노는 곳 ----------
const LAND_BOTTOM = BEACH_Y - 30;
/** 뭍 위인가 (물·바다 밖, 마을 안쪽) */
const onLand = (p: Vec) => p.y < LAND_BOTTOM && onLawn(p, 30) && !zoneAt(p) && pondOf(p, 1.05) < 0;
/** 숲 (지금 숲 · 북쪽 깊은 숲) */
const inForest = (p: Vec) => inEllipse(p, FOREST) || inEllipse(p, NORTH_FOREST);
/** 밤 불빛: 모닥불, 등불 */
const LIGHTS: Vec[] = [CAMPFIRE, ...LANTERNS];

/** c 둘레 r0~r1 고리 안 한 점 (네모에서 뽑아 고리 밖은 버림: sin·cos 안 씀) */
function aroundOf(c: Vec, r0: number, r1: number, rnd: () => number): Vec | null {
  const dx = (rnd() * 2 - 1) * r1;
  const dy = (rnd() * 2 - 1) * r1;
  const d2 = dx * dx + dy * dy;
  return d2 < r0 * r0 || d2 > r1 * r1 ? null : { x: c.x + dx, y: c.y + dy };
}

/** 곤충이 날 곳 하나 (near 가 있으면 그 둘레 40~160 안에서). 숲 곤충은 숲 밖으로 안 나간다. rnd: randomIn 과 같음 */
export function bugSpot(home: Habitat, near: Vec | undefined, rnd: () => number): Vec {
  for (let i = 0; i < 60; i++) {
    let p: Vec | null;
    if (near) p = aroundOf(near, 40, 160, rnd);
    else if (home === "field") {
      // 거의 꽃밭, 가끔 마을 어디나
      p = rnd() < 0.75
        ? { x: MEADOW.x + rnd() * MEADOW.w, y: MEADOW.y + rnd() * MEADOW.h }
        : { x: MAP.x0 + rnd() * (MAP.x1 - MAP.x0), y: MAP.y0 + rnd() * (LAND_BOTTOM - MAP.y0) };
    } else if (home === "forest") {
      const f = rnd() < 0.4 ? FOREST : NORTH_FOREST;
      p = { x: f.x + (rnd() * 2 - 1) * f.rx, y: f.y + (rnd() * 2 - 1) * f.ry };
      if (!inEllipse(p, f)) p = null;
    } else if (home === "water") {
      // 연못 둘레나 강둑
      if (rnd() < 0.5) {
        const e = PONDS[pickPond(rnd)];
        p = { x: e.x + (rnd() * 2 - 1) * e.rx * 1.35, y: e.y + (rnd() * 2 - 1) * e.ry * 1.35 };
        if (inEllipse(p, e, 1.1)) p = null;
      } else p = riverAt(rnd() * RIVER_LEN, (rnd() < 0.5 ? -1 : 1) * (RIVER_HW + 10 + rnd() * 40));
    } else p = aroundOf(LIGHTS[Math.floor(rnd() * LIGHTS.length)], 30, 100, rnd);
    // 꽃밭에서 난 나비는 꽃밭 안에서만 옮겨 다닌다
    const stay = home === "field" && near && inRect(near, MEADOW, 0);
    if (p && onLand(p) && (home !== "water" || nearWater(p)) && (home !== "forest" || inForest(p)) && (!stay || inRect(p, MEADOW, 0))) return p;
  }
  return near ? { ...near } : { x: PLAZA.x, y: PLAZA.y - PLAZA.r - 40 };
}

const AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.5], [0, -0.5], [0.7, -0.5]] as const;

/** 해변을 나누는 쪽 수: 0 동 · 1 남 · 2 서 · 3 북 */
export const FIND_SIDES = 4;
/** 해안 줄 위 한 곳 (꼭짓점 사이 아무 데). 줄은 섬 가운데 둘레 각도 순(0 동 · 1/4 남 …)이라, side 를 주면 그쪽 1/4 안에서만 */
function shoreAt(side: number, rnd: () => number) {
  const n = COAST.length;
  const q = n / FIND_SIDES;
  const at = side < 0 ? rnd() * n : (side - 0.5) * q + rnd() * q;
  const i = ((Math.floor(at) % n) + n) % n;
  return { i, j: (i + 1) % n, u: at - Math.floor(at) };
}
const lerpRing = (ring: Vec[], i: number, j: number, u: number): Vec => ({
  x: ring[i].x + (ring[j].x - ring[i].x) * u,
  y: ring[i].y + (ring[j].y - ring[i].y) * u,
});

/**
 * 줍는 것 놓을 자리: 과수원 나무 밑 (그늘 둘레) · 모래사장 (선착장·가게 앞 빼고: 가게 버튼에 가려 못 줍는다). 못 찾으면 null.
 * side: 해변의 어느 쪽 (FIND_SIDES 중 하나, -1 이면 아무 쪽)
 */
export function findSpot(home: "orchard" | "beach" | "shore", rnd: () => number, side = -1): Vec | null {
  for (let i = 0; i < 20; i++) {
    let p: Vec;
    if (home === "orchard") {
      const fruit = TREES.filter((t) => t.kind === 2);
      const tr = fruit[Math.floor(rnd() * fruit.length)];
      if (!tr) return null;
      const r = 30 + rnd() * 18;
      // 여덟 방향 중 하나 (sin·cos 는 기기마다 끝자리가 다를 수 있어 표로)
      const [dx, dy] = AROUND[Math.floor(rnd() * 8)];
      p = { x: Math.round(tr.x + dx * r), y: Math.round(tr.y + 22 + dy * r) };
    } else {
      const { i: a, j: b, u } = shoreAt(side, rnd);
      if (home === "shore") {
        // 젖은 물가 줄 + 조금 흔들기
        const v = lerpRing(WET_EDGE, a, b, u);
        p = { x: Math.round(v.x + (rnd() * 2 - 1) * 16), y: Math.round(v.y + (rnd() * 2 - 1) * 16) };
      } else {
        // 물가와 풀밭 사이 모래 아무 깊이
        const sea = lerpRing(COAST, a, b, u);
        const lawn = lerpRing(LAWN, a, b, u);
        const f = 0.2 + rnd() * 0.6;
        p = { x: Math.round(sea.x + (lawn.x - sea.x) * f), y: Math.round(sea.y + (lawn.y - sea.y) * f) };
      }
      if (onLawn(p) || DECKS.some((r) => inRect(p, r, 50))) continue;
    }
    if (BLOCKS.some((b) => dist(p, b.front) < NEAR_R + PICK_R)) continue;
    if (walkable(p)) return p;
  }
  return null;
}

/** 물가 (90 안에 연못·강) */
const nearWater = (p: Vec) => pondOf(p, 1.6) >= 0 || (onIsland(p) && riverNear(p).d < RIVER_HW + 90);

/** 가판대 앞면 전체에서 가까이 말을 걸 수 있다. */
export function nearShop(p: Vec): boolean {
  const frontY = SHOP.y + SHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= SHOP.x - SHOP_SIDE_MARGIN && p.x <= SHOP.x + SHOP.w + SHOP_SIDE_MARGIN;
}

/** 배 가게 가판대 앞인가 */
export function nearBoatShop(p: Vec): boolean {
  const frontY = BOATSHOP.y + BOATSHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= BOATSHOP.x - SHOP_SIDE_MARGIN && p.x <= BOATSHOP.x + BOATSHOP.w + SHOP_SIDE_MARGIN;
}

/** 유물가게 가판대 앞인가 */
export function nearDigShop(p: Vec): boolean {
  const frontY = DIGSHOP.y + DIGSHOP.h;
  return p.y >= frontY && p.y <= frontY + SHOP_FRONT_REACH
    && p.x >= DIGSHOP.x - SHOP_SIDE_MARGIN && p.x <= DIGSHOP.x + DIGSHOP.w + SHOP_SIDE_MARGIN;
}

/** 게임장 문 앞 · 펫샵 문 앞 · 옷가게 문 앞인가 */
export const nearHall = (p: Vec) => Math.hypot(p.x - HALL.front.x, p.y - HALL.front.y) < NEAR_R;
export const nearPetShop = (p: Vec) => Math.hypot(p.x - PETSHOP.front.x, p.y - PETSHOP.front.y) < NEAR_R;
export const nearSupply = (p: Vec) => Math.hypot(p.x - SUPPLY.front.x, p.y - SUPPLY.front.y) < 55 && p.y >= SUPPLY.y + SUPPLY.h;
export const nearCostume = (p: Vec) => Math.hypot(p.x - COSTUME.front.x, p.y - COSTUME.front.y) < NEAR_R;

/** 곁에 비어 있는 앉을 자리 (설 곳이 가까운 것). taken: 누가 앉은 자리들. 없으면 -1 */
export function seatNear(p: Vec, taken: number[]): number {
  let best = -1;
  let bd = 40;
  SEATS.forEach((s, i) => {
    const d = Math.hypot(p.x - s.stand.x, p.y - s.stand.y);
    if (d < bd && !taken.includes(i)) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** 곳마다 물 넓이 (100×100 칸 수, 40px 간격으로 센다). 떼 크기 규칙을 표·검사에서 셈할 때만 (게임은 안 쓴다) */
let areaMemo: Record<Zone, number> | null = null;
export function zoneAreas(): Record<Zone, number> {
  if (areaMemo) return areaMemo;
  const a: Record<Zone, number> = { river: 0, pond: 0, sea: 0, deep: 0, open: 0 };
  for (let x = MAP.x0; x <= MAP.x1; x += 40) for (let y = MAP.y0; y <= H; y += 40) {
    const z = zoneAt({ x, y });
    if (z) a[z] += 1600 / 10000;
  }
  return (areaMemo = a);
}
