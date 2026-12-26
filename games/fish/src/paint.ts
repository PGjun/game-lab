/** 뽑기 물건 그림이 같이 쓰는 그리기 도구 (spaceart.ts·mageart.ts·xmasart.ts·rodart.ts·fxart.ts·kidbeard.ts). 길(Path2D)은 글자마다 한 번만 만든다 */
export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

const paths = new Map<string, Path2D>();
export const path = (d: string) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
export const fill = (c: Ctx, d: string, color: string) => {
  c.fillStyle = color;
  c.fill(path(d));
};
export const line = (c: Ctx, d: string, color: string, width: number) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(path(d));
};
export const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, color: string, angle = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TAU);
  c.fill();
};
export const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
/** (x, y)를 0, 0 으로 옮겨 그리고 되돌린다 */
export const at = (c: Ctx, x: number, y: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  draw();
  c.restore();
};

/** 네 갈래 별 (가운데 기준, r 크기) */
const STAR = "M0 -1 Q0.16 -0.16 1 0 Q0.16 0.16 0 1 Q-0.16 0.16 -1 0 Q-0.16 -0.16 0 -1Z";
export const twinkle = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  fill(c, STAR, color);
  c.restore();
};

/** 머리카락 색 위에 얹는 결·그늘 (곱슬머리·수염) */
export const HAIR_SHADE = "rgba(70,35,20,0.24)";
export type Point = [number, number];
/** 털 뭉치 선: 점 사이를 바깥으로 볼록하게 잇는다 (화면에서 시계 반대로 돌 때 바깥이 부푼다) */
export function lumps(c: Ctx, edge: readonly Point[], puff: number) {
  c.moveTo(...edge[0]);
  for (let i = 1; i < edge.length; i++) {
    const [ax, ay] = edge[i - 1];
    const [bx, by] = edge[i];
    const len = Math.hypot(bx - ax, by - ay);
    c.quadraticCurveTo((ax + bx) / 2 - (by - ay) / len * puff, (ay + by) / 2 + (bx - ax) / len * puff, bx, by);
  }
}

/** 목록 그림: 캐릭터 없이 물건만 (unit: 네모 한 변의 길이, 가운데가 0, 0) */
export function thingCanvas(size: number, unit: number, draw: (c: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale((dpr * size) / unit, (dpr * size) / unit);
  ctx.translate(unit / 2, unit / 2);
  draw(ctx);
  return c;
}
