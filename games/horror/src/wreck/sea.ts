import { DECKS, H, MID, type P, type Rnd } from "./map";

/**
 * 바다: 배의 기울기(라디안, 더하기 = 오른쪽이 내려감)와 차오르는 물, 번개.
 * 갈수록 크게 기운다. 뱃머리(왼쪽)로 더 자주 기울지만, 파도가 지나면 오른쪽으로 기운 채 있을 때도 있다 (같은 쪽은 많아야 두 번 이어진다). 큰 파도는 WARN 초 전부터 배가 삐걱거리며 그쪽으로 조금씩 쏠린다: 덮칠 때 뛰고 있으면 넘어진다.
 */
export const FLOOD_FROM = 45,
  SINK_AT = 330,
  DEEP = (DECKS - 1) * H + 40;
/** 크게 기울기 전 예고 (초) */
export const WARN = 3.2;
export type Sea = {
  tilt: number;
  /** 가라앉으며 서서히 기운 몫: 물건은 여기에 자리를 잡고, 파도가 칠 때만 미끄러진다 */ lean: number;
  level: number;
  wave: number;
  push: number;
  /** 지금 기운 쪽(-1 왼쪽, 1 오른쪽)이 몇 번째인가 */ side: number;
  next: number;
  warned: boolean;
  flash: number;
  bolt: number;
  boom: number;
  deaf: number;
};
export const newSea = (): Sea => ({ tilt: 0, lean: 0, level: DEEP, wave: 0, push: 0, side: -1, next: 30, warned: false, flash: 0, bolt: 9, boom: 0, deaf: 0 });
/** 차오르는 정도 0~1 · 물낯 높이 */
const risen = (t: number): number => Math.max(0, Math.min(1, (t - FLOOD_FROM) / (SINK_AT - FLOOD_FROM)));
export const levelAt = (t: number): number => DEEP - risen(t) * (DEEP + 26);
export function stepSea(s: Sea, t: number, dt: number, rnd: Rnd, say: (e: "creak" | "wave" | "flash" | "thunder") => void): void {
  const k = risen(t);
  s.level = levelAt(t);
  s.next -= dt;
  if (s.next < WARN && !s.warned) {
    s.warned = true;
    const right = s.side <= -2 || (s.side < 2 && rnd() < 0.38);
    s.side = right ? Math.max(0, s.side) + 1 : Math.min(0, s.side) - 1;
    s.push = (right ? 1 : -1) * (0.19 + rnd() * 0.07 + k * 0.05);
    say("creak");
  }
  if (s.warned && s.next < 1.5 && s.next + dt >= 1.5) say("creak");
  if (s.next <= 0) {
    s.warned = false;
    s.next = 33 + rnd() * 12 - k * 4;
    s.wave = 3.6;
    say("wave");
  }
  s.wave = Math.max(0, s.wave - dt);
  if (!s.warned) s.lean += ((s.side < 0 ? -0.1 : 0.055) * k - s.lean) * Math.min(1, dt * 0.35);
  const want = s.lean + Math.sin(t * 0.62) * (0.015 + 0.027 * k) + (s.wave > 0.5 ? s.push : s.warned ? s.push * 0.28 * (1 - s.next / WARN) : 0);
  s.tilt += (Math.max(-0.4, Math.min(0.34, want)) - s.tilt) * Math.min(1, dt * (s.wave > 0.5 ? 3.4 : 1.3));
  // 번개가 치고 조금 뒤 천둥: 천둥이 우르릉거리는 동안은 아무 소리도 안 들린다
  s.flash = Math.max(0, s.flash - dt);
  s.deaf = Math.max(0, s.deaf - dt);
  s.bolt -= dt;
  if (s.bolt <= 0) {
    s.bolt = 15 + rnd() * 12;
    s.flash = 0.55;
    s.boom = 0.5 + rnd() * 0.7;
    say("flash");
  }
  if (s.boom > 0) {
    s.boom -= dt;
    if (s.boom <= 0) {
      s.deaf = 2.2;
      say("thunder");
    }
  }
}
/** 물속 깊이 (px, 빼기면 물 위) */
export const depthAt = (s: Sea, p: P): number => (p.x - MID) * Math.sin(s.tilt) + p.y * Math.cos(s.tilt) - s.level;
/** 그 x 의 물낯 높이 */
export const surface = (s: Sea, x: number): number => (s.level - (x - MID) * Math.sin(s.tilt)) / Math.cos(s.tilt);
