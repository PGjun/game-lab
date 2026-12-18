import { VARIANT_COUNT } from "./fishes";
/**
 * 중형·대형 선박 꾸미기 규칙 (서버 village.ts 와 기기가 같이 쓴다: DOM 넣지 않는다).
 * 외관 옵션 (선체·선실·돛·갑판·색·선실색) · 내부 옵션 (벽지·바닥) · 속도 단계는 배마다 저장한다.
 * 선체·선실·돛·갑판·벽지·바닥은 한 번 사면 영구 소장 (바꿔 쓰기 공짜), 색만 바꿀 때마다 값을 낸다.
 * 옵션 번호는 저장이 쓰니 새 것은 맨 뒤에만 붙인다.
 */

/** 꾸밀 수 있는 배: boats.ts 의 BOAT_KINDS 번호 (3 = 중형, 4 = 대형) */
export const SHIP_FIRST = 3;
export const SHIP_COUNT = 2;

export type Look = { hull: number; cabin: number; sail: number; deck: number; color: number; roof: number; wall: number; floor: number };
export type LookField = keyof Look;

/** 종류마다 옵션 수 */
export const LOOK_COUNT: Record<LookField, number> = { hull: 18, cabin: 24, sail: 15, deck: 3, color: 12, roof: 12, wall: 5, floor: 5 };
/** 영구 소장하는 칸 (색은 아님) */
export const KEPT = ["hull", "cabin", "sail", "deck", "wall", "floor"] as const;
export type Kept = (typeof KEPT)[number];

/**
 * 선실 가구: 0 소형 · 1 가로형 · 2 전시 어항 (넣는 물고기 수, 전시는 대형 선박만) · 3 개인 창고 (마을 창고와 같은 보관함을 여는 자리).
가구는 장식품 뒤 종류(decos.ts FURN_DECO)로 가방에 담기고, 내 배 선실 바닥(섬 장식품처럼 32px 칸)에 놓는다. 어항 속 물고기는 가방 칸을 비운다
 */
export const FURN = [
  { price: 5000, fish: 3, w: 3, h: 2, only: -1 },
  { price: 15000, fish: 5, w: 3, h: 2, only: -1 },
  { price: 40000, fish: 7, w: 3, h: 2, only: 1 },
  { price: 20000, fish: 0, w: 1, h: 1, only: -1 },
];
export const FURN_STASH = 3;
/** 선실 칸 크기 (섬 장식품과 같다) */
export const ROOM_CELL = 32;
/** 선실 바닥 (장면 좌표, 칸에 맞는다): 중형은 9×4칸, 대형은 13×5칸 (중형의 1.8배) */
export const SHIP_ROOM = [
  { left: 128, right: 416, top: 96, bottom: 224 },
  { left: 64, right: 480, top: 96, bottom: 256 },
];
/** 어항 속 물고기 (종류 번호 · 크기) */
export type TankFish = { sp: number; size: number; v?: number; shine?: true };
/** 놓인 가구: 종류, 왼쪽 위 칸 (장면 칸 번호), 든 물고기 */
export type Furn = { kind: number; cx: number; cy: number; fish: TankFish[] };

/** 이 자리(칸)에 놓을 수 있나: 선실 안, 문 앞 줄(가운데 3칸)은 비워 둔다, 다른 가구와 안 겹친다 */
export function furnFits(ship: number, list: readonly Furn[], kind: number, cx: number, cy: number): boolean {
  const f = FURN[kind];
  const room = SHIP_ROOM[ship];
  if (!f || !room || (f.only >= 0 && f.only !== ship)) return false;
  const c = ROOM_CELL;
  if (cx * c < room.left || cy * c < room.top || (cx + f.w) * c > room.right || (cy + f.h) * c > room.bottom) return false;
  const mid = (room.left + room.right) / 2;
  if ((cy + f.h) * c > room.bottom - c && (cx + f.w) * c > mid - 1.5 * c && cx * c < mid + 1.5 * c) return false;
  return !list.some((o) => cx < o.cx + FURN[o.kind].w && o.cx < cx + f.w && cy < o.cy + FURN[o.kind].h && o.cy < cy + f.h);
}

export type ShipSave = { look: Look; own: Record<Kept, number>; speed: number; furn: Furn[] };

