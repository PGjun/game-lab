import { SHIP_COLORS, type Look } from "./ships";
import { SHIP_FLOORS, SHIP_WALLS } from "./shop";
import { drawBaked } from "./bake";
import { line, oval, porthole, round } from "./shiputil";

/** 선실 벽지·바닥·바깥 틀과 문 (GPT 시안에서 옮김). 장면 좌표, bounds 는 선실 바닥 네모 */
export type CabinBounds = { left: number; right: number; top: number; bottom: number };

/** 문(1층 아래 가운데) · 계단 (2층이 있으면 왼쪽 위 구석 두 칸: 1층은 올라가는 · 2층은 내려가는) */
export type CabinParts = { door: boolean; stairs: "up" | "down" | null };

/** look 의 벽지·바닥을 입히고, 바깥 테두리는 선실 외관색(roof)의 짙은 쪽을 따른다 */
export function drawCabinFinishes(ctx: CanvasRenderingContext2D, bounds: CabinBounds, look: Look, parts: CabinParts = { door: true, stairs: null }) {
  const { left, right, top, bottom } = bounds;
  ctx.fillStyle = "#e9ded0";
  ctx.fillRect(left - 600, top - 400, right - left + 1200, bottom - top + 800);
  // 벽·바닥 판자·창·계단·문은 안 바뀌니 한 번 구워 붙인다 (넓힌 방은 판자 선이 많다)
  const key = `cabin${left},${top},${right},${bottom},${look.wall},${look.floor},${look.roof},${parts.door},${parts.stairs}`;
  drawBaked(ctx, key, { x: left - 10, y: top - 54, w: right - left + 20, h: bottom - top + 78 }, (c) => paintFinishes(c, bounds, look, parts));
}

function paintFinishes(ctx: CanvasRenderingContext2D, bounds: CabinBounds, look: Look, parts: CabinParts) {
  const wallpaper = SHIP_WALLS[look.wall];
  const floor = SHIP_FLOORS[look.floor];
  const { left, right, top, bottom } = bounds;
  const width = right - left;
  const center = (left + right) / 2;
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
  // 둥근 창: 기본 넓이엔 셋, 넓힌 방은 100px 쯤마다 (계단 위는 비운다)
  const holes = Math.max(3, Math.round(width / 100));
  for (let i = 0; i < holes; i++) {
    const x = left + 40 + ((width - 84) * i) / (holes - 1);
    if (!parts.stairs || x > left + 84) porthole(ctx, x, top - 26, 11, "#b99b78");
  }
  if (parts.stairs === "up") stairsUp(ctx, left, top);
  if (parts.stairs === "down") stairsDown(ctx, left, top);
  if (parts.door) {
    round(ctx, center - 28, bottom + 1, 52, 21, 4, "#bd8e67");
    line(ctx, `M${center - 23} ${bottom + 9} h42 M${center - 23} ${bottom + 16} h42`, "#e3bc91", 2);
  }
}

/** 올라가는 계단: 벽에 뚫린 어두운 입구로 나무 계단이 올라간다 (바닥 첫 줄 두 칸에서 시작) */
function stairsUp(ctx: CanvasRenderingContext2D, left: number, top: number) {
  round(ctx, left + 6, top - 44, 54, 48, 7, "#6b5142");
  for (let i = 0; i < 5; i++) {
    const y = top + 24 - i * 13;
    const x = left + 8 + i * 2;
    const w = 50 - i * 4;
    round(ctx, x, y, w, 13, 2, i % 2 ? "#b98758" : "#c3946a");
    line(ctx, `M${x + 2} ${y + 1} h${w - 4}`, "#e3bc91", 2);
  }
  line(ctx, `M${left + 4} ${top + 34} L${left + 14} ${top - 40}`, "#8d6447", 3);
  line(ctx, `M${left + 62} ${top + 34} L${left + 52} ${top - 40}`, "#8d6447", 3);
}

/** 내려가는 계단: 바닥 첫 줄 두 칸에 뚫린 구멍으로 계단이 내려간다 */
function stairsDown(ctx: CanvasRenderingContext2D, left: number, top: number) {
  round(ctx, left + 5, top + 2, 56, 30, 5, "#5c4536");
  for (let i = 0; i < 3; i++) {
    const y = top + 5 + i * 9;
    round(ctx, left + 9 + i * 3, y, 48 - i * 6, 7, 2, ["#b98758", "#9c6f49", "#7e5a3d"][i]);
  }
  line(ctx, `M${left + 5} ${top + 2} h56`, "#e3bc91", 2);
}