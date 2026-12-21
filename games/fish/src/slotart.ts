import { drawDig } from "./digart";
import { drawFind } from "./findart";
import { drawFish } from "./fishart";
import { APPLE, FISH, GOLD, SEVEN, SHELL, STAR } from "./slot";

/**
 * 빙고 슬롯 그림. 게임 색(크림 종이·나무·살구·민트)과 두툼한 테두리·아래 턱 그림자를 따른다.
 * 그림 칸은 마을 그림(사과·가리비·불가사리·도미·금괴)을 그대로 쓰고 7만 새로 그린다.
 * 안 움직이는 몸통은 한 번 굽고, 그림은 크기마다 한 번 구워 붙인다.
 */
const TAU = Math.PI * 2;
export const FONT = `"Jua", "M PLUS Rounded 1c", system-ui, sans-serif`;
export const C = {
  cream: "#fff8e6", creamDark: "#f1e3c3", line: "#e6d3ab", wood: "#b98250", woodDark: "#8f5f35", text: "#5c3f24",
  apricot: "#ffb27d", apricotDark: "#e0864c", mint: "#86dbad", mintDark: "#4fae7e", pink: "#ff8fc7", pinkDark: "#d9649d",
  sky: "#7cc8ff", skyDark: "#4a9be0", gold: "#f2b53a",
};

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

/** 100 칸 기준 7: 둥글고 통통한 살구·분홍 */
function drawSevenRaw(ctx: CanvasRenderingContext2D) {
  const p = new Path2D("M-28 -34 L30 -34 Q34 -34 31 -27 Q8 4 0 34 L-18 34 Q-12 6 10 -20 L-28 -20 Z");
  ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(0, 4);
  ctx.lineWidth = 12;
  ctx.strokeStyle = C.pinkDark;
  ctx.stroke(p);
  ctx.fillStyle = C.pinkDark;
  ctx.fill(p);
  ctx.restore();
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke(p);
  ctx.fillStyle = "#ff7d9c";
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = "#ffb3c6";
  ctx.fillRect(-40, -40, 80, 11);
  ctx.restore();
}

/** 그림 하나 (가운데 x,y, 칸 크기 s) */
export function drawSymbolRaw(ctx: CanvasRenderingContext2D, sym: number, x: number, y: number, s: number): void {
  if (sym === APPLE) return drawFind(ctx, 0, x, y, s * 0.64);
  if (sym === SHELL) return drawFind(ctx, 5, x, y, s * 0.68);
  if (sym === STAR) return drawFind(ctx, 6, x, y, s * 0.72);
  if (sym === FISH) return drawFish(ctx, 16, x, y, s * 0.84, 0, false, 0);
  if (sym === GOLD) return drawDig(ctx, { sp: 15 }, x, y, s * 0.72, 0.35);
  if (sym === SEVEN) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 100, s / 100);
    drawSevenRaw(ctx);
    ctx.restore();
  }
}

const baked = new Map<string, HTMLCanvasElement>();
/** 구운 그림 (기기 px 정사각), blur: 돌 때 쓰는 세로로 흐른 그림 */
export function symbolImage(sym: number, px: number, blur = false): HTMLCanvasElement {
  const key = `${sym}:${px}:${blur ? 1 : 0}`;
  let c = baked.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = px;
  const ctx = c.getContext("2d")!;
  if (!blur) drawSymbolRaw(ctx, sym, px / 2, px / 2, px);
  else {
    const sharp = symbolImage(sym, px);
    for (let k = -3; k <= 3; k++) {
      ctx.globalAlpha = 0.2;
      ctx.drawImage(sharp, 0, k * px * 0.07);
    }
  }
  baked.set(key, c);
  return c;
}

/** 배당 칸용 작은 캔버스 */
export function symbolCanvas(sym: number, size: number): HTMLCanvasElement {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const c = document.createElement("canvas");
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = `${size}px`;
  c.getContext("2d")!.drawImage(symbolImage(sym, c.width), 0, 0);
  return c;
}

// ---------- 큰 기계 ----------

