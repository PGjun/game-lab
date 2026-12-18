import { canvasDpr } from "@party/art";
import { drawGlowImage, glowImage } from "./glow";
import type { Vec } from "./types";

/** 불빛 하나: 자리, 반지름, 세기 (0~1, 밤일수록 크다) */
export type LightSpot = readonly [p: Vec, r: number, k: number];
/** 하루 빛 색과 진하기 (r, g, b 0~255, a 0~1) */
export type Tint = readonly [r: number, g: number, b: number, a: number];

/** 불빛이 반지름보다 이만큼 넓게 번진다 */
export const LIGHT_SPREAD = 1.6;
/** 불빛 세기 배율: 세기 k 인 빛은 가운데 어둠을 k × HOLE 만큼 걷는다 */
const HOLE = 2.6 * 0.7;
/** 불빛 자리를 노랗게 물들이는 정도 (곱하기라 밝기·대비는 그대로) */
const WARM = 0.4;
/** 남는 주황빛 (더하기, 세면 뿌예진다) */
const GLOW = 0.7 * 0.15;
const WARM_RGB = "255,196,110";
const GLOW_RGB = "255,200,120";
/** 어둠 한 장은 CSS px 2칸에 한 점으로 작게 그려 늘려 붙인다 (고른 색 + 부드러운 구멍뿐이라 같아 보이고, 칠할 점은 훨씬 적다) */
const SHADE_PX = 2;

/** 어둠 한 장 (화면보다 작게) */
let shade: CanvasRenderingContext2D | undefined;
/** 가운데 진하기 1 에서 가장자리 0 까지 부드럽게 (가운데부터 천천히 옅어져 둥근 테두리가 안 보인다) */
const sprite = (rgb: string) =>
  glowImage(Array.from({ length: 11 }, (_, i) => {
    const s = (i / 10) * (i / 10) * (3 - (2 * i) / 10);
    return [i / 10, `rgba(${rgb},${(1 - s) * (1 - s * 0.35)})`] as const;
  }));

/** 불빛 그림을 세기 k × a 로 붙인다 */
function spot(c: CanvasRenderingContext2D, [p, r, k]: LightSpot, img: HTMLCanvasElement, a: number) {
  drawGlowImage(c, img, p.x, p.y, r * LIGHT_SPREAD, k * a);
}

/**
 * 하루 빛(tint: 아침 살구 · 저녁 주황 · 밤 남색)을 화면에 덮는다. 불빛 자리는 그 빛을 지워(구멍) 원래 색이 또렷하게 보이고,
 * 노랗게 살짝 물들인 뒤 주황빛을 조금 더한다. 겹친 불빛은 구멍이 겹쳐 더 걷힐 뿐 하얗게 뜨지 않는다.
 * 하루 빛이 없으면(낮) 어둠 한 장은 건너뛴다. ctx 는 마을 좌표로 그리는 중이어야 한다.
 */
export function drawNight(ctx: CanvasRenderingContext2D, tint: Tint, spots: readonly LightSpot[]): void {
  const fill = `rgba(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0},${tint[3]})`;
  const dark = tint[3] > 0;
  if (!spots.length) {
    // 불빛이 안 보이면 어둠 한 장을 따로 만들 것 없이 바로 덮는다
    if (!dark) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  const warm = sprite(WARM_RGB);
  for (const s of spots) spot(ctx, s, warm, HOLE * WARM);
  ctx.restore();

  if (dark) {
    const { width, height } = ctx.canvas;
    const q = SHADE_PX * canvasDpr(ctx.canvas);
    const w = Math.ceil(width / q);
    const h = Math.ceil(height / q);
    const d = (shade ??= document.createElement("canvas").getContext("2d")!);
    if (d.canvas.width !== w || d.canvas.height !== h) {
      d.canvas.width = w;
      d.canvas.height = h;
    }
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = "copy";
    d.fillStyle = fill;
    d.fillRect(0, 0, w, h);
    const m = ctx.getTransform();
    d.setTransform(m.a / q, m.b / q, m.c / q, m.d / q, m.e / q, m.f / q);
    d.globalCompositeOperation = "destination-out";
    const hole = sprite("0,0,0");
    for (const s of spots) spot(d, s, hole, HOLE);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(d.canvas, 0, 0, w * q, h * q);
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = sprite(GLOW_RGB);
  for (const s of spots) spot(ctx, s, glow, GLOW);
  ctx.restore();
}
