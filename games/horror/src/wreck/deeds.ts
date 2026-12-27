import type { Body } from "./body";
import { alone, lay, pickUp } from "./doll";
import { type Item, LIFT } from "./goods";
import { enter, leave, type Nook, nookAt, scared } from "./hide";
import { cageAt, canCall, gates, inCage } from "./lift";
import { load } from "./load";
import { BELL, deckOf, H, type Hole, LEVER, onBoat, type P, plankX, STRAP } from "./map";
import { rouse } from "./rascals";
import { emit, HOLD, LEAVE, met, noise, type Player, type Sim } from "./sim";
import { rob, snap, type Thing } from "./things";

/** 걸친 널빤지의 두께 */
const PLANK = 7;
export type Deed =
  | "drop"
  | "grab"
  | "call"
  | "send"
  | "bell"
  | /** 배에 탔지만 목표를 못 채웠다 */ "short"
  | "hide"
  | "out"
  | "squeak"
  | "wiggle"
  | "plank"
  | "clear"
  | null;
/** 구멍에 걸리거나 지나는 것이 없나 */
const open = (s: Sim, h: Hole): boolean =>
  ![...s.players.filter((q) => !q.out), ...s.items.filter((i) => !i.gone && !i.loaded && !i.held.length)].some(
    (b) => b.x > h.x - 6 && b.x < h.x + h.w + 6 && b.y > h.y + 3 && b.y < h.y + 66,
  );
