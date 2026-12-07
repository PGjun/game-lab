/** 도감: 잡아 본 물고기와 가장 큰 크기 (이 기기에 남는다) */
const KEY = "fish.dex";

export type Dex = Record<number, number>;

export function loadDex(): Dex {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Dex;
  } catch {
    return {};
  }
}

/** 기록하고, 처음인지·최고 기록인지 돌려준다 */
export function record(sp: number, size: number): { isNew: boolean; isBest: boolean } {
  const dex = loadDex();
  const prev = dex[sp];
  const isNew = prev === undefined;
  const isBest = !isNew && size > prev;
  if (isNew || isBest) {
    dex[sp] = size;
    localStorage.setItem(KEY, JSON.stringify(dex));
  }
  return { isNew, isBest };
}
