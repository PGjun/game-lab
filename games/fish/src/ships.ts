import { VARIANT_COUNT } from "./fishes";
import type { Catch } from "./types";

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
 * 선실 가구: 0 소형 · 1 가로형 · 2 전시 어항 · 3 개인 창고 (마을 창고와 같은 보관함을 여는 자리) · 4 소형 · 5 가로형 · 6 전시 채집통 (값은 어항의 3분의 2).
 * fish · finds · bugs: 넣는 물고기 · 모래사장에서 주운 것 · 곤충 수 (따로 센다). 바닥 칸 w×h 는 그림 크기에 맞춘다.
 * 가구는 장식품 뒤 종류(decos.ts FURN_DECO)로 가방에 담기고, 내 배 선실 바닥(섬 장식품처럼 32px 칸)에 놓는다. 넣은 것은 가방 칸을 비운다.
 * 저장이 번호를 쓰니 새 것은 맨 뒤에만 붙인다
 */
export type Hold = "fish" | "finds" | "bugs";
export const FURN: ({ price: number; w: number; h: number } & Partial<Record<Hold, number>>)[] = [
  { price: 5000, fish: 3, finds: 2, w: 3, h: 1 },
  { price: 15000, fish: 5, finds: 3, w: 4, h: 2 },
  { price: 30000, fish: 7, finds: 4, w: 5, h: 2 },
  { price: 20000, w: 1, h: 1 },
  { price: 3300, bugs: 3, w: 2, h: 1 },
  { price: 10000, bugs: 5, w: 3, h: 2 },
  { price: 20000, bugs: 7, w: 4, h: 2 },
];
export const FURN_STASH = 3;
/** 첫 채집통 (여기부터 소형 · 가로형 · 전시) */
export const FURN_VIV = 4;
/** 배 하나 선실에 놓을 수 있는 가구 수 (층 모두 합쳐서: 저장 크기 상한) */
export const FURN_MAX = 80;
/** 선실 칸 크기 (섬 장식품과 같다) */
export const ROOM_CELL = 32;
/** 선실 바닥 기본 (넓히기 0단계, 장면 좌표 왼쪽 위와 칸 수): 중형은 9×4칸, 대형은 13×5칸 */
const ROOM_BASE = [
  { left: 128, top: 96, w: 9, h: 4 },
  { left: 64, top: 96, w: 13, h: 5 },
];
/** 넓히기: 단계마다 값 (한 단계에 가로 2칸 · 세로 1칸, 오른쪽·아래로 늘어난다). 1층·2층이 따로 단계를 가진다 */
export const ROOM_STEPS = [20000, 40000, 70000, 90000, 120000, 150000, 190000];
/** 2층 값 (처음엔 기본 넓이) */
export const FLOOR2_PRICE = 300000;
/** 층 수 */
export const FLOORS = 2;
/** 2층은 같은 장면 좌표에서 이만큼 아래에 있다 (가구 칸·걸음 자리를 층 번호 없이 그대로 쓴다) */
export const FLOOR_DY = 640;
/** 계단 칸 수 (층마다 왼쪽 위 구석, 2층이 있을 때만 비워 둔다) */
export const STAIR_W = 2;

export type Room = { left: number; right: number; top: number; bottom: number };

/** 이 층의 바닥 네모 (rooms: 층마다 넓히기 단계, 없는 층이면 null) */
export function shipRoom(ship: number, rooms: readonly number[], floor: number): Room | null {
  const base = ROOM_BASE[ship];
  const lv = rooms[floor];
  if (!base || lv === undefined) return null;
  const top = base.top + floor * FLOOR_DY;
  return { left: base.left, top, right: base.left + (base.w + 2 * lv) * ROOM_CELL, bottom: top + (base.h + lv) * ROOM_CELL };
}

/** 이 자리가 있는 층 (층 사이면 가까운 층) */
export const floorAt = (ship: number, y: number): number => (y >= (ROOM_BASE[ship]?.top ?? 0) + FLOOR_DY - 160 ? 1 : 0);

/** 계단 칸 네모 (2층이 있을 때 층마다 왼쪽 위 구석) */
export function stairRect(room: Room): Room {
  return { left: room.left, right: room.left + STAIR_W * ROOM_CELL, top: room.top, bottom: room.top + ROOM_CELL };
}

