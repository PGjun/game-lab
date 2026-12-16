import { MAP } from "./island";
import { shipHelm } from "./shipgeom";
import { SHIP_COLORS, SHIP_FIRST, speedMul, type Look } from "./ships";
import { H, type Vec } from "./types";
import { BOATSHOP, nearWalkable, SAILBOAT, SEA_Y, zoneAt } from "./world";

/**
 * 배 규칙 (서버 village.ts 와 기기가 같이 쓴다).
 * 배 가게(뱃사공)에서 빌리면(한 번 값) 그 앞바다 빈 자리에 배가 나온다. 사 둔 배는 배 가게에서 적용해 두면 어느 물가에서든 띄울 수 있고, 안 탄 배는 회수한다 (띄운 사람이 다가가 탄다). 한 사람이 한 척만 띄운다. 탄 사람 누구나 키를 잡는다 (한 번에 한 명). 키를 놓으면 배가 선다.
 * 배가 서 있으면 낚시하고, 곁에서 타고, 곁에 땅이 있으면 내린다 (서 있는지는 기기 화면이 정한다). 다 내리면 배는 없어진다.
 * 서버는 배를 저장소에 쓰지 않는다: 방이 탄 사람 연결에 붙여 두었다가 잠들었다 깨면 되살린다.
 */

/** 빌리는 배 (통통배) 한 번 값 */
export const RENT_PRICE = 500;
/**
 * 배 종류: 탈 수 있는 사람 · 빠르기 · 사는 값 · 물에 닿는 반 너비·반 높이 · 그림 (style: 통통배 모양 · 쾌속선 모양 · 요트 모양, art: 배율, 색) · 이름은 shop.ts.
 * 갑판(deck): 탄 사람이 걸어 다닐 수 있는 곳 (배 가운데 기준, 뱃머리 쪽이 +x, 캐릭터 가운데 자리), helm: 키 자리, spots: 처음 서는 자리.
 * 0 = 통통배 (빌리는 배와 같다) · 1 = 쾌속선 · 2 = 고래호 (4명 요트) · 3 = 중형 선박 · 4 = 대형 선박 (꾸미기·속도 업그레이드는 ships.ts, 그림은 요트 모양으로 자리표시).
 * 도감처럼 번호로 저장하니 새 배는 맨 뒤에 붙인다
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
  // 중형·대형: 그림은 시안 그대로 (art 1 = 그림 1칸이 1px), 키 자리는 선실마다 달라 helmOf 가 정한다 (helm 은 기본 선실 자리)
  {
    seats: 4, speed: 180, price: 200000, hw: 125, hh: 45, style: "yacht", art: 1,
    colors: { wall: "#fffaf2", stripe: "#7fb7b0", bottom: "#2f6f78", cabin: "#7fb7b0" },
    deck: { x0: -100, x1: 100, y0: -68, y1: -48 },
    helm: shipHelm(8, 0),
    spots: [{ x: -70, y: -58 }, { x: -25, y: -52 }, { x: 25, y: -64 }, { x: 70, y: -58 }],
  },
  {
    seats: 6, speed: 170, price: 400000, hw: 172, hh: 70, style: "yacht", art: 1,
    colors: { wall: "#fffaf2", stripe: "#3f5f8f", bottom: "#243f66", cabin: "#8fb3d9" },
    deck: { x0: -150, x1: 150, y0: -92, y1: -68 },
    helm: shipHelm(4, 1),
    spots: [{ x: -110, y: -80 }, { x: -66, y: -74 }, { x: -22, y: -86 }, { x: 22, y: -74 }, { x: 66, y: -86 }, { x: 110, y: -80 }],
  },
];

/**
 * 마을에 있는 배 하나. f: 보는 쪽 (1 오른쪽 · -1 왼쪽), helm: 키 잡은 자리 (-1 없음), riders: 탄 자리들 (자리 순서)
 * ship: 꾸밀 수 있는 배의 모양과 속도 단계 (띄울 때 주인 저장에서 가져온다: 다른 사람에게도 모양이 보인다)
 */
export type Boat = { id: number; kind: number; owner: number; x: number; y: number; f: 1 | -1; helm: number; riders: number[]; ship?: { look: Look; lv: number } };

/** 뱃사공 (배 가게 판대 뒤) */
export const BOATMAN: Vec = { x: BOATSHOP.x + BOATSHOP.w / 2, y: BOATSHOP.y + 10 };
/** 배가 나오는 자리 (배 가게 앞 물가에 나란히: 모래사장에서 다가가 탈 수 있게. 큰 배는 두 칸을 쓴다) */
export const BERTHS: Vec[] = [0, -130, 130, -260, 260].map((dx) => ({ x: BOATMAN.x + dx, y: SEA_Y + 46 }));
/** 배에 탈 수 있는 거리 (배 가운데에서) · 내릴 땅을 찾는 거리 (내 자리에서) · 키를 잡을 수 있는 거리 */
export const BOARD_R = 100;
export const LAND_R = 80;
export const HELM_R = 20;

