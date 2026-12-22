import { createPlan, door, type Door as PlanDoor, has, type P, type R } from "./plan";
export { dist, FACE, FAR, type Field, type P, type R } from "./plan";

/** 공포게임 "출석"의 밤 학교: 방·문·가구·손이 닿는 자리. 걷기·시야·길 찾기 셈은 plan.ts */
export const W = 1288;
export const H = 752;

export type RoomId = "class" | "infirm" | "music" | "office" | "entry" | "corr" | "toilet" | "science" | "art" | "library" | "cast";
export const ROOMS: Record<RoomId, R> = {
  class: { x: 16, y: 80, w: 344, h: 200 },
  infirm: { x: 376, y: 80, w: 216, h: 200 },
  music: { x: 608, y: 80, w: 208, h: 200 },
  office: { x: 832, y: 80, w: 216, h: 200 },
  entry: { x: 1064, y: 80, w: 208, h: 200 },
  corr: { x: 16, y: 360, w: 1256, h: 80 },
  toilet: { x: 16, y: 520, w: 200, h: 216 },
  science: { x: 232, y: 520, w: 288, h: 216 },
  art: { x: 536, y: 520, w: 256, h: 216 },
  library: { x: 808, y: 520, w: 272, h: 216 },
  cast: { x: 1096, y: 520, w: 176, h: 216 },
};
export const ROOM_IDS = Object.keys(ROOMS) as RoomId[];
export const roomAt = (p: P): RoomId | null => ROOM_IDS.find((id) => has(ROOMS[id], p.x, p.y)) ?? null;

export type Door = PlanDoor<RoomId>;
/** 복도 말고도 방끼리 이어진 길이 있어 귀신을 돌아갈 수 있다 */
const makeDoors = (): Door[] => [
  door("class-a", "ns", 40, 280, 48, 80, ["class", "corr"]),
  door("class-b", "ns", 296, 280, 48, 80, ["class", "corr"]),
  door("infirm", "ns", 456, 280, 48, 80, ["infirm", "corr"]),
  door("music", "ns", 688, 280, 48, 80, ["music", "corr"]),
  door("music-office", "ew", 816, 184, 16, 56, ["music", "office"]),
  door("office", "ns", 912, 280, 48, 80, ["office", "corr"]),
  door("entry", "ns", 1136, 280, 64, 80, ["entry", "corr"], { arch: true, open: 1 }),
  door("toilet", "ns", 32, 440, 48, 80, ["corr", "toilet"]),
  door("science", "ns", 344, 440, 48, 80, ["corr", "science"]),
  door("science-art", "ew", 520, 632, 16, 56, ["science", "art"]),
  door("art", "ns", 640, 440, 48, 80, ["corr", "art"]),
  door("art-library", "ew", 792, 632, 16, 56, ["art", "library"]),
  door("library", "ns", 920, 440, 48, 80, ["corr", "library"]),
  door("library-cast", "ew", 1080, 632, 16, 56, ["library", "cast"]),
  door("cast", "ns", 1160, 440, 48, 80, ["corr", "cast"]),
];

/** 교실 책상 열 개 (칠판을 본다). 의자까지가 발자리다 */
export const DESKS: readonly P[] = Array.from({ length: 10 }, (_, i) => ({ x: 36 + (i % 5) * 64, y: i < 5 ? 140 : 204 }));
/** 책상에 앉은 사람의 발 자리 */
export const chairOf = (i: number): P => ({ x: DESKS[i].x + 18, y: DESKS[i].y + 36 });

