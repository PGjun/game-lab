import { hitsPier, underArch } from "./decks";
import { landBox } from "./hullsize";
import { inVillage, MAP } from "./island";
import { BERTHS } from "./isle/sites";
import { cabinDoorX, doorReach, shipHelm, shipWheelX } from "./shipgeom";
import { SHIP_COLORS, SHIP_FIRST, speedMul, type Look } from "./ships";
import type { Vec } from "./types";
import { atSea, BOATSHOP, nearWalkable } from "./world";

/**
 * 배 규칙 (서버 villageboat.ts 와 기기가 같이 쓴다).
 * 배 가게(뱃사공)에서 빌리면(한 번 값) 그 앞바다 빈 자리에 배가 나온다. 사 둔 배는 배 가게에서 적용해 두면 어느 물가에서든 띄울 수 있다 (띄운 사람이 다가가 탄다). 한 사람이 한 척만 띄운다: 띄워 둔 배가 있으면 다른 물가에서 띄울 때 그 배가 옮겨 온다. 키는 주인만 잡는다. 키를 놓으면 배가 선다.
 * 주인 자리 하나는 늘 비워 둔다: 주인이 안 타 있으면 손님은 seats - 1 명까지만 탄다 (hasRoom).
 * 배가 서 있으면 낚시하고, 곁에서 타고, 곁에 땅이 있으면 내린다 (서 있는지는 기기 화면이 정한다). 주인이 내려도 배는 남고, 주인이 회수·옮기기하면 없어진다 (탄 손님은 곁에 땅이 있으면 땅, 없으면 구명보트로).
 * 주인이 나가면 배는 그 자리에 BOAT_WAIT 동안 멈춰 기다린다 (주인 없음: owner -1, was 에 주인 자리, away 에 나간 때). 그 안에 주인이 돌아오면 그대로, 지나면 없어지고 남은 손님은 구명보트로.
 * 배에 탄 사람(주인도)은 언제든 구명보트(LIFEBOAT)를 탈 수 있다 (주인의 배는 그 자리에 남는다): 혼자 몰고(늘 키를 잡은 채), 서 있으면 낚시하고, 땅에 내리거나 남의 배에 탈 수 있다.
 * 마을 안(항구 · 물길)에서는 배끼리 서로 지나간다. 바다에서는 부딪힌다 (boatClear). 아치 다리 밑은 지나가기만 한다: 키를 놓거나 띄우지 못한다 (underBridge).
 * 서버는 배를 저장소에 쓰지 않는다: 방이 탄 사람 연결에 붙여 두었다가 잠들었다 깨면 되살린다.
 */

/** 빌리는 배 (통통배) 한 번 값 */
export const RENT_PRICE = 500;
/**
 * 배 종류: 탈 수 있는 사람 (주인 포함) · 빠르기 · 사는 값 · 배 네모 (반 너비 hw·반 높이 hh, 가운데는 배 자리에서 cy 만큼 아래: 그림의 선체·갑판에 맞춘다. 배끼리 부딪히기·타는 거리에 쓰고, 땅에 걸리는 네모는 hullsize.ts) · 그림 (style: 통통배 모양 · 쾌속선 모양 · 요트 모양, art: 배율, 색) · 이름은 shop.ts.
 * 갑판(deck): 탄 사람이 걸어 다닐 수 있는 곳 (배 가운데 기준, 뱃머리 쪽이 +x, 캐릭터 가운데 자리), helm: 키 자리, spots: 처음 서는 자리.
 * 0 = 통통배 (빌리는 배와 같다) · 1 = 쾌속선 · 2 = 고래호 · 4 = 대형 선박 (둘 다 없앤 배: 아래 RETIRED_BOATS) · 3 = 중형 선박 (꾸미기·속도 업그레이드는 ships.ts, 그림은 요트 모양으로 자리표시).
 * 도감처럼 번호로 저장하니 새 배는 맨 뒤에 붙인다
 */
