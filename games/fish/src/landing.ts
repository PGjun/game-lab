import { PICK_TIME } from "./crowd";
import type { DexRec } from "./dex";
import { isFish, shadowLen, type Catch, type Vec } from "./types";
import { HINT_T } from "./detector";
import { digRank } from "./digs";

/**
 * 잡은 것이 손에 들리기까지 (화면에서만): 물고기는 찌에서 손으로 끌려 올라오고,
 * 곤충은 잠깐 뒤에, 주운 것은 앉아서 줍고 일어난 뒤에 든다 (잡자마자 손에 있으면 어색해서)
 */
const REEL_TIME = 0.8;
const NET_DELAY = 0.35;
const PICK_DELAY = PICK_TIME;
/** 끌려 올라올 때 포물선 높이 */
const ARC = 46;

/** up: 숙련 효과로 한 등급 위 물고기가 됨 (rank.ts) */
type Landing = { who: number; c: Catch; rec: DexRec; up: boolean; from: Vec | null; t: number; time: number };
type Landed = { who: number; c: Catch; rec: DexRec; up: boolean };
/** 끌려 오는 물고기 하나 (그릴 자리, 기울기) */
export type Reeling = { sp: number; v?: number; shine?: true; len: number; x: number; y: number; a: number };

export function createLanding() {
  let list: Landing[] = [];
  return {
    /** from: 물고기를 문 찌 (없으면 끌려 오는 모습 없이 잠깐 뒤에 든다) · rec: 잡은 사람 도감에 처음·최고 · up: 등급업 */
    add(who: number, c: Catch, rec: DexRec, from: Vec | null, up = false) {
      const fish = isFish(c);
      // 파낸 것: 판 사람이 예고를 보는 만큼 뒤에 든다 (detector.ts)
      const time = c.dig ? HINT_T[digRank(c.sp)] : c.find ? PICK_DELAY : fish && from ? REEL_TIME : NET_DELAY;
      list.push({ who, c, rec, up, from: fish ? from : null, t: 0, time });
    },
    /** 그 사람이 손에 들 것이 아직 오는 중인가 */
    has: (who: number) => list.some((l) => l.who === who),
    /** 손에 들 때가 된 것들 */
    update(dt: number): Landed[] {
      const done: Landed[] = [];
      list = list.filter((l) => {
        if ((l.t += dt) < l.time) return true;
        done.push({ who: l.who, c: l.c, rec: l.rec, up: l.up });
        return false;
      });
      return done;
    },
    /** 지금 끌려 오는 물고기들. hand: 그 사람의 손 자리 */
    reeling(hand: (who: number) => Vec | null, t: number): Reeling[] {
      const out: Reeling[] = [];
      for (const l of list) {
        const to = l.from && hand(l.who);
        if (!l.from || !to) continue;
        const k = l.t / l.time;
        const e = k * k * (3 - 2 * k);
        out.push({
          sp: l.c.sp,
          v: l.c.v,
          shine: l.c.shine,
          len: shadowLen(l.c.size),
          x: l.from.x + (to.x - l.from.x) * e,
          y: l.from.y + (to.y - l.from.y) * e - Math.sin(k * Math.PI) * ARC,
          // 머리를 위로 매달려 파닥인다
          a: -Math.PI / 2 + Math.sin(t * 26) * 0.45,
        });
      }
      return out;
    },
    /** 판이 바뀌면 비운다 */
    clear() {
      list = [];
    },
  };
}
