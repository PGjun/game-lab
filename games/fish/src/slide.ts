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

/**
 * 사람 걷기 (섬·선실 같이 쓴다: 걷는 방식은 하나, 걸을 수 있는 곳만 공간마다 ok 로 넘긴다).
 * 프레임 간격이 길어져도 좁은 벽을 건너뛰지 않도록 5px 씩 나눠 간다. 막히면 round(둥근 벽을 따라 도는 자리, 있으면 먼저) →
 * 둘레를 재서 벽 따라 미끄러지기 → 그래도 막히면 갈 수 있는 축(가로·세로)으로만
 */
export function walkOn(p: Vec, dir: Vec, speed: number, dt: number, ok: (q: Vec) => boolean, round?: (p: Vec, next: Vec, sx: number, sy: number) => Vec | null): void {
  const dx = dir.x * speed * dt;
  const dy = dir.y * speed * dt;
  if (dx === 0 && dy === 0) return;
  const steps = Math.ceil(Math.hypot(dx, dy) / 5);
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    const next = { x: p.x + sx, y: p.y + sy };
    if (ok(next)) {
      p.x = next.x;
      p.y = next.y;
      continue;
    }
    const curved = round?.(p, next, sx, sy);
    if (curved && ok(curved)) {
      p.x = curved.x;
      p.y = curved.y;
      continue;
    }
    const slid = slideStep(p, sx, sy, ok, 8);
    if (slid) {
      p.x = slid.x;
      p.y = slid.y;
      continue;
    }
    if (sx && ok({ x: next.x, y: p.y })) p.x = next.x;
    if (sy && ok({ x: p.x, y: next.y })) p.y = next.y;
  }
}
