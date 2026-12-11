import { MAP } from "./island";
import { H, type Vec } from "./types";
import { BOATSHOP, nearWalkable, SAILBOAT, SEA_Y, zoneAt } from "./world";

/**
 * 배 규칙 (서버 village.ts 와 기기가 같이 쓴다).
 * 배 가게(뱃사공)에서 빌리거나(한 번 값) 사 둔 배를 띄우면 그 앞바다 빈 자리에 배가 나온다 (띄운 사람이 다가가 탄다). 한 사람이 한 척만 띄운다. 탄 사람 누구나 키를 잡는다 (한 번에 한 명). 키를 놓으면 배가 선다.
 * 배가 서 있으면 낚시하고, 곁에서 타고, 곁에 땅이 있으면 내린다 (서 있는지는 기기 화면이 정한다). 다 내리면 배는 없어진다.
 * 서버는 배를 저장소에 쓰지 않는다: 방이 탄 사람 연결에 붙여 두었다가 잠들었다 깨면 되살린다.
 */

/** 빌리는 배 (통통배) 한 번 값 */
export const RENT_PRICE = 500;
/**
 * 배 종류: 탈 수 있는 사람 · 빠르기 · 사는 값 · 물에 닿는 반 너비·반 높이 · 그림 (style: 통통배 모양 · 쾌속선 모양 · 요트 모양, art: 배율, 색) · 이름은 shop.ts.
 * 갑판(deck): 탄 사람이 걸어 다닐 수 있는 곳 (배 가운데 기준, 뱃머리 쪽이 +x, 캐릭터 가운데 자리), helm: 키 자리, spots: 처음 서는 자리.
 * 0 = 통통배 (빌리는 배와 같다) · 1 = 쾌속선 · 2 = 고래호 (4명 요트). 도감처럼 번호로 저장하니 새 배는 맨 뒤에 붙인다
 */
export type BoatKind = {
  seats: number; speed: number; price: number; hw: number; hh: number;
  style: "tug" | "speed" | "yacht"; art: number; colors: { wall: string; stripe: string; bottom: string; cabin: string };
  deck: { x0: number; x1: number; y0: number; y1: number }; helm: Vec; spots: Vec[];
};
export const BOAT_KINDS: BoatKind[] = [
  {
    seats: 2, speed: 150, price: 10000, hw: 60, hh: 26, style: "tug", art: 1.3,
    colors: { wall: "#fffaf2", stripe: "#ff8a7a", bottom: "#3f7fa6", cabin: "#ff9a8a" },
    deck: { x0: -28, x1: 42, y0: -30, y1: -10 },
    helm: { x: -18, y: -24 },
    spots: [{ x: -10, y: -20 }, { x: 26, y: -20 }],
  },
  {
    seats: 2, speed: 260, price: 30000, hw: 64, hh: 22, style: "speed", art: 1.3,
    colors: { wall: "#ff6b6b", stripe: "#fffaf2", bottom: "#2f4f7a", cabin: "#bfe6ff" },
    deck: { x0: -40, x1: 20, y0: -30, y1: -14 },
    helm: { x: -8, y: -22 },
    spots: [{ x: -14, y: -22 }, { x: -30, y: -22 }],
  },
  {
    seats: 4, speed: 120, price: 100000, hw: 84, hh: 36, style: "yacht", art: 1.8,
    colors: { wall: "#fffaf2", stripe: "#f2c14e", bottom: "#2f5d8a", cabin: "#5aa9d6" },
    deck: { x0: -42, x1: 60, y0: -44, y1: -14 },
    helm: { x: -32, y: -32 },
    spots: [{ x: -22, y: -28 }, { x: 10, y: -36 }, { x: 10, y: -18 }, { x: 42, y: -26 }],
  },
];

/** 마을에 있는 배 하나. f: 보는 쪽 (1 오른쪽 · -1 왼쪽), helm: 키 잡은 자리 (-1 없음), riders: 탄 자리들 (자리 순서) */
export type Boat = { id: number; kind: number; owner: number; x: number; y: number; f: 1 | -1; helm: number; riders: number[] };

/** 뱃사공 (배 가게 판대 뒤) */
export const BOATMAN: Vec = { x: BOATSHOP.x + BOATSHOP.w / 2, y: BOATSHOP.y + 10 };
/** 배가 나오는 자리 (배 가게 앞 물가에 나란히: 모래사장에서 다가가 탈 수 있게. 큰 배는 두 칸을 쓴다) */
export const BERTHS: Vec[] = [0, -130, 130, -260, 260].map((dx) => ({ x: BOATMAN.x + dx, y: SEA_Y + 46 }));
/** 배에 탈 수 있는 거리 (배 가운데에서) · 내릴 땅을 찾는 거리 (내 자리에서) · 키를 잡을 수 있는 거리 */
export const BOARD_R = 100;
export const LAND_R = 80;
export const HELM_R = 20;

