import { W, type Vec } from "./types";

/**
 * 섬 모양 (지금 마을 땅을 위·왼쪽·오른쪽으로 넓히고, 북동쪽은 더 넓힌 불규칙한 섬).
 * 지금 마을 좌표는 그대로 두고, 넓힌 땅은 음수·W 너머로 간다.
 * 해안선은 각도로 만든 뒤 정수로 반올림한 다각형: 기기·서버가 같은 땅을 얻는다 (안에 있나는 곱셈·나눗셈만).
 */
export const BEACH_Y = 1930;
export const SEA_Y = 2120;
export const DEEP_Y = 2380;
/** 먼바다: 선착장 끝에서 닿지 않는 곳 (배를 타야 한다) */
export const OPEN_Y = 2700;

/** 넓히는 폭 (위·왼쪽·오른쪽, 북동쪽은 더) */
export const EXT = 650;

type Poly = Vec[];

// ---------- 다각형 ----------
export function inPoly(p: Vec, poly: Poly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
/** 다각형 테두리까지 거리 */
export function polyDist(p: Vec, poly: Poly): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j];
    const b = poly[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const ex = p.x - (a.x + dx * k);
    const ey = p.y - (a.y + dy * k);
    best = Math.min(best, ex * ex + ey * ey);
  }
  return Math.sqrt(best);
}
const bbox = (poly: Poly) => ({
  x0: Math.min(...poly.map((p) => p.x)), x1: Math.max(...poly.map((p) => p.x)),
  y0: Math.min(...poly.map((p) => p.y)), y1: Math.max(...poly.map((p) => p.y)),
});
const inBox = (p: Vec, b: ReturnType<typeof bbox>, m = 0) => p.x > b.x0 - m && p.x < b.x1 + m && p.y > b.y0 - m && p.y < b.y1 + m;

// ---------- 해안선 ----------
const C = { x: W / 2, y: (SEA_Y - EXT) / 2 };
const RX = W / 2 + EXT;
const RY_N = C.y + EXT; // 북쪽 끝이 -EXT
const RY_S = SEA_Y - C.y + 120; // 남쪽은 SEA_Y 아래까지 둥글게 그린 뒤 물가 줄로 잘라 해변
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** 오른쪽 위 (북동) 방향 */
const NE_A = Math.atan2(-EXT - C.y, W + EXT - C.x);
/** 서북 곶 (끝이 갯바위) 방향 */
const HEAD_A = Math.PI + 0.45;
/** 해안 혹·만 (방향, 밖으로(+)·안으로(-), 폭): 네모가 아닌 불규칙한 섬 */
const BUMPS: [number, number, number][] = [
  [NE_A, 900, 0.36], // 북동으로 크게 넓힌 땅
  [NE_A - 0.42, 380, 0.13], // 그 북쪽 곶
  [NE_A + 0.34, -150, 0.17], // 그 동쪽 만
  [NE_A - 0.78, -120, 0.2], // 북쪽 만
  [HEAD_A, 220, 0.16], // 서북 곶 (갯바위)
  [HEAD_A, 110, 0.05], // 곶 끝은 뾰족하게
  [Math.PI - 0.05, -120, 0.22], // 서쪽 만
  [0.35, 130, 0.14], // 동쪽 혹
];
/** 동쪽 야자 해변 (각도 범위): 모래가 넓다 */
const PALM_A0 = -0.32;
const PALM_A1 = 0.12;

