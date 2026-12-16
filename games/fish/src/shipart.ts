import { cabinFrame, SHIP_SIZES } from "./shipgeom";
import { cabinDesigns, drawCabinExterior } from "./shipcabin";
import { drawCustomDeck, drawHullDetails, hullDesigns } from "./shiphull";
import { drawSail, SAILS } from "./shipsail";
import { cream, fill, helmWheel, line, oval, porthole, round } from "./shiputil";
import { SHIP_COLORS, type Look } from "./ships";

const DECK_FINISH = ["", "dark", "striped"];

/**
 * 중형·대형 선박 그림 (GPT 시안 customExterior 를 옮김): 선체 → 갑판 → 돛 → 선실 → 조종대.
 * 배 기준 좌표 (0,0) = 가운데 물 높이. 사람은 이 위에 그려진다 (선실 앞에 선다).
 * only: 목록 그림용으로 갑판·선실·돛 한 부분만 그린다
 */
export function drawShip(ctx: CanvasRenderingContext2D, look: Look, ship: number, moving: boolean, t: number, only?: "deck" | "cabin" | "sail") {
  const { hull: hullScale, originY } = SHIP_SIZES[ship];
  const hull = hullDesigns[look.hull];
  const cabin = cabinDesigns[look.cabin];
  const color = SHIP_COLORS[look.color];
  const roof = SHIP_COLORS[look.roof];
  ctx.save();
  ctx.translate(-270, -originY);

  if (only !== "cabin" && only !== "sail") {
    ctx.save();
    // 갑판만 넓혀 선실과 조종대 양쪽에 여유를 둔다.
    ctx.translate(270, 153);
    ctx.scale(hullScale, hullScale);
    ctx.translate(-270, -153);
    const { waterY } = hull;
    if (only === "deck") drawCustomDeck(ctx, hull.deck, DECK_FINISH[look.deck] ?? "");
    else {
      oval(ctx, 268, waterY, 164, 20, "#263f593b");
      const sway = moving ? 0 : Math.sin(t * 2) * 2;
      line(ctx, `M104 ${waterY + 4} q40 ${17 + sway} 165 19 q128 -3 166 -30`, "#d9f4f6a6", 2);
      fill(ctx, hull.bottom, color.bottom);
      fill(ctx, hull.side, color.side);
      fill(ctx, hull.rim, cream);
      drawCustomDeck(ctx, hull.deck, DECK_FINISH[look.deck] ?? "");
      line(ctx, hull.stripe, cream, 2.5);
      drawHullDetails(ctx, hull, color);
      for (const [x, y] of hull.windows ?? []) round(ctx, x, y - 3, 23, 6, 3, "#92cad2");
      for (const [x, y] of hull.portholes ?? []) porthole(ctx, x, y, 5, color.bottom);
    }
    ctx.restore();
  }

  if (only === "deck") {
    ctx.restore();
    return;
  }

  // 선실 높이는 캐릭터가 쓰는 문 크기를 기준으로 잡는다.
  const f = cabinFrame(ship);
  ctx.save();
  ctx.translate(f.x, 154);
  ctx.scale(f.w, f.h);
  ctx.translate(-230, -154);
  if (!only || only === "sail") drawSail(ctx, cabin.rightEdge + 1, SAILS[look.sail], roof);
  if (!only || only === "cabin") drawCabinExterior(ctx, cabin, roof, f.w / f.h);
  ctx.restore();
  if (only) {
    ctx.restore();
    return;
  }

  // 조종대 (키 기둥이 있는 선실은 기둥 앞, 아니면 선실 오른쪽)
  if (cabin.helmPostX !== undefined) {
    const x = f.x + (cabin.helmPostX - 230) * f.w;
    helmWheel(ctx, x, 134, 7, "#865332", "#efca81");
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      oval(ctx, x + 9 * Math.cos(angle), 134 + 9 * Math.sin(angle), 1.6, 1.6, "#bd8150");
    }
    oval(ctx, x, 134, 1, 1, "#865332");
  } else {
    const x = f.x + (cabin.rightEdge - 230) * f.w + 12;
    round(ctx, x - 8, 153 - Math.max(16, 19 * SHIP_SIZES[ship].cabin), 16, 18, 3, color.bottom);
    helmWheel(ctx, x, 149 - Math.max(16, 19 * SHIP_SIZES[ship].cabin), 6.5, "#8f5f35", "#efca81");
  }
  ctx.restore();
}
