import { canPlace, cellAhead, decoBlocks, decoNear, type Deco } from "./decos";
import type { Vec } from "./types";

/** 놓을 자리 미리 보기: 종류, 칸, 놓을 수 있나 */
export type DecoGhost = { kind: number; cx: number; cy: number; ok: boolean };

/** 내 화면의 꾸미기: 서버가 보낸 놓인 장식품 목록 + 놓기 모드 (가방에서 고른 종류) */
export function createDecoCtl() {
  let list: Deco[] = [];
  let placing: number | null = null;
  return {
    set(l: Deco[]) {
      list = Array.isArray(l) ? l : [];
    },
    all: () => list,
    update(d: Deco) {
      list = list.map((old) => old.id === d.id ? d : old);
    },
    placing: () => placing,
    start(kind: number) {
      placing = kind;
    },
    stop() {
      placing = null;
    },
    /** 발 앞 칸 미리 보기 (놓기 모드일 때만) */
    ghost(p: Vec, dir: Vec): DecoGhost | null {
      if (placing === null) return null;
      const c = cellAhead(p, dir, placing);
      return { kind: placing, ...c, ok: canPlace(list, placing, c.cx, c.cy, p) };
    },
    /** 치울 수 있는 것 (보는 쪽 곁) */
    near: (p: Vec, dir: Vec) => decoNear(list, p, dir),
    /** 걷기에서 더 막는 것. 지금 서 있는 자리를 막는 것은 빼고 (누가 내 발밑에 놓았어도 걸어 나올 수 있게) */
    blocker(p: Vec): ((q: Vec) => boolean) | undefined {
      if (!list.length) return undefined;
      const solid = list.filter((d) => !decoBlocks([d], p));
      return (q) => decoBlocks(solid, q);
    },
  };
}
