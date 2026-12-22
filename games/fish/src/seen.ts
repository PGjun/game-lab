/** 이 기기에서 한 번이라도 열어 본 것 (빨간 점을 끄는 데만 쓴다: 서버에 안 적는다). key: localStorage 이름 */
export function seen(key: string): boolean {
  // 저장을 못 하는 기기는 본 것으로 친다 (점이 영영 안 꺼지지 않게)
  try { return localStorage.getItem(key) !== null; } catch { return true; }
}
export function markSeen(key: string): void {
  try { localStorage.setItem(key, "1"); } catch { /* 저장을 못 하는 기기 */ }
}
