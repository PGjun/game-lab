import { cabinFrame, cabinLift, SHIP_SIZES } from "./shipgeom";
import { cabinDesigns, drawCabinExterior } from "./shipcabin";
import { drawCustomDeck, drawHullDetails, hullDesigns } from "./shiphull";
import { drawSail, SAILS } from "./shipsail";
import { cream, fill, helmWheel, line, oval, porthole, round } from "./shiputil";
import { SHIP_COLORS, type Look } from "./ships";

const DECK_FINISH = ["", "dark", "striped"];

/**
 * 중형·대형 선박 그림 (GPT 시안 customExterior 를 옮김): 선체 → 갑판 → 돛 → 선실 → 조종대.
 * 배 기준 좌표 (0,0) = 가운데 물 높이. 사람은 이 위에 그려진다 (선실 앞에 선다).
 * only: 목록 그림용으로 갑판·선실·돛 한 부분만 그린다. fold: 돛을 접은 정도 (0~1)
 */
export function drawShip(ctx: CanvasRenderingContext2D, look: Look, ship: number, moving: boolean, t: number, only?: "deck" | "cabin" | "sail", fold = 0) {
  const { hull: hullScale, drop, originY } = SHIP_SIZES[ship];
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
    // 옆판과 수면을 함께 내려 높이를 유지하고 갑판 안쪽만 넓힌다.
    ctx.translate(0, drop);
    const { waterY } = hull;
    const deck = () => {
      ctx.save();
      if (ship === 1) {
        ctx.translate(0, 163);
        ctx.scale(1, 59 / 55);
        ctx.translate(0, -163);
      }
      if (!only) fill(ctx, hull.rim, cream);
      drawCustomDeck(ctx, hull.deck, DECK_FINISH[look.deck] ?? "");
      ctx.restore();
    };
    if (only === "deck") deck();
    else {
      oval(ctx, 268, waterY, 164, 20, "#263f593b");
      const sway = moving ? 0 : Math.sin(t * 2) * 2;
      line(ctx, `M104 ${waterY + 4} q40 ${17 + sway} 165 19 q128 -3 166 -30`, "#d9f4f6a6", 2);
      fill(ctx, hull.bottom, color.bottom);
      fill(ctx, hull.side, color.side);
      // 꼬리자루가 선미 아래로 이어지고 두 갈래 꼬리는 갑판 밖으로 뻗는다.
      if (hull.number === 8) fill(ctx, "M166 188 Q112 174 94 126 C73 126 53 114 51 92 Q77 90 95 108 Q98 84 126 76 Q129 104 108 121 Q113 143 158 151Z", color.side);
      deck();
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
  const f = cabinFrame(ship, look.hull);
  const lift = cabinLift(ship);
  ctx.save();
  ctx.translate(f.x, 154);
  ctx.scale(f.w, f.h);
  ctx.translate(-230, -154);
  if (!only || only === "sail") drawSail(ctx, cabin.rightEdge + 1, SAILS[look.sail], roof, fold);
  // 돛과 캐릭터는 그대로 두고 선실과 조종대만 같은 거리만큼 올린다.
  ctx.translate(0, -lift / f.h);
  if (!only || only === "cabin") drawCabinExterior(ctx, cabin, roof, f.w / f.h);
  ctx.restore();
  if (only) {
    ctx.restore();
    return;
  }

  // 조종대 (키 기둥이 있는 선실은 기둥 앞, 아니면 선실 오른쪽)
  if (cabin.helmPostX !== undefined) {
    const x = f.x + (cabin.helmPostX - 230) * f.w;
    const y = 134 - lift;
    helmWheel(ctx, x, y, 7, "#865332", "#efca81");
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      oval(ctx, x + 9 * Math.cos(angle), y + 9 * Math.sin(angle), 1.6, 1.6, "#bd8150");
    }
    oval(ctx, x, y, 1, 1, "#865332");
  } else {
    const x = f.x + (cabin.rightEdge - 230) * f.w + 12;
    const y = 149 - Math.max(16, 19 * SHIP_SIZES[ship].cabin) - lift;
    round(ctx, x - 8, y + 4, 16, 18, 3, color.bottom);
    helmWheel(ctx, x, y, 6.5, "#8f5f35", "#efca81");
  }
  ctx.restore();
}
