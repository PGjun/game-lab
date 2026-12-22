import { type Mark, MARKS } from "./crayon";
import { chairOf, DESKS, dist, type P, type Spot, SEARCHES, spotOf } from "./school-map";

/**
 * "출석" 한 판에서 모두에게 같은 것: 단서·이름표·앉은 아이·앉혀진 사람·나간 사람. 앞장(lead) 기기 하나만 바꾸고, 바뀔 때마다 통째로 돌린다.
 * 1명이든 4명이든 규칙은 같다. 인원에 따라 달라지는 것은 이름표 수·뒤질 곳 수(newShared)와 선생님 빠르기(school-teacher.ts)뿐.
 */
/** 뒤지기 · 친구 깨우기 · 스스로 깨기에 드는 초 */
export const SEARCH_T = 3.6;
export const WAKE_T = 2.6;
export const SELF_T = 9;
/** 종이 치고 현관이 열리기까지 · 열린 문이 닫히기까지 */
export const OPEN_AFTER = 3;
export const DOOR_STAY = 75;
/** 풀어서 얻는 이름표 (피아노 · 시계 · 인체 모형) */
const PUZZLES = 3;
export const NOTES = 5;

export type Drop = P & { id: number; tags: number; head: boolean };
export type Shared = {
  /** 시작할 때 있던 자리들 (순서 = 모습) · 끊긴 자리 */
  seats: number[]; left: number[];
  /** 놓아야 할 이름표 수 · 미술실 악보 = 피아노 답 · 보건실의 멈춘 시계 = 교무실 시계 답 */
  need: number; score: Mark[]; time: [number, number];
  /** 뒤질 수 있는 곳 · 이름표가 있는 곳 · 모형 머리가 있는 곳 · 이미 한 것 */
  places: string[]; tagsAt: string[]; headAt: string; done: string[];
  /** 지닌 이름표 [자리, 수] · 머리를 든 자리 (-1 아무도) */
  held: [number, number][]; head: number;
  /** 떨어뜨린 것 */
  drops: Drop[]; nextDrop: number;
  /** 아이가 앉은 책상 */
  kids: number[];
  /** 앉혀진 사람 [자리, 책상] · 스스로 깨 본 사람 · 나간 사람 */
  cells: [number, number][]; waked: number[]; out: number[];
  /** 첫 이름표를 얻은 때 · 종이 친 때 (-1 아직) */
  first: number; bell: number;
  over: boolean;
};

/** 남이 보내 주는 모습 */
export type Pose = P & { ang: number; lamp: boolean; running: boolean; moving: boolean; look: boolean; busy: string | null };

const START: readonly P[] = [{ x: 104, y: 128 }, { x: 276, y: 128 }, { x: 150, y: 192 }, { x: 214, y: 192 }];
export const startOf = (i: number): P => ({ ...START[Math.max(0, i) % START.length] });

const shuffle = <T>(list: readonly T[], rnd: () => number): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export function newShared(seats: number[], rnd: () => number = Math.random): Shared {
  const n = seats.length;
  const places = shuffle(SEARCHES, rnd).slice(0, Math.min(SEARCHES.length, 3 + n * 2));
  // 같은 음이 셋 이어지지 않게
  const score: Mark[] = [];
  while (score.length < NOTES) {
    const m = MARKS[Math.floor(rnd() * MARKS.length)];
    if (score.at(-1) !== m || score.at(-2) !== m) score.push(m);
  }
  return {
    seats, left: [], need: PUZZLES + n, score, time: [1 + Math.floor(rnd() * 11), 5 * (1 + Math.floor(rnd() * 11))],
    places, headAt: places[0], tagsAt: places.slice(1, 1 + n), done: [], held: [], head: -1, drops: [], nextDrop: 1,
    kids: [], cells: [], waked: [], out: [], first: -1, bell: -1, over: false,
  };
}

/** 기기가 앞장에게 부탁하는 일 */
export type Deed =
  | { a: "search"; id: string } | { a: "play"; n: Mark[] } | { a: "time"; h: number; m: number } | { a: "model" }
  | { a: "desk"; i: number } | { a: "pick"; id: number } | { a: "wake"; w: number } | { a: "self" } | { a: "leave" };
/** 일이 된 뒤 모두가 알 것 */
export type News = "tag" | "head" | "nothing" | "piano" | "clock" | "model" | "wrong" | "hung" | "pick" | "bell" | "caught" | "freed" | "out" | "over";

export const deskOf = (s: Shared, seat: number): number => s.cells.find(([w]) => w === seat)?.[1] ?? -1;
export const tagsOf = (s: Shared, seat: number): number => s.held.find(([w]) => w === seat)?.[1] ?? 0;
/** 아직 이어져 있는 사람 · 학교 안을 다닐 수 있는 사람 */
export const present = (s: Shared): number[] => s.seats.filter((w) => !s.left.includes(w));
export const loose = (s: Shared): number[] => present(s).filter((w) => !s.out.includes(w) && deskOf(s, w) < 0);
export const doorOpen = (s: Shared, clock: number): boolean => s.bell >= 0 && clock > s.bell + OPEN_AFTER;

