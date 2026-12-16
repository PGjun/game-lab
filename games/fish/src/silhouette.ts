/** 도감에서 아직 못 잡은 것 (물고기·곤충·줍는 것): 그린 모양을 회색 한 색으로 덮어 바깥 모양만 남긴다 */
export function silhouette(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#8a8f96";
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
