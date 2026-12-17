import { canPlace, DECO_HOLD, DECO_KINDS, DECO_MAX, DECO_REACH, decoRect, GARDEN_DECO, GARDEN_MAX, nearStructure, plotCenter, PLOT_REACH, TENT_DECO, type Deco } from "./decos";
import { CROPS, CROP_HOLD, cropStage, GARDEN_SLOTS } from "./crops";
import { bagFull, type Save } from "./economy";
import type { NoWhy, Vec, WorldIn } from "./types";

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
    get: (id: number) => list.find((d) => d.id === id),
    /** 놓기 (안 되면 까닭) */
    place(seat: number, save: Save, p: Vec, kind: unknown, cx: unknown, cy: unknown, now: number, color = 0): NoWhy | null {
      if (typeof kind !== "number" || typeof cx !== "number" || typeof cy !== "number") return "bad";
      if (!turn(seat, now)) return "fast";
      if (!((save.decos[kind] ?? 0) > 0)) return "bad";
      if (list.length >= DECO_MAX) return "full";
      if (kind === GARDEN_DECO && list.filter((d) => d.kind === GARDEN_DECO).length >= GARDEN_MAX) return "full";
      if (!canPlace(list, kind, cx, cy, p)) return "far";
      save.decos[kind]--;
      const d: Deco = { id: next++, kind, cx, cy };
      if (kind === TENT_DECO) d.color = color;
      list = [...list, d];
      changed = true;
      return null;
    },
    /** 치우기 (안 되면 까닭) */
    lift(seat: number, save: Save, p: Vec, id: unknown, now: number): NoWhy | null {
      const d = list.find((o) => o.id === id);
      if (!d) return "gone";
      if (!turn(seat, now)) return "fast";
      if (d.plants?.some(Boolean)) return "bad";
      const r = decoRect(d.kind, d.cx, d.cy);
      if (Math.hypot(r.x + r.w / 2 - p.x, r.y + r.h / 2 - p.y) > DECO_REACH) return "far";
      if ((save.decos[d.kind] ?? 0) >= DECO_HOLD) return "full";
      if (bagFull(save)) return "full";
      while (save.decos.length < DECO_KINDS.length) save.decos.push(0);
      save.decos[d.kind]++;
      list = list.filter((o) => o !== d);
      changed = true;
      return null;
    },
    tend(seat: number, save: Save, p: Vec, msg: Extract<WorldIn, { slot: number }>, now: number): Deco | NoWhy {
      const d = list.find((o) => o.id === msg.id && o.kind === GARDEN_DECO);
      if (!d) return "gone";
      if (!nearStructure(d, p)) return "far";
      if (!Number.isInteger(msg.slot) || msg.slot < 0 || msg.slot >= GARDEN_SLOTS) return "bad";
      const center = plotCenter(d, msg.slot);
      if (Math.hypot(p.x - center.x, p.y - center.y) > PLOT_REACH + 8) return "far";
      if (!turn(seat, now)) return "fast";
      const plants = d.plants?.slice() ?? Array<null>(GARDEN_SLOTS).fill(null);
      const plant = plants[msg.slot];
      if (msg.k === "plant") {
        if (plant || !Number.isInteger(msg.crop) || !CROPS[msg.crop] || !(save.seeds[msg.crop] > 0)) return "bad";
        save.seeds[msg.crop]--;
        plants[msg.slot] = { crop: msg.crop, watered: 0 };
      } else if (msg.k === "water") {
        if (!plant || plant.watered) return "bad";
        plants[msg.slot] = { ...plant, watered: now };
      } else {
        if (!plant || cropStage(plant, now) !== 3) return "bad";
        const count = save.produce[plant.crop] ?? 0;
        if (count >= CROP_HOLD || bagFull(save)) return "full";
        save.produce[plant.crop] = count + 1;
        plants[msg.slot] = null;
      }
      const updated = { ...d, plants: plants.some(Boolean) ? plants : undefined };
      list = list.map((o) => o === d ? updated : o);
      changed = true;
      return updated;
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
