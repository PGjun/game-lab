import { type Ctx, el, line, path, rr } from "./brush";
import { letGo } from "./deeds";
import { deckOf, H, type P, type Ship } from "./map";
import { depthAt } from "./sea";
import { emit, type Input, noise, type Player, type Sim } from "./sim";

/**
 * 숨는 곳: 옷장 안과 탁자 밑. 안에 있으면 아무도 못 보고 못 듣는다.
 * 대신 들어가는 것을 들키면 뒤진다: 선장은 소리 난 자리에서 가장 가까운 곳 앞에 서고, 뛰어 들어간 소리를 들었으면 연다. 안내원은 본 곳에 와서 노크하고 연다.
 */
export type Nook = P & { id: number; kind: "wardrobe" | "table"; left: number; w: number; /** 누가 열어젖힌 뒤 남은 때 */ open: number };
export const nooksOf = (ship: Ship): Nook[] =>
  ship.props
    .filter((q) => q.kind === "wardrobe" || q.kind === "table")
    .map((q, id) => ({ id, kind: q.kind as Nook["kind"], x: q.x + q.w * (q.kind === "table" ? 0.5 : 0.64), y: q.deck * H, left: q.x, w: q.w, open: 0 }));
const usable = (s: Sim, n: Nook): boolean => depthAt(s.sea, n) < 22;
export const hiddenIn = (s: Sim, n: Nook): Player | undefined => s.players.find((p) => p.nook === n.id && !p.out && p.taken <= 0);
/** 지금 들어갈 수 있는 곳 */
export function nookAt(s: Sim, p: Player): Nook | null {
  if (!p.ground || p.stair >= 0 || p.swim) return null;
  for (const n of s.nooks)
    if (Math.abs(n.y - p.y) < 8 && Math.abs(n.x - p.x) < (n.kind === "table" ? 40 : 28) && n.open <= 0 && usable(s, n) && !hiddenIn(s, n)) return n;
  return null;
}
/** 소리 난 자리에서 가장 가까운 숨을 곳 */
export function nookNear(s: Sim, at: P, r: number): Nook | null {
  let b: Nook | null = null;
  for (const n of s.nooks) {
    const d = Math.abs(n.x - at.x);
    if (deckOf(at.y) === deckOf(n.y) && d < r && usable(s, n) && (!b || d < Math.abs(b.x - at.x))) b = n;
  }
  return b;
}
/** 쫓기거나 곧 마주칠 참인가: 그럴 때는 손 버튼이 줍기보다 숨기를 먼저 보인다 */
export const scared = (s: Sim, p: Player): boolean =>
  (s.foe.mode !== "stand" && deckOf(s.foe.y) === deckOf(p.y) && Math.abs(s.foe.x - p.x) < 460) ||
  s.things.some(
    (h) =>
      (h.kind === "usher" ? h.mode === "come" : h.kind === "child" && (h.mode === "come" || h.mode === "angry")) &&
      Math.abs(h.y - p.y) < 60 &&
      Math.abs(h.x - p.x) < 330,
  );
export function enter(s: Sim, p: Player, n: Nook): void {
  if (s.mirror) return;
  const loud = Math.abs(p.vx) > 84;
  letGo(s, p, loud ? "slip" : "set");
  p.nook = n.id;
  p.nookT = 0;
  p.nookLoud = loud;
  p.vx = p.vy = 0;
  p.stride = 0;
  emit(s, "hide", n, n.kind === "table" ? 0 : 1, { who: p.id });
  noise(s, n, loud ? 90 : 16);
}
export function leave(s: Sim, p: Player): void {
  const n = s.nooks[p.nook];
  p.nook = -1;
  if (n) {
    p.x = n.x;
    p.y = n.y;
    emit(s, "hide", n, n.kind === "table" ? 0 : 1, { who: p.id });
  }
}
/** 숨어 있는 동안: 옆으로 밀거나 뛰면 나온다. 물이 차면 있을 수 없다 */
export function stepHidden(s: Sim, p: Player, q: Input, dt: number): void {
  const n = s.nooks[p.nook];
  p.nookT += dt;
  p.still += dt;
  p.breath = Math.min(10, p.breath + dt * 5);
  p.x += (n.x - p.x) * Math.min(1, dt * 14);
  p.y = n.y;
  if ((p.nookT > 0.45 && (Math.abs(q.mx) > 0.3 || q.jump || q.act || q.my < -0.7)) || !usable(s, n)) leave(s, p);
}
/** 열어젖힌다: 안에 있던 사람을 돌려준다 */
export function pry(s: Sim, n: Nook): Player | undefined {
  n.open = 2.2;
  emit(s, "pry", n, n.kind === "table" ? 0 : 1);
  const p = hiddenIn(s, n);
  if (p) p.nook = -1;
  return p;
}

