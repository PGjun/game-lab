/** 최근 들어간 방 번호 (이 기기에 기억, 최근 것이 앞) */
const KEY = "party-recent-rooms";
const MAX = 10;

export function recentRooms(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((c): c is string => typeof c === "string" && /^\d{4}$/.test(c)).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

const store = (list: string[]) => localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));

export const rememberRoom = (code: string) => store([code, ...recentRooms().filter((c) => c !== code)]);
export const forgetRoom = (code: string) => store(recentRooms().filter((c) => c !== code));
