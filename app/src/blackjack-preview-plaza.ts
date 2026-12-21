import { BLOB_R } from "@party/art";
import { WORLD_TABLE, drawWorldTable } from "../../games/fish/src/blackjackart";
import type { Card } from "../../games/fish/src/blackjack";
import { drawHall, drawSupply } from "../../games/fish/src/buildings";
import { drawDealer } from "../../games/fish/src/dealerart";
import { drawKid } from "../../games/fish/src/kid";
import { drawBench, drawCampfire, drawLantern } from "../../games/fish/src/plaza";
import { drawTree } from "../../games/fish/src/props";
import { board } from "../../games/fish/src/slot";
import { drawWorldMachine } from "../../games/fish/src/slotart";
import { drawGround } from "../../games/fish/src/terrain";
import type { Vec } from "../../games/fish/src/types";
import { BENCHES, BJ_GUEST, BLACKJACK, CAMPFIRE, HALL, LANTERNS, SLOT, SUPPLY, TREES } from "../../games/fish/src/world";

/** 블랙잭 시안의 광장 (게임 그림 그대로): 게임장 · 그 왼편 딜러 탁자 · 갈림길 위 잡화점 · 빙고 슬롯 */
const VIEW = { x0: 880, y0: 520, w: 740, h: 560 };
const DEALER_FEET = { x: BLACKJACK.x, y: BLACKJACK.y - WORLD_TABLE.d + 8 };

export function drawPlazaScene(scene: HTMLCanvasElement, now: number, hands: { dealer: Card[]; player: Card[] } | null) {
  const ratio = (scene.clientWidth * Math.min(2, devicePixelRatio || 1)) / VIEW.w;
  if (scene.width !== Math.round(VIEW.w * ratio)) {
    scene.width = Math.round(VIEW.w * ratio);
    scene.height = Math.round(VIEW.h * ratio);
  }
  const ctx = scene.getContext("2d")!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.translate(-VIEW.x0, -VIEW.y0);
  const t = now / 1000;
  drawGround(ctx, { ...VIEW, scale: scene.clientWidth / VIEW.w, ox: 0, oy: 0 }, t);
  const inView = (p: Vec, m: number) => p.x > VIEW.x0 - m && p.x < VIEW.x0 + VIEW.w + m && p.y > VIEW.y0 - m && p.y < VIEW.y0 + VIEW.h + m;
  const items: { y: number; draw: () => void }[] = [];
  for (const tr of TREES) if (inView(tr, 80)) items.push({ y: tr.y + 28 * tr.s, draw: () => drawTree(ctx, tr, t) });
  for (const b of BENCHES) if (inView(b, 40)) items.push({ y: b.y - 4, draw: () => drawBench(ctx, b) });
  for (const l of LANTERNS) if (inView(l, 40)) items.push({ y: l.y, draw: () => drawLantern(ctx, l, 0) });
  items.push({ y: CAMPFIRE.y + 14, draw: () => drawCampfire(ctx, t) });
  items.push({ y: SLOT.y, draw: () => drawWorldMachine(ctx, SLOT.x, SLOT.y, t, board([0, 3, 6]), [false, false, false], false) });
  items.push({ y: HALL.y + HALL.h, draw: () => drawHall(ctx, t, 0) });
  items.push({ y: SUPPLY.y + SUPPLY.h, draw: () => drawSupply(ctx, 0) });
  // 딜러는 탁자 뒤 (탁자가 다리를 가린다), 손님은 둥근 앞쪽
  const look = { x: (BJ_GUEST.x - DEALER_FEET.x) / 60, y: 0.8 };
  items.push({ y: DEALER_FEET.y, draw: () => drawDealer(ctx, DEALER_FEET, t, look) });
  items.push({ y: BLACKJACK.y + WORLD_TABLE.h, draw: () => drawWorldTable(ctx, BLACKJACK.x, BLACKJACK.y, hands) });
  items.push({ y: BJ_GUEST.y + BLOB_R, draw: () => drawKid(ctx, BJ_GUEST, 1, t, {
    hair: 1, eye: 0, blush: 0, shape: 0, outfit: 2, hat: -1, step: 0, stride: 0, look: { x: 0, y: -1 },
  }) });
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
}
