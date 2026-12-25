import { BLOB_R } from "@party/art";
import { drawBoatBack, drawBoatFront } from "../../games/fish/src/boat";
import type { ShownBoat } from "../../games/fish/src/boatctl";
import { drawKid } from "../../games/fish/src/kid";
import { drawLifeboatBack, drawLifeboatFront } from "../../games/fish/src/lifeboatart";
import { cream, fill, line, oval, round } from "../../games/fish/src/shiputil";
import { drawGround } from "../../games/fish/src/terrain";
import { PIERS } from "../../games/fish/src/isle/sites";

const orange = "#ed9560";
const shade = "#c7774d";

function passenger(ctx: CanvasRenderingContext2D, x = -3, y = 1) {
  drawKid(ctx, { x, y: y - BLOB_R }, 0, 0, {
    look: { x: 1, y: .35 }, hair: 2, eye: 0, blush: 0, shape: 0,
    outfit: -1, hat: -1, step: 0, stride: 0,
  });
}

/** 1. 둥근 튜브형 (노) */
function raft(ctx: CanvasRenderingContext2D) {
  round(ctx, -43, -24, 86, 42, 20, shade);
  round(ctx, -43, -27, 86, 39, 19, orange);
  round(ctx, -31, -17, 62, 20, 10, "#b67e56");
  round(ctx, -25, -13, 50, 13, 6, "#d9aa76");
  line(ctx, "M-28 -22 L-25 -16 M25 -22 L22 -16", cream, 4);
  passenger(ctx);
  fill(ctx, "M-43 -7 Q-40 10 -24 12 H24 Q39 12 43 -7 V0 Q42 18 24 19 H-24 Q-43 18 -43 0 Z", shade);
  fill(ctx, "M-43 -7 Q-39 4 -24 4 H24 Q39 4 43 -7 Q42 12 24 12 H-24 Q-42 12 -43 -7 Z", orange);
  line(ctx, "M-26 5 L-24 11 M24 5 L22 11", cream, 4);
  line(ctx, "M-18 13 Q0 18 18 13", "#9a6749", 1.5);
  line(ctx, "M-36 -12 L-17 11", "#93633e", 2.5);
  fill(ctx, "M-19 7 L-13 12 Q-10 16 -14 18 L-23 14 Z", "#d9aa76");
}

/** 3. 튜브형 모터 (게임에 쓰는 것: lifeboatart.ts 그대로, 사람은 boats.ts 의 구명보트 자리) */
function lifeboat(ctx: CanvasRenderingContext2D) {
  const at = { x: 0, y: 0, f: 1 as const };
  drawLifeboatBack(ctx, at, 0, false, 0);
  passenger(ctx, 4.5, -6.3);
  drawLifeboatFront(ctx, at, 0);
}

function dinghy(ctx: CanvasRenderingContext2D) {
  round(ctx, -47, -21, 13, 24, 4, "#59616a");
  round(ctx, -49, -24, 15, 10, 4, "#777d82");
  fill(ctx, "M-37 -24 Q-42 -10 -37 5 H13 Q35 4 49 -10 Q35 -25 13 -26 Z", orange);
  fill(ctx, "M-32 -19 Q-35 -9 -32 0 H12 Q29 0 39 -10 Q29 -20 12 -21 Z", "#b78a62");
  round(ctx, -24, -18, 9, 20, 2, "#e3bc8c");
  fill(ctx, "M17 -22 Q35 -21 46 -10 Q36 0 17 3 Q21 -9 17 -22 Z", cream);
  passenger(ctx);
  fill(ctx, "M-38 -1 L-36 11 Q-33 18 -21 18 H14 Q36 15 49 -10 Q35 5 13 5 H-37 Z", shade);
  fill(ctx, "M-38 -1 L-36 9 Q-33 14 -21 14 H14 Q35 12 49 -10 Q35 5 13 5 H-37 Z", cream);
  line(ctx, "M-35 8 H13 Q32 6 42 -2", orange, 3);
}
function scene(id: string, draw: (ctx: CanvasRenderingContext2D) => void, shadow = true) {
  const canvas = document.querySelector<HTMLCanvasElement>(id)!;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  const x0 = PIERS[PIERS.length - 1].b.x - 5;
  const y0 = PIERS[PIERS.length - 1].b.y + 20;
  ctx.save();
  ctx.translate(-x0, -y0);
  drawGround(ctx, { x0, y0, w: 360, h: 220, ox: -x0, oy: -y0, scale: 1 }, 0);
  ctx.restore();
  const boat: ShownBoat = {
    id: 0, kind: 3, owner: 0, x: 180, y: 117, f: 1,
    helm: -1, riders: [], vx: 0, vy: 0, moving: false,
  };
  drawBoatBack(ctx, boat, 0);
  drawBoatFront(ctx, boat, 0);
  ctx.translate(205, 170);
  // 3번은 게임 그림이 그림자·물결까지 그린다
  if (shadow) {
    oval(ctx, 0, 13, 48, 12, "#263f593b");
    line(ctx, "M-48 14 Q0 37 48 14", "#d9f4f6a6", 2);
  }
  draw(ctx);
}

scene("#raft", raft);
scene("#dinghy", dinghy);
scene("#lifeboat", lifeboat, false);