/** 마을 앞(0)에서 바깥(1)으로 */
const wildness = (x: number) => Math.max(0, Math.min(1, (Math.abs(x - 1050) - 700) / 500));
/** 남쪽 해변 물가 출렁임 (마을 앞은 안쪽으로만 살짝: 선착장·배 자리 지키기) */
function southWave(x: number): number {
  const m = wildness(x);
  return m * (26 * Math.sin(x * 0.0045 + 1.1) + 12 * Math.sin(x * 0.013)) + (1 - m) * (-12 + 11 * Math.sin(x * 0.009 + 0.4));
}
/** 남쪽 풀밭 끝 출렁임 (마을 밖은 크게: 모래가 넓은 곳·좁은 곳) */
function lawnWave(x: number): number {
  const m = wildness(x);
  return m * (-35 + 60 * Math.sin(x * 0.0032 + 0.6) + 24 * Math.sin(x * 0.0091 + 2.2)) + (1 - m) * (16 * Math.sin(x * 0.006 + 2) + 8 * Math.sin(x * 0.017 + 0.5));
}
/** 모래 폭 (각도별): 넓은 모래사장이 많고, 북동·서쪽·야자 해변은 더 넓고, 갯바위 곶은 바위라 거의 없다 */
function sandW(a: number): number {
  const w = Math.max(80, Math.min(260, 175 + 70 * Math.sin(a * 3 + 0.9) + 40 * Math.sin(a * 7 + 2.3) + 18 * Math.sin(a * 13 + 0.4)));
  const palm = Math.max(0, Math.min(1, Math.min(a - PALM_A0, PALM_A1 - a) / 0.08 + 0.5));
  const rock = Math.exp(-((angDiff(a, HEAD_A) / 0.07) ** 2));
  // 북동 넓힌 땅 · 서쪽은 해변도 넓게 (조금씩 들쭉날쭉)
  const ne = Math.max(Math.exp(-((angDiff(a, NE_A) / 0.55) ** 2)), Math.exp(-((angDiff(a, Math.PI) / 0.6) ** 2)));
  const wide = w + (Math.max(w, 225 + 30 * Math.sin(a * 9 + 1.2)) - w) * ne;
  return (wide + (Math.max(wide, 250) - wide) * palm) * (1 - rock) + 26 * rock;
}

type Inset = number | ((a: number) => number);
/** 섬 가운데에서 물가까지 (각도별): 둥근 네모 + 출렁임 + 혹·만 */
function radius(a: number): number {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const ry = s < 0 ? RY_N : RY_S;
  const r = 1 / Math.pow(Math.pow(Math.abs(c) / RX, 4) + Math.pow(Math.abs(s) / ry, 4), 0.25);
  const calm = s > 0.25 ? Math.max(0, 1 - (s - 0.25) / 0.3) : 1;
  const wob = calm * (70 * Math.sin(a * 3 + 1.3) + 50 * Math.sin(a * 5 + 0.7) + 30 * Math.sin(a * 11 + 2.1) + 16 * Math.sin(a * 19));
  const bump = calm * BUMPS.reduce((n, [b, h, w]) => n + h * Math.exp(-((angDiff(a, b) / w) ** 2)), 0);
  return r + wob + bump;
}
/** 부드럽게 섞을 이웃 각도와 무게 */
const SMOOTH: [number, number][] = [[-0.09, 1], [-0.06, 2], [-0.03, 3], [0, 4], [0.03, 3], [0.06, 2], [0.09, 1]].map(([d, w]) => [d, w / 16]);
function coastPt(a: number, inset: Inset, floor: number, wave: (x: number) => number = southWave): Vec {
  const c = Math.cos(a);
  const s = Math.sin(a);
  // 둘레 반지름을 이웃 각도와 섞어 부드럽게 (모서리가 뾰족한 V 로 꺾이지 않게)
  const r = SMOOTH.reduce((n, [d, wt]) => n + wt * radius(a + d), 0);
  const k = r - (typeof inset === "number" ? inset : inset(a));
  const x = C.x + c * k;
  return { x: Math.round(x), y: Math.round(Math.min(C.y + s * k, floor + wave(x))) };
}
const N = 360;
const ring = (inset: Inset, floor: number, wave?: (x: number) => number): Poly =>
  Array.from({ length: N }, (_, i) => coastPt((i / N) * Math.PI * 2, inset, floor, wave));
/** 물가 (여기 밖은 바다) */
export const COAST = ring(0, SEA_Y);
/** 모래 안쪽 풀밭 경계 */
export const LAWN = ring(sandW, BEACH_Y, lawnWave);
/** 깊은 바다 · 먼바다 경계 (물가에서 DEEP_Y-SEA_Y, OPEN_Y-SEA_Y 만큼 밖: 남쪽 띠와 같은 폭으로 섬을 두른다) */
export const DEEP_RING = ring(SEA_Y - DEEP_Y, DEEP_Y);
export const OPEN_RING = ring(SEA_Y - OPEN_Y, OPEN_Y);
/** 바다 깊이 (섬 밖에서). 테두리 네모 밖이면 다각형을 안 돌아 본다 (물고기 길을 만들 때 많이 불린다) */
const DEEP_BOX = bbox(DEEP_RING);
const OPEN_BOX = bbox(OPEN_RING);
export const seaDepth = (p: Vec): "sea" | "deep" | "open" =>
  inBox(p, DEEP_BOX, 1) && inPoly(p, DEEP_RING) ? "sea" : inBox(p, OPEN_BOX, 1) && inPoly(p, OPEN_RING) ? "deep" : "open";
