/** 공포 방탈출의 집: 방·문·가구·손이 닿는 자리. 걷기·시야·길 찾기 셈은 plan.ts */
import { createPlan, door, type Door as PlanDoor, has, type P, type R } from "./plan";
export { CELL, dist, FACE, FAR, type Field, type Mover, type P, type R } from "./plan";

export const W = 1048;
export const H = 752;

export type RoomId = "child" | "hall" | "bed" | "corr" | "living" | "bath" | "kitchen" | "store";
export const ROOMS: Record<RoomId, R> = {
  child: { x: 16, y: 80, w: 280, h: 200 },
  hall: { x: 312, y: 80, w: 208, h: 200 },
  bed: { x: 536, y: 80, w: 320, h: 200 },
  corr: { x: 16, y: 360, w: 840, h: 80 },
  living: { x: 16, y: 520, w: 320, h: 216 },
  bath: { x: 352, y: 520, w: 184, h: 216 },
  kitchen: { x: 552, y: 520, w: 304, h: 216 },
  store: { x: 872, y: 520, w: 160, h: 216 },
};
export const ROOM_IDS = Object.keys(ROOMS) as RoomId[];

export type Door = PlanDoor<RoomId>;
const makeDoors = (): Door[] => [
  door("child", "ns", 208, 280, 48, 80, ["child", "corr"], { locked: true }),
  door("hall", "ns", 384, 280, 64, 80, ["hall", "corr"], { arch: true, open: 1 }),
  door("bed", "ns", 752, 280, 48, 80, ["bed", "corr"]),
  door("hall-bed", "ew", 520, 184, 16, 56, ["hall", "bed"]),
  door("living", "ns", 64, 440, 48, 80, ["corr", "living"]),
  door("bath", "ns", 448, 440, 48, 80, ["corr", "bath"]),
  door("kitchen", "ns", 600, 440, 48, 80, ["corr", "kitchen"]),
  door("living-bath", "ew", 336, 632, 16, 56, ["living", "bath"]),
  door("bath-kitchen", "ew", 536, 632, 16, 56, ["bath", "kitchen"]),
  door("store", "ew", 856, 632, 16, 56, ["kitchen", "store"], { locked: true }),
];

/** 가구 발자리 (걷지 못하는 곳). 그림은 solo-art.ts 가 같은 이름으로 그린다 */
export type Block = R & { k: string };
export const BLOCKS: readonly Block[] = [
  { k: "bed1", x: 24, y: 156, w: 60, h: 96 },
  { k: "desk", x: 160, y: 80, w: 56, h: 22 },
  { k: "closet", x: 236, y: 80, w: 52, h: 22 },
  { k: "shoes", x: 324, y: 80, w: 50, h: 18 },
  { k: "closet", x: 462, y: 80, w: 50, h: 22 },
  { k: "drawers", x: 560, y: 80, w: 56, h: 22 },
  { k: "bed2", x: 648, y: 80, w: 96, h: 92 },
  { k: "closet", x: 798, y: 80, w: 52, h: 22 },
  { k: "clock", x: 312, y: 360, w: 32, h: 14 },
  { k: "console", x: 560, y: 360, w: 56, h: 14 },
  { k: "closet", x: 18, y: 520, w: 42, h: 22 },
  { k: "cabinet", x: 122, y: 520, w: 42, h: 20 },
  { k: "tv", x: 180, y: 520, w: 60, h: 20 },
  { k: "sofa", x: 154, y: 628, w: 112, h: 34 },
  { k: "toilet", x: 360, y: 520, w: 28, h: 30 },
  { k: "sink", x: 398, y: 520, w: 42, h: 18 },
  { k: "tub", x: 392, y: 694, w: 104, h: 40 },
  { k: "counter", x: 656, y: 520, w: 150, h: 24 },
  { k: "fridge", x: 812, y: 520, w: 40, h: 26 },
  { k: "table", x: 676, y: 624, w: 104, h: 46 },
  { k: "bin", x: 560, y: 520, w: 26, h: 18 },
  { k: "closet", x: 880, y: 520, w: 44, h: 22 },
  { k: "rack", x: 984, y: 520, w: 46, h: 22 },
  { k: "boxes", x: 984, y: 688, w: 46, h: 44 },
];

/** 손이 닿는 것: 이름, 가까운지 재는 자리(발), 닿는 거리 */
export type SpotKind = "torch" | "draw" | "search" | "hide" | "fuse" | "safe" | "exit" | "lock";
export type Spot = P & { id: string; kind: SpotKind; r: number; room: RoomId };
const spot = (id: string, kind: SpotKind, room: RoomId, x: number, y: number, r = 34): Spot => ({ id, kind, room, x, y, r });
export const SPOTS: readonly Spot[] = [
  spot("torch", "torch", "child", 180, 112),
  spot("draw-child", "draw", "child", 58, 98),
  spot("hide-child", "hide", "child", 262, 112),
  spot("exit", "exit", "hall", 416, 96),
  spot("hide-hall", "hide", "hall", 487, 112),
  spot("search-bed", "search", "bed", 588, 112),
  spot("draw-bed", "draw", "bed", 770, 98, 26),
  spot("hide-bed", "hide", "bed", 824, 112, 30),
  spot("hide-living", "hide", "living", 40, 552, 28),
  spot("search-living", "search", "living", 143, 550, 30),
  spot("safe", "safe", "living", 292, 540),
  spot("search-bath", "search", "bath", 419, 550, 30),
  spot("draw-bath", "draw", "bath", 516, 540, 28),
  spot("hide-bath", "hide", "bath", 444, 684),
  spot("search-kitchen", "search", "kitchen", 690, 556),
  spot("draw-kitchen", "draw", "kitchen", 832, 558, 28),
  spot("hide-kitchen", "hide", "kitchen", 728, 684, 38),
  spot("lock-store", "lock", "kitchen", 842, 660, 30),
  spot("hide-store", "hide", "store", 902, 554, 28),
  spot("fuse", "fuse", "store", 952, 540, 28),
];
export const spotOf = (id: string): Spot => SPOTS.find((s) => s.id === id)!;

export const roomAt = (p: P): RoomId | null => ROOM_IDS.find((id) => has(ROOMS[id], p.x, p.y)) ?? null;

export type House = ReturnType<typeof createHouse>;
export const createHouse = () => createPlan<RoomId>({ w: W, h: H, rooms: ROOMS, doors: makeDoors(), blocks: BLOCKS });
