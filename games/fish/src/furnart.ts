import { AQUARIUMS, drawAquarium } from "./aquariumart";
import { drawStash } from "./stashart";
import { FURN_STASH } from "./ships";

/** 선실 가구 작은 그림 (가방 칸·상세·가게용): 어항은 방에 놓이는 것과 같은 그림 · 개인 창고는 섬 장식 그림 */
export function furnCanvas(kind: number, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (kind === FURN_STASH) {
    drawStash(ctx, w / 2, h * 0.85, Math.min(w / 52, h / 42));
    return c;
  }
  const tank = AQUARIUMS[kind];
  const k = Math.min(w / (tank.width + 6), h / (tank.height + 34));
  drawAquarium(ctx, tank, w / 2, h / 2 + ((tank.height + 28) * k) / 2, k, false);
  return c;
}
