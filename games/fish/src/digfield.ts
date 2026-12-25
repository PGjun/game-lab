import { BLOB_R } from "@party/art/size";
import type { DigZone } from "./digs";
import { onDeck } from "./decks";
import { groundAt } from "./island";
import { area } from "./isle/area";
import type { Vec } from "./types";
import { walkable } from "./world";

/**
 * 금속탐지기로 파는 곳 · 묻힌 자리 (서버 · 기기가 같이 쓴다, DOM 없음).
 * 파는 곳은 섬 전체의 모래사장 · 잔디 (눈 덮인 땅도, 길 · 광장 · 부두 · 잔교 빼고).
 * 묻힌 자리는 사람마다 하루치 (Save.buried, 서버가 정해 저장한다): 앞 ZONE_N[0] 개는 모래사장, 나머지는 잔디.
 * 자리마다 신호가 닿는 거리(깊이)만 정해져 있고, 무엇이 나올지는 팔 때 서버가 굴린다 (저장을 봐도 금괴 자리를 알 수 없게).
 * 파낸 자리는 빈 칸 [0, 0, 0] 이 되고, 다음 날(한국·일본 자정, Save.digDay) 새로 하루치가 묻힌다 (villagedig.ts).
 * 늘 들고 다닐 돈벌이가 아니라 하루 한 번 운을 보는 놀이: 다 못 찾아도 된다.
 */

/** 묻힌 자리 하나: x, y, 신호가 닿는 거리 */
export type Buried = [number, number, number];

/** 곳마다 하루에 묻는 수 (모래사장 · 잔디) */
export const ZONE_N: readonly [number, number] = [14, 16];
export const DIG_SPOTS = ZONE_N[0] + ZONE_N[1];
/** 묻을 자리를 고르는 네모: 섬 전체 */
const BOX = area("land").box;
/** 묻힌 것끼리 떨어진 거리 · 묻을 때 사람에게서 떨어진 거리 */
const APART = 45;
const AWAY = 80;
/** 신호가 닿는 거리 (깊이)와 몫: 깊을수록 가까이 가야 운다 */
const REACH: readonly [number, number][] = [[110, 60], [90, 16], [80, 10], [70, 8], [60, 6]];
/** 파서 나오는 거리 · "아깝다" 거리 */
export const HIT = 10;
export const NEAR_MISS = 24;
/** 탐지기 머리 자리 (몸 가운데에서, 오른손일 때): 발 옆 바닥. 서버는 판 자리가 사람에게서 이만큼 안인지 본다 */
export const COIL = { dx: 16, dy: BLOB_R + 1 };
export const COIL_SLACK = 14;

/** 길 · 광장에서 이만큼 떨어져야 잔디다 */
const PATH_GAP = 14;
const sandy = (p: Vec) => groundAt(p) === "sand" && !onDeck(p) && walkable(p);
const grassy = (p: Vec) => !onDeck(p) && walkable(p) && [[0, 0], [PATH_GAP, 0], [-PATH_GAP, 0], [0, PATH_GAP], [0, -PATH_GAP]].every(([dx, dy]) => {
  const g = groundAt({ x: p.x + dx, y: p.y + dy });
  return g === "grass" || g === "snow";
});

/** 팔 수 있는 곳: 0 모래사장 · 1 잔디 · null 못 판다 */
export const digZone = (p: Vec): DigZone | null => (sandy(p) ? 0 : grassy(p) ? 1 : null);
/** 그 자리 위에 탐지기 머리를 댈 수 있나 (왼손 · 오른손 어느 쪽이든 사람이 설 자리가 있다) */
const standable = (p: Vec) => walkable({ x: p.x - COIL.dx, y: p.y - COIL.dy }) || walkable({ x: p.x + COIL.dx, y: p.y - COIL.dy });
/** 묻을 수 있는 자리: 그 곳 땅이고 사람이 머리를 댈 수 있다 */
const buryOk = (p: Vec, z: DigZone) => digZone(p) === z && standable(p);
/** 묻힌 자리 i 의 곳 */
export const zoneOf = (i: number): DigZone => (i < ZONE_N[0] ? 0 : 1);

/** 자리 i 에 새로 하나 묻는다 (그 곳 땅 아무 데나, 다른 것 · away 와 떨어진 곳). 못 찾으면 false */
function buryOne(list: Buried[], i: number, rand: () => number, away: Vec | null): boolean {
  const z = zoneOf(i);
  for (let n = 0; n < 400; n++) {
    const p = { x: Math.round(BOX.x0 + rand() * (BOX.x1 - BOX.x0)), y: Math.round(BOX.y0 + rand() * (BOX.y1 - BOX.y0)) };
    if (!buryOk(p, z)) continue;
    if (list.some((b, j) => j !== i && b && Math.hypot(b[0] - p.x, b[1] - p.y) < APART)) continue;
    if (away && Math.hypot(p.x - away.x, p.y - away.y) < AWAY) continue;
    let left = rand() * REACH.reduce((s, [, w]) => s + w, 0);
    const reach = REACH.find(([, w]) => (left -= w) < 0)?.[0] ?? REACH[0][0];
    list[i] = [p.x, p.y, reach];
    return true;
  }
  return false;
}

/** 자리가 말이 되나 (저장에서 읽을 때 · 지도가 바뀌었을 때) */
const spotOk = (b: unknown, i: number): b is Buried =>
  Array.isArray(b) && b.length === 3 && b.every((v) => Number.isInteger(v)) && REACH.some(([r]) => r === b[2]) && buryOk({ x: b[0], y: b[1] }, zoneOf(i));

/** 저장에서 읽기: 말이 되는 자리만 (파낸 자리 · 지도가 바뀌어 못 쓰는 자리는 빈 칸, 다음 날 새로 묻힌다) */
export const loadBuried = (v: unknown): Buried[] =>
  Array.isArray(v) ? v.slice(0, DIG_SPOTS).map((b, i): Buried => (spotOk(b, i) ? [b[0], b[1], b[2]] : [0, 0, 0])) : [];

/** 하루치를 새로 묻는다 (서버, 새 날 · 탐지기를 산 때). away: 그때 사람 자리 (발밑에 안 묻게) */
export function buryDay(rand: () => number, away: Vec | null): Buried[] {
  const list: Buried[] = [];
  for (let i = 0; i < DIG_SPOTS; i++) if (!buryOne(list, i, rand, away)) list[i] = [0, 0, 0];
  return list;
}

/** 판 자리에서 HIT 안의 묻힌 자리 번호 (없으면 -1) */
export function hitAt(list: readonly Buried[], p: Vec): number {
  let best = -1;
  let bd = HIT;
  list.forEach((b, i) => {
    if (!b[2]) return;
    const d = Math.hypot(b[0] - p.x, b[1] - p.y);
    if (d <= bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** 가장 가까운 묻힌 자리까지 거리 */
export const nearestBuried = (list: readonly Buried[], p: Vec) =>
  list.reduce((m, b) => (b[2] ? Math.min(m, Math.hypot(b[0] - p.x, b[1] - p.y)) : m), Infinity);