export type BoatKind = {
  seats: number; speed: number; price: number; hw: number; hh: number; cy?: number;
  style: "tug" | "speed" | "yacht" | "life"; art: number; colors: { wall: string; stripe: string; bottom: string; cabin: string };
  deck: { x0: number; x1: number; y0: number; y1: number }; helm: Vec; spots: Vec[];
};
/**
 * 없앤 배 (고래호·대형 선박): 저장이 번호를 쓰니 자리만 남기고 팔지 않는다. 가지고 있던 사람은 불러올 때 중형 선박이 된다 (economy.ts).
 * 대형 선박은 그림·크기·선실 코드(shipgeom.ts SHIP_SIZES 등)를 그대로 두었다: 다시 팔려면 여기서 빼면 된다
 */
export const RETIRED_BOATS: readonly number[] = [2, 4];
export const RETIRED_BOAT_TO = 3;
export const BOAT_KINDS: BoatKind[] = [
  {
    seats: 2, speed: 150, price: 7000, hw: 60, hh: 26, style: "tug", art: 1.3,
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
    // 큰 배는 선체가 배 자리 위쪽에 그려진다 (선체 -72 ~ +8)
    seats: 6, speed: 180, price: 100000, hw: 125, hh: 40, cy: -32, style: "yacht", art: 1,
    colors: { wall: "#fffaf2", stripe: "#7fb7b0", bottom: "#2f6f78", cabin: "#7fb7b0" },
    deck: { x0: -100, x1: 100, y0: -68, y1: -48 },
    helm: shipHelm(0, 0),
    spots: [{ x: -70, y: -58 }, { x: -25, y: -52 }, { x: 25, y: -64 }, { x: 70, y: -58 }, { x: 0, y: -50 }, { x: 96, y: -50 }],
  },
  {
    // 선체 -108 ~ +14
    seats: 6, speed: 170, price: 200000, hw: 172, hh: 61, cy: -47, style: "yacht", art: 1,
    colors: { wall: "#fffaf2", stripe: "#3f5f8f", bottom: "#243f66", cabin: "#8fb3d9" },
    deck: { x0: -150, x1: 150, y0: -92, y1: -68 },
    helm: shipHelm(0, 1),
    spots: [{ x: -110, y: -80 }, { x: -66, y: -74 }, { x: -22, y: -86 }, { x: 22, y: -74 }, { x: 66, y: -86 }, { x: 110, y: -80 }],
  },
];

/**
 * 구명보트: 손님이 남의 배에서 혼자 타고 돌아가는 1인용. 팔지 않고 저장하지 않아서 종류 표 밖의 번호를 쓴다.
 * 탄 사람은 늘 키를 잡은 채로 한 자리에 선다 (그림 lifeboatart.ts 의 사람 자리). 다른 배와 부딪힌다 (나올 때도 안 겹치는 곳에)
 */
export const LIFEBOAT = 100;
const LIFEBOAT_KIND: BoatKind = {
  seats: 1, speed: 110, price: 0, hw: 42, hh: 16, cy: -4, style: "life", art: 1,
  colors: { wall: "#ed9560", stripe: "#fff0d2", bottom: "#c7774d", cabin: "#ed9560" },
  deck: { x0: 4.5, x1: 4.5, y0: -22.3, y1: -22.3 },
  helm: { x: 4.5, y: -22.3 },
  spots: [{ x: 4.5, y: -22.3 }],
};
/** 주인이 나간 배가 기다리는 시간 (ms) · 사라지기 전 깜빡이는 시간 (ms) */
export const BOAT_WAIT = 60_000;
export const BOAT_BLINK = 10_000;

/**
 * 마을에 있는 배 하나. f: 보는 쪽 (1 오른쪽 · -1 왼쪽), helm: 키 잡은 자리 (-1 없음), riders: 탄 자리들 (자리 순서)
 * ship: 꾸밀 수 있는 배의 모양과 속도 단계 (띄울 때 주인 저장에서 가져온다: 다른 사람에게도 모양이 보인다)
 * 주인이 나가 기다리는 배: owner -1, was: 나간 주인의 자리, away: 나간 때 (서버 시계 ms)
 */
export type Boat = { id: number; kind: number; owner: number; x: number; y: number; f: 1 | -1; helm: number; riders: number[]; ship?: { look: Look; lv: number }; was?: number; away?: number };

