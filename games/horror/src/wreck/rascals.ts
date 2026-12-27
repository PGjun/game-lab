import type { Item } from "./goods";
import { far } from "./listener";
import { emit, noise, type Player, type Sim } from "./sim";

/**
 * 말썽 부리는 물건. 한 번 손을 탄 뒤부터 움직이고, 구명정에 실리면 얌전하다.
 *  parrot  앵무새: 선장이 귀를 기울이면 떠든다. 들고 다니는 동안에도 가끔
 *  soldier 태엽 병정: 들 때마다 태엽이 감겨, 내려놓으면 혼자 걸어간다
 *  tuna    살아 있는 참치: 퍼덕거려 손에서 빠져나간다. 여럿이 잡으면 덜하다
 *  mirror  저주받은 거울: 든 사람은 좌우가 바뀐다
 */
/** 앵무새가 하는 말의 수 (말은 texts.ts) */
export const SAYS = 5;
const WOUND = 16,
  MARCH = 38;
/** 사람이 집어 들었다 */
export function rouse(s: Sim, i: Item, p: Player): void {
  if (i.kind === "parrot") {
    i.fuss = 6 + s.rnd() * 8;
    i.way = 0;
  } else if (i.kind === "soldier") {
    i.fuss = WOUND;
    i.chime = 0;
    emit(s, "wind", i, 1, { who: p.id });
  } else if (i.kind === "tuna") i.fuss = 2.2 + s.rnd() * 2.4;
  else if (i.kind === "mirror") {
    i.fuss = 0;
    emit(s, "curse", i, 1, { who: p.id });
  }
}
function squawk(s: Sim, i: Item, k: number): void {
  emit(s, "squawk", i, Math.floor(s.rnd() * SAYS), { item: i });
  noise(s, i, k);
}
export function stepRascal(s: Sim, i: Item, dt: number): void {
  if (!i.touched) return;
  const f = s.foe,
    held = i.held.length;
  if (i.kind === "parrot") {
    // way 1: 곧 떠든다
    if (f.mode === "hush" && f.t === 0 && far(i, f) < 620 && s.rnd() < 0.75) {
      i.way = 1;
      i.fuss = 0.5 + s.rnd() * 0.9;
    }
    i.fuss! -= dt;
    if (i.fuss! > 0) return;
    if (i.way || held) squawk(s, i, i.way ? 320 : 190);
    i.way = 0;
    i.fuss = 13 + s.rnd() * 12;
  } else if (i.kind === "mirror") i.fuss! += dt;
  else if (i.kind === "soldier") {
    if (held || i.thief >= 0 || !i.ground || i.wet || i.fuss! <= 0) return;
    i.fuss! -= dt;
    i.vx = i.way! * MARCH;
    i.tilt = Math.sin(s.t * 13) * 0.09;
    i.chime -= dt;
    if (i.chime < 0) {
      i.chime = 0.24;
      emit(s, "tick", i, 1, { item: i });
      noise(s, i, 45);
    }
  } else if (i.kind === "tuna") {
    if (i.thief >= 0) return;
    i.fuss! -= dt / Math.max(1, held);
    if (i.fuss! > 0) return;
    i.fuss = (held ? 1.5 : 1.9) + s.rnd() * 2.4;
    if (!held && !i.ground) return;
    const way = s.rnd() < 0.5 ? -1 : 1;
    for (const n of i.held) {
      s.players[n].hold = null;
      s.players[n].handT = 0;
    }
    i.held = [];
    i.vy = held ? -230 : -150;
    i.vx = way * (held ? 90 + s.rnd() * 80 : 34);
    i.ground = false;
    i.safeT = s.t + 0.9;
    emit(s, "flap", i, held ? 1 : 0, { item: i });
    noise(s, i, held ? 170 : 90);
  }
}
/** 벽에 닿은 병정은 돌아선다 */
export const turn = (i: Item): void => {
  if (i.kind === "soldier") i.way = -i.way!;
};