export const kindOf = (b: Pick<Boat, "kind">): BoatKind => BOAT_KINDS[b.kind] ?? BOAT_KINDS[0];
/** 이 배의 그림 색 (꾸밀 수 있는 배는 고른 선체색·선실색) */
export const colorsOf = (b: Pick<Boat, "kind" | "ship">): BoatKind["colors"] => {
  const c = kindOf(b).colors;
  const look = b.ship?.look;
  if (!look) return c;
  return { ...c, wall: SHIP_COLORS[look.color].side, bottom: SHIP_COLORS[look.color].bottom, cabin: SHIP_COLORS[look.roof].side };
};
/** 이 배의 빠르기 (꾸밀 수 있는 배는 업그레이드 단계만큼) */
export const speedOf = (b: Pick<Boat, "kind" | "ship">): number => kindOf(b).speed * speedMul(b.ship?.lv ?? 0);
/** 꾸밀 수 있는 배 번호 (ShipSave 자리), 아니면 -1 */
export const shipIndex = (kind: number): number => (kind >= SHIP_FIRST && kind < BOAT_KINDS.length ? kind - SHIP_FIRST : -1);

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
/** 이 배의 키 자리 (꾸밀 수 있는 배는 고른 선실에 따라 다르다) */
export const helmOf = (b: Pick<Boat, "kind" | "ship">): Vec => {
  const i = shipIndex(b.kind);
  return i >= 0 && b.ship ? shipHelm(b.ship.look.cabin, i) : kindOf(b).helm;
};
/** 키 곁인가 */
export const nearHelm = (b: Boat, on: Vec, slack = 0): boolean => {
  const h = helmOf(b);
  return Math.hypot(on.x - h.x, on.y - h.y) <= HELM_R + slack;
};
/** i 번째로 탄 사람이 처음 서는 자리 */
export const spotOf = (b: Boat, i: number): Vec => ({ ...(kindOf(b).spots[i] ?? kindOf(b).spots[0]) });

/** 이 종류 배가 나올 빈 자리 (없으면 null) */
export function freeBerth(kind: number, boats: Iterable<Boat>): Vec | null {
  const list = [...boats];
  return BERTHS.find((p) => boatFits(kind, p) && list.every((b) => !boatsTouch({ kind }, p, b))) ?? null;
}

/**
 * 물가에서 배 띄우기: p 곁에서 가장 가까운 빈 바다 자리 (없으면 null).
 * 띄우고 바로 탈 수 있는 거리(canBoard) 안에서만 찾는다
 */
export function launchSpot(kind: number, p: Vec, boats: Iterable<Boat>): Vec | null {
  const k = BOAT_KINDS[kind];
  if (!k) return null;
  const list = [...boats];
  const reach = BOARD_R + k.hw - 70;
  for (let r = 24; r <= reach; r += 12) {
    for (let a = 0; a < 24; a++) {
      const at = { x: Math.round(p.x + Math.cos((a * Math.PI) / 12) * r), y: Math.round(p.y + Math.sin((a * Math.PI) / 12) * r) };
      const z = zoneAt(at);
      if ((z === "sea" || z === "deep" || z === "open") && boatFits(kind, at) && list.every((b) => !boatsTouch({ kind }, at, b))) return at;
    }
  }
  return null;
}

/** 안 탄 내 배를 회수할 수 있는 거리 (배 가운데에서) */
export const recallReach = (b: Pick<Boat, "kind">): number => BOARD_R + kindOf(b).hw;

/** 배에서 내릴 땅: 갑판에 선 자리 p 곁에 걸을 수 있는 곳 (없으면 null) */
export const landingSpot = (p: Vec, slack = 0): Vec | null => nearWalkable({ x: Math.round(p.x), y: Math.round(p.y) }, LAND_R + slack);

/** 탈 수 있나: 자리 남음 · 곁 (배가 서 있는지는 기기가 본다) */
export const canBoard = (b: Boat, p: Vec): boolean =>
  b.riders.length < kindOf(b).seats && Math.hypot(p.x - b.x, p.y - b.y) < BOARD_R + kindOf(b).hw - 60;

/** 배가 없어졌는데 물 위에서 다시 들어왔을 때 설 곳 (배 가게 앞) */
export const BOAT_LANDING: Vec = { ...BOATSHOP.front };
