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
  { tier: "easy", item: { find: true, sp: 0 }, bonus: 150 }, // 사과
  { tier: "easy", item: { find: true, sp: 3 }, bonus: 150 }, // 바지락
  { tier: "easy", item: { find: true, sp: 5 }, bonus: 200 }, // 가리비
  { tier: "easy", item: { bug: true, sp: 0 }, bonus: 180 }, // 흰나비
  { tier: "easy", item: { bug: true, sp: 7 }, bonus: 180 }, // 밀잠자리
  { tier: "easy", item: { sp: 7 }, bonus: 150 }, // 금붕어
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
];

const TIERS = ["easy", "size", "rare"] as const;
const POOLS = TIERS.map((tier) => QUESTS.flatMap((q, id) => q.tier === tier ? [id] : []));

export type QuestState = { offers: number[]; active: number | null; until: number; rev: number };
export const freshQuests = (): QuestState => ({ offers: [], active: null, until: 0, rev: 0 });

export function rollQuests(exclude: readonly number[]): number[] {
  return POOLS.map((pool) => {
    const choices = pool.filter((id) => !exclude.includes(id));
    return choices[Math.floor(Math.random() * choices.length)];
  });
}

export function loadQuests(raw: unknown): QuestState {
  const state = freshQuests();
  if (!raw || typeof raw !== "object") return state;
  const { active, offers, until, rev } = raw as Partial<QuestState>;
  if (typeof rev === "number" && Number.isSafeInteger(rev) && rev >= 0) state.rev = rev;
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
