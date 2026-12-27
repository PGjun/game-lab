import { onBoat, type Rnd } from "./map";
import { SINK_AT, WARN } from "./sea";
import { emit, type Sim } from "./sim";
import { loom } from "./things";

/**
 * 암전: 전등이 OMEN 초 깜빡이다가 퉁 꺼지고 DARK 초 뒤 저절로 켜진다. 그동안 승강기가 멈추고 등불은 코앞만 비춘다.
 * 안내원이 어둠 속에서 한 사람(who)에게 다가오지만 잡지는 않고, 불이 켜지면 바로 앞에 서 있다.
 * 한 판에 한두 번. 배가 크게 기울 때나 떠나기 직전에는 꺼지지 않는다
 */
export const OMEN = 3,
  DARK = 12;
export type Power = { next: number; omen: number; left: number; n: number; who: number };
export const newPower = (rnd: Rnd): Power => ({ next: 90 + rnd() * 45, omen: 0, left: 0, n: 0, who: -1 });
export function stepPower(s: Sim, dt: number): void {
  const w = s.power,
    at = { x: 0, y: 0 };
  if (w.left > 0) {
    w.left -= dt;
    if (w.left <= 0) {
      w.left = 0;
      w.next = ++w.n < 2 && s.rnd() < 0.6 ? 50 + s.rnd() * 35 : Infinity;
      emit(s, "power", at, 1);
      loom(s);
    }
    return;
  }
  if (w.omen > 0) {
    w.omen -= dt;
    if (w.omen <= 0) {
      w.omen = 0;
      w.left = DARK;
      const live = s.players.filter((p) => !p.out && p.taken <= 0 && p.nook < 0 && p.y > 20 && !onBoat(p));
      w.who = live.length ? live[Math.floor(s.rnd() * live.length)].id : -1;
      emit(s, "power", at, 0);
    }
    return;
  }
  w.next -= dt;
  if (w.next <= 0 && s.depart <= 0 && s.t < SINK_AT - 60 - OMEN - DARK && !s.sea.warned && s.sea.wave <= 0 && s.sea.next > OMEN + DARK + WARN + 1) {
    w.omen = OMEN;
    emit(s, "flicker", at);
  }
}
