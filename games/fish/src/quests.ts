import type { Catch } from "./types";

export const QUEST_REROLL_PRICE = 100;
export const QUEST_CANCEL_MINUTES = 10;
export const QUEST_CANCEL_WAIT = QUEST_CANCEL_MINUTES * 60_000;

type Quest = {
  tier: "easy" | "size" | "rare";
  item: Pick<Catch, "sp" | "find" | "bug">;
  min?: number;
  bonus: number;
};

/** 저장은 의뢰 번호를 쓰므로 새 의뢰는 맨 뒤에 추가한다. */
export const QUESTS: readonly Quest[] = [
  { tier: "easy", item: { find: true, sp: 0 }, bonus: 75 }, // 사과
  { tier: "easy", item: { find: true, sp: 3 }, bonus: 75 }, // 바지락
  { tier: "easy", item: { find: true, sp: 5 }, bonus: 100 }, // 가리비
  { tier: "easy", item: { bug: true, sp: 0 }, bonus: 90 }, // 흰나비
  { tier: "easy", item: { bug: true, sp: 7 }, bonus: 90 }, // 밀잠자리
  { tier: "easy", item: { sp: 7 }, bonus: 75 }, // 금붕어
  { tier: "size", item: { sp: 20 }, min: 130, bonus: 500 }, // 참치
  { tier: "size", item: { sp: 8 }, min: 55, bonus: 300 }, // 잉어
  { tier: "size", item: { sp: 13 }, min: 35, bonus: 250 }, // 고등어
  { tier: "size", item: { sp: 16 }, min: 50, bonus: 400 }, // 도미
  { tier: "size", item: { sp: 19 }, min: 100, bonus: 450 }, // 가오리
  { tier: "size", item: { sp: 5 }, min: 60, bonus: 400 }, // 메기
  { tier: "rare", item: { find: true, sp: 2 }, bonus: 1000 }, // 황금사과
  { tier: "rare", item: { find: true, sp: 7 }, bonus: 900 }, // 진주조개
  { tier: "rare", item: { bug: true, sp: 5 }, bonus: 850 }, // 왕나비
  { tier: "rare", item: { bug: true, sp: 19 }, bonus: 1000 }, // 사슴벌레
  { tier: "rare", item: { sp: 10 }, bonus: 850 }, // 비단잉어
  { tier: "rare", item: { sp: 11 }, bonus: 1300 }, // 황금잉어
  { tier: "easy", item: { find: true, sp: 1 }, bonus: 90 }, // 풋사과
  { tier: "easy", item: { find: true, sp: 4 }, bonus: 90 }, // 소라
  { tier: "easy", item: { bug: true, sp: 1 }, bonus: 75 }, // 노랑나비
  { tier: "easy", item: { bug: true, sp: 16 }, bonus: 75 }, // 무당벌레
  { tier: "easy", item: { sp: 1 }, bonus: 75 }, // 피라미
  { tier: "easy", item: { sp: 12 }, bonus: 75 }, // 전갱이
  { tier: "easy", item: { sp: 2 }, bonus: 100 }, // 붕어
  { tier: "easy", item: { sp: 14 }, bonus: 100 }, // 쥐치
  { tier: "size", item: { sp: 2 }, min: 25, bonus: 250 }, // 붕어
  { tier: "size", item: { sp: 4 }, min: 38, bonus: 350 }, // 쏘가리
  { tier: "size", item: { sp: 9 }, min: 70, bonus: 400 }, // 가물치
  { tier: "size", item: { sp: 12 }, min: 23, bonus: 250 }, // 전갱이
  { tier: "size", item: { sp: 17 }, min: 60, bonus: 400 }, // 넙치
  { tier: "size", item: { sp: 18 }, min: 90, bonus: 350 }, // 갈치
  { tier: "size", item: { sp: 24 }, min: 80, bonus: 400 }, // 방어
  { tier: "size", item: { sp: 33 }, min: 60, bonus: 350 }, // 붕장어
  { tier: "rare", item: { sp: 6 }, bonus: 900 }, // 산천어
  { tier: "rare", item: { bug: true, sp: 11 }, bonus: 850 }, // 장수잠자리
  { tier: "rare", item: { bug: true, sp: 20 }, bonus: 900 }, // 비단벌레
  { tier: "rare", item: { bug: true, sp: 6 }, bonus: 1300 }, // 무지개나비
  { tier: "rare", item: { bug: true, sp: 15 }, bonus: 1300 }, // 별빛 반딧불
  { tier: "rare", item: { find: true, sp: 8 }, bonus: 1300 }, // 벚꽃조개
  { tier: "rare", item: { sp: 22 }, bonus: 1400 }, // 달빛 물고기
];

