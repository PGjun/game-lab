import { move } from "./body";
import { release } from "./deeds";
import { caged } from "./lift";
import { BOAT, BOW, DECKS, H, onBoat } from "./map";
import { depthAt } from "./sea";
import { BREATH, emit, here, HOLD, type Input, noise, type Player, type Sim } from "./sim";

/**
 * 잡히면 헝겊 인형이 된다. 아주 느리게 걷고, 삑 소리를 낼 수 있다 (선장이 그리로 온다). 친구가 안고 가서 구명정에 내려놓아야 깨어난다. 모두 인형이 되면 끝.
 * 혼자일 때는 구해 줄 사람이 없으니 버둥거려 스스로 푼다. 그때마다 불씨가 하나 꺼지고, 다 꺼지면 끝.
 */
const CRAWL = 20,
  PEEP = 0.8;
/** 안고 가는 무게: 물건의 m 과 같은 뜻 */
export const DOLL_M = 4;
export const alone = (s: Sim): boolean => here(s) < 2;
/** 붙잡힌 장면이 끝나고 인형이 된다. taken 은 풀릴 때까지 남겨 둬 아무도 다시 못 건드린다 */
export function turnDoll(s: Sim, p: Player): void {
  if (alone(s) && p.flames <= 0) {
    p.taken = 0;
    p.out = true;
    emit(s, "gone", p, 1, { who: p.id });
    return;
  }
  p.doll = true;
  p.taken = 1;
  p.sew = 0;
  p.dollT = 0;
  p.peep = 0;
  p.by = -1;
  p.vx = p.vy = 0;
  p.down = 0;
  p.swim = p.under = p.ground = false;
  emit(s, "doll", p, 1, { who: p.id });
}
/** 인형이 된 친구를 안아 든다 */
export function pickUp(s: Sim, p: Player, m: Player): void {
  p.mate = m.id;
  m.by = p.id;
  m.vx = m.vy = 0;
  emit(s, "grab", m, DOLL_M, { who: p.id });
}
/** 내려놓거나, 던지거나, 놓친다. 구명정에 내려놓으면 바로 깨어난다 (던져 넣은 것은 바닥에 닿을 때) */
export function lay(s: Sim, p: Player, how: "set" | "toss" | "slip"): void {
  const m = s.players[p.mate];
  p.mate = -1;
  p.handT = 0;
  m.by = -1;
  m.face = p.face;
  release(s, p, m, 9, how);
  emit(s, how === "toss" ? "toss" : "drop", m, DOLL_M, { who: p.id });
  if (onBoat(m) && how !== "toss") free(s, m);
}
function free(s: Sim, p: Player): void {
  p.doll = false;
  p.taken = 0;
  p.sew = 0;
  p.dark = 3.2;
  p.breath = BREATH;
  p.down = 0.5;
  p.still = 9;
  // 혼자 물속에서 풀리면 갈 데가 없다: 안 잠긴 층 뱃머리에서 깨어난다
  if (alone(s) && depthAt(s.sea, p) > 10) {
    let d = DECKS - 1;
    while (d > 1 && depthAt(s.sea, { x: BOW[d] + 60, y: d * H }) > -34) d--;
    p.x = BOW[d] + 60;
    p.y = d * H;
    p.vx = p.vy = 0;
  }
  emit(s, "wake", p, 1, { who: p.id });
}
export function stepDoll(s: Sim, p: Player, q: Input, dt: number): void {
  const solo = alone(s);
  p.dollT += dt;
  p.peep = Math.max(0, p.peep - dt);
  if (!solo && (q.act || q.toss) && p.peep <= 0 && p.dollT > 0.6) {
    p.peep = PEEP;
    emit(s, "squeak", p, 1, { who: p.id });
    noise(s, p, 420);
  }
  if (p.by >= 0) {
    const c = s.players[p.by];
    p.x = c.x;
    p.y = c.y - HOLD;
    p.vx = p.vy = 0;
    p.face = c.face;
    p.stride = 0;
    return;
  }
  const wet = depthAt(s.sea, p),
    pull = Math.sin(s.sea.tilt),
    walk = solo ? 0 : q.mx * CRAWL,
    afloat = wet > 10 && !caged(s.lift, p);
  if (afloat) {
    p.vy += (Math.min(1, wet / 22) * -1500 + 980) * dt;
    p.vy *= 1 - Math.min(1, dt * 3.5);
  } else p.vy = Math.min(640, p.vy + 980 * dt);
  p.vx += ((p.ground && Math.abs(pull) > 0.16 ? pull * 260 : 0) + walk - p.vx) * Math.min(1, dt * (p.ground || afloat ? 4 : 0.8));
  if (walk) p.face = Math.sign(walk);
  p.stride = walk ? 1 : 0;
  p.step += Math.abs(walk) * dt * 0.35;
  const air = !p.ground,
    hit = move(s, p, 9, 26, dt, true);
  if (air && p.ground && hit.fall > 190) {
    emit(s, "land", p, hit.fall, { who: p.id });
    noise(s, p, 120);
  }
  if (!solo) {
    if (p.ground && onBoat(p) && p.x > BOAT.x + 4) free(s, p);
    return;
  }
  p.sew = Math.max(0, p.sew - dt * 0.07);
  const way = Math.abs(q.mx) > 0.4 ? Math.sign(q.mx) : 0,
    kick = q.act || q.jump || (way !== 0 && way !== p.face);
  if (way) p.face = way;
  if (kick && p.dollT > 0.6) {
    p.sew += 0.1;
    emit(s, "wiggle", p, 1, { who: p.id });
  }
  if (p.sew >= 1) free(s, p);
}
