/**
 * 금속탐지기 소리 (금속탐지기 시안에서 옮김): 삐 (가까울수록 높게) · 삽질 · 툭 걸림 · 찾음 · 꽝 · 감정.
 * 게임 소리(townSound.ts)의 합성음으로 낸다: 효과음 크기를 따른다. 팔 때 동전 소리는 게임 것 그대로.
 */
export type Synth = {
  tone(freq: number, delay: number, len: number, vol: number, type?: OscillatorType): void;
  noise(len: number, cut: number, vol: number, type?: BiquadFilterType): void;
};

export function createDigSound(s: Synth) {
  return {
    /** 삐: 신호 세기 0~1 */
    beep: (k: number) => s.tone(820 + 760 * k, 0, 0.055, 0.045, "square"),
    /** 삽으로 모래를 푹 */
    thud: () => s.noise(0.12, 900, 0.35),
    /** 툭 걸렸을 때: 잡템은 둔하게, 보물은 팅, 대박은 팅팅 반짝 */
    clink(rank: 0 | 1 | 2) {
      if (rank === 0) return s.tone(240, 0, 0.08, 0.05);
      s.tone(1320, 0, 0.12, 0.04);
      if (rank === 2) [1568, 2093].forEach((n, i) => s.tone(n, 0.12 + i * 0.1, 0.14, 0.035));
    },
    /** 찾았다: 잡템은 짧게 하나, 보물은 올라가는 세 음, 대박은 다섯 음 */
    found(rank: 0 | 1 | 2) {
      const notes = rank === 2 ? [523, 659, 784, 1047, 1319] : rank === 1 ? [659, 784, 1047] : [392];
      notes.forEach((n, i) => s.tone(n, i * 0.09, 0.13, 0.05));
    },
    /** 꽝: 낮게 둥 */
    miss: () => s.tone(180, 0, 0.12, 0.05),
    /** 감정: 천으로 쓱 닦는 소리 */
    rub: () => s.noise(0.09, 2400, 0.12, "bandpass"),
    /** 감정 결과: 낡음 툭 · 보통 띵 · 깨끗 띵띵 · 빛남 반짝 다섯 음 */
    reveal(cond: number) {
      const notes = [[262], [523], [523, 784], [659, 784, 1047, 1319, 1568]][cond] ?? [523];
      notes.forEach((n, i) => s.tone(n, i * 0.08, cond === 0 ? 0.16 : 0.13, 0.05));
    },
  };
}
export type DigSound = ReturnType<typeof createDigSound>;
