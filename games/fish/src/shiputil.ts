/** 중형·대형 선박 그림 공용 도구와 색 (GPT 시안 boat-preview.ts 에서 옮김, 시안은 codex/design-preview 브랜치) */
export type BoatColor = { side: string; bottom: string };
export const teal = "#4f847b";
export const darkTeal = "#386761";
export const cream = "#fff0d2";
export const wood = "#d9aa76";
export const coral = "#e4826f";
export const navy = "#2f5d8a";

export function fill(ctx: CanvasRenderingContext2D, d: string, color: string) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
}

export function line(ctx: CanvasRenderingContext2D, d: string, color: string, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(d));
}

export function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function porthole(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, frame: string) {
  oval(ctx, x, y, r, r, frame);
  oval(ctx, x, y, r - 3, r - 3, "#8bc8d9");
  oval(ctx, x - r * 0.24, y - r * 0.28, r * 0.33, r * 0.14, "#c8e7e9");
}

export function helmWheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rim: string, hub: string) {
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3;
    const dx = Math.cos(angle) * (r + 2);
    const dy = Math.sin(angle) * (r + 2);
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
  }
  ctx.stroke();
  oval(ctx, x, y, 2.4, 2.4, hub);
}

export function plant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  fill(ctx, "M-11 -12 H11 L8 0 Q0 4 -8 0 Z", "#c4896c");
  fill(ctx, "M0 -11 Q-18 -13 -15 -27 Q-5 -28 0 -16 Q-5 -35 5 -37 Q13 -29 4 -16 Q11 -28 18 -23 Q18 -15 4 -11 Z", "#779666");
  round(ctx, -12, -14, 24, 5, 2, "#dba082");
  ctx.restore();
}
