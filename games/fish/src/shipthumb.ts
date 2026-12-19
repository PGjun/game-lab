import { drawBoatBack, drawBoatFront } from "./boat";
import type { ShownBoat } from "./boatctl";
import { drawCabinFinishes } from "./cabinfinish";
import { drawShip } from "./shipart";
import { SHIP_FIRST, shipRoom, type Look, type LookField } from "./ships";

/** 배 하나를 (0,0) = 배 가운데 물 높이로 그린다 */
export function drawShipAt(ctx: CanvasRenderingContext2D, kind: number, look: Look) {
  const b: ShownBoat = { id: 0, kind, owner: -1, x: 0, y: 0, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false, ship: { look, lv: 0 } };
  drawBoatBack(ctx, b, 0);
  drawBoatFront(ctx, b, 0);
}

/** 배 그림이 차지할 수 있는 가장 큰 네모 (배 기준 좌표, 모든 선체·선실·돛을 겹쳐 잰 값 + 여유): 돛이 잘리지 않게 이걸로 맞춘다 */
const BOX = [
  { l: -166, r: 151, t: -183, b: 39 },
  { l: -245, r: 223, t: -211, b: 60 },
];
export const shipBox = (kind: number) => BOX[kind - SHIP_FIRST] ?? BOX[0];

/** 배 전체가 (w × h) 칸 가운데 꽉 차게 그릴 변환을 건다 (k 는 배율) */
export function fitShip(ctx: CanvasRenderingContext2D, kind: number, w: number, h: number, scale = 1) {
  const { l, r, t, b } = shipBox(kind);
  const k = Math.min(w / (r - l), h / (b - t));
  ctx.setTransform(k * scale, 0, 0, k * scale, (w / 2 - ((l + r) / 2) * k) * scale, (h / 2 - ((t + b) / 2) * k) * scale);
}

const W = 56;
const H = 40;
/** 부분 그림을 그릴 때의 배율 (크게 그려서 잘라 줄인다) */
const BIG = 3;
/** 그림 둘레 여유 (px) */
const PAD = 3;

const cache = new Map<string, HTMLCanvasElement>();

/** 같은 그림을 여러 곳에 쓸 수 있게 복사해 준다 */
const copyOf = (src: HTMLCanvasElement) => {
  const { c, ctx } = blank();
  ctx.drawImage(src, 0, 0);
  return c;
};

const blank = () => {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = W * dpr;
  c.height = H * dpr;
  c.style.width = `${W}px`;
  c.style.height = `${H}px`;
  c.className = "thumb-art";
  return { c, dpr, ctx: c.getContext("2d")! };
};

/** 그려진 것의 네모 (투명하지 않은 곳) */
function inkBox(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const d = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** 갑판·선실·돛 한 부분만 그려 그 부분이 칸에 꽉 차게 맞춘다 */
function onlyPart(kind: number, look: Look, part: "deck" | "cabin" | "sail") {
  const S = 260;
  const off = document.createElement("canvas");
  off.width = off.height = S * BIG * 2;
  const octx = off.getContext("2d", { willReadFrequently: true })!;
  octx.setTransform(BIG, 0, 0, BIG, S * BIG, S * BIG);
  drawShip(octx, look, kind - SHIP_FIRST, false, 0, part);
  const box = inkBox(octx, off.width, off.height);
  const { c, dpr, ctx } = blank();
  if (!box) return c;
  const k = Math.min((W - PAD * 2) / box.w, (H - PAD * 2) / box.h) * dpr;
  ctx.drawImage(off, box.x, box.y, box.w, box.h, (W * dpr - box.w * k) / 2, (H * dpr - box.h * k) / 2, box.w * k, box.h * k);
  return c;
}

/** 벽지·바닥: 무늬가 보이는 한 조각만 크게 */
function patch(kind: number, look: Look, field: "wall" | "floor") {
  const r = shipRoom(kind - SHIP_FIRST, [0], 0)!;
  const { c, dpr, ctx } = blank();
  const pw = 42;
  const ph = (pw * H) / W;
  const x0 = field === "wall" ? r.left + 62 : (r.left + r.right) / 2 - pw / 2;
  const y0 = field === "wall" ? r.top - 42 : r.top + 8;
  const k = (W / pw) * dpr;
  ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  ctx.beginPath();
  ctx.rect(x0, y0, pw, ph);
  ctx.clip();
  drawCabinFinishes(ctx, r, look);
  return c;
}

/** 목록 칸 그림: field 의 index 번째 모양을 지금 고른 모양에 입혀 그린다. 바꾸는 부분만 보이게 한다 */
export function partThumb(kind: number, look: Look, field: LookField, index: number): HTMLCanvasElement {
  const next = { ...look, [field]: index };
  const key = [kind, field, index, field === "wall" || field === "floor" ? `${next.wall}.${next.floor}` : `${next.roof}.${next.hull}.${next.color}.${next.sail}`].join("|");
  const hit = cache.get(key);
  if (hit) return copyOf(hit);
  let c: HTMLCanvasElement;
  if (field === "wall" || field === "floor") c = patch(kind, next, field);
  else if (field === "deck" || field === "cabin" || field === "sail") c = onlyPart(kind, next, field);
  else {
    // 선체·선체 색·선실 색: 배 전체
    const { c: cv, dpr, ctx } = blank();
    fitShip(ctx, kind, W, H, dpr);
    drawShipAt(ctx, kind, next);
    c = cv;
  }
  cache.set(key, c);
  return copyOf(c);
}
