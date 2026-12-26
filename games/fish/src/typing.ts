import type { Bubble } from "./sprites";

/**
 * 말하려는 중 표시: 말풍선 창(sayui.ts)을 열면 남의 화면에서 내 머리 위에 점 세 개 (그림 sprites.ts).
 * 뿅망치처럼 서버 심판 없이 방 사람에게 바로 (NetMsg 의 typing). 열 때·닫을 때, 고르는 동안은 RENEW 초에 한 번만 보낸다.
 */

/** 새로 온 것이 없으면 이만큼 뒤 사라진다 (초): 창만 열어 두거나 앱을 내린 사람 */
const HOLD = 15;
/** 고르는 동안 다시 알리는 간격 (초) */
const RENEW = 5;

export function createTyping(send: (on: boolean) => void) {
  /** 말하려는 남: 자리 → 남은 초 · 나타나고 지난 초 */
  const others = new Map<number, { left: number; age: number }>();
  /** 내가 알린 뒤 지난 초 (null: 안 알렸거나 끝냈다) */
  let told: number | null = null;
  return {
    /** 내가 창을 열었거나 창에서 무언가 했다 */
    poke() {
      if (told !== null && told < RENEW) return;
      told = 0;
      send(true);
    },
    /** 내가 말하지 않고 닫았다 */
    quit() {
      if (told !== null) send(false);
      told = null;
    },
    /** 내가 말했다 (말이 가면 남의 화면에서 점이 사라지니 따로 안 알린다) */
    said() {
      told = null;
    },
    hear(from: number, on: boolean) {
      if (on) others.set(from, { left: HOLD, age: others.get(from)?.age ?? 0 });
      else others.delete(from);
    },
    /** 한 프레임: 안 보이는 사람 것은 지우고, 말이 떠 있지 않은 사람 머리 위에 점을 더한 말풍선들. still: 점을 안 움직인다 */
    step(dt: number, seats: readonly { seat: number }[], bubbles: Bubble[], still: boolean): Bubble[] {
      if (told !== null) told += dt;
      if (!others.size) return bubbles;
      const dots: Bubble[] = [];
      for (const [who, o] of others) {
        if ((o.left -= dt) <= 0 || !seats.some((c) => c.seat === who)) {
          others.delete(who);
          continue;
        }
        o.age += dt;
        if (!bubbles.some((b) => b.who === who)) dots.push({ who, text: "", t: o.left, dots: still ? 0 : o.age });
      }
      return dots.length ? [...bubbles, ...dots] : bubbles;
    },
  };
}