/** 넓히기 값 (floor 0 · 1, 다 넓혔으면 undefined). 2층이 없으면 2층 값이 2층 짓기 값 */
export function roomPrice(rooms: readonly number[], floor: number): number | undefined {
  if (floor === 1 && rooms.length < 2) return FLOOR2_PRICE;
  const lv = rooms[floor];
  return lv === undefined ? undefined : ROOM_STEPS[lv];
}

/** 어항·채집통에 든 것 (잡은 기록 Catch 그대로: 물고기 · 곤충 bug · 주운 것 find) */
export type TankItem = Pick<Catch, "sp" | "size" | "v" | "shine" | "bug" | "find" | "lock">;
/** 놓인 가구: 종류, 왼쪽 위 칸 (장면 칸 번호, 2층은 FLOOR_DY 만큼 아래 칸), 든 것 (물고기·주운 것·곤충이 넣은 순서대로 한 목록에) */
export type Furn = { kind: number; cx: number; cy: number; fish: TankItem[] };
/** 무엇으로 세나 */
export const holdOf = (c: TankItem): Hold => (c.bug ? "bugs" : c.find ? "finds" : "fish");
/** 든 수 · 넣는 수 */
export const holdUsed = (f: Pick<Furn, "fish">, h: Hold) => f.fish.filter((c) => holdOf(c) === h).length;
export const holdMax = (f: Pick<Furn, "kind">, h: Hold) => FURN[f.kind][h] ?? 0;

const hits = (a: Room, b: Room) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** 이 자리(칸)에 놓을 수 있나: 한 층 바닥 안, 1층 문 앞 줄(가운데 3칸)·계단 칸은 비워 둔다, 다른 가구와 안 겹친다 */
export function furnFits(ship: number, rooms: readonly number[], list: readonly Furn[], kind: number, cx: number, cy: number): boolean {
  const f = FURN[kind];
  if (!f) return false;
  const c = ROOM_CELL;
  const box: Room = { left: cx * c, top: cy * c, right: (cx + f.w) * c, bottom: (cy + f.h) * c };
  const floor = rooms.findIndex((_, i) => {
    const r = shipRoom(ship, rooms, i)!;
    return box.left >= r.left && box.top >= r.top && box.right <= r.right && box.bottom <= r.bottom;
  });
  if (floor < 0) return false;
  const room = shipRoom(ship, rooms, floor)!;
  const mid = (room.left + room.right) / 2;
  if (floor === 0 && hits(box, { left: mid - 1.5 * c, right: mid + 1.5 * c, top: room.bottom - c, bottom: room.bottom })) return false;
  if (rooms.length > 1 && hits(box, stairRect(room))) return false;
  return !list.some((o) => cx < o.cx + FURN[o.kind].w && o.cx < cx + f.w && cy < o.cy + FURN[o.kind].h && o.cy < cy + f.h);
}

/**
 * 가구를 다시 앉힌다 (불러올 때 · 2층을 지을 때): 놓인 자리에 그대로 맞는 것은 두고, 안 맞는 것(가구 크기가 바뀜·계단 자리)은 빈 칸을 찾아 옮긴다.
 * 자리를 못 찾은 것을 돌려준다
 */
function settle(ship: number, rooms: readonly number[], list: readonly Furn[]): { placed: Furn[]; left: Furn[] } {
  const placed: Furn[] = [];
  const rest: Furn[] = [];
  for (const f of list) (furnFits(ship, rooms, placed, f.kind, f.cx, f.cy) ? placed : rest).push(f);
  const left: Furn[] = [];
  for (const f of rest) {
    const spot = freeSpot(ship, rooms, placed, f.kind);
    if (spot) placed.push({ ...f, ...spot });
    else left.push(f);
  }
  return { placed, left };
}

