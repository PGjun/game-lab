import type { Synth } from "./digsound";

/**
 * 빙고 슬롯 소리 (시안에서 옮김): 손잡이 · 도는 똑딱 · 릴 멈춤 통 · 기대 · 빙고 · 큰 빙고.
 * 게임 소리(townSound.ts)의 합성음으로 낸다: 효과음 크기를 따른다.
 */
export function createSlotSound(s: Synth) {
  let ticker = 0;
  return {
    /** 손잡이 */
    pull() { s.tone(220, 0, 0.1, 0.08); s.tone(160, 0.06, 0.12, 0.08, "sine"); },
    /** 도는 동안 똑딱 */
    startSpin() {
      window.clearInterval(ticker);
      let k = 0;
      ticker = window.setInterval(() => s.tone(k++ % 2 ? 980 : 820, 0, 0.03, 0.04, "sine"), 80);
    },
    stopSpin() { window.clearInterval(ticker); },
    /** 릴 하나 멈춤: 통 */
    stop(r: number) { s.tone(300 - r * 30, 0, 0.12, 0.12, "sine"); },
    /** 기대: 올라가는 소리 */
    tease() { for (let k = 0; k < 10; k++) s.tone(500 + k * 50, k * 0.13, 0.1, 0.05, "sine"); },
    /** 빙고 */
    win() { [660, 880, 1046].forEach((f, k) => s.tone(f, k * 0.09, 0.16, 0.06)); },
    /** 여러 줄 · 잭팟 */
    big() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, k) => s.tone(f, k * 0.11, 0.2, 0.08));
      for (let k = 0; k < 12; k++) s.tone(1800 + (k % 3) * 300, 0.8 + k * 0.06, 0.05, 0.04, "sine");
    },
  };
}
export type SlotSound = ReturnType<typeof createSlotSound>;