/** 뱃사공 (배 가게 판대 뒤) */
export const BOATMAN: Vec = { x: BOATSHOP.x + BOATSHOP.w / 2, y: BOATSHOP.y + 10 };
/** 배에 탈 수 있는 거리 (배 네모 가장자리에서: 배 크기·방향과 상관없이 같다) · 내릴 땅을 찾는 거리 (내 자리에서) · 키를 잡을 수 있는 거리 */
export const BOARD_R = 64;
export const LAND_R = 80;
export const HELM_R = 20;

/** 번호의 배 종류 (구명보트 포함, 없는 번호면 null) */
export const kindAt = (kind: number): BoatKind | null => (kind === LIFEBOAT ? LIFEBOAT_KIND : (BOAT_KINDS[kind] ?? null));
export const kindOf = (b: Pick<Boat, "kind">): BoatKind => kindAt(b.kind) ?? BOAT_KINDS[0];
export const isLifeboat = (b: Pick<Boat, "kind">): boolean => b.kind === LIFEBOAT;
/** 주인이 나가 사라지기까지 남은 시간 (ms, 기다리는 배가 아니면 Infinity) */
export const waitLeft = (b: Pick<Boat, "away">, now: number): number => (b.away === undefined ? Infinity : b.away + BOAT_WAIT - now);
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

/** 배 네모 (배 자리 p 기준): 배끼리 부딪히기 · 타는 거리 · 다리 밑. 땅·잔교에 걸리는 네모는 더 작다 (footBox) */
export function hullBox(kind: number, p: Vec): { x0: number; x1: number; y0: number; y1: number } {
  const k = kindAt(kind) ?? BOAT_KINDS[0];
  const y = p.y + (k.cy ?? 0);
  return { x0: p.x - k.hw, x1: p.x + k.hw, y0: y - k.hh, y1: y + k.hh };
}
/** q 에서 배(자리 at) 네모 가장자리까지 (안이면 0) */
export function hullDist(kind: number, at: Vec, q: Vec): number {
  const b = hullBox(kind, at);
  return Math.hypot(Math.max(b.x0 - q.x, 0, q.x - b.x1), Math.max(b.y0 - q.y, 0, q.y - b.y1));
}

/** 바다를 보는 간격: 네모 안을 이보다 촘촘하게 (작은 곶을 건너뛰지 않게). 8의 배수라서 띄우기 자리를 찾을 때 본 점을 다시 쓴다 */
const FIT_STEP = 48;
const isSea = (x: number, y: number) => atSea({ x, y });
/** 이 배의 선체 번호 (꾸밀 수 없는 배는 0) */
export const hullOf = (b: Pick<Boat, "ship">): number => b.ship?.look.hull ?? 0;
/** 이 자리에 배가 들어가나 (네모 footBox 안이 모두 바다, 지도 안, 잔교와 안 겹침. 다리 밑은 지나간다). hull: 선체 번호 hullOf */
export const boatFits = (kind: number, p: Vec, hull = 0): boolean => fitsIn(kind, hull, p, isSea);
/** 떠 있던 배를 되살릴 자리: 있던 자리, 그새 네모를 다시 재서 아래쪽 땅에 걸리면 몇 px 위 (없으면 null) */
const KEEP_UP = 8;
export function keepSpot(b: Boat): Vec | null {
  for (let up = 0; up <= KEEP_UP; up++) if (boatFits(b.kind, { x: b.x, y: b.y - up }, hullOf(b))) return { x: b.x, y: b.y - up };
  return null;
}
/** 땅·잔교에 걸리는 네모 (배 자리 p 기준) */
export function footBox(kind: number, hull: number, p: Vec): ReturnType<typeof hullBox> {
  const l = landBox(kind, hull);
  return { x0: p.x - l.w, x1: p.x + l.w, y0: p.y + l.y0, y1: p.y + l.y1 };
}
function fitsIn(kind: number, hull: number, p: Vec, sea: (x: number, y: number) => boolean): boolean {
  const b = footBox(kind, hull, p);
  if (b.x0 < MAP.x0 || b.x1 > MAP.x1 || b.y0 < MAP.y0 || b.y1 > MAP.y1) return false;
  if (hitsPier(b)) return false;
  // 가운데 줄을 먼저 (뭍 위 자리는 바로 걸러진다), 그다음 네모 안을 FIT_STEP 간격과 끝줄로
  const xs: number[] = [p.x];
  for (let x = b.x0; x < b.x1; x += FIT_STEP) xs.push(x);
  xs.push(b.x1);
  const ys: number[] = [];
  for (let y = b.y0; y < b.y1; y += FIT_STEP) ys.push(y);
  ys.push(b.y1);
  return xs.every((x) => ys.every((y) => sea(x, y)));
}

