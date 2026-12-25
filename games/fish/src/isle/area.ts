import type { Vec } from "../types";
import { SHAPES, type ShapeName } from "./shapes";

/**
 * 섬 모양 조각 (땅 · 모래 · 걷는 곳 등). 지도(plan.ts)에서 미리 뽑아 둔 둘레(shapes.ts)를 읽는다.
 * 안팎 판정은 사칙연산만 써서 모든 기기와 서버가 같은 답을 얻는다 (서버도 쓴다)
 */
export type Box = { x0: number; y0: number; x1: number; y1: number };
export type Area = {
  /** 둘레들 (섬과 구멍. 안쪽이 나아가는 방향의 오른쪽) */
  rings: Vec[][];
  box: Box;
  has: (x: number, y: number) => boolean;
};

/** 글자 하나 = 1/4 px 단위로 -45 ~ 45 (역슬래시는 건너뛴다) */
const digit = (code: number) => (code > 92 ? code - 1 : code) - 80;
/** 둘레 하나: "x,y:" 첫 점 뒤로 한 점에 두 글자 (앞 점에서 옮긴 만큼) */
function unpack(s: string): Vec[] {
  const at = s.indexOf(":");
  const [x0, y0] = s.slice(0, at).split(",").map(Number);
  let [x, y] = [x0, y0];
  const out = [{ x: x / 4, y: y / 4 }];
  for (let i = at + 1; i < s.length; i += 2) {
    x += digit(s.charCodeAt(i));
    y += digit(s.charCodeAt(i + 1));
    out.push({ x: x / 4, y: y / 4 });
  }
  return out;
}

/** 둘레 변을 가로띠(BAND px)로 나눠 담아, 그 높이의 변만 본다 */
const BAND = 16;
export function areaOf(rings: Vec[][]): Area {
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const r of rings) for (const p of r) {
    box.x0 = Math.min(box.x0, p.x);
    box.x1 = Math.max(box.x1, p.x);
    box.y0 = Math.min(box.y0, p.y);
    box.y1 = Math.max(box.y1, p.y);
  }
  /** 띠마다 변 [x1, y1, x2, y2, …] (처음 물을 때 한 번 만든다) */
  let bands: number[][] | null = null;
  const build = () => {
    const out: number[][] = Array.from({ length: Math.floor((box.y1 - box.y0) / BAND) + 1 }, () => []);
    for (const r of rings) r.forEach((a, i) => {
      const b = r[(i + 1) % r.length];
      if (a.y === b.y) return;
      const lo = Math.floor((Math.min(a.y, b.y) - box.y0) / BAND), hi = Math.floor((Math.max(a.y, b.y) - box.y0) / BAND);
      for (let k = lo; k <= hi; k++) out[k].push(a.x, a.y, b.x, b.y);
    });
    return out;
  };
  return {
    rings,
    box,
    has(x, y) {
      if (!(x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1)) return false;
      bands ??= build();
      const e = bands[Math.floor((y - box.y0) / BAND)];
      let inside = false;
      for (let i = 0; i < e.length; i += 4) {
        if (e[i + 1] > y !== e[i + 3] > y && x < e[i] + ((e[i + 2] - e[i]) * (y - e[i + 1])) / (e[i + 3] - e[i + 1])) inside = !inside;
      }
      return inside;
    },
  };
}

const areas = new Map<ShapeName, Area>();
/** 이름의 모양 (처음 쓸 때 한 번 푼다) */
export function area(name: ShapeName): Area {
  let a = areas.get(name);
  if (!a) areas.set(name, (a = areaOf(SHAPES[name].split(" ").filter(Boolean).map(unpack))));
  return a;
}