/** 속도 업그레이드: 단계마다 값 · 한 단계에 오르는 % (사는 즉시 반영) */
export const SPEED_STEPS = [2000, 4000, 8000, 16000, 32000];
export const SPEED_PCT = 8;
export const speedMul = (level: number) => 1 + (Math.max(0, level) * SPEED_PCT) / 100;

/** 기본 배 상태: 기본형 옵션만 가졌다 */
const DEFAULT_LOOK: Look = { hull: 0, cabin: 0, sail: 1, deck: 0, color: 0, roof: 2, wall: 0, floor: 0 };
const DEFAULT_OWN: Record<Kept, number> = { hull: 1 << 0, cabin: 1 << 0, sail: (1 << 0) | (1 << 1), deck: 1 << 0, wall: 1 << 0, floor: 1 << 0 };
export const freshShip = (): ShipSave => ({ look: { ...DEFAULT_LOOK }, own: { ...DEFAULT_OWN }, speed: 0, furn: [] });

/**
 * 값: 기본형 4000(선체·선실)·돛 2000~3000, 테마형은 그림을 보고 4000 / 7000 / 11000 / 17000 / 30000 중에서 (선체·선실),
 * 돛은 4500 / 6500 / 9000. 모양이 바뀌는 크기(실루엣), 꾸밈의 수, 손이 간 정도가 기준
 */
const PRICE: Record<LookField, number[]> = {
  hull: [4000, 4000, 4000, 4000, 4000, 4000, /* 고래 */ 30000, /* 외륜선 */ 11000, /* 백조 */ 17000, /* 바다거북 */ 30000, /* 별밤 */ 17000, /* 해돋이 */ 7000, /* 노을 */ 11000, /* 제비 */ 17000, /* 새잎 */ 17000, /* 가오리연 */ 11000, /* 파도 */ 17000, /* 줄무늬 */ 7000],
  cabin: [4000, /* 조종실 유리 */ 7000, /* 고양이 */ 17000, /* 낚시점 */ 17000, /* 증기선 */ 11000, /* 카페 차양 */ 17000, /* 유리 온실 */ 30000, /* 개방형 조타실 */ 7000, /* 꽃상자 */ 11000, 4000, 4000, 4000, /* 천체 관측실 */ 30000, /* 등껍질 */ 17000, /* 깃털·왕관 */ 30000, /* 외륜 여객선 */ 17000, /* 고래 지느러미 */ 17000, /* 해돋이 */ 11000, /* 한옥 */ 30000, /* 날개 */ 17000, /* 새잎 */ 11000, /* 천막 */ 17000, /* 파도 */ 17000, /* 성곽 */ 11000],
  sail: [0, /* 흰 돛 */ 2000, /* 줄무늬 */ 3000, /* 초승달 */ 4500, /* 해돋이 */ 4500, /* 노을 */ 6500, /* 제비 */ 6500, /* 새잎 */ 4500, /* 가오리연 */ 6500, /* 파도 */ 6500, /* 별밤 */ 6500, /* 거북 */ 6500, /* 백조 */ 4500, /* 외륜선 */ 4500, /* 고래 */ 9000],
  deck: [0, 1500, 2500],
  color: Array<number>(12).fill(2000),
  roof: Array<number>(12).fill(2000),
  wall: [0, 1500, 2500, 2500, 2500],
  floor: [0, 1500, 1500, 2500, 2500],
};
/** 선체·선실 색 12가지: 옆판 · 아랫판 (이름은 shop.ts) */
export const SHIP_COLORS: { side: string; bottom: string }[] = [
  { side: "#4f847b", bottom: "#386761" }, { side: "#2f5d8a", bottom: "#21466a" }, { side: "#c96e61", bottom: "#9c544d" },
  { side: "#79a9c4", bottom: "#4f7d9b" }, { side: "#9dc3a5", bottom: "#618c77" }, { side: "#8e9964", bottom: "#657346" },
  { side: "#d8ad59", bottom: "#a5793d" }, { side: "#bd805f", bottom: "#93583f" }, { side: "#cd92a2", bottom: "#a4667a" },
  { side: "#a495bf", bottom: "#77678e" }, { side: "#dac3a2", bottom: "#a99070" }, { side: "#67727a", bottom: "#484f57" },
];