/** 모래사장 가운데 줄 · 젖은 물가 줄 (줍는 것 자리: 꼭짓점이 정수라 기기마다 같다) */
export const SAND_MID = ring((a) => Math.min(50, sandW(a) / 2), SEA_Y - 50);
export const WET_EDGE = ring(18, SEA_Y - 18);
/** 얕은 물 둘 (그림) */
export const SHALLOW = [ring(-90, SEA_Y + 90), ring(-40, SEA_Y + 40)];
/** 해안선 위 한 점 (섬 가운데에서 to 쪽, 물가에서 inset 만큼 안쪽) */
export const shoreToward = (to: Vec, inset = 0) => coastPt(Math.atan2(to.y - C.y, to.x - C.x), inset, SEA_Y - Math.min(0, inset));
const atAngle = (a: number, inset: number) => coastPt(a, inset, SEA_Y - Math.min(0, inset));
/** 강이 흘러나가는 북쪽 만 (물가 밖 바다 속) */
export const NORTH_BAY = atAngle(NE_A - 0.78, -120);
/** 지도 끝 (섬 둘레로 배를 타고 먼바다까지 나갈 만큼) */
const COAST_BOX = bbox(COAST);
export const MAP = { x0: COAST_BOX.x0 - 1100, x1: COAST_BOX.x1 + 1100, y0: COAST_BOX.y0 - 1100 };

// ---------- 갯바위 (서북 곶 끝) ----------
/** 곶 끝 (물가 바로 안) */
export const HEADLAND = atAngle(HEAD_A, 30);
/** 곶 끝 방향 (바다 쪽 단위 벡터) */
export const HEAD_DIR = { x: Math.cos(HEAD_A), y: Math.sin(HEAD_A) };
/** 넓적한 바위: 곶 끝을 덮고 물로 이어진다 (그림: 위를 걸을 수 있는 건 뭍 안쪽만) */
export const HEAD_SLABS: (Vec & { rx: number; ry: number })[] = (() => {
  const t = { x: -HEAD_DIR.y, y: HEAD_DIR.x }; // 곶을 가로지르는 방향
  const at = (out: number, side: number, rx: number, ry: number) => ({
    x: Math.round(HEADLAND.x + HEAD_DIR.x * out + t.x * side), y: Math.round(HEADLAND.y + HEAD_DIR.y * out + t.y * side), rx, ry,
  });
  return [
    at(-150, -40, 70, 44), at(-130, 70, 62, 40), at(-70, -110, 56, 36), at(-60, 10, 92, 56), at(-40, 120, 54, 34),
    at(10, -70, 70, 44), at(20, 50, 78, 48), at(70, -10, 64, 40), at(90, 100, 40, 26), at(110, -100, 44, 28), at(150, 30, 38, 24),
  ];
})();
/** 곶 양옆 큰 바위 (막힘): 가운데로 걸어 들어가 끝에서 낚시 */
export const BOULDERS: (Vec & { r: number })[] = (() => {
  const t = { x: -HEAD_DIR.y, y: HEAD_DIR.x };
  const at = (out: number, side: number, r: number) => ({ x: Math.round(HEADLAND.x + HEAD_DIR.x * out + t.x * side), y: Math.round(HEADLAND.y + HEAD_DIR.y * out + t.y * side), r });
  return [at(-300, -150, 30), at(-250, 150, 26), at(-200, -120, 22), at(-140, 200, 34), at(-380, -40, 20)];
})();

// ---------- 뭍·바다 ----------
/** 풀밭 안쪽 확실한 네모 (다각형 셈 건너뛰기) */
export const SAFE = { x0: -150, x1: W + 225, y0: -250, y1: 1800 };
const inSafe = (p: Vec, m = 0) => p.x > SAFE.x0 + m && p.x < SAFE.x1 - m && p.y > SAFE.y0 + m && p.y < SAFE.y1 - m;

