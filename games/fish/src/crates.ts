import { memo, mix, unit } from "./ambient";
import { DIGS } from "./digs";
import type { Vec } from "./types";
import { fishStart, insideZone, seeded } from "./world";

/**
 * 먼바다 나무 상자 (표류물): 물고기·줍는 것처럼 마을 씨앗과 시계로 자리·속 물건이 정해진다 (서버도 쓴다, 화면 없이).
 * 배를 세우고 뱃전에서 열면 창이 열리고, 칸을 누르면 가방에 담긴다 (서버가 확인).
 * 연 상자는 모두에게 열린 채로 남고, 연 사람이 다 닫으면 CRATE_STAY 초 뒤 가라앉는다 (열어 둔 채면 CRATE_HOLD 초까지).
 * 이름표: c:자리:생. 서버는 잡힌 것 목록에 연 상자(`이름표`), 가라앉는 때(`이름표/o`), 담은 칸(`이름표/칸`)을 적는다 (villagecrate.ts).
 */

/** 먼바다에 상자가 떠 있는 자리 수 · 한 생 길이 (초) · 그중 떠 있는 몫 · 흘러가는 빠르기 (px/초) */
const SLOTS = 4;
const LIFE: [number, number] = [165, 264];
const STAY = 0.5;
const DRIFT_SPEED = 3;
/** 닫은 뒤 남는 시간 · 열어 둔 채 남는 시간 (초) · 열 수 있는 거리 (탄 배가 물에 닿는 네모 가장자리에서) */
export const CRATE_STAY = 10;
export const CRATE_HOLD = 60;
export const CRATE_REACH = 40;
/** 속 물건 수 (1 ~ 4) */
const COUNT: [number, number] = [1, 4];
/** 칸마다 나올 몫 (DIGS 번호, 몫): 잡템 대부분, 운 좋으면 낡은 동전 · 낡은 은화 · 해적주화 */
const dig = (ko: string) => DIGS.findIndex((d) => d.name.ko === ko);
export const CRATE_ODDS: readonly (readonly [number, number])[] = [
  ...["밧줄 뭉치", "낡은 장화", "깨진 랜턴", "돛천 조각", "녹슨 열쇠"].map((n) => [dig(n), 82 / 5] as const),
  [dig("낡은 동전"), 10],
  [dig("낡은 은화"), 6],
  [dig("해적주화"), 2],
];
const ODDS_SUM = CRATE_ODDS.reduce((s, [, w]) => s + w, 0);
/** 귀한 정도 (드러나는 시간 · 테두리): 0 잡템 · 1 동전 · 2 은화 · 3 해적주화 */
export const crateTier = (sp: number) => Math.max(0, CRATE_ODDS.findIndex(([k]) => k === sp) - 4);

/** 떠 있는 상자. age: 떠 있은 지, left: 사라지기까지 (초) */
export type Crate = Vec & { key: string; age: number; left: number };

const slotOf = (seed: number, k: number) => {
  const L = LIFE[0] + unit(seed, 31, k) * (LIFE[1] - LIFE[0]);
  return { L, off: unit(seed, 32, k) * L };
};
/** 흘러가는 쪽 (sin·cos 대신 표로, 길이 1) */
const DIRS = [[1, 0], [0.8, 0.6], [0.6, -0.8], [0, 1], [-0.8, 0.6], [0.8, -0.6]];

type Life = { a: Vec; b: Vec };
const lives = new Map<number, (key: string) => Life>();
function lifeOf(seed: number, k: number, c: number): Life {
  let get = lives.get(seed);
  if (!get) {
    if (lives.size > 4) lives.clear();
    lives.set(seed, (get = memo((key) => {
      const [, kk, cc] = key.split(":").map(Number);
      const rnd = seeded(mix(seed, 33, kk, cc));
      const p = fishStart("open", rnd, rnd);
      const a = { x: Math.round(p.x), y: Math.round(p.y) };
      const [dx, dy] = DIRS[Math.floor(rnd() * DIRS.length)];
      const d = DRIFT_SPEED * slotOf(seed, kk).L * STAY;
      // 끝과 가운데가 먼바다 안인 쪽으로만 흘러간다 (없으면 제자리)
      for (const s of [1, -1]) {
        const b = { x: Math.round(a.x + dx * d * s), y: Math.round(a.y + dy * d * s) };
        if (insideZone("open", b) && insideZone("open", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })) return { a, b };
      }
      return { a, b: a };
    }, 32)));
  }
  return get(`c:${k}:${c}`);
}

/** 한 생의 자리: 생이 시작한 지 u 초, 떠 있는 길이 stay. 흘러가다 끝에서 멈춘다 (열린 채 남은 상자) */
function track(seed: number, k: number, c: number, t: number): Crate & { u: number; stay: number } {
  const { L, off } = slotOf(seed, k);
  const u = t + off - c * L;
  const stay = L * STAY;
  const { a, b } = lifeOf(seed, k, c);
  const f = Math.max(0, Math.min(1, u / stay));
  return { key: `c:${k}:${c}`, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, age: u, left: stay - u, u, stay };
}

/** 지금 저절로 떠 있는 상자 모두 (연 것 · 가라앉은 것을 거르는 것은 부르는 쪽) */
export function cratesAt(seed: number, t: number): Crate[] {
  const out: Crate[] = [];
  for (let k = 0; k < SLOTS; k++) {
    const { L, off } = slotOf(seed, k);
    const c = Math.floor((t + off) / L);
    const tr = track(seed, k, c, t);
    if (tr.u <= tr.stay) out.push(tr);
  }
  return out;
}

/** 이름표의 상자가 지금 있을 자리 (생이 시작 안 했거나, 연 채 남을 수 있는 때 CRATE_HOLD 까지 지났으면 null) */
export function crateTrack(seed: number, key: string, t: number): (Crate & { u: number; stay: number }) | null {
  const m = /^c:(\d):(-?\d{1,9})$/.exec(key);
  if (!m || Number(m[1]) >= SLOTS) return null;
  const tr = track(seed, Number(m[1]), Number(m[2]), t);
  return tr.u < 0 || tr.u > tr.stay + CRATE_HOLD ? null : tr;
}

/** 열면 남는 시간 (초): 처음엔 CRATE_HOLD, 다시 열 때는 한 생이 끝나기 전까지만 (다음 생과 안 겹치게) */
export const openLeft = (tr: { u: number; stay: number }) => Math.min(CRATE_HOLD, tr.stay + CRATE_HOLD - tr.u);

/** 상자 속 물건 (DIGS 번호들, 1~4개): 이름표마다 정해져 있다 */
export function crateLoot(seed: number, key: string): number[] {
  const rnd = seeded(mix(seed, 34, ...key.slice(2).split(":").map(Number)));
  const n = COUNT[0] + Math.floor(rnd() * (COUNT[1] - COUNT[0] + 1));
  return Array.from({ length: n }, () => {
    let r = rnd() * ODDS_SUM;
    for (const [sp, w] of CRATE_ODDS) if ((r -= w) < 0) return sp;
    return CRATE_ODDS[0][0];
  });
}

/** 담은 칸 · 열린 표시 이름표 (잡힌 것 목록) */
export const takenKey = (key: string, i: number) => `${key}/${i}`;
export const openedKey = (key: string) => `${key}/o`;

/** 열린 상자 (모두가 같이 본다): 가라앉기까지 (초), 담긴 칸 번호 */
export type OpenCrate = { key: string; left: number; taken: number[] };