/** 두 배가 겹치나 */
export function boatsTouch(a: Pick<Boat, "kind">, p: Vec, b: Boat): boolean {
  return boatOverlap(a, p, b) > 0;
}

/** 두 배가 겹친 깊이 (덜 겹친 쪽 축으로, 안 겹치면 0) */
export function boatOverlap(a: Pick<Boat, "kind">, p: Vec, b: Boat): number {
  const A = hullBox(a.kind, p);
  const B = hullBox(b.kind, b);
  return Math.max(0, Math.min(Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0)));
}

/** 배가 from 에서 to 로 가는 데 배 o 가 안 막나: 마을 안에서는 그냥 지나가고, 바다에서는 지금보다 더 겹치지만 않으면 된다 (살짝 겹쳐 있어도 빠져나가게) */
export const boatClear = (a: Pick<Boat, "kind">, from: Vec, to: Vec, o: Boat): boolean =>
  inVillage(to) || inVillage(o) || boatOverlap(a, to, o) <= boatOverlap(a, from, o);
/** 이 자리에 배를 새로 놓으면 다른 배와 부딪히나 (마을 안에서는 겹쳐도 된다) */
export const boatClash = (a: Pick<Boat, "kind">, p: Vec, list: Iterable<Boat>): boolean => !inVillage(p) && [...list].some((o) => !inVillage(o) && boatsTouch(a, p, o));

/** 아치 다리 밑이나 바로 곁인가 (키를 놓거나 배를 띄우지 못한다) */
export const underBridge = (kind: number, p: Vec): boolean => underArch(hullBox(kind, p), 10);

/** 구명보트 자리를 찾는 거리 (p 에서 둘레로) */
const RAFT_FAR = 320;
const RAFT_STEP = 16;
/** 탄 배와 나온 구명보트 사이 */
const RAFT_GAP = 2;
/** 탄 배 곁의 구명보트 자리들: 갑판에 선 자리 p 에서 가장 가까운 쪽 (아래·위·왼쪽·오른쪽, 한가운데면 아래), p 옆부터 그 쪽을 따라 */
function besideBoat(b: Boat, p: Vec): Vec[] {
  const d = kindOf(b).deck;
  const on = deckLocal(b, p);
  const back = on.x - d.x0;
  const front = d.x1 - on.x;
  const up = on.y - d.y0;
  const down = d.y1 - on.y;
  const near = Math.min(down, up, back, front);
  const h = hullBox(b.kind, b);
  const r = hullBox(LIFEBOAT, { x: 0, y: 0 });
  const upDown = near === down || near === up;
  const right = (near === front) === (b.f === 1);
  const at = upDown
    ? { x: p.x, y: near === down ? h.y1 - r.y0 + RAFT_GAP : h.y0 - r.y1 - RAFT_GAP }
    : { x: right ? h.x1 - r.x0 + RAFT_GAP : h.x0 - r.x1 - RAFT_GAP, y: (h.y0 + h.y1) / 2 };
  const out: Vec[] = [];
  const far = upDown ? h.x1 - h.x0 : h.y1 - h.y0;
  for (let s = 0; s <= far; s += RAFT_STEP) {
    for (const k of s ? [s, -s] : [0]) out.push({ x: Math.round(at.x + (upDown ? k : 0)), y: Math.round(at.y + (upDown ? 0 : k)) });
  }
  return out;
}
/**
 * 구명보트가 나올 자리: 바다이고 다른 배와 안 겹치는 곳 (겹치면 못 움직이니). 없으면 null.
 * from (탄 배) 이 있으면 갑판에 선 자리 p 쪽 뱃전 곁, 거기가 막혔거나 배가 없어졌으면 p 에서 가장 가까운 곳
 */