const WOOD = ["#6d4a35", "#855c41"],
  IRON = ["#48505c", "#5c6673"],
  PIT = "#0b090e";
/** 구운 방 위에 덧그리는 문짝과 식탁보: 빈 곳은 살짝 열려 있고, 누가 있으면 닫힌 틈으로 눈이 보인다 */
export function drawNook(c: Ctx, n: Nook, full: boolean, t: number): void {
  const { left: x, y, w } = n,
    blink = Math.sin(t * 1.3 + n.id) > 0.96 || Math.sin(t * 0.7 + n.id * 2) > 0.985 ? 0.15 : 1,
    eyes = (a: number, b: number) => {
      if (full)
        for (const q of [-4.6, 4.6]) {
          el(c, a + q, b, 2.6, 3 * blink, "#f3ead8");
          el(c, a + q + Math.sin(t * 0.9) * 0.9, b, 1.2, 1.5 * blink, "#2a1c22");
        }
    };
  if (n.kind === "wardrobe") {
    const [dark, lit] = y > H * 4.5 ? IRON : WOOD,
      m = x + w / 2;
    if (n.open > 0) {
      path(c, dark, `M${x + w - 4} ${y - 106} l22 9 v86 l-22 3z`);
      path(c, lit, `M${x + w - 4} ${y - 106} l3 1.2 v95 l-3 .4z`);
      return;
    }
    if (!full) {
      path(c, dark, `M${x + w - 4} ${y - 106} l9 5 v90 l-9 3z`);
      return;
    }
    rr(c, m + 1, y - 106, w / 2 - 5, 98, 2, dark);
    for (let k = 0; k < 4; k++) rr(c, m + 4, y - 98 + k * 9, w / 2 - 11, 3, 1, PIT);
    rr(c, m + 1, y - 49, w / 2 - 5, 13, 1, PIT);
    eyes(m + w / 4 - 1.5, y - 42.5);
    el(c, m + 5, y - 28, 1.6, 1.6, "#a0814c");
    return;
  }
  const a = x + 10,
    b = x + w - 10;
  if (n.open > 0) {
    rr(c, a + 2, y - 34, b - a - 4, 32, 2, PIT);
    path(c, "#c4baa5", `M${a + 6} ${y - 37} H${b - 6} L${b - 12} ${y - 52} Q${(a + b) / 2} ${y - 46} ${a + 12} ${y - 53}z`);
    return;
  }
  if (!full) return;
  rr(c, a + 1, y - 34, b - a - 2, 33, 2, PIT);
  path(c, "#a79d8b", `M${a + 2} ${y - 36} H${b - 2} L${b} ${y - 17} q-7 5 -14 0 t-14 0 t-14 0 t-14 0 t-16 0z`);
  for (let k = 1; k < 5; k++) line(c, "rgba(60,48,52,0.35)", 1.4, a + k * 14, y - 32, a + k * 14 + 1, y - 18);
  rr(c, a + 2, y - 37, b - a - 4, 3, 1, "#c4baa5");
  eyes((a + b) / 2, y - 8.5);
}
