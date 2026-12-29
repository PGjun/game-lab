import { paintTank, tankSize } from "./aquariumart";
import { drawStash } from "./stashart";
import { FURN_STASH, FURN_VIV } from "./ships";
import { paintVivarium, vivariumSize } from "./vivart";

/** 선실 가구 작은 그림 (가방 칸·상세·가게용): 어항·채집통은 방에 놓이는 것과 같은 그림 · 개인 창고는 섬 장식 그림 */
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
  const viv = kind >= FURN_VIV;
  const size = viv ? vivariumSize(kind - FURN_VIV) : tankSize(kind);
  const k = Math.min(w / (size.w + 6), h / (size.h + size.top + 4));
  ctx.translate(w / 2 - (size.w * k) / 2, h / 2 - ((size.h - size.top) * k) / 2);
  ctx.scale(k, k);
  if (viv) paintVivarium(ctx, kind - FURN_VIV);
  else paintTank(ctx, kind);
  return c;
}
