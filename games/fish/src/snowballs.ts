import { BLOB_R } from "@party/art/size";
import { memo, mix, unit } from "./ambient";
import { onDeck } from "./decks";
import { groundAt, inMap } from "./island";
import { area } from "./isle/area";
import type { Vec } from "./types";
import { seeded, walkable, zoneAt } from "./world";

/**
 * 눈덩이 규칙 (서버도 씀). 작은 눈덩이는 씨앗+시계로 눈밭에 생겨 모두에게 같은 자리에 보인다.
 * 주우면 던지는 눈 (장난: 돈·낚시에 영향 없음), 몸으로 밀면 구르며 커지고, 다 큰 둘이 부딪히면 눈사람이 된다.
 * 서버 심판 villagesnow.ts, 내 화면 snowctl.ts, 그림 snowart.ts
 */

/** 눈덩이: 이름표 (생긴 자리 "s:칸:번째"), 바닥 자리, 반지름 */
export type SnowBall = Vec & { id: string; r: number };
/** 만든 눈사람: 바닥 자리, 몸통 · 머리 반지름 (굴린 두 눈덩이 크기 그대로), 차림 번호 (snowart.ts) */
export type Snowman = Vec & { r: number; h: number; k: number };
export type SnowState = { balls: SnowBall[]; men: Snowman[] };

/** 처음 크기 · 주울 수 있는 크기 · 눈사람이 되는 크기 · 가장 큰 크기 */
export const SMALL = 9;
export const PICK_MAX = 13;
export const BIG = 18;
export const TOP = 34;
/** 눈밭에서 1px 구를 때 커지는 만큼 */
const GROW = 0.008;
/** 굴린 눈덩이 · 눈사람은 이만큼까지: 넘으면 오래된 것부터 사라진다 */
export const BALL_MAX = 12;
export const MAN_MAX = 10;
/** 눈사람 차림 가짓수 */
export const MAN_KINDS = 5;
/** 줍기 버튼이 뜨는 거리 (발에서) */
export const SNOW_REACH = 46;

/** 생기는 칸 수, 한 생 길이 (초), 그중 놓여 있는 몫 */
const SLOTS = 24;
const LIFE: readonly [number, number] = [170, 280];
const STAY = 0.6;
/** 주운·굴린 이름표를 서버가 기억할 시간 (한 생보다 길게, ms) */
export const SNOW_KEEP = LIFE[1] * 1000 + 10_000;

/** 눈덩이가 있을 수 있는 바닥 (사람이 걸을 수 있는 곳과 같다) */
export const ballFits = (p: Vec) => inMap(p) && walkable({ x: p.x, y: p.y - BLOB_R });
/** 물에 빠지는 자리 */
export const ballSinks = (p: Vec) => !ballFits(p) && zoneAt(p) !== null;
/** from 에서 to 로 구른 뒤 크기 (눈밭에서만 커진다) */
export const rolled = (r: number, from: Vec, to: Vec): number =>
  groundAt(to) === "snow" && !onDeck(to) ? Math.max(r, Math.min(TOP, r + Math.hypot(to.x - from.x, to.y - from.y) * GROW)) : r;
/** 부딪혀 눈사람이 되는 두 눈덩이인가 */
export const merges = (a: SnowBall, b: SnowBall) => a.r >= BIG && b.r >= BIG && Math.hypot(a.x - b.x, (a.y - b.y) * 1.25) < (a.r + b.r) * 0.85;

const spots = memo((key: string): Vec | null => {
  const [seed, k, c] = key.split(":").map(Number), rnd = seeded(mix(seed, 53, k, c)), b = area("hull").box;
  for (let i = 0; i < 60; i++) {
    const p = { x: Math.round(b.x0 + rnd() * (b.x1 - b.x0)), y: Math.round(b.y0 + rnd() * (b.y1 - b.y0)) };
    if (groundAt(p) === "snow" && !onDeck(p, 10) && ballFits(p)) return p;
  }
  return null;
});
function spawnAt(seed: number, k: number, t: number): SnowBall | null {
  const L = LIFE[0] + unit(seed, 51, k) * (LIFE[1] - LIFE[0]), at = t + unit(seed, 52, k) * L, c = Math.floor(at / L);
  if (at - c * L > L * STAY) return null;
  const p = spots(`${seed}:${k}:${c}`);
  return p && { id: `s:${k}:${c}`, x: p.x, y: p.y, r: SMALL };
}
/** 지금 놓여 있는 작은 눈덩이들 */
export const snowSpawns = (seed: number, t: number): SnowBall[] => Array.from({ length: SLOTS }, (_, k) => spawnAt(seed, k, t)).filter((b) => b !== null);
/** 이 이름표가 지금 놓여 있으면 그것 */
export function snowByKey(seed: number, id: string, t: number): SnowBall | null {
  const m = /^s:(\d{1,2}):(-?\d{1,9})$/.exec(id);
  const b = m && Number(m[1]) < SLOTS ? spawnAt(seed, Number(m[1]), t) : null;
  return b?.id === id ? b : null;
}

/** 방이 저장해 둔 것 읽기 (모양이 틀린 것은 버린다) */
export function loadSnow(v: unknown): SnowState {
  const s = v as Partial<SnowState> | undefined;
  const ok = (o: Vec & { r: number }) => !!o && [o.x, o.y, o.r].every(Number.isFinite) && inMap(o) && o.r >= SMALL && o.r <= TOP;
  const list = <T extends Vec & { r: number }>(l: T[] | undefined, max: number) => (Array.isArray(l) ? l.filter(ok).slice(-max) : []);
  return { balls: list(s?.balls, BALL_MAX).filter((b) => typeof b.id === "string"), men: list(s?.men, MAN_MAX).map((m) => ({
    // 머리 크기·차림을 안 적던 저장은 예전 모습에 가깝게
    x: m.x, y: m.y, r: m.r, h: m.h >= SMALL && m.h <= TOP ? m.h : m.r * 0.76, k: Number.isInteger(m.k) && m.k >= 0 && m.k < MAN_KINDS ? m.k : 0,
  })) };
}