/** 이 가구가 들어갈 첫 빈 칸 (층 순서, 위에서 아래로) */
function freeSpot(ship: number, rooms: readonly number[], list: readonly Furn[], kind: number): { cx: number; cy: number } | null {
  for (let i = 0; i < rooms.length; i++) {
    const r = shipRoom(ship, rooms, i)!;
    for (let cy = r.top / ROOM_CELL; cy < r.bottom / ROOM_CELL; cy++) {
      for (let cx = r.left / ROOM_CELL; cx < r.right / ROOM_CELL; cx++) if (furnFits(ship, rooms, list, kind, cx, cy)) return { cx, cy };
    }
  }
  return null;
}

export type ShipSave = { look: Look; own: Record<Kept, number>; speed: number; furn: Furn[]; rooms: number[] };

/** 속도 업그레이드: 단계마다 값 · 한 단계에 오르는 % (사는 즉시 반영) */
export const SPEED_STEPS = [2000, 4000, 8000, 16000, 32000];
export const SPEED_PCT = 8;
export const speedMul = (level: number) => 1 + (Math.max(0, level) * SPEED_PCT) / 100;

/** 기본 배 상태: 기본형 옵션만 가졌다 */
const DEFAULT_LOOK: Look = { hull: 0, cabin: 0, sail: 1, deck: 0, color: 0, roof: 2, wall: 0, floor: 0 };
const DEFAULT_OWN: Record<Kept, number> = { hull: 1 << 0, cabin: 1 << 0, sail: (1 << 0) | (1 << 1), deck: 1 << 0, wall: 1 << 0, floor: 1 << 0 };
export const freshShip = (): ShipSave => ({ look: { ...DEFAULT_LOOK }, own: { ...DEFAULT_OWN }, speed: 0, furn: [], rooms: [0] });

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

/** 선실 넓히기 · 2층 짓기 (floor 1 이 없으면 짓는다: 1층 계단 자리의 가구는 빈 칸으로 옮긴다, 못 옮기면 false) */
export function upgradeRoom(save: Wallet, index: number, floor: unknown): boolean {
  const ship = save.ships[index];
  if (!ship || (floor !== 0 && floor !== 1)) return false;
  const price = roomPrice(ship.rooms, floor);
  if (price === undefined || save.coins < price) return false;
  const rooms = [...ship.rooms];
  if (floor >= rooms.length) rooms.push(0);
  else rooms[floor]++;
  const { placed, left } = settle(index, rooms, ship.furn);
  if (left.length) return false;
  save.coins -= price;
  ship.rooms = rooms;
  ship.furn = placed;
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
    const rooms = Array.isArray(r.rooms) ? r.rooms.slice(0, FLOORS).map((n) => int(n, 0, ROOM_STEPS.length)) : [];
    s.rooms = rooms.length && rooms.every((n) => n !== null) ? (rooms as number[]) : [0];
    const furn: Furn[] = [];
    for (const o of Array.isArray(r.furn) ? r.furn.slice(0, FURN_MAX) : []) {
      const kind = int(o?.kind, 0, FURN.length - 1);
      const cx = int(o?.cx, 0, 99);
      const cy = int(o?.cy, 0, 99);
      if (kind === null || cx === null || cy === null) continue;
      const one: Furn = { kind, cx, cy, fish: [] };
      for (const c of Array.isArray(o.fish) ? o.fish : []) {
        const sp = int(c?.sp, 0, 999);
        const size = int(c?.size, 1, 9999);
        const v = int(c?.v, 1, VARIANT_COUNT - 1);
        if (sp === null || size === null) continue;
        const item: TankItem = { sp, size };
        if (c?.bug === true) item.bug = true;
        else if (c?.find === true) item.find = true;
        else {
          if (v !== null) item.v = v;
          if (c?.shine === true) item.shine = true;
        }
        if (c?.lock === true) item.lock = true;
        const h = holdOf(item);
        if (holdUsed(one, h) < holdMax(one, h)) one.fish.push(item);
      }
      furn.push(one);
    }
    // 놓인 자리에 안 맞으면 빈 칸으로 옮기고, 그래도 자리가 없으면 (가구 크기가 커졌을 때) 1층을 넓혀 준다: 어항·물고기를 잃지 않게
    for (;;) {
      const { placed, left } = settle(i, s.rooms, furn);
      if (!left.length || s.rooms[0] >= ROOM_STEPS.length) {
        s.furn = placed;
        break;
      }
      s.rooms[0]++;
    }
    return s;
  });
}
