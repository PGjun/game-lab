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

/** 도감도 예전엔 이 기기에만 남았다 (종류 번호 → 가장 큰 크기). 서버 도감에 합친 뒤 지운다 */
const OLD_DEX = { fish: "fish.dex", bug: "bug.dex" } as const;

export function takeOldDex(): { fish: unknown; bug: unknown } | null {
  try {
    const fish = localStorage.getItem(OLD_DEX.fish);
    const bug = localStorage.getItem(OLD_DEX.bug);
    if (!fish && !bug) return null;
    return { fish: fish ? JSON.parse(fish) : null, bug: bug ? JSON.parse(bug) : null };
  } catch {
    return null;
  }
}

export function dropOldDex() {
  localStorage.removeItem(OLD_DEX.fish);
  localStorage.removeItem(OLD_DEX.bug);
}