/** 널빤지 위에 선 사람도 놓인 물건도 없나 */
const bare = (s: Sim, h: Hole): boolean => {
  const on = (b: P, r: number) => b.x + r > h.x && b.x - r < h.x + h.w && b.y > h.y - 60 && b.y < h.y + 4;
  return !s.players.some((q) => !q.out && on(q, 7)) && !s.items.some((i) => !i.gone && !i.loaded && !(i.held.length && i.k.m <= LIFT) && on(i, i.k.r));
};
export function deedOf(s: Sim, p: Player): { deed: Deed; item?: Item; trap?: Thing; nook?: Nook; mate?: Player; hole?: Hole } {
  if (p.doll && !s.over) return { deed: alone(s) ? "wiggle" : "squeak" };
  if (p.taken > 0 || p.down > 0 || p.out || s.over) return { deed: null };
  if (p.nook >= 0) return { deed: "out" };
  // 짐을 든 채로도 손잡이는 당길 수 있다. 부른 뒤에는 다시 놓기
  if (p.hold || p.mate >= 0) {
    const what = p.hold ? { item: p.hold } : { mate: s.players[p.mate] };
    return { deed: p.stair < 0 && Math.abs(p.x - LEVER) < 34 && canCall(s.lift, deckOf(p.y)) ? "call" : "drop", ...what };
  }
  const nook = nookAt(s, p);
  if (nook && scared(s, p)) return { deed: "hide", nook };
  const d = deckOf(p.y);
  let best: Item | undefined,
    score = 1e9;
  for (const i of s.items) {
    if (i.gone || i.loaded || !i.k.price || i.held.length >= (i.k.m > LIFT ? 3 : 1)) continue;
    const dx = Math.abs(i.x - p.x) - i.k.r,
      dy = p.y - i.y;
    if (dx > 20 || dy < -26 || dy > 66) continue;
    const q = dx + Math.abs(dy) * 0.4 - (Math.sign(i.x - p.x) === p.face ? 14 : 0) + (inCage(s.lift, i) ? 40 : 0);
    if (q < score) {
      score = q;
      best = i;
    }
  }
  // 인형이 된 친구: 곁의 물건보다 조금 먼저
  let mate: Player | undefined;
  if (p.stair < 0)
    for (const m of s.players) {
      const dx = Math.abs(m.x - p.x) - 9,
        dy = p.y - m.y;
      if (m === p || !m.doll || m.by >= 0 || dx > 22 || dy < -26 || dy > 66) continue;
      const q = dx + Math.abs(dy) * 0.4 - 16 + (inCage(s.lift, m) ? 40 : 0);
      if (q < score) {
        score = q;
        mate = m;
        best = undefined;
      }
    }
  let trap: Thing | undefined;
  for (const h of s.things)
    if (h.mode === "chest" && h.fake && Math.abs(h.y - p.y) < 40) {
      const dx = Math.abs(h.x - p.x) - 15;
      if (dx < 20 && dx < score) {
        score = dx;
        best = h.fake;
        trap = h;
        mate = undefined;
      }
    }
  // 구멍 옆에 선 널빤지: 구멍에 걸린 것이 없을 때만
  const hole =
    p.stair < 0 && p.ground
      ? s.ship.holes.find((h) => !h.laid && Math.abs(h.y - p.y) < 4 && Math.abs(plankX(h) - p.x) < Math.min(24, score + 6) && open(s, h))
      : undefined;
  if (hole) return { deed: "plank", hole };
  // 칸 안에서는 선 칸의 끈만, 밖에서는 벽 손잡이만 닿는다
  const l = s.lift,
    stop = cageAt(l, d) && l.wait <= 0,
    lift = inCage(l, p) ? stop && Math.abs(p.x - l.x - STRAP) < 35 : (canCall(l, d) || stop) && Math.abs(p.x - LEVER) < 35;
  // 빈 칸은 올릴 것이 없다: 짐이나 사람이 있을 때만
  const here = lift && cageAt(l, d),
    idle = here && !s.items.some((i) => !i.gone && !i.loaded && inCage(l, i)) && !s.players.some((q) => !q.out && inCage(l, q));
  if (lift && !idle && d > 0 && (!(best || mate) || score > 6)) return { deed: here ? "send" : "call" };
  if (lift && d === 0 && !best && !mate && !cageAt(l, 0)) return { deed: "call" };
  if (mate) return { deed: "grab", mate };
  if (best) return { deed: "grab", item: best, trap };
  if (nook) return { deed: "hide", nook };
  // 걸친 널빤지: 위에 아무것도 없을 때만 다시 세운다
  const over =
    p.stair < 0 && p.ground ? s.ship.holes.find((h) => h.laid > 0.6 && Math.abs(h.y - p.y) < 4 && Math.abs(plankX(h) - p.x) < 24 && bare(s, h)) : undefined;
  if (over) return { deed: "clear", hole: over };
  // 배 위 어디서나 떠날 수 있다. 막 실은 손으로 한 번 더 눌러 떠나지 않게 잠깐 쉰다
  return { deed: onBoat(p) && s.depart <= 0 && p.handT > 1 ? (met(s) ? "bell" : "short") : null };
}
/** 손에서 떠난 것(물건이나 인형, r 반너비)의 첫 자리와 빠르기 */
export function release(s: Sim, p: Player, b: Body, r: number, how: "set" | "toss" | "slip"): void {
  const toss = how === "toss",
    slip = how === "slip";
  b.x = p.x + p.face * 14;
  b.y = p.y - (toss ? 34 : slip ? HOLD + 6 : 8);
  b.vx = toss ? p.face * 250 + p.vx * 0.4 : p.vx * 0.3;
  b.vy = toss ? -130 : slip ? -120 : 0;
  b.ground = false;
  // 벽이나 닫힌 승강기 문에 붙어 놓치면 그 너머로 빠지지 않게 내 쪽에 둔다
  for (const q of [...s.ship.solids, ...gates(s)])
    if (q.h > 40 && b.y > q.y && b.y - 30 < q.y + q.h && b.x + r > q.x && b.x - r < q.x + q.w) b.x = p.x < q.x + q.w / 2 ? q.x - r : q.x + q.w + r;
  // 계단 위쪽에서 놓으면 위층 바닥에 끼지 않게 그 바닥에 올려놓는다
  if (p.stair >= 0) {
    const top = s.ship.stairs[p.stair].d * H;
    if (p.y - top < 80) b.y = top - 1;
  }
}
/** set 살며시 내려놓기 · toss 던지기 · slip 놓치기: 떨어져 값이 깎인다 */
export function letGo(s: Sim, p: Player, how: "set" | "toss" | "slip" = "set"): void {
  if (s.mirror) return;
  if (p.mate >= 0) {
    lay(s, p, how);
    return;
  }
  const i = p.hold,
    toss = how === "toss";
  if (!i) return;
  p.hold = null;
  p.handT = 0;
  i.held = i.held.filter((n) => n !== p.id);
  i.way = i.kind === "soldier" ? p.face : i.way;
  if (i.k.m <= LIFT) release(s, p, i, i.k.r, how);
  emit(s, toss ? "toss" : "drop", i, i.k.m, { item: i, who: p.id });
  if (onBoat(i) && !toss) load(s, i);
}
/** 널빤지를 구멍에 걸치거나 다시 세운다 */
export function setPlank(s: Sim, h: Hole, on: boolean): void {
  h.laid = on ? 0.001 : -0.34;
  s.ship.solids = s.ship.solids.filter((b) => !(b.x === h.x && b.y === h.y && b.h === PLANK));
  if (on) s.ship.solids.push({ x: h.x, y: h.y, w: h.w, h: PLANK });
}
/** 널빤지가 넘어가고 서는 때 */
export function stepPlanks(s: Sim, dt: number): void {
  for (const h of s.ship.holes) if (h.laid) h.laid = h.laid < 0 ? Math.min(0, h.laid + dt) : h.laid + dt;
}
export function act(s: Sim, p: Player): void {
  if (s.mirror) return;
  const { deed, item, trap, nook, mate, hole } = deedOf(s, p),
    d = deckOf(p.y);
  if (trap) {
    snap(s, trap, p);
    return;
  }
  if (hole && deed === "clear") {
    setPlank(s, hole, false);
    emit(s, "plank", { x: hole.x + hole.w / 2, y: hole.y }, 0, { who: p.id });
    noise(s, p, 90);
    return;
  }
  if (hole) {
    setPlank(s, hole, true);
    emit(s, "plank", { x: hole.x + hole.w / 2, y: hole.y }, 1, { who: p.id });
    noise(s, p, 240);
    return;
  }
  if (mate && deed === "grab") pickUp(s, p, mate);
  else if (nook) enter(s, p, nook);
  else if (deed === "out") leave(s, p);
  else if (deed === "drop") letGo(s, p);
  else if (deed === "grab" && item) {
    if (p.stair >= 0 && item.k.m > LIFT) return;
    if (item.thief >= 0) rob(s, item, p);
    p.hold = item;
    item.loose = item.touched = true;
    item.held.push(p.id);
    rouse(s, item, p);
    emit(s, "grab", item, item.k.m, { item, who: p.id });
  } else if (deed === "send" || deed === "call") {
    const lift = s.lift;
    if (deed === "send") {
      lift.to = 0;
      lift.wait = 1.3;
    } else lift.calls.push(d);
    emit(s, "lever", p, deed === "send" ? 1 : 0, { who: p.id });
    noise(s, p, 110);
  } else if (deed === "bell") {
    s.depart = LEAVE;
    emit(s, "bell", { x: BELL, y: 0 }, 1, { who: p.id });
    noise(s, p, 9999);
  }
}
