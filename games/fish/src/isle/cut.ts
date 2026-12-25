import type { Vec } from "../types";
import { area, type Box } from "./area";
import type { ShapeName } from "./shapes";

/**
 * 땅 조각을 구울 때 쓰는 모양: 섬 전체 둘레를 조각 둘레만큼 잘라 작은 길로 만든다 (점이 적어 폰에서도 빨리 굽는다).
 * 자른 변은 조각 밖 MARGIN 에 있어 보이지 않는다
 */
const MARGIN = 110;
type Ring = { pts: Vec[]; box: Box };
/** 모서리를 한 번 깎아 매끈하게 */
const smooth = (r: Vec[]): Vec[] => r.flatMap((a, i) => {
  const b = r[(i + 1) % r.length];
  return [{ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }];
});
const ringOf = (pts: Vec[]): Ring => ({
  pts,
  box: { x0: Math.min(...pts.map((p) => p.x)), x1: Math.max(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), y1: Math.max(...pts.map((p) => p.y)) },
});
const shapes = new Map<ShapeName | Vec[], Ring[]>();
const ringsOf = (key: ShapeName | Vec[]): Ring[] => {
  let r = shapes.get(key);
  if (!r) shapes.set(key, (r = (typeof key === "string" ? area(key).rings.map(smooth) : [key]).map(ringOf)));
  return r;
};
/** 네모 한 변으로 자르기 */
function side(pts: Vec[], ax: "x" | "y", v: number, keep: 1 | -1): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ia = (a[ax] - v) * keep >= 0, ib = (b[ax] - v) * keep >= 0;
    if (ia) out.push(a);
    if (ia !== ib) {
      const t = (v - a[ax]) / (b[ax] - a[ax]);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export type Cutter = {
  box: Box;
  /** 섬 모양 (이름) 이나 둘레 하나를 이 조각만큼 자른 길 */
  (key: ShapeName | Vec[]): Path2D;
  /** 이 조각에 그 모양이 걸치나 */
  hits(key: ShapeName | Vec[]): boolean;
  /** 조각에서 모양을 뺀 나머지 */
  not(key: ShapeName | Vec[]): Path2D;
};
/** 조각 하나를 굽는 동안 쓴다 */
export function cutter(chunk: Box): Cutter {
  const b = { x0: chunk.x0 - MARGIN, y0: chunk.y0 - MARGIN, x1: chunk.x1 + MARGIN, y1: chunk.y1 + MARGIN };
  const done = new Map<ShapeName | Vec[], { path: Path2D; any: boolean }>();
  const get = (key: ShapeName | Vec[]) => {
    let d = done.get(key);
    if (d) return d;
    d = { path: new Path2D(), any: false };
    for (const { pts, box } of ringsOf(key)) {
      if (box.x0 > b.x1 || box.x1 < b.x0 || box.y0 > b.y1 || box.y1 < b.y0) continue;
      const q = side(side(side(side(pts, "x", b.x0, 1), "x", b.x1, -1), "y", b.y0, 1), "y", b.y1, -1);
      if (q.length < 3) continue;
      d.any = true;
      q.forEach((p, i) => (i ? d!.path.lineTo(p.x, p.y) : d!.path.moveTo(p.x, p.y)));
      d.path.closePath();
    }
    done.set(key, d);
    return d;
  };
  return Object.assign((key: ShapeName | Vec[]) => get(key).path, {
    box: chunk,
    hits: (key: ShapeName | Vec[]) => get(key).any,
    not(key: ShapeName | Vec[]) {
      const p = new Path2D();
      p.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      p.addPath(get(key).path);
      return p;
    },
  });
}

/** 땅에 흩뿌린 작은 그림들: 씨앗으로 한 번만 정해 두고, 조각마다 걸치는 것만 그린다. r: 자리에서 닿는 거리 */
export type Mark = { x: number; y: number; r: number; paint: (c: CanvasRenderingContext2D) => void };
export type Add = (x: number, y: number, r: number, paint: Mark["paint"]) => void;
export function marks(make: (add: Add) => void): (c: CanvasRenderingContext2D, k: Cutter) => void {
  let list: Mark[] | undefined;
  return (c, { box: b }) => {
    if (!list) {
      const out: Mark[] = (list = []);
      make((x, y, r, paint) => out.push({ x, y, r, paint }));
    }
    for (const m of list) if (m.x + m.r > b.x0 && m.x - m.r < b.x1 && m.y + m.r > b.y0 && m.y - m.r < b.y1) m.paint(c);
  };
}
