import { SHIP_COLORS, type Look } from "./ships";
import { SHIP_FLOORS, SHIP_WALLS } from "./shop";
import { line, oval, porthole, round } from "./shiputil";

/** 선실 벽지·바닥·바깥 틀과 문 (GPT 시안에서 옮김). 장면 좌표, bounds 는 선실 바닥 네모 */
export type CabinBounds = { left: number; right: number; top: number; bottom: number };

/** look 의 벽지·바닥을 입히고, 바깥 테두리는 선실 외관색(roof)의 짙은 쪽을 따른다 */
export function drawCabinFinishes(ctx: CanvasRenderingContext2D, bounds: CabinBounds, look: Look) {
  const wallpaper = SHIP_WALLS[look.wall];
  const floor = SHIP_FLOORS[look.floor];
  const { left, right, top, bottom } = bounds;
  const width = right - left;
  const center = (left + right) / 2;
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(left - 600, top - 400, width + 1200, bottom - top + 800);
  round(ctx, left - 9, top - 53, width + 14, bottom - top + 66, 20, SHIP_COLORS[look.roof].bottom);
  round(ctx, left - 1, top - 45, width - 2, bottom - top + 49, 14, floor.color);
  ctx.save();
  ctx.clip();
  const rowHeight = floor.tile ? 22 : 21;
  const boardWidth = floor.tile ? 28 : 82;
  for (let y = top + 2, row = 0; y < bottom + 4; y += rowHeight, row++) {
    const offset = floor.tile ? 0 : (row % 2) * boardWidth / 2;
    for (let x = left - 1 - offset, col = 0; x < right; x += boardWidth, col++) {
      if (floor.tile && (row + col) % 2) round(ctx, x, y, boardWidth, rowHeight, 0, floor.tile);
      line(ctx, `M${x} ${y} v${rowHeight}`, floor.seam, 1);
    }
    line(ctx, `M${left - 1} ${y} H${right}`, floor.seam, 1);
  }
  ctx.restore();

  round(ctx, left - 1, top - 45, width - 2, 47, 12, wallpaper.color);
  ctx.save();
  ctx.clip();
  for (let x = left + 8; x < right; x += 18) {
    if (wallpaper.pattern === "stripe") round(ctx, x, top - 45, 6, 36, 0, wallpaper.accent);
    if (wallpaper.pattern === "dot") {
      oval(ctx, x, top - 35, 1.6, 1.6, wallpaper.accent);
      oval(ctx, x + 9, top - 22, 1.6, 1.6, wallpaper.accent);
    }
  }
  ctx.restore();
  round(ctx, left - 1, top - 9, width - 2, 11, 0, wallpaper.accent);
  for (const x of [left + 40, center, right - 44]) porthole(ctx, x, top - 26, 11, "#b99b78");
  round(ctx, center - 28, bottom + 1, 52, 21, 4, "#bd8e67");
  line(ctx, `M${center - 23} ${bottom + 9} h42 M${center - 23} ${bottom + 16} h42`, "#e3bc91", 2);
}