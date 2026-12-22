import { BLOB_R } from "@party/art";
import { createFollower, type Follower } from "./fxart";
import { drawKid, type KidLookPick } from "./kid";
import { drawRodOf } from "./rodart";
import type { Vec } from "./types";

/** 창 안 그림에 서 있는 사람의 모습 (옷장·뽑기): 옷차림 + 낚싯대 모습 + 따라다니는 효과 (-1 없음) */
export type StageLook = KidLookPick & { color: number; rodSkin: number; fx: number };

/** 창 안 그림의 사람 하나 (0, 0 = 발밑 가운데): 효과는 곁을 돌고, rod 면 낚싯대를 들고 선다 */
export function createStageKid() {
  let fx: { id: number; at: Follower | null } | null = null;
  return (ctx: CanvasRenderingContext2D, w: StageLook, t: number, dt: number, o: { look: Vec; rod?: boolean }) => {
    if (fx?.id !== w.fx) fx = { id: w.fx, at: createFollower(w.fx) };
    fx.at?.move({ x: 0, y: 0 }, null, dt, false);
    fx.at?.draw(ctx, false);
    const pos = { x: 0, y: -BLOB_R };
    drawKid(ctx, pos, w.color, t, {
      ...w, fx: fx.at, look: o.look, step: 0, stride: 0,
      heldItem: o.rod ? { spread: 11, handY: pos.y + 2, oneHand: true, left: true, draw: (_bob, x, y) => drawRodOf(ctx, w.rodSkin, x, y, null, -1, t) } : undefined,
    });
    fx.at?.draw(ctx, true);
  };
}