const TIERS = ["easy", "size", "rare"] as const;
const POOLS = TIERS.map((tier) => QUESTS.flatMap((q, id) => q.tier === tier ? [id] : []));

/** 크기 조건·희귀 수집은 현실 하루에 등급마다 이만큼만 납품한다 (한국·일본 밤 12시에 다시) */
export const QUEST_DAILY = 3;
const DAY_MS = 86_400_000;
const UTC9_MS = 9 * 3_600_000;
const questDay = (now: number) => Math.floor((now + UTC9_MS) / DAY_MS);
export type DailyTier = "size" | "rare";
const DAILY_TIERS: readonly DailyTier[] = ["size", "rare"];
export const isDaily = (tier: Quest["tier"]): tier is DailyTier => tier !== "easy";

/** done: day(한국 날짜 번호)에 등급마다 납품한 수 */
export type QuestState = { offers: number[]; active: number | null; until: number; rev: number; day: number; done: Record<DailyTier, number> };
export const freshQuests = (): QuestState => ({ offers: [], active: null, until: 0, rev: 0, day: 0, done: { size: 0, rare: 0 } });

/** 오늘 이 등급을 납품한 수 */
export const questDoneToday = (s: QuestState, tier: DailyTier, now: number) => (s.day === questDay(now) ? s.done[tier] : 0);
/** 오늘 이 의뢰를 더 받을 수 있나 (쉬운 수집은 늘 된다) */
export function questOpen(s: QuestState, id: number, now: number): boolean {
  const tier = QUESTS[id].tier;
  return !isDaily(tier) || questDoneToday(s, tier, now) < QUEST_DAILY;
}
/** 납품 한 번 세기 (날이 바뀌었으면 처음부터) */
export function countQuest(s: QuestState, id: number, now: number): void {
  const tier = QUESTS[id].tier;
  if (!isDaily(tier)) return;
  const day = questDay(now);
  if (s.day !== day) {
    s.day = day;
    s.done = { size: 0, rare: 0 };
  }
  s.done[tier]++;
}

export function rollQuests(exclude: readonly number[]): number[] {
  return POOLS.map((pool) => {
    const choices = pool.filter((id) => !exclude.includes(id));
    return choices[Math.floor(Math.random() * choices.length)];
  });
}

export function loadQuests(raw: unknown): QuestState {
  const state = freshQuests();
  if (!raw || typeof raw !== "object") return state;
  const { active, offers, until, rev, day, done } = raw as Partial<QuestState>;
  if (typeof rev === "number" && Number.isSafeInteger(rev) && rev >= 0) state.rev = rev;
  if (typeof day === "number" && Number.isSafeInteger(day) && day >= 0 && done && typeof done === "object") {
    state.day = day;
    for (const tier of DAILY_TIERS) {
      const n = (done as Record<string, unknown>)[tier];
      if (typeof n === "number" && Number.isInteger(n)) state.done[tier] = Math.max(0, Math.min(QUEST_DAILY, n));
    }
  }
  if (typeof active === "number" && Number.isInteger(active) && active >= 0 && active < QUESTS.length) {
    state.active = active;
  } else if (typeof until === "number" && Number.isSafeInteger(until) && until > 0) {
    state.until = until;
  } else if (Array.isArray(offers) && offers.length === POOLS.length && POOLS.every((pool, i) => pool.includes(offers[i]))) {
    state.offers = offers.slice();
  }
  return state;
}

/** 조건을 만족하는 것 중 가장 작은 것을 낸다. */
export function questItemIndex(bag: readonly Catch[], quest: Quest): number {
  let pick = -1;
  for (let i = 0; i < bag.length; i++) {
    const c = bag[i];
    if (c.sp === quest.item.sp && !!c.find === !!quest.item.find && !!c.bug === !!quest.item.bug &&
      c.size >= (quest.min ?? 0) && (pick < 0 || c.size < bag[pick].size)) pick = i;
  }
  return pick;
}

export type QuestMessage =
  | { k: "quest-open" }
  | { k: "quest-accept"; rev: number; id: number }
  | { k: "quest-reroll" | "quest-deliver" | "quest-cancel"; rev: number };
