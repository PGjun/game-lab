import type { Body } from "./body";
import type { Item } from "./goods";
import { type Box, deckOf, DECKS, H, type Ledge, type P, PANEL, THICK } from "./map";
import { emit, type Lift, noise, type Player, type Sim } from "./sim";

export const cageAt = (l: Lift, d: number): boolean => !l.moving && Math.abs(l.y - d * H) < 1;
/** 이 층으로 부를 수 있나: 와 있지 않고, 아직 안 불렀고, 이미 오는 중도 아닐 때 */
export const canCall = (l: Lift, d: number): boolean => !cageAt(l, d) && !l.calls.includes(d) && !((l.moving || l.wait > 0) && l.to === d);
export const inCage = (l: Lift, p: P): boolean => p.x > l.x - 4 && p.x < l.x + l.w + 4 && Math.abs(p.y - l.y) < 70;
/** 승강기 문은 칸이 와 있을 때만 열린다 */
export function gates(s: Sim): Box[] {
  const out: Box[] = [],
    l = s.lift;
  for (let d = 1; d < DECKS; d++) if (!cageAt(l, d)) out.push({ x: l.x - 6, y: (d - 1) * H + THICK, w: 8, h: H - THICK });
  if (lidY(l) < 0 && !cageAt(l, 0)) for (const x of [l.x - 6, l.x + l.w - 2]) out.push({ x, y: -ROOF, w: 8, h: ROOF - 2 });
  return out;
}
export const cage = (l: Lift): Ledge => ({ x: l.x - 2, y: l.y, w: l.w + 4 });
/** 칸 지붕 높이. 꼭대기 갑판의 철판 뚜껑은 평소에 구멍을 덮고 있다가, 칸이 올라오면 지붕에 얹혀 같이 들린다 (위에 선 사람도) */
export const ROOF = 126;
export const lidY = (l: Lift): number => Math.min(0, l.y - ROOF);
/** 칸 바닥과 지붕 사이에 있나: 여기서는 물이 차도 떠오르지 않고 칸 바닥에 서서 칸과 같이 움직인다 */
export const caged = (l: Lift, p: P): boolean => p.x > l.x - 4 && p.x < l.x + l.w + 4 && p.y > l.y - ROOF + 12 && p.y < l.y + 10;
export const lid = (l: Lift): Ledge => ({ x: l.x - 4, y: lidY(l), w: l.w + 8 });
/** 칸 안 버튼판 앞에 섰나: 그때만 위·아래를 누를 수 있다 */
export function panelOf(s: Sim, p: Player): { up: boolean; down: boolean } | undefined {
  if (p.out || p.taken > 0 || p.down > 0 || p.nook >= 0 || p.stair >= 0) return undefined;
  const l = s.lift;
  return Math.abs(p.x - l.x - PANEL) < 22 && p.x < l.x + l.w + 2 && Math.abs(p.y - l.y) < 12 ? { up: l.to > 0, down: l.to < DECKS - 1 } : undefined;
}
/** 버튼 한 번에 한 층. 움직이는 동안 또 누르면 한 층 더 */
export function press(s: Sim, p: Player, way: number): void {
  if (s.mirror) return;
  const q = panelOf(s, p),
    l = s.lift;
  if (!q || !(way < 0 ? q.up : q.down)) return;
  l.to += Math.sign(way);
  if (!l.moving && l.wait <= 0) l.wait = 0.12;
  emit(s, "press", p, Math.sign(way), { who: p.id });
  noise(s, p, 40);
}
/** 칸에 짐이나, 놓아 둔 인형이 있나 */
export const laden = (s: Sim, l: Lift): boolean => !!freight(s, l) || s.players.some((p) => p.doll && p.by < 0 && inCage(l, p));
/** 칸에 놓인 짐 */
export const freight = (s: Sim, l: Lift): Item | undefined =>
  s.items.find((q) => !q.gone && !q.loaded && !q.held.length && q.k.price && q.thief < 0 && inCage(l, q));
/** 칸을 y 로 옮긴다: 칸 안에 있는 것과 뚜껑 위에 선 것(all 가운데)이 같이 간다 */
export function slide(l: Lift, y: number, all: readonly Body[]): void {
  const dy = y - l.y,
    top = lidY(l),
    inside = all.filter((b) => caged(l, b));
  l.y = y;
  const up = lidY(l) - top,
    on = (x: number) => x > l.x - 6 && x < l.x + l.w + 6;
  for (const b of all)
    if (inside.includes(b)) b.y += dy;
    else if (up && on(b.x) && Math.abs(b.y - top) < 6 && b.vy >= -20) b.y += up;
}
export function stepLift(s: Sim, l: Lift, dt: number): void {
  // 불이 나가면 그 자리에 멈춘다. 눌러 둔 층은 불이 켜지면 이어서 간다
  if (s.power.left > 0) return;
  const mid = { x: l.x + l.w / 2, y: l.y };
  l.idle = l.moving || l.wait > 0 ? 0 : l.idle + dt;
  // 부른 층으로: 타거나 싣는 사람이 있으면 조금 기다린다
  if (l.calls.length && !l.moving && l.wait <= 0) {
    const d = deckOf(l.y);
    l.calls = l.calls.filter((q) => !cageAt(l, q));
    const ghost = [s.foe, ...s.things].some((h) => h.inside),
      hold =
        l.y < 1 && laden(s, l)
          ? 14
          : s.players.some((p) => !p.out && p.taken <= 0 && inCage(l, p))
            ? 8
            : s.players.some((p) => !p.out && (p.hold || p.mate >= 0) && deckOf(p.y) === d && Math.abs(p.x - mid.x) < 300)
              ? 6
              : 0.6;
    if (l.calls.length && !ghost && l.idle > hold) {
      l.to = l.calls.shift()!;
      l.wait = 0.3;
    }
  }
  const goal = l.to * H;
  if (l.wait > 0) {
    l.wait -= dt;
    if (l.wait <= 0 && Math.abs(goal - l.y) > 1) {
      l.moving = true;
      emit(s, "lift", mid);
    }
  }
  if (l.moving) {
    slide(l, l.y + Math.sign(goal - l.y) * Math.min(Math.abs(goal - l.y), 215 * dt), [...s.items.filter((i) => !i.gone && !i.loaded), ...s.players]);
    for (const h of [s.foe, ...s.things]) if (h.inside) h.y = l.y;
    l.noiseT -= dt;
    if (l.noiseT < 0) {
      l.noiseT = 0.55;
      emit(s, "lift", mid, 0);
      if (s.t > 12 && (freight(s, l) || s.players.some((p) => !p.out && inCage(l, p))) && !s.foe.inside) noise(s, { x: mid.x, y: l.to ? goal : l.y }, 150);
    }
    if (l.y === goal) {
      l.moving = false;
      emit(s, "liftstop", { x: mid.x, y: l.y });
    }
  }
}
