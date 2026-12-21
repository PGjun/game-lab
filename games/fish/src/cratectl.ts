import { CRATE_REACH, cratesAt, crateTrack, type Crate, type OpenCrate } from "./crates";
import type { Vec } from "./types";

/** 바다에 보이는 상자: 열린 상자면 open, 가라앉기까지 남은 시간 sink (초, 연 상자만) */
export type SeaCrate = Crate & { open: boolean; sink: number | null };

/**
 * 내 화면의 나무 상자: 씨앗으로 정해진 상자 + 서버가 알려 준 연 상자 (가라앉는 때 · 담긴 칸).
 * 한 번 연 상자는 가라앉으면 다시 안 보인다 (들어올 때 잡힌 것 목록으로 안다).
 */
export function createCrates() {
  /** 연 상자: 가라앉는 때 (performance ms), 담긴 칸 */
  const opened = new Map<string, { until: number; taken: number[] }>();
  /** 연 적이 있는 상자 */
  const touched = new Set<string>();
  return {
    /** 들어왔을 때: 잡힌 것 목록 · 지금 열린 상자들 */
    sync(caught: readonly string[], list: readonly OpenCrate[]) {
      opened.clear();
      touched.clear();
      for (const k of caught) if (/^c:\d:-?\d+$/.test(k)) touched.add(k);
      for (const c of list) this.set(c);
    },
    set(c: OpenCrate) {
      touched.add(c.key);
      opened.set(c.key, { until: performance.now() + c.left * 1000, taken: c.taken });
    },
    taken: (key: string) => opened.get(key)?.taken ?? [],
    /** 지금 바다에 있는 상자 */
    list(seed: number, t: number): SeaCrate[] {
      const now = performance.now();
      const out: SeaCrate[] = [];
      for (const [k, s] of opened) {
        if (s.until <= now) {
          opened.delete(k);
          continue;
        }
        const tr = crateTrack(seed, k, t);
        if (tr) out.push({ key: k, x: tr.x, y: tr.y, age: tr.age, left: tr.left, open: true, sink: (s.until - now) / 1000 });
      }
      for (const c of cratesAt(seed, t)) if (!touched.has(c.key)) out.push({ ...c, open: false, sink: null });
      return out;
    },
    /** 뱃전에서 열 수 있는 가장 가까운 상자 (dist: 탄 배가 물에 닿는 네모까지 거리) */
    near(list: readonly SeaCrate[], dist: (q: Vec) => number): SeaCrate | null {
      let best: SeaCrate | null = null;
      let bd = CRATE_REACH;
      for (const c of list) {
        const d = dist(c);
        if (d <= bd) {
          bd = d;
          best = c;
        }
      }
      return best;
    },
  };
}