const give = (s: Shared, who: number, n: number): void => {
  const had = tagsOf(s, who);
  s.held = [...s.held.filter(([w]) => w !== who), [who, had + n]];
};
function earn(s: Shared, who: number, id: string, clock: number, n: News): News {
  s.done.push(id);
  give(s, who, 1);
  if (s.first < 0) s.first = clock;
  return n;
}

/** 스스로 깰 수 있나: 한 판에 한 번, 깨워 줄 친구가 없으면 두 번 */
export const canWake = (s: Shared, who: number): boolean => s.waked.filter((w) => w === who).length < (present(s).length > 1 ? 1 : 2);

/** 부탁받은 일을 판에 적는다 (앞장만). 바뀐 것이 없으면 null */
export function doDeed(s: Shared, who: number, d: Deed, clock: number, pose: Pose): News | null {
  if (s.over) return null;
  if (d.a === "self") {
    if (deskOf(s, who) < 0 || !canWake(s, who)) return null;
    s.waked.push(who);
    s.cells = s.cells.filter(([w]) => w !== who);
    return "freed";
  }
  if (!loose(s).includes(who)) return null;
  const close = (q: { x: number; y: number; r: number } | undefined) => !!q && dist(q, pose) < q.r + 40;
  const at = (id: string) => close(spotOf(id));
  switch (d.a) {
    case "search":
      if (!s.places.includes(d.id) || s.done.includes(d.id) || !at(d.id)) return null;
      if (s.tagsAt.includes(d.id)) return earn(s, who, d.id, clock, "tag");
      s.done.push(d.id);
      if (d.id !== s.headAt) return "nothing";
      s.head = who;
      return "head";
    case "play":
      if (s.done.includes("piano") || !at("piano")) return null;
      return d.n.length === s.score.length && d.n.every((m, i) => m === s.score[i]) ? earn(s, who, "piano", clock, "piano") : "wrong";
    case "time":
      if (s.done.includes("clock") || !at("clock")) return null;
      return d.h === s.time[0] && d.m === s.time[1] ? earn(s, who, "clock", clock, "clock") : "wrong";
    case "model":
      if (s.done.includes("model") || s.head !== who || !at("model")) return null;
      s.head = -1;
      return earn(s, who, "model", clock, "model");
    case "desk": {
      if (!(d.i in DESKS) || s.kids.includes(d.i) || s.cells.some(([, i]) => i === d.i) || !tagsOf(s, who) || !at(`desk-${d.i}`)) return null;
      give(s, who, -1);
      s.kids.push(d.i);
      if (s.kids.length < s.need) return "hung";
      s.bell = clock;
      return "bell";
    }
    case "pick": {
      const q = s.drops.find((o) => o.id === d.id);
      if (!q || !close({ ...q, r: 30 })) return null;
      s.drops = s.drops.filter((o) => o !== q);
      if (q.tags) give(s, who, q.tags);
      if (q.head) s.head = who;
      return "pick";
    }
    case "wake": {
      const i = deskOf(s, d.w);
      if (i < 0 || !close({ ...chairOf(i), r: 34 })) return null;
      s.cells = s.cells.filter(([w]) => w !== d.w);
      return "freed";
    }
    case "leave":
      if (!doorOpen(s, clock) || !at("exit")) return null;
      s.out.push(who);
      return "out";
  }
}

/** 지닌 것을 그 자리에 떨어뜨린다 (잡힘 · 끊김) */
export function dropAll(s: Shared, who: number, at: P): void {
  const tags = tagsOf(s, who), head = s.head === who;
  s.held = s.held.filter(([w]) => w !== who);
  if (head) s.head = -1;
  if (tags || head) s.drops.push({ id: s.nextDrop++, x: Math.round(at.x), y: Math.round(at.y), tags, head });
}
/** 잡힌 사람을 빈 책상에 앉힌다 */
export function seatDown(s: Shared, who: number, at: P): void {
  dropAll(s, who, at);
  const free = DESKS.map((_, i) => i).filter((i) => !(s.bell < 0 && s.kids.includes(i)) && !s.cells.some(([, j]) => j === i));
  s.cells.push([who, free[Math.floor(Math.random() * free.length)] ?? 0]);
}
/** 때가 되어 저절로 끝나는 것 (앞장만). 다니는 사람도, 스스로 깰 수 있는 사람도 없으면 끝 */
export function settle(s: Shared, clock: number): News | null {
  if (s.over) return null;
  const hope = s.cells.some(([w]) => present(s).includes(w) && canWake(s, w));
  if ((loose(s).length || hope) && !(s.bell >= 0 && clock > s.bell + OPEN_AFTER + DOOR_STAY)) return null;
  s.over = true;
  return "over";
}
/** 앉혀진 친구 · 떨어진 것은 판이 바뀔 때마다 자리가 생긴다 */
export const seatSpot = (w: number, desk: number): Spot => ({ id: `seat-${w}`, kind: "seat", room: "class", r: 34, ...chairOf(desk), y: chairOf(desk).y + 14 });
export const dropSpot = (d: Drop): Spot => ({ id: `drop-${d.id}`, kind: "drop", room: "corr", r: 30, x: d.x, y: d.y });
