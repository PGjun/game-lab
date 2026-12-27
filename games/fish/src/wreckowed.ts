/** 침몰에서 벌었지만 아직 마을에서 안 받은 냥 (이 기기에): 판이 끝나면 적고, 마을에 들어오면 서버에 받아 달라고 한다 (wreckpay.ts) */
const KEY = "haunt.wreck.owed";
export function wreckOwed(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
/** 더하기 (받았으면 음수로) */
export function addWreckOwed(n: number): void {
  try {
    localStorage.setItem(KEY, String(Math.max(0, wreckOwed() + n)));
  } catch {
    // 저장을 못 하는 기기
  }
}
