import type { Synth } from "./digsound";

/** 뽑기 소리 (시안에서 옮김): 손잡이 · 캡슐이 굴러 나옴 · 흔들림 · 열림. 게임 소리(townSound.ts)의 합성음으로 낸다: 효과음 크기를 따른다 */
export function createGachaSound(s: Synth) {
  return {
    turn() { for (let k = 0; k < 9; k++) s.tone(260 + (k % 3) * 60, k * 0.13, 0.06, 0.05, "sine"); },
    drop() { s.tone(330, 0, 0.09, 0.1, "sine"); s.tone(240, 0.16, 0.08, 0.06, "sine"); },
    /** k: 몇 번째 흔들림 (등급이 오를수록 높게) */
    shake(k: number) { s.tone(420 + k * 160, 0, 0.09, 0.07); s.tone(520 + k * 200, 0.1, 0.12, 0.07); },
    open(grade: number) {
      [[660, 880], [660, 880, 1046], [660, 880, 1046, 1318, 1568], [523, 659, 784, 1046, 784, 1046, 1318, 1568]][grade].forEach((f, k) => s.tone(f, k * 0.1, 0.2, 0.07));
    },
  };
}
export type GachaSound = ReturnType<typeof createGachaSound>;
