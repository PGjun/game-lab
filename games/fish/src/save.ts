/**
 * 예전엔 돈·가방을 이 기기에 저장했다 ("fish.save"). 이제는 방 서버가 저장한다.
 * 서버에 아직 내 저장이 없을 때 한 번만 옮기고 지운다.
 */
const OLD_KEY = "fish.save";

export function takeOldSave(): unknown | null {
  try {
    const raw = localStorage.getItem(OLD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const dropOldSave = () => localStorage.removeItem(OLD_KEY);
