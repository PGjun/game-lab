import type { Cam } from "./camera";
import type { Vec } from "./types";

/** 빛을 모아 그리는 밑그림 (화면에 걸친 빛들을 감싸는 네모만큼) */
let layer: CanvasRenderingContext2D | undefined;

/**
 * 같은 빛 여러 개를 겹쳐도 더 밝아지지 않게 그린다 (등불처럼 붙여 놓는 빛).
 * 검은 밑그림에 빛마다 세기를 색으로 적되 칸마다 가장 밝은 값만 남기고(lighten), 그것을 통째로 더한다.
 * 하나만 있으면 rgba(255,200,120,k) 를 더한 것과 같고, 겹친 곳은 더 밝은 쪽만 남는다.
 * ctx 는 마을 좌표에 "lighter" 로 그리는 중이어야 한다.
 */
export function drawLights(ctx: CanvasRenderingContext2D, cam: Cam, lights: readonly Vec[], r: number, k: number): void {
  if (k <= 0) return;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const shown: Vec[] = [];
  for (const p of lights) {
    if (p.x + r < cam.x0 || p.x - r > cam.x0 + cam.w || p.y + r < cam.y0 || p.y - r > cam.y0 + cam.h) continue;
    shown.push(p);
    x0 = Math.min(x0, p.x - r);
    y0 = Math.min(y0, p.y - r);
    x1 = Math.max(x1, p.x + r);
    y1 = Math.max(y1, p.y + r);
  }
  if (!shown.length) return;
  x0 = Math.max(x0, cam.x0);
  y0 = Math.max(y0, cam.y0);
  x1 = Math.min(x1, cam.x0 + cam.w);
  y1 = Math.min(y1, cam.y0 + cam.h);
  const m = ctx.getTransform();
  const s = Math.hypot(m.a, m.b);
  const w = Math.ceil((x1 - x0) * s);
  const h = Math.ceil((y1 - y0) * s);
  if (w <= 0 || h <= 0) return;

  const l = (layer ??= document.createElement("canvas").getContext("2d")!);
  if (l.canvas.width < w || l.canvas.height < h) {
    l.canvas.width = Math.max(w, l.canvas.width);
    l.canvas.height = Math.max(h, l.canvas.height);
  }
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = "source-over";
  l.fillStyle = "#000";
  l.fillRect(0, 0, w, h);
  l.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
  l.globalCompositeOperation = "lighten";
  const core = `rgb(${Math.round(255 * k)},${Math.round(200 * k)},${Math.round(120 * k)})`;
  for (const p of shown) {
    const g = l.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, core);
    g.addColorStop(1, "#000");
    l.fillStyle = g;
    l.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  ctx.drawImage(l.canvas, 0, 0, w, h, x0, y0, w / s, h / s);
}