export function lifeboatSpot(p: Vec, boats: Iterable<Boat>, from?: Boat): Vec | null {
  const list = [...boats];
  const free = (q: Vec) => boatFits(LIFEBOAT, q) && list.every((b) => !boatsTouch({ kind: LIFEBOAT }, q, b));
  const beside = from && besideBoat(from, p).find(free);
  if (beside) return beside;
  for (let r = 0; r <= RAFT_FAR; r += RAFT_STEP) {
    const n = r ? Math.ceil((2 * Math.PI * r) / RAFT_STEP) : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI;
      const q = { x: Math.round(p.x + Math.cos(a) * r), y: Math.round(p.y + Math.sin(a) * r) };
      if (free(q)) return q;
    }
  }
  return null;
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
  return i >= 0 && b.ship ? shipHelm(b.ship.look.cabin, i, b.ship.look.hull) : kindOf(b).helm;
};
/** 선실 문 앞인가 (갑판 자리 on, 꾸밀 수 있는 배에서만) */
export function nearCabinDoor(b: Pick<Boat, "kind" | "ship">, on: Vec): boolean {
  const i = shipIndex(b.kind);
  if (i < 0 || !b.ship) return false;
  return Math.abs(on.x - cabinDoorX(b.ship.look.cabin, i, b.ship.look.hull)) <= doorReach(i);
}
/** 키 곁인가 */
export const nearHelm = (b: Boat, on: Vec, slack = 0): boolean => {
  const h = helmOf(b);
  // 꾸밀 수 있는 배는 바퀴에서 서는 자리까지 이어진 곳이 다 키 곁이다 (바퀴에 붙어도 잡힌다)
  const i = shipIndex(b.kind);
  const wx = i >= 0 && b.ship ? shipWheelX(b.ship.look.cabin, i, b.ship.look.hull) : h.x;
  const lo = Math.min(wx, h.x);
  const hi = Math.max(wx, h.x);
  const dx = on.x < lo ? lo - on.x : on.x > hi ? on.x - hi : 0;
  return Math.hypot(dx, on.y - h.y) <= HELM_R + slack;
};
/** i 번째로 탄 사람이 처음 서는 자리 */
export const spotOf = (b: Boat, i: number): Vec => ({ ...(kindOf(b).spots[i] ?? kindOf(b).spots[0]) });

/** 이 종류 배가 나올 빈 자리 (다 찼으면 첫 자리에 겹쳐서: 마을 안이라 서로 지나간다) */
export function freeBerth(kind: number, boats: Iterable<Boat>): Vec | null {
  const list = [...boats];
  const fit = BERTHS.filter((p) => boatFits(kind, p));
  return fit.find((p) => list.every((b) => !boatsTouch({ kind }, p, b))) ?? fit[0] ?? null;
}

/** 배 띄우기는 바다가 이 거리 안에 있을 때만 (배 크기와 상관없이 해안선에 붙어 서야 한다) */
export const LAUNCH_SHORE = 40;
/** 띄울 때 배 가장자리와 서 있는 사람 사이: 큰 배 선실이 사람 위로 그려지지 않을 만큼 떨어지고, 탈 수 있는 거리보다 조금 안쪽 (반올림·한 걸음 어긋나도 바로 탄다) */
const LAUNCH_GAP = 12;
const LAUNCH_R = BOARD_R - 8;
/** 띄울 자리를 보는 간격 */
const LAUNCH_STEP = 16;
/** 서버가 띄우기·회수에 봐주는 거리 (기기가 보낸 자리와 몇 px 어긋나도 버튼대로 되게) */
export const LAUNCH_SLACK = 24;
/** 회수: 배 가장자리에서 이 거리 안 */
const RECALL_R = 100;
const seaAt = (p: Vec) => isSea(p.x, p.y);
const atShore = (p: Vec, slack = 0) => {
  if (seaAt(p)) return true;
  const r = LAUNCH_SHORE + slack;
  return [0, 1, 2, 3, 4, 5, 6, 7].some((a) => {
    const c = Math.cos((a * Math.PI) / 4);
    const s = Math.sin((a * Math.PI) / 4);
    return seaAt({ x: p.x + c * r, y: p.y + s * r }) || seaAt({ x: p.x + c * r * 0.5, y: p.y + s * r * 0.5 });
  });
};

