/** 한국·일본 공통 자정 기준. 입력과 반환 시각은 Unix 밀리초. */
export const DAY_MS = 86_400_000;
const UTC9_MS = 9 * 3_600_000;
export const realDay = (now: number) => Math.floor((now + UTC9_MS) / DAY_MS);
/** 그 날짜 번호(realDay)가 시작하는 자정 */
export const realDayStart = (day: number) => day * DAY_MS - UTC9_MS;
export const realMidnightAfter = (now: number, days: number) => realDayStart(realDay(now) + days);
