import { type Ctx, line } from "./brush";
import type { KindId } from "./goods";

/** 두 손으로 받칠 때 손이 벌어지는 반너비 (원래 게임처럼 15 까지만: 팔은 안 늘어난다) */
const GRIP: Partial<Record<KindId, number>> = {
  teapot: 9,
  candle: 9,
  bottle: 7,
  vase: 9,
  frame: 15,
  bowl: 12,
  horn: 13,
  jewel: 14,
  trunk: 15,
  lamp: 9,
  globe: 11,
  cage: 12,
  violin: 9,
  coins: 12,
  sail: 15,
  cat: 9,
  crown: 13,
  parrot: 9,
  soldier: 9,
  mirror: 12,
};
export const gripOf = (k: KindId): number => GRIP[k] ?? 11;
/** 허리에 찬 등불 */
export function drawLantern(c: Ctx, x: number, y: number, a: number, lit: boolean): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  line(c, "#4b3d2b", 1.6, 0, 0, 0, 4);
  c.fillStyle = "#4b3d2b";
  c.fillRect(-4, 3, 8, 2);
  c.fillRect(-4, 12, 8, 2.4);
  c.fillStyle = lit ? "#ffd98a" : "#2a2730";
  c.fillRect(-3, 5, 6, 7);
  c.restore();
}