/** 뭍인가 (물가 안). m: 물가에서 안쪽으로 더 */
export function onIsland(p: Vec, m = 0): boolean {
  if (inSafe(p)) return true;
  if (!inBox(p, COAST_BOX) || !inPoly(p, COAST)) return false;
  return m <= 0 || polyDist(p, COAST) >= m;
}
/** 풀밭인가 (모래 아님). m: 모래에서 더 안쪽 */
export function onLawn(p: Vec, m = 0): boolean {
  if (p.y > BEACH_Y + 100 - m) return false;
  if (inSafe(p, m)) return true;
  if (!inPoly(p, LAWN)) return false;
  return m <= 0 || polyDist(p, LAWN) >= m;
}

// ---------- 해변 볼거리 ----------
/** 북쪽 잔교 (모래사장에서 바다로): 끝은 넓은 마루, 들머리 양옆 등불 */
const NP = shoreToward({ x: 420, y: -1200 });
export const NORTH_PIER = { stem: { x: NP.x - 35, y: NP.y - 300, w: 70, h: 360 }, end: { x: NP.x - 90, y: NP.y - 390, w: 180, h: 96 } };
/** 동쪽 방파제: 해안에서 3시 방향으로 뻗고 끝에 등대 */
const LH = shoreToward({ x: 4200, y: 1450 }, 70);
const BW_LEN = 420;
export const BREAKWATER = {
  stem: { x: LH.x, y: LH.y - 32, w: BW_LEN, h: 64 },
  end: { x: LH.x + BW_LEN - 20, y: LH.y - 75, w: 150, h: 150 },
};
/** 등대 (방파제 끝, 막힘) */
export const LIGHTHOUSE = { x: BREAKWATER.end.x + 49, y: BREAKWATER.end.y + 34, w: 52, h: 40 };
/** 남서쪽 해변 난파선 (막힘) */
const WR = shoreToward({ x: -1300, y: 2700 }, 40);
export const WRECK = { x: WR.x, y: WR.y, block: { x: WR.x - 100, y: WR.y - 34, w: 200, h: 56 } };
/** 야자수 자리: 동쪽 야자 해변 (물가에서 들쭉날쭉, 풀밭 숲과는 떨어져서) · 남서쪽 */
export const PALMS: Vec[] = [
  ...([[-0.3, 60], [-0.27, 115], [-0.2, 90], [-0.12, 55], [-0.09, 120], [-0.05, 85], [0.03, 65], [0.06, 125], [0.1, 95]] as const).map(([a, ins]) => atAngle(a, ins)),
  ...[2200, 1700].map((y) => shoreToward({ x: -2400, y }, 62)),
];

/** 집터 (나무를 안 심는 빈 풀밭: 집·텃밭은 유저가 원하는 대로) */
export const LOTS = [
  { x: 640, y: -300, rx: 340, ry: 180 },
  { x: -330, y: 1000, rx: 200, ry: 300 },
  { x: 2530, y: 980, rx: 200, ry: 320 },
];
/** 깊은 숲 (숲 곤충): 지금 숲 북쪽, 가운데 빈터에 큰 나무 (길 없음) */
export const NORTH_FOREST = { x: 2150, y: 80, rx: 700, ry: 560 };
export const OLD_TREE = { x: 2120, y: 120 };

/** 새 길 (지금 길 끝에서 이어서) */
export const NEW_PATHS: Vec[][] = [
  // 동쪽 큰길 → 동 집터 · 방파제
  [{ x: 2200, y: 1160 }, { x: 2530, y: 1150 }, { x: LH.x + 10, y: LH.y }],
  // 서쪽 큰길 → 서 집터 (집터 가운데에서 끝)
  [{ x: 0, y: 1150 }, { x: -300, y: 1150 }],
];
/** 새 길가 등불 (북쪽 잔교 들머리 양옆 포함) */
export const NEW_LANTERNS: Vec[] = [
  { x: -150, y: 1195 }, { x: 2400, y: 1105 },
  { x: NP.x - 70, y: NP.y + 70 }, { x: NP.x + 70, y: NP.y + 70 }, { x: 2700, y: 1205 },
];
