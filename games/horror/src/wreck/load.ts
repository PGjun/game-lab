import { move } from "./body";
import { letGo } from "./deeds";
import { type Item, LIFT, worth } from "./goods";
import { caged } from "./lift";
import { BOAT, onBoat } from "./map";
import { stepRascal, turn } from "./rascals";
import { depthAt } from "./sea";
import { emit, HOLD, noise, type Sim } from "./sim";
import { hitThing, touches } from "./things";
import { G } from "./walk";

export function load(s: Sim, i: Item): void {
  i.loaded = true;
  i.vx = i.vy = 0;
  i.x = Math.max(BOAT.x + 20, Math.min(BOAT.x + BOAT.w - 20, BOAT.x + 26 + ((i.id * 47) % (BOAT.w - 60))));
  i.y = 0;
  i.tilt = 0;
  for (const n of i.held) s.players[n].hold = null;
  i.held = [];
  emit(s, "load", i, worth(i), { item: i });
}
/** 부딪힘: 값이 깎이고 소리가 난다 */
export function bump(s: Sim, i: Item, v: number): void {
  if (v < 70) return;
  noise(s, i, Math.min(620, v * 1.5 * i.k.loud));
  emit(s, "bump", i, v, { item: i });
  if (s.t < i.safeT || !i.k.frag) return;
  i.safeT = s.t + 0.35;
  const cut = (Math.max(0, v - 130) / 420) * (0.12 + i.k.frag * 0.88),
    was = worth(i);
  if (cut <= 0.015) return;
  // 네 자리까지만: 받은 기기에서도 값이 1냥까지 똑같게
  i.hp = Math.round((i.touched ? i.hp - cut : Math.min(i.hp, Math.max(0.5, i.hp - cut * 0.25))) * 1e4) / 1e4;
  if (i.hp < 0.28) {
    i.gone = true;
    for (const n of i.held) s.players[n].hold = null;
    i.held = [];
    emit(s, "break", i, was, { item: i });
    noise(s, i, 640);
  }
  if (was > worth(i) || i.gone) emit(s, "cut", i, i.gone ? was : was - worth(i), { item: i });
}
export function stepItem(s: Sim, i: Item, dt: number): void {
  if (i.gone || i.loaded) return;
  const holder = i.held.length ? s.players[i.held[0]] : null;
  if (holder && i.k.m <= LIFT) {
    stepRascal(s, i, dt);
    i.x = holder.x;
    i.y = holder.y - HOLD;
    i.vx = i.vy = 0;
    i.tilt = 0;
    return;
  }
  if (i.thief >= 0) {
    const h = s.things[i.thief];
    i.x = h.x + (h.kind === "child" ? h.face * 19 : 0);
    i.y = h.y - (h.kind === "child" ? 1 : 25);
    i.vx = i.vy = 0;
    i.tilt = 0;
    return;
  }
  if (!i.loose && i.kind === "barrel" && Math.abs(s.sea.tilt) > 0.09) i.loose = true;
  if (!i.loose) {
    if (depthAt(s.sea, i) > 6 || (s.t > 120 && Math.abs(s.sea.tilt) > 0.2)) i.loose = true;
    else return;
  }
  const pull = Math.sin(s.sea.tilt - s.sea.lean),
    wet = depthAt(s.sea, i),
    afloat = wet > 10 && !caged(s.lift, i);
  if (wet > 8 && !i.wet && i.vy > 60) {
    s.lure = { x: i.x, y: i.y };
    emit(s, "splash", i, 1);
  }
  i.wet = wet > 0;
  if (afloat && !i.k.sink) {
    i.vy += (Math.min(1, wet / 22) * -1500 + G) * dt;
    i.vy *= 1 - Math.min(1, dt * 3.5);
    i.vx += pull * 80 * dt;
    i.vx *= 1 - Math.min(1, dt * 0.9);
  } else i.vy = Math.min(700, i.vy + G * dt);
  const before = Math.abs(i.vx);
  if (i.ground && !holder) {
    if (i.k.price) i.vx *= 1 - Math.min(1, dt * 3);
    const f = i.k.mu * 0.42 * G * dt,
      a = pull * G * dt;
    i.vx += a;
    i.vx = Math.abs(i.vx) <= f && Math.abs(a) <= f ? 0 : i.vx - Math.sign(i.vx) * Math.min(f, Math.abs(i.vx));
  }
  stepRascal(s, i, dt);
  const hit = move(s, i, i.k.r, Math.min(60, i.k.r * 2), dt, !holder);
  if (hit.side) turn(i);
  if (Math.abs(hit.side) > 60) {
    i.vx = hit.side * -0.3;
    bump(s, i, Math.abs(hit.side));
  }
  if (!i.ground && !holder && Math.abs(i.vx) > 110)
    for (const h of s.things) if (touches(h, i.x, i.y - 8) && s.t > i.safeT - 0.2 && hitThing(s, h, i)) i.vx *= -0.3;
  if (hit.fall > 170) bump(s, i, hit.fall * 0.9);
  i.tilt += ((i.ground ? 0 : Math.max(-0.5, Math.min(0.5, i.vx * 0.002))) + (afloat ? Math.sin(s.t * 1.7 + i.id) * 0.12 : 0) - i.tilt) * Math.min(1, dt * 8);
  if (i.ground && before > 26 && i.k.m > LIFT) {
    i.chime -= dt * 6;
    if (i.chime < 0) {
      i.chime = 2.4;
      emit(s, "drag", i, i.k.m, { item: i });
      if (i.k.price) noise(s, i, 60 + i.k.m * 4);
    }
  }
  if (i.kind === "clock" && i.loose) {
    if (Math.floor(s.t / 13) !== Math.floor((s.t - dt) / 13)) {
      emit(s, "chime", i, 1, { item: i });
      noise(s, i, 420);
    }
  }
  // 구명정 안에 내려앉으면 실린다: 들고 와 놓거나, 던져 넣거나, 밀어 넣는다
  if (i.k.price && i.ground && onBoat(i) && i.x > BOAT.x + 4 && i.x < BOAT.x + BOAT.w) {
    load(s, i);
    return;
  }
  // 구르는 큰 것에 치인다
  if (i.k.m >= 10 && Math.abs(i.vx) > 115 && !holder) {
    for (const p of s.players)
      if (!p.out && p.nook < 0 && p.down <= 0 && p.taken <= 0 && Math.abs(p.x - i.x) < i.k.r + 6 && Math.abs(p.y - i.y) < 24) {
        p.down = 1.3;
        letGo(s, p, "slip");
        emit(s, "squash", p, 1, { who: p.id });
        noise(s, p, 260);
      }
    for (const h of s.things) if (h.kind !== "jelly" && h.kind !== "eel" && touches(h, i.x, i.y - 8)) hitThing(s, h, i);
    const f = s.foe;
    if (f.stun <= 0 && Math.abs(f.x - i.x) < i.k.r + 14 && Math.abs(f.y - i.y) < 24) {
      f.stun = 5;
      emit(s, "stun", f, 1);
      bump(s, i, 140);
    }
  }
}
