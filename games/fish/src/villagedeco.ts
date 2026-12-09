import { canPlace, DECO_HOLD, DECO_KINDS, DECO_MAX, DECO_REACH, decoRect, type Deco } from "./decos";
import type { Save } from "./economy";
import type { NoWhy, Vec } from "./types";

/** 놓기·치우기 사이 (ms) */
const GAP = 300;

/**
 * 서버(마을 심판)가 쥔 놓인 장식품. 메시지가 올 때만 일하고, 바뀌면 방이 모아서 저장한다.
 * 놓기: 가진 것 하나를 쓴다. 치우기: 누가 놓았든 치운 사람 가방으로 (친구끼리 꾸미는 마을).
 */
export function createDecoBoard(start: Deco[]) {
  let list = start;
  let next = list.reduce((a, d) => Math.max(a, d.id), 0) + 1;
  let changed = false;
  const lastAt = new Map<number, number>();

  /** 너무 잦으면 false */
  const turn = (seat: number, now: number) => {
    if (now - (lastAt.get(seat) ?? -Infinity) < GAP) return false;
    lastAt.set(seat, now);
    return true;
  };

  return {
    list: () => list,
    /** 놓기 (안 되면 까닭) */
    place(seat: number, save: Save, p: Vec, kind: unknown, cx: unknown, cy: unknown, now: number): NoWhy | null {
      if (typeof kind !== "number" || typeof cx !== "number" || typeof cy !== "number") return "bad";
      if (!turn(seat, now)) return "fast";
      if (!((save.decos[kind] ?? 0) > 0)) return "bad";
      if (list.length >= DECO_MAX) return "full";
      if (!canPlace(list, kind, cx, cy, p)) return "far";
      save.decos[kind]--;
      list = [...list, { id: next++, kind, cx, cy }];
      changed = true;
      return null;
    },
    /** 치우기 (안 되면 까닭) */
    lift(seat: number, save: Save, p: Vec, id: unknown, now: number): NoWhy | null {
      const d = list.find((o) => o.id === id);
      if (!d) return "gone";
      if (!turn(seat, now)) return "fast";
      const r = decoRect(d.kind, d.cx, d.cy);
      if (Math.hypot(r.x + r.w / 2 - p.x, r.y + r.h / 2 - p.y) > DECO_REACH) return "far";
      if ((save.decos[d.kind] ?? 0) >= DECO_HOLD) return "full";
      while (save.decos.length < DECO_KINDS.length) save.decos.push(0);
      save.decos[d.kind]++;
      list = list.filter((o) => o !== d);
      changed = true;
      return null;
    },
    leave: (seat: number) => lastAt.delete(seat),
    /** 바뀌었으면 저장할 목록 (가져가면 비움) */
    take(): Deco[] | null {
      if (!changed) return null;
      changed = false;
      return list;
    },
  };
}
