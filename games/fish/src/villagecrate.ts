import { hullDist, type Boat } from "./boats";
import { CRATE_REACH, CRATE_STAY, crateLoot, crateTrack, openedKey, openLeft, takenKey, type OpenCrate } from "./crates";
import { bagFull } from "./economy";
import type { Mate, Out } from "./village";
import type { NoWhy, Vec } from "./types";
import { NEAR_SLACK } from "./villagemove";

/**
 * 먼바다 나무 상자 서버 심판 (village.ts 가 부른다, 타이머 없음: 메시지가 올 때만 셈한다).
 * 연 상자 · 가라앉는 때 · 담은 칸은 잡힌 것 목록(caught, 방이 저장)에 적어 방이 잠들어도 남는다.
 * 누가 창을 열고 있는지만 메모리 (잊으면 연 채 남는 시간 CRATE_HOLD 가 지나 가라앉는다).
 */

/** 연 상자 · 담은 칸 이름표를 기억하는 시간 (ms): 한 생보다 길게 */
const KEEP = 6 * 60_000;
/** 같은 사람이 이보다 자주 열거나 담을 수 없다 (초) */
const GAP = 0.3;

export function createCrateJudge(o: {
  seed: number;
  clock: (now: number) => number;
  caught: Map<string, number>;
  remember: (key: string, now: number, keep: number) => void;
  mates: Map<number, Mate>;
  no: (seat: number, why: NoWhy, key?: string) => Out[];
  changed: (seat: number, m: Mate) => Out;
  boatOf: (seat: number) => Boat | null | undefined;
}) {
  const { caught, remember, no } = o;
  /** 창을 연 사람들 (상자마다) */
  const openers = new Map<string, Set<number>>();

  /** 지금 있는 상자: 자리, 연 상자면 가라앉는 때 (ms) */
  function live(key: string, now: number): { at: Vec; until: number | null; tr: { u: number; stay: number } } | null {
    const tr = crateTrack(o.seed, key, o.clock(now));
    if (!tr) return null;
    const until = caught.get(openedKey(key));
    if (until !== undefined) return until > now ? { at: tr, until, tr } : null;
    // 연 적이 있고 가라앉았다
    if (caught.has(key)) return null;
    return tr.u <= tr.stay ? { at: tr, until: null, tr } : null;
  }
  const reach = (seat: number, at: Vec) => {
    const b = o.boatOf(seat);
    return !!b && hullDist(b.kind, b, at) <= CRATE_REACH + NEAR_SLACK;
  };
  const view = (key: string, until: number, now: number): OpenCrate => ({
    key,
    left: Math.max(0, (until - now) / 1000),
    taken: crateLoot(o.seed, key).flatMap((_, i) => (caught.has(takenKey(key, i)) ? [i] : [])),
  });
  const tell = (key: string, until: number, now: number, who?: number): Out => ({ to: "all", m: { k: "crate", ...view(key, until, now), who } });

  return {
    /** 상자 열기: 처음이면 모두에게 열린 채 CRATE_HOLD 동안, 다시 열면 그만큼 다시 */
    open(seat: number, m: Mate, key: unknown, now: number): Out[] {
      if (typeof key !== "string") return no(seat, "bad", "crate");
      if (now - m.pickAt < GAP * 1000) return no(seat, "fast", "crate");
      const c = live(key, now);
      if (!c) return no(seat, "gone", "crate");
      if (!reach(seat, c.at)) return no(seat, "far", "crate");
      const left = openLeft(c.tr);
      if (left < 1) return no(seat, "gone", "crate");
      m.pickAt = now;
      if (!caught.has(key)) remember(key, now, KEEP);
      remember(openedKey(key), now, left * 1000);
      let set = openers.get(key);
      if (!set) openers.set(key, (set = new Set()));
      set.add(seat);
      return [tell(key, now + left * 1000, now, seat)];
    },
    /** 칸 i 담기 (연 상자, 뱃전 곁, 아무도 안 담은 칸) */
    take(seat: number, m: Mate, key: unknown, i: unknown, now: number): Out[] {
      if (typeof key !== "string" || !Number.isInteger(i)) return no(seat, "bad", "crate");
      if (now - m.pickAt < GAP * 1000) return no(seat, "fast", "crate");
      if (bagFull(m.save)) return no(seat, "full", "crate");
      const c = live(key, now);
      if (!c || c.until === null) return no(seat, "gone", "crate");
      if (!reach(seat, c.at)) return no(seat, "far", "crate");
      const loot = crateLoot(o.seed, key);
      const n = i as number;
      if (n < 0 || n >= loot.length) return no(seat, "bad", "crate");
      if (caught.has(takenKey(key, n))) return no(seat, "taken", "crate");
      m.pickAt = now;
      remember(takenKey(key, n), now, KEEP);
      m.save.bag.push({ sp: loot[n], size: 0, dig: true });
      return [o.changed(seat, m), tell(key, c.until, now)];
    },
    /** 창 닫기: 연 사람이 다 닫으면 CRATE_STAY 초 뒤 가라앉는다 */
    close(seat: number, key: unknown, now: number): Out[] {
      if (typeof key !== "string") return [];
      const set = openers.get(key);
      set?.delete(seat);
      if (set && [...set].some((s) => o.mates.has(s))) return [];
      openers.delete(key);
      const c = live(key, now);
      if (!c || c.until === null) return [];
      const until = Math.min(c.until, now + CRATE_STAY * 1000);
      remember(openedKey(key), now, until - now);
      return [tell(key, until, now)];
    },
    /** 들어온 사람에게: 지금 열린 상자들 */
    list(now: number): OpenCrate[] {
      const out: OpenCrate[] = [];
      for (const [k, until] of caught) if (k.endsWith("/o") && until > now) out.push(view(k.slice(0, -2), until, now));
      return out;
    },
  };
}
