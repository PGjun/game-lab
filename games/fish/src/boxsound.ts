import type { Synth } from "./digsound";

/** 상자 소리 (시안에서 옮김): 떨어짐 · 두드림 · 열림 · 돈이 차오름. 게임 소리(townSound.ts)의 합성음으로 낸다: 효과음 크기를 따른다 */
export function createBoxSound(s: Synth) {
  return {
    land() { s.tone(150, 0, 0.1, 0.12, "sine"); s.tone(110, 0.05, 0.1, 0.08, "sine"); },
    /** k: 많이 나올수록 · 두드릴수록 높게 */
    tap(k: number) { s.tone(360 + k * 110, 0, 0.07, 0.06); s.tone(440 + k * 130, 0.09, 0.09, 0.06); },
    open(tier: number) {
      [[660, 880], [660, 880, 1046], [660, 880, 1046, 1318], [523, 659, 784, 1046, 1318], [523, 659, 784, 1046, 784, 1046, 1318, 1568]][tier].forEach((f, k) => s.tone(f, k * 0.09, 0.18, 0.07));
    },
    count() { s.tone(1560, 0, 0.03, 0.025, "square"); },
  };
}
export type BoxSound = ReturnType<typeof createBoxSound>;
