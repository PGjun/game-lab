export type Vec = { x: number; y: number };

/** 게임 화면(w×h)을 캔버스 가운데에 맞춘 배율·위치 (CSS px) */
export type View = { scale: number; ox: number; oy: number };

/** 캔버스 크기를 화면에 맞추고, 게임 화면이 들어갈 자리를 정한다. top: 위쪽 HUD 자리 */
export function fitView(canvas: HTMLCanvasElement, w: number, h: number, top = 64, pad = 16): View {
  const dpr = devicePixelRatio || 1;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  const scale = Math.max(0.1, Math.min((cw - pad * 2) / w, (ch - top - pad) / h));
  return { scale, ox: (cw - w * scale) / 2, oy: top + (ch - top - pad - h * scale) / 2 };
}

/** 화면 좌표(clientX/Y) → 게임 좌표 */
export function toWorld(canvas: HTMLCanvasElement, view: View, clientX: number, clientY: number): Vec {
  const r = canvas.getBoundingClientRect();
  return { x: (clientX - r.left - view.ox) / view.scale, y: (clientY - r.top - view.oy) / view.scale };
}

/** 캔버스 한 CSS px 에 든 픽셀 수 (화면 배율보다 낮게 잡은 캔버스도 맞게). 화면에 안 붙은 캔버스는 화면 배율 */
export function canvasDpr(c: HTMLCanvasElement): number {
  return c.clientWidth ? c.width / c.clientWidth : devicePixelRatio || 1;
}

/** 게임 좌표로 그리도록 변환을 건다 (흔들림 포함) */
export function applyView(ctx: CanvasRenderingContext2D, view: View, shake: Vec = { x: 0, y: 0 }): void {
  const dpr = canvasDpr(ctx.canvas);
  const k = dpr * view.scale;
  ctx.setTransform(k, 0, 0, k, dpr * view.ox + shake.x * k, dpr * view.oy + shake.y * k);
}
