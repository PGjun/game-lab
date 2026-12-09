import type { Vec } from "./types";

const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2), Math.sin((i / 16) * Math.PI * 2)] as const);

/** p 둘레(반지름 r)에서 막힌 쪽의 평균 방향 = 벽을 향한 법선. 둘레가 다 열려 있으면 null */
function wallNormal(p: Vec, ok: (q: Vec) => boolean, r: number): Vec | null {
  let nx = 0;
  let ny = 0;
  for (const [c, s] of DIRS) {
    if (!ok({ x: p.x + c * r, y: p.y + s * r })) {
      nx += c;
      ny += s;
    }
  }
  const l = Math.hypot(nx, ny);
  return l < 1e-6 ? null : { x: nx / l, y: ny / l };
}

/**
 * (sx, sy) 만큼 가려다 막혔을 때 벽을 따라 미끄러진 자리 (벽으로 들어가는 성분만 없앤다).
 * 물가·강가·잔교 끝·장식 등 모양을 몰라도 둘레를 재서 벽 방향을 찾는다. r 은 한 걸음보다 커야 한다. 못 가면 null
 */
export function slideStep(p: Vec, sx: number, sy: number, ok: (q: Vec) => boolean, r: number): Vec | null {
  const n = wallNormal(p, ok, r);
  if (!n) return null;
  const into = sx * n.x + sy * n.y;
  if (into <= 0) return null;
  const tx = sx - into * n.x;
  const ty = sy - into * n.y;
  if (Math.abs(tx) + Math.abs(ty) < 1e-3) return null;
  for (const k of [1, 0.5]) {
    const q = { x: p.x + tx * k, y: p.y + ty * k };
    if (ok(q)) return q;
  }
  return null;
}
