import { farmCanvas } from "./bag";
import { itemCanvas } from "./cards";
import { DROP_BACK, type StockKind, type StockSlot } from "./economy";
import { dropSpot } from "./petctl";
import { isFish as fishOnly, PICK_R, type Catch, type Vec } from "./types";

/**
 * 방금 버린 것: 버린 사람 화면에만 바닥에 놓여 있고, DROP_BACK 초 안에 다가가 다시 주울 수 있다 (주웠는지는 서버가).
 * 물고기는 다른 사람에게도 보이는 바닥 물고기(petctl)가 그림이라 여기서는 줍는 자리만 둔다.
 */
export type KeptDrop = Vec & { id: number; left: number; art: HTMLCanvasElement | null };

const KIND: Record<StockSlot["key"], StockKind> = { decos: "structure", seeds: "seed", produce: "produce", food: "food" };
/** 바닥 그림 크기 (마을 px, 높이 기준: 너비는 그림 비율대로) */
const ART_W = 30;
const ART_H = 22;
/** 주우러 보낸 뒤 답이 없으면 잊는다 (초) */
const PENDING = 2;

const isFish = (item: Catch | StockSlot) => !("key" in item) && fishOnly(item);

export function createDropBack(color: () => number) {
  let list: KeptDrop[] = [];
  /** 주우러 보낸 것 (안 된다고 오면 바닥에 되돌린다) */
  const sent = new Map<number, { kept: KeptDrop; wait: number }>();

  return {
    /** 서버가 남겨 둔 내 버린 것 */
    add(m: { id: number; x: number; y: number; item: Catch | StockSlot }) {
      const item = m.item;
      const art = isFish(item) ? null : "key" in item ? farmCanvas({ kind: KIND[item.key], id: item.id }, color()) : itemCanvas(item, ART_W * 2, ART_H * 2);
      list.push({ ...dropSpot(m.x, m.y), id: m.id, left: DROP_BACK, art });
    },
    /** 주울 수 있는 가장 가까운 것 */
    near(p: Vec): KeptDrop | null {
      let best: KeptDrop | null = null;
      let bd = PICK_R;
      for (const k of list) {
        const d = Math.hypot(k.x - p.x, k.y - p.y);
        if (d < bd && k.left > 0.2) {
          bd = d;
          best = k;
        }
      }
      return best;
    },
    /** 주우러 보냄: 바닥에서 치워 둔다 */
    take(k: KeptDrop) {
      list = list.filter((x) => x !== k);
      sent.set(k.id, { kept: k, wait: PENDING });
    },
    /** 서버가 안 된다고 함 (key "d:번호"): 가방이 꽉 찼거나 멀면 바닥에 되돌린다 */
    refused(key: string, why: string) {
      const id = Number(key.slice(2));
      const s = sent.get(id);
      sent.delete(id);
      if (s && why !== "gone" && s.kept.left > 0.2) list.push(s.kept);
    },
    update(dt: number) {
      for (const k of list) k.left -= dt;
      list = list.filter((k) => k.left > 0);
      for (const [id, s] of sent) {
        s.kept.left -= dt;
        if ((s.wait -= dt) <= 0) sent.delete(id);
      }
    },
    all: (): readonly KeptDrop[] => list,
    clear() {
      list = [];
      sent.clear();
    },
  };
}

/** 바닥에 놓인 내 버린 것: 그림자 + 그림, 끝나 갈 때 깜빡인다 */
export function drawKept(ctx: CanvasRenderingContext2D, k: KeptDrop, t: number): void {
  if (!k.art) return;
  const blink = k.left < 1.5 ? 0.55 + 0.45 * Math.cos(t * 12) : 1;
  ctx.globalAlpha = Math.max(0, Math.min(1, k.left / 0.3)) * blink;
  const w = (ART_H * k.art.width) / k.art.height;
  ctx.fillStyle = "rgba(60,40,20,0.18)";
  ctx.beginPath();
  ctx.ellipse(k.x, k.y + 2, w * 0.4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(k.art, k.x - w / 2, k.y - ART_H + 2, w, ART_H);
  ctx.globalAlpha = 1;
}