/** 가구 발자리 (걷지 못하는 곳). 그림은 school-art.ts 가 같은 이름으로 그린다 */
export type Block = R & { k: string };
export const BLOCKS: readonly Block[] = [
  { k: "podium", x: 172, y: 100, w: 40, h: 18 },
  { k: "locker", x: 320, y: 80, w: 36, h: 20 },
  ...DESKS.map((d) => ({ k: "desk", x: d.x, y: d.y, w: 36, h: 40 })),
  { k: "sickbed", x: 392, y: 96, w: 56, h: 84 },
  { k: "sickbed", x: 488, y: 96, w: 56, h: 84 },
  { k: "cabinet", x: 552, y: 80, w: 36, h: 22 },
  { k: "piano", x: 616, y: 80, w: 88, h: 56 },
  { k: "cabinet", x: 760, y: 80, w: 48, h: 22 },
  { k: "teachers", x: 872, y: 150, w: 120, h: 42 },
  { k: "files", x: 1000, y: 80, w: 40, h: 22 },
  { k: "shoes", x: 1072, y: 80, w: 44, h: 20 },
  { k: "shoes", x: 1220, y: 80, w: 44, h: 20 },
  { k: "stall", x: 96, y: 520, w: 36, h: 36 },
  { k: "stall", x: 134, y: 520, w: 36, h: 36 },
  { k: "stall", x: 172, y: 520, w: 36, h: 36 },
  { k: "model", x: 248, y: 520, w: 32, h: 22 },
  { k: "bottles", x: 448, y: 520, w: 56, h: 22 },
  { k: "lab", x: 280, y: 608, w: 80, h: 34 },
  { k: "lab", x: 400, y: 608, w: 80, h: 34 },
  { k: "busts", x: 560, y: 520, w: 60, h: 22 },
  { k: "easel", x: 580, y: 616, w: 28, h: 18 },
  { k: "easel", x: 700, y: 656, w: 28, h: 18 },
  { k: "books", x: 832, y: 520, w: 72, h: 22 },
  { k: "books", x: 992, y: 520, w: 72, h: 22 },
  { k: "stack", x: 832, y: 596, w: 96, h: 20 },
  { k: "stack", x: 968, y: 596, w: 88, h: 20 },
  { k: "mixer", x: 1108, y: 520, w: 44, h: 24 },
  { k: "cabinet", x: 1224, y: 520, w: 40, h: 22 },
];

export type SpotKind = "search" | "score" | "stopped" | "piano" | "clock" | "model" | "exit" | "desk" | "drop" | "seat";
export type Spot = P & { id: string; kind: SpotKind; r: number; room: RoomId };
const spot = (id: string, kind: SpotKind, room: RoomId, x: number, y: number, r = 34): Spot => ({ id, kind, room, x, y, r });
export const SPOTS: readonly Spot[] = [
  spot("search-class", "search", "class", 338, 110, 28),
  spot("search-infirm", "search", "infirm", 570, 112, 28),
  spot("search-music", "search", "music", 784, 112),
  spot("search-office", "search", "office", 1020, 112),
  spot("search-toilet", "search", "toilet", 190, 566, 28),
  spot("search-science", "search", "science", 476, 552),
  spot("search-art", "search", "art", 590, 552),
  spot("search-books", "search", "library", 868, 552),
  spot("search-shelf", "search", "library", 1028, 552),
  spot("search-cast", "search", "cast", 1244, 552, 28),
  spot("score", "score", "art", 744, 534),
  spot("stopped", "stopped", "infirm", 468, 96),
  spot("piano", "piano", "music", 660, 146, 40),
  spot("clock", "clock", "office", 940, 96),
  spot("model", "model", "science", 264, 552, 28),
  spot("exit", "exit", "entry", 1168, 96),
  ...DESKS.map((d, i) => spot(`desk-${i}`, "desk", "class", d.x + 18, d.y + 52, 24)),
];
export const SEARCHES = SPOTS.filter((s) => s.kind === "search").map((s) => s.id);
export const spotOf = (id: string): Spot | undefined => SPOTS.find((s) => s.id === id);

export type School = ReturnType<typeof createSchool>;
export const createSchool = () => createPlan<RoomId>({ w: W, h: H, rooms: ROOMS, doors: makeDoors(), blocks: BLOCKS });