export const lookPrice = (field: LookField, index: number): number => PRICE[field][index] ?? 0;

const isKept = (field: LookField): field is Kept => (KEPT as readonly string[]).includes(field);
const FIELDS = Object.keys(LOOK_COUNT) as LookField[];

/** 말이 되는 모양이면 돌려준다 (정수, 범위 안) */
export function parseLook(v: unknown): Look | null {
  const r = v as Partial<Record<LookField, unknown>> | null;
  if (!r || typeof r !== "object") return null;
  const look = { ...DEFAULT_LOOK };
  for (const f of FIELDS) {
    const n = r[f];
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n >= LOOK_COUNT[f]) return null;
    look[f] = n;
  }
  return look;
}

/** 이 모양으로 바꾸려면 낼 값 (이미 가진 소장 옵션과 지금 쓰는 색은 0) */
export function lookCost(ship: ShipSave, look: Look): number {
  let sum = 0;
  for (const f of FIELDS) {
    if (isKept(f)) {
      if (!(ship.own[f] & (1 << look[f]))) sum += lookPrice(f, look[f]);
    } else if (look[f] !== ship.look[f]) sum += lookPrice(f, look[f]);
  }
  return sum;
}

type Wallet = { coins: number; ships: ShipSave[] };

/** 꾸미기 적용: 값을 내고 새 옵션은 소장에 넣는다 (안 되면 false) */
export function dressShip(save: Wallet, index: number, v: unknown): boolean {
  const ship = save.ships[index];
  const look = parseLook(v);
  if (!ship || !look) return false;
  const cost = lookCost(ship, look);
  if (save.coins < cost) return false;
  save.coins -= cost;
  for (const f of KEPT) ship.own[f] |= 1 << look[f];
  ship.look = look;
  return true;
}

/** 속도 한 단계 올리기 (안 되면 false) */
export function upgradeSpeed(save: Wallet, index: number): boolean {
  const ship = save.ships[index];
  const price = ship ? SPEED_STEPS[ship.speed] : undefined;
  if (!ship || price === undefined || save.coins < price) return false;
  save.coins -= price;
  ship.speed++;
  return true;
}

const int = (v: unknown, lo: number, hi: number): number | null => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null);

/** 저장해 둔 배 상태를 읽는다 (모양이 바뀌었어도 깨지지 않게, 없으면 기본) */
export function loadShips(v: unknown): ShipSave[] {
  const list = Array.isArray(v) ? v : [];
  return Array.from({ length: SHIP_COUNT }, (_, i) => {
    const s = freshShip();
    const r = list[i] as Partial<ShipSave> | undefined;
    if (!r || typeof r !== "object") return s;
    const look = parseLook(r.look);
    const own = (r.own ?? {}) as Partial<Record<Kept, unknown>>;
    for (const f of KEPT) s.own[f] |= int(own[f], 0, 2 ** LOOK_COUNT[f] - 1) ?? 0;
    if (look) s.look = look;
    // 쓰는 소장 옵션은 가졌다고 본다
    for (const f of KEPT) s.own[f] |= 1 << s.look[f];
    s.speed = int(r.speed, 0, SPEED_STEPS.length) ?? 0;
    for (const o of Array.isArray(r.furn) ? r.furn.slice(0, 24) : []) {
      const kind = int(o?.kind, 0, FURN.length - 1);
      const cx = int(o?.cx, 0, 99);
      const cy = int(o?.cy, 0, 99);
      if (kind === null || cx === null || cy === null || !furnFits(i, s.furn, kind, cx, cy)) continue;
      const fish: TankFish[] = [];
      for (const c of Array.isArray(o.fish) ? o.fish : []) {
        if (fish.length >= FURN[kind].fish) break;
        const sp = int(c?.sp, 0, 999);
        const size = int(c?.size, 1, 9999);
        const v = int(c?.v, 1, VARIANT_COUNT - 1);
        if (sp === null || size === null) continue;
        const one: TankFish = { sp, size };
        if (v !== null) one.v = v;
        if (c?.shine === true) one.shine = true;
        fish.push(one);
      }
      s.furn.push({ kind, cx, cy, fish });
    }
    return s;
  });
}
