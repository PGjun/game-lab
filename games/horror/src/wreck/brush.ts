/** 납작한 그림 도구: 테두리 없이 면 두세 톤으로만 그린다 (마을 그림체) */
export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, f: string): void {
  c.fillStyle = f;
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  c.fill();
}
export function box(c: Ctx, x: number, y: number, w: number, h: number, f: string): void {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
export function el(c: Ctx, x: number, y: number, rx: number, ry: number, f: string, a = 0): void {
  c.fillStyle = f;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fill();
}
export function poly(c: Ctx, f: string, ...p: number[]): void {
  c.fillStyle = f;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fill();
}
export function line(c: Ctx, f: string, w: number, ...p: number[]): void {
  c.strokeStyle = f;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
}
export function path(c: Ctx, f: string, d: string): void {
  c.fillStyle = f;
  c.fill(new Path2D(d));
}
/** 자리마다 늘 같은 흩뜨림 (0~1) */
export const grain = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