/** 띄울 자리 후보 (사람 자리 기준): 배 가장자리가 가까운 것부터. 종류마다 한 번만 만든다 */
const offsets = new Map<number, (Vec & { d: number })[]>();
function launchOffsets(kind: number): (Vec & { d: number })[] {
  let list = offsets.get(kind);
  if (list) return list;
  const k = BOAT_KINDS[kind];
  const cy = k.cy ?? 0;
  const far = LAUNCH_R + LAUNCH_SLACK;
  const o = { x: 0, y: 0 };
  list = [];
  for (let x = -(k.hw + far); x <= k.hw + far; x += LAUNCH_STEP) {
    for (let y = -cy - k.hh - far; y <= -cy + k.hh + far; y += LAUNCH_STEP) {
      const d = hullDist(kind, { x, y }, o);
      if (d >= LAUNCH_GAP && d <= far) list.push({ x, y, d });
    }
  }
  list.sort((a, b) => a.d - b.d || Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  offsets.set(kind, list);
  return list;
}

/**
 * 물가에서 배 띄우기: 해안선에 붙어 선 p 곁에서 배 가장자리가 가장 가까운 빈 바다 자리 (없으면 null).
 * 띄우고 바로 탈 수 있는 거리(LAUNCH_R) 안에서만 찾는다. 마을 안에서 다른 배로 꽉 찼으면 겹쳐서라도 띄운다. slack: 서버가 봐주는 거리, hull: 선체 번호
 */
export function launchSpot(kind: number, p: Vec, boats: Iterable<Boat>, slack = 0, hull = 0): Vec | null {
  if (!BOAT_KINDS[kind] || !atShore(p, slack)) return null;
  const list = [...boats];
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  // 자리들이 8px 격자라서 네모 안 점이 서로 겹친다: 한 번 본 점은 다시 안 본다
  const seen = new Map<number, boolean>();
  const sea = (sx: number, sy: number) => {
    const key = (sx - x + 4096) * 8192 + (sy - y + 4096);
    let v = seen.get(key);
    if (v === undefined) seen.set(key, (v = isSea(sx, sy)));
    return v;
  };
  let tight: Vec | null = null;
  for (const o of launchOffsets(kind)) {
    if (o.d > LAUNCH_R + slack) break;
    const at = { x: x + o.x, y: y + o.y };
    if (!fitsIn(kind, hull, at, sea) || underBridge(kind, at)) continue;
    if (list.every((b) => !boatsTouch({ kind }, at, b))) return at;
    if (!tight && !boatClash({ kind }, at, list)) tight = at;
  }
  return tight;
}

/** 안 탄 내 배를 회수할 수 있나: 띄울 때처럼 해안선에 붙어 서고, 배 가장자리가 곁에 있을 때 */
export const canRecall = (b: Pick<Boat, "kind" | "x" | "y">, p: Vec, slack = 0): boolean =>
  atShore(p, slack) && hullDist(b.kind, b, p) <= RECALL_R + slack;

/** 배에서 내릴 땅: 갑판에 선 자리 p 곁에 걸을 수 있는 곳 (없으면 null) */
export const landingSpot = (p: Vec, slack = 0): Vec | null => nearWalkable({ x: Math.round(p.x), y: Math.round(p.y) }, LAND_R + slack);

/** 이 사람이 탈 자리가 있나: 손님은 주인 자리 하나를 빼고 센다 (주인이 안 타 있거나 나가 있어도) */
export const hasRoom = (b: Pick<Boat, "kind" | "owner" | "riders">, seat: number): boolean =>
  seat === b.owner ? b.riders.length < kindOf(b).seats : b.riders.filter((r) => r !== b.owner).length < kindOf(b).seats - 1;

/** seat 이 탈 수 있나: 자리 남음 · 배 가장자리 곁 (배가 서 있는지는 기기가 본다). 구명보트·주인이 나가 기다리는 배는 못 탄다. slack: 서버가 봐주는 거리 */
export const canBoard = (b: Boat, seat: number, p: Vec, slack = 0): boolean =>
  !isLifeboat(b) && b.away === undefined && hasRoom(b, seat) && hullDist(b.kind, b, p) < BOARD_R + slack;

/** 배가 없어졌는데 물 위에서 다시 들어왔을 때 설 곳 (배 가게 앞) */
export const BOAT_LANDING: Vec = { ...BOATSHOP.front };
