import type { GameEvent, State, Vec } from "./types";

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * 원(p, 반지름 r)이 줄(a-b)에 닿았나. 양 끝에서 gap 안쪽은 줄로 치지 않는다 (사람 바로 옆).
 * 닿았으면 줄 위의 가장 가까운 점, 아니면 null.
 */
export function ropeTouch(p: Vec, r: number, a: Vec, b: Vec, gap: number): Vec | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < gap * 2) return null;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (len * len);
  const along = t * len;
  if (along < gap || along > len - gap) return null;
  const q = { x: a.x + dx * t, y: a.y + dy * t };
  return Math.hypot(p.x - q.x, p.y - q.y) < r ? q : null;
}

/** 사람이 맞음: ♥ -1, 0이 되면 게임 끝 */
export function hurtPlayer(s: State, who: 0 | 1, ev: GameEvent[]): void {
  s.hearts--;
  const p = s.players[who];
  ev.push({ e: "hit", x: p.x, y: p.y, who });
  if (s.hearts <= 0) s.over = true;
}
