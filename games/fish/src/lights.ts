import type { Vec } from "./types";

/** 불빛 하나: 자리, 반지름, 세기 (0~1, 밤일수록 크다) */
export type LightSpot = readonly [p: Vec, r: number, k: number];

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

/** 어둠 한 장 (화면 크기) */
let shade: CanvasRenderingContext2D | undefined;

/** 가운데 a 에서 가장자리 0 까지 부드럽게 (가운데부터 천천히 옅어져 둥근 테두리가 안 보인다) */
function spot(c: CanvasRenderingContext2D, [p, r, k]: LightSpot, rgb: string, a: number) {
  const R = r * LIGHT_SPREAD;
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
  for (let i = 0; i <= 10; i++) {
    const s = (i / 10) * (i / 10) * (3 - (2 * i) / 10);
    g.addColorStop(i / 10, `rgba(${rgb},${Math.min(1, k * a) * (1 - s) * (1 - s * 0.35)})`);
  }
  c.fillStyle = g;
  c.fillRect(p.x - R, p.y - R, R * 2, R * 2);
}

/**
 * 하루 빛(tint: 아침 살구 · 저녁 주황 · 밤 남색)을 화면에 덮는다. 불빛 자리는 그 빛을 지워(구멍) 원래 색이 또렷하게 보이고,
 * 노랗게 살짝 물들인 뒤 주황빛을 조금 더한다. 겹친 불빛은 구멍이 겹쳐 더 걷힐 뿐 하얗게 뜨지 않는다.
 * ctx 는 마을 좌표로 그리는 중이어야 한다.
 */
export function drawNight(ctx: CanvasRenderingContext2D, tint: string, spots: readonly LightSpot[]): void {
  if (!spots.length) {
    // 불빛이 안 보이면 어둠 한 장을 따로 만들 것 없이 바로 덮는다
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    return;
  }
  const m = ctx.getTransform();
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  for (const s of spots) spot(ctx, s, WARM_RGB, HOLE * WARM);
  ctx.restore();

  const d = (shade ??= document.createElement("canvas").getContext("2d")!);
  if (d.canvas.width !== width || d.canvas.height !== height) {
    d.canvas.width = width;
    d.canvas.height = height;
  }
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, width, height);
  d.fillStyle = tint;
  d.fillRect(0, 0, width, height);
  d.setTransform(m);
  d.globalCompositeOperation = "destination-out";
  for (const s of spots) spot(d, s, "0,0,0", HOLE);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(d.canvas, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const s of spots) spot(ctx, s, GLOW_RGB, GLOW);
  ctx.restore();
}
