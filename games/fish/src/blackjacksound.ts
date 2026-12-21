import type { Synth } from "./digsound";

/**
 * 블랙잭 소리: 카드 내기 (스윽) · 뒤집기 (톡) · 동전 걸기 · 이김 · 블랙잭 · 무승부 · 짐.
 * 게임 소리(townSound.ts)의 합성음으로 낸다: 효과음 크기를 따른다.
 */
export function createBlackjackSound(s: Synth) {
  return {
    /** 카드가 상자에서 나온다 */
    deal() { s.noise(0.09, 3200, 0.1, "bandpass"); },
    /** 카드 뒤집기 */
    flip() { s.noise(0.04, 5200, 0.08, "highpass"); s.tone(1300, 0, 0.03, 0.025, "sine"); },
    /** 동전 걸기 */
    bet() { s.tone(1500, 0, 0.05, 0.04, "sine"); s.tone(1900, 0.05, 0.06, 0.035, "sine"); },
    /** 이김 */
    win() { [660, 880, 1046].forEach((f, k) => s.tone(f, k * 0.09, 0.16, 0.06)); },
    /** 블랙잭 */
    blackjack() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, k) => s.tone(f, k * 0.1, 0.18, 0.07));
      for (let k = 0; k < 10; k++) s.tone(1800 + (k % 3) * 300, 0.75 + k * 0.06, 0.05, 0.04, "sine");
    },
    /** 무승부 */
    push() { s.tone(660, 0, 0.14, 0.05, "sine"); s.tone(660, 0.16, 0.14, 0.05, "sine"); },
    /** 짐 */
    lose() { s.tone(392, 0, 0.16, 0.05); s.tone(311, 0.15, 0.26, 0.05); },
  };
}
export type BlackjackSound = ReturnType<typeof createBlackjackSound>;