export const kindOf = (b: Pick<Boat, "kind">): BoatKind => BOAT_KINDS[b.kind] ?? BOAT_KINDS[0];

/** 이 자리에 배가 들어가나 (배 밑이 모두 바다, 마을 안, 돛단배 장식과 안 겹침) */
export function boatFits(kind: number, p: Vec): boolean {
  const k = BOAT_KINDS[kind] ?? BOAT_KINDS[0];
  if (p.x < MAP.x0 + k.hw || p.x > MAP.x1 - k.hw || p.y > H - k.hh) return false;
  if (Math.abs(p.x - SAILBOAT.x) < SAILBOAT.len / 2 + k.hw && Math.abs(p.y - SAILBOAT.y) < 24 + k.hh) return false;
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
    const z = zoneAt({ x: p.x + dx * k.hw, y: p.y + dy * k.hh });
    if (z !== "sea" && z !== "deep" && z !== "open") return false;
  }
  return true;
}

/** 두 배가 겹치나 */
export function boatsTouch(a: Pick<Boat, "kind">, p: Vec, b: Boat): boolean {
  const ka = kindOf(a);
  const kb = kindOf(b);
  return Math.abs(p.x - b.x) < ka.hw + kb.hw && Math.abs(p.y - b.y) < ka.hh + kb.hh;
}

/** 두 배가 겹친 깊이 (덜 겹친 쪽 축으로, 안 겹치면 0) */
export function boatOverlap(a: Pick<Boat, "kind">, p: Vec, b: Boat): number {
  const ka = kindOf(a);
  const kb = kindOf(b);
  return Math.max(0, Math.min(ka.hw + kb.hw - Math.abs(p.x - b.x), ka.hh + kb.hh - Math.abs(p.y - b.y)));
}

/** 갑판 자리 (배 기준) → 마을 자리. 배가 왼쪽을 보면 앞뒤가 뒤집힌다 */
export const deckWorld = (b: Boat, on: Vec): Vec => ({ x: b.x + on.x * b.f, y: b.y + on.y });
/** 마을 자리 → 갑판 자리 (갑판 밖이면 가장 가까운 갑판 끝) */
export function deckLocal(b: Boat, p: Vec): Vec {
  return clampDeck(b, { x: (p.x - b.x) * b.f, y: p.y - b.y });
}
export function clampDeck(b: Boat, on: Vec): Vec {
  const d = kindOf(b).deck;
  return { x: Math.min(d.x1, Math.max(d.x0, on.x)), y: Math.min(d.y1, Math.max(d.y0, on.y)) };
}
/** 갑판 안인가 (조금 봐준다) */
export function onDeck(b: Boat, on: Vec, slack = 0): boolean {
  const d = kindOf(b).deck;
  return on.x >= d.x0 - slack && on.x <= d.x1 + slack && on.y >= d.y0 - slack && on.y <= d.y1 + slack;
}
/** 키 곁인가 */
export const nearHelm = (b: Boat, on: Vec, slack = 0): boolean => {
  const h = kindOf(b).helm;
  return Math.hypot(on.x - h.x, on.y - h.y) <= HELM_R + slack;
};
/** i 번째로 탄 사람이 처음 서는 자리 */
export const spotOf = (b: Boat, i: number): Vec => ({ ...(kindOf(b).spots[i] ?? kindOf(b).spots[0]) });

/** 이 종류 배가 나올 빈 자리 (없으면 null) */
export function freeBerth(kind: number, boats: Iterable<Boat>): Vec | null {
  const list = [...boats];
  return BERTHS.find((p) => boatFits(kind, p) && list.every((b) => !boatsTouch({ kind }, p, b))) ?? null;
}

/** 배에서 내릴 땅: 갑판에 선 자리 p 곁에 걸을 수 있는 곳 (없으면 null) */
export const landingSpot = (p: Vec, slack = 0): Vec | null => nearWalkable({ x: Math.round(p.x), y: Math.round(p.y) }, LAND_R + slack);

/** 탈 수 있나: 자리 남음 · 곁 (배가 서 있는지는 기기가 본다) */
export const canBoard = (b: Boat, p: Vec): boolean =>
  b.riders.length < kindOf(b).seats && Math.hypot(p.x - b.x, p.y - b.y) < BOARD_R + kindOf(b).hw - 60;

/** 배가 없어졌는데 물 위에서 다시 들어왔을 때 설 곳 (배 가게 앞) */
export const BOAT_LANDING: Vec = { ...BOATSHOP.front };
