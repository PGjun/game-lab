import { realMidnightAfter } from "./calendar";
import type { Save } from "./economy";
import { OLD_TREE } from "./isle/sites";
import { DAY_LEN, DAY_START_HOUR, CLOCK_OFFSET, HOUR, type Vec } from "./types";

export type LootSource = {
  id: string;
  enabled: boolean;
  at: Vec;
  reach: number;
  clock: "real" | "game";
  days: number;
  // 보상을 지급하면 보상 번호, 모두 수집했으면 null. 호출 전 거리와 주기를 검사한다.
  grant(save: Save): number | null;
};

export const CHRISTMAS: LootSource & { hats: number[] } = {
  id: "christmas-gift", enabled: true,
  at: { x: OLD_TREE.x, y: OLD_TREE.y + 28 * OLD_TREE.s + 13 },
  reach: 85, clock: "real", days: 1, hats: [10, 11, 12, 13, 14],
  grant(save: Save) {
    const pool = this.hats.filter(id => !save.hats.includes(id));
    if (!pool.length) return null;
    const hat = pool[Math.floor(Math.random() * pool.length)];
    save.hats.push(hat);
    save.hat = hat;
    return hat;
  },
};
export const LOOT_SOURCES: readonly LootSource[] = [CHRISTMAS];
export type LootTimes = Record<string, number>;

export function loadLootTimes(value: unknown): LootTimes {
  const times: LootTimes = {};
  if (!value || typeof value !== "object") return times;
  for (const { id } of LOOT_SOURCES) {
    const n = (value as LootTimes)[id];
    if (Number.isSafeInteger(n) && n > 0) times[id] = n;
  }
  return times;
}

export const lootReady = (source: LootSource, times: LootTimes, now: number) =>
  source.enabled && now >= (times[source.id] ?? 0);
export const nearLoot = (source: LootSource, p: Vec) =>
  Math.hypot(p.x - source.at.x, p.y - source.at.y) <= source.reach;

export function claimLoot(source: LootSource, save: Save, born: number, now: number) {
  if (!lootReady(source, save.lootTimes, now)) return;
  const reward = source.grant(save);
  if (reward === null) return null;
  save.lootTimes[source.id] = source.clock === "real"
    ? realMidnightAfter(now, source.days)
    : gameMidnightAfter(born, now, source.days);
  return reward;
}

// 게임 시간 콘텐츠는 수령 당시 방의 시계로 자정을 계산한다.
function gameMidnightAfter(born: number, now: number, days: number) {
  const day = DAY_LEN * 1000;
  const midnight = born - Math.round((DAY_START_HOUR * HOUR + CLOCK_OFFSET) * 1000);
  return midnight + (Math.floor((now - midnight) / day) + days) * day;
}