export const MACHINE = { w: 372, h: 356 };
export const CX = 172;
export const CELL = 82;
export const GAP = 8;
/** 판 (3×3 타일이 도는 곳) */
export const BOARD = { x: CX - (CELL * 3 + GAP * 2) / 2, y: 48, w: CELL * 3 + GAP * 2, h: CELL * 3 };
export const reelX = (r: number) => BOARD.x + r * (CELL + GAP);
export const cellCenter = (r: number, row: number) => ({ x: reelX(r) + CELL / 2, y: BOARD.y + row * CELL + CELL / 2 });
/** 손잡이 (몸 오른쪽 바깥), 눌러도 돌아간다 */
export const LEVER = { x: 350, base: 196, len: 108 };

/** 안 움직이는 몸통 (한 번 구워 붙인다) */
export function drawCabinet(ctx: CanvasRenderingContext2D): void {
  const L = 16, R = 328, W = R - L;
  // 몸: 테두리 · 아래 턱 · 크림 종이 (위 마감은 불빛만, 창 안이라 바닥 그림자는 없다)
  rr(ctx, L, 14, W, 340, 30, C.creamDark);
  rr(ctx, L, 6, W, 340, 30, C.line);
  rr(ctx, L + 5, 11, W - 10, 330, 26, C.cream);
  // 판 자리: 움푹한 크림 진한 쟁반
  rr(ctx, BOARD.x - 12, BOARD.y - 12, BOARD.w + 24, BOARD.h + 24, 24, C.line);
  rr(ctx, BOARD.x - 9, BOARD.y - 9, BOARD.w + 18, BOARD.h + 18, 21, C.creamDark);
  // 아래 동전 받이 (받은 돈 쪽지가 여기 뜬다)
  rr(ctx, CX - 70, 312, 140, 22, 11, C.line);
  rr(ctx, CX - 66, 315, 132, 16, 8, C.woodDark);
  for (const [dx, dy] of [[-30, 0], [-12, 2], [8, -1], [26, 1], [44, 0]] as const) {
    ctx.fillStyle = "#c98a1c";
    ctx.beginPath(); ctx.ellipse(CX + dx, 324 + dy, 8, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath(); ctx.ellipse(CX + dx, 323 + dy, 8, 4, 0, 0, TAU); ctx.fill();
  }
  // 손잡이 받침 (몸 옆)
  rr(ctx, R - 4, LEVER.base - 22, 30, 46, 12, C.woodDark);
  rr(ctx, R - 2, LEVER.base - 24, 26, 42, 10, C.wood);
}

/** 위 마감 불빛: 평소엔 천천히, 돌 때·빙고면 빠르게 */
export function drawLights(ctx: CanvasRenderingContext2D, t: number, pace: number): void {
  const step = Math.floor(t * pace);
  for (let i = 0; i < 9; i++) {
    const x = 50 + i * 30.5;
    const on = (i + step) % 3 === 0;
    if (on) {
      ctx.fillStyle = "rgba(255,201,77,.3)";
      ctx.beginPath(); ctx.arc(x, 26, 9, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = on ? "#ffc94d" : C.creamDark;
    ctx.beginPath(); ctx.arc(x, 26, on ? 5 : 4, 0, TAU); ctx.fill();
  }
}

/** 타일 하나 (판 위 칸): 크림 타일 + 아래 턱 */
export function drawTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  rr(ctx, x + 4, y + 5, CELL - 8, CELL - 8, 16, C.line);
  rr(ctx, x + 4, y + 2, CELL - 8, CELL - 9, 16, "#fffdf6");
}

/** 손잡이: pull 0(서 있음)~1(다 당김) */
export function drawLever(ctx: CanvasRenderingContext2D, pull: number): void {
  const bx = LEVER.x, by = LEVER.base - 4;
  const ey = by - LEVER.len * Math.cos(pull * 2.3);
  ctx.lineCap = "round";
  ctx.strokeStyle = C.woodDark;
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, ey); ctx.stroke();
  ctx.strokeStyle = C.wood;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(bx - 1, by); ctx.lineTo(bx - 1, ey); ctx.stroke();
  // 분홍 공 (아래 턱)
  ctx.fillStyle = C.pinkDark;
  ctx.beginPath(); ctx.arc(bx, ey + 3, 16, 0, TAU); ctx.fill();
  ctx.fillStyle = C.pink;
  ctx.beginPath(); ctx.arc(bx, ey, 16, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.beginPath(); ctx.arc(bx - 5, ey - 6, 5, 0, TAU); ctx.fill();
}

/** 빙고 글자 (진한 테두리 + 아래 턱) */
export function drawStamp(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, dark: string): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.font = `42px ${FONT}`;
  const fit = Math.min(1, 240 / ctx.measureText(text).width);
  ctx.font = `${Math.floor(42 * fit)}px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = dark;
  ctx.fillStyle = dark;
  ctx.strokeText(text, x, y + 4);
  ctx.fillText(text, x, y + 4);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** 받은 돈 쪽지 (동전 받이 위): 동전 + "+N" */
export function drawPayout(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `24px ${FONT}`;
  const tw = ctx.measureText(text).width;
  const w = tw + 52;
  const left = x - w / 2;
  rr(ctx, left, y - 17, w, 34, 17, C.line);
  rr(ctx, left + 3, y - 14, w - 6, 28, 14, C.cream);
  ctx.fillStyle = "#c98a1c";
  ctx.beginPath(); ctx.arc(left + 21, y + 1.5, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffd25a";
  ctx.beginPath(); ctx.arc(left + 21, y, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = C.text;
  ctx.fillText(text, left + 36, y + 1);
}

// ---------- 광장에 놓인 작은 기계 ----------

const WORLD = { w: 40, h: 50 };
const WORLD_PX = 3;
let worldBody: HTMLCanvasElement | null = null;
function bakeWorldBody(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = WORLD.w * WORLD_PX;
  c.height = WORLD.h * WORLD_PX;
  const ctx = c.getContext("2d")!;
  ctx.scale(WORLD_PX, WORLD_PX);
  // 몸 (위 마감은 불빛만)
  rr(ctx, 3, 6, 32, 42, 7, C.creamDark);
  rr(ctx, 3, 4, 32, 42, 7, C.line);
  rr(ctx, 4.5, 5.5, 29, 39, 6, C.cream);
  // 판 쟁반
  rr(ctx, 7, 13, 24, 22, 4, C.line);
  rr(ctx, 8, 14, 22, 20, 3, C.creamDark);
  // 동전 받이
  rr(ctx, 12, 38, 14, 4, 2, C.woodDark);
  // 손잡이
  rr(ctx, 34, 22, 4, 8, 2, C.wood);
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 1.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(37, 26); ctx.lineTo(37, 14); ctx.stroke();
  ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(37, 13, 2.6, 0, TAU); ctx.fill();
  return c;
}

/** 광장 기계 (발밑 가운데 x,y): 몸은 구워 두고 판 9칸·위 불빛만 매 프레임. grid: 보이는 그림, spinning: 릴마다 도는지 */
export function drawWorldMachine(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, grid: number[][], spinning: boolean[], hot: boolean): void {
  worldBody ??= bakeWorldBody();
  const left = x - 19, top = y - WORLD.h;
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath(); ctx.ellipse(x, y - 1, 21, 5, 0, 0, TAU); ctx.fill();
  ctx.drawImage(worldBody, left, top, WORLD.w, WORLD.h);
  for (let r = 0; r < 3; r++)
    for (let row = 0; row < 3; row++) {
      const img = symbolImage(grid[r][row], 24, spinning[r]);
      ctx.drawImage(img, left + 8.5 + r * 7, top + 14.8 + row * 6.4 - (spinning[r] ? ((t * 30) % 2) : 0), 6.5, 6.5);
    }
  const step = Math.floor(t * (hot || spinning.some(Boolean) ? 8 : 1.5));
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = (k + step) % 2 ? "#ffc94d" : C.creamDark;
    ctx.beginPath(); ctx.arc(left + 10 + k * 6, top + 9.5, 1.4, 0, TAU); ctx.fill();
  }
}
