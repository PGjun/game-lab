import type { Save, StylePart } from "./economy";

/**
 * 테마 뽑기 규칙 (서버도 씀: DOM 금지). 북쪽 상점가 뒤에 테마마다 기계 하나 (자리 isle/sites.ts GACHAS, 테마 번호 순서), 심판 village.ts, 창 gachaui.ts.
 * 테마마다 10개: 보통 3 · 귀함 3 · 아주 귀함 2 · 전설 2. 한 번 나온 것은 다시 안 나온다: 남은 것 중에서 등급 무게대로 뽑아,
 * 뽑을수록 남은 것의 확률이 오르고 10번이면 다 나온다. 뽑은 것은 따로 안 적는다: 가진 것(옷·장식·머리·볼·낚싯대·효과)이 곧 뽑은 것.
 */

/** 낚싯대 모습 · 따라다니는 효과: 뽑기로만 얻는 칸 (저장 Save.rodSkins·fxs, 쓰는 것 rodSkin·fx) */
export type GearSlot = "rodSkin" | "fx";
export const GEAR_OWNED = { rodSkin: "rodSkins", fx: "fxs" } as const;
export const GEAR_SLOTS = Object.keys(GEAR_OWNED) as GearSlot[];
/** 낚싯대 모습 수 · 효과 수 (이름 shop.ts, 그림 rodart.ts·fxart.ts) */
export const GEAR_COUNT: Record<GearSlot, number> = { rodSkin: 2, fx: 2 };

export type PrizeSlot = "outfit" | "hat" | StylePart | GearSlot;
/** slot·id: 그 칸의 번호, grade: 0 보통 · 1 귀함 · 2 아주 귀함 · 3 전설 */
export type Prize = { slot: PrizeSlot; id: number; grade: number };
export type Theme = { name: { ko: string; ja: string }; prizes: readonly Prize[] };

/** 등급마다 하나가 뽑힐 무게 */
export const GRADE_WEIGHT = [12, 6, 3, 1.5];

/** 테마 (번호를 서버로 보낸다: 새 테마는 맨 뒤에, 기계 자리와 색 gachamachine.ts 도 같은 번호로. 상품 번호는 옷·장식처럼 저장이 쓰는 번호) */
export const THEMES: readonly Theme[] = [
  {
    name: { ko: "우주", ja: "宇宙" },
    prizes: [
      { slot: "outfit", id: 19, grade: 0 }, // 꽈배기 스웨터
      { slot: "hair", id: 12, grade: 0 }, // 곱슬머리
      { slot: "blush", id: 6, grade: 0 }, // 더벅 수염
      { slot: "outfit", id: 20, grade: 1 }, // 문어 옷
      { slot: "hat", id: 25, grade: 1 }, // 문어 모자
      { slot: "hat", id: 26, grade: 1 }, // 행성 머리핀
      { slot: "hat", id: 27, grade: 2 }, // 우주복 모자
      { slot: "fx", id: 0, grade: 2 }, // 따라다니는 별
      { slot: "outfit", id: 21, grade: 3 }, // 우주복
      { slot: "rodSkin", id: 0, grade: 3 }, // 우주 낚싯대
    ],
  },
  {
    name: { ko: "대마법사", ja: "大魔法使い" },
    prizes: [
      { slot: "hair", id: 13, grade: 0 }, // 땋은 머리
      { slot: "blush", id: 7, grade: 0 }, // 긴 수염
      { slot: "eye", id: 14, grade: 0 }, // 별 눈
      { slot: "outfit", id: 22, grade: 1 }, // 부엉이 옷
      { slot: "hat", id: 28, grade: 1 }, // 부엉이 모자
      { slot: "hat", id: 29, grade: 1 }, // 물약 머리핀
      { slot: "hat", id: 30, grade: 2 }, // 대마법사 모자
      { slot: "fx", id: 1, grade: 2 }, // 따라다니는 책
      { slot: "outfit", id: 23, grade: 3 }, // 대마법사 로브
      { slot: "rodSkin", id: 1, grade: 3 }, // 지팡이 낚싯대
    ],
  },
];

/** 뽑기로만 얻는 것인가 (옷가게에서 안 판다) */
export const drawnOnly = (slot: PrizeSlot, id: number): boolean => THEMES.some((t) => t.prizes.some((p) => p.slot === slot && p.id === id));

/** 뽑기권 한 장 값 (기계에서 냥으로) · 들고 있을 수 있는 수 */
export const TICKET_PRICE = 5000;
export const TICKETS_MAX = 99;
/** 누구나 처음 한 번 받는 뽑기권 (테마와 상관없이 모두 한 장, 받은 표시는 Save.ticketGift) */
export const TICKET_GIFT = 1;
/** 몇 번째 뽑기인지에 따라 드는 뽑기권: 뒤로 갈수록 는다 (10번 모두 20장) */
export const COSTS = [1, 1, 1, 1, 2, 2, 3, 3, 3, 3];

/** 그 칸에서 가진 번호들 (머리·얼굴의 0번은 여기 없다) */
const ownedIds = (s: Save, slot: PrizeSlot): number[] =>
  slot === "outfit" ? s.outfits : slot === "hat" ? s.hats : slot === "rodSkin" || slot === "fx" ? s[GEAR_OWNED[slot]] : s.styles[slot];
export const ownsPrize = (s: Save, p: Prize): boolean => ownedIds(s, p.slot).includes(p.id);

/** 상품마다 지금 뽑힐 확률 (0~1, 이미 가진 것은 0) */
export function odds(prizes: readonly Prize[], got: (p: Prize) => boolean): number[] {
  const w = prizes.map((p) => (got(p) ? 0 : GRADE_WEIGHT[p.grade]));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (sum ? x / sum : 0));
}
/** 이번 뽑기에 드는 뽑기권 (다 모았으면 0) */
export const costOf = (gotN: number): number => COSTS[gotN] ?? 0;

/** 한 번 뽑기 (서버): 뽑기권을 빼고 가진 것에 넣는다 → 상품 번호. 뽑기권이 모자라거나 다 모았으면 null */
export function pullPrize(s: Save, theme: unknown, rand: () => number = Math.random): number | null {
  const prizes = typeof theme === "number" && Number.isInteger(theme) ? THEMES[theme]?.prizes : undefined;
  if (!prizes) return null;
  const chance = odds(prizes, (p) => ownsPrize(s, p));
  const cost = costOf(prizes.length - chance.filter((x) => x > 0).length);
  if (!cost || s.tickets < cost) return null;
  let r = rand();
  // 소수 셈 끝자리 때문에 못 고르면 남은 것 중 마지막 것
  let prize = -1;
  for (let i = 0; i < chance.length; i++) {
    if (!chance[i]) continue;
    prize = i;
    if ((r -= chance[i]) < 0) break;
  }
  s.tickets -= cost;
  ownedIds(s, prizes[prize].slot).push(prizes[prize].id);
  return prize;
}
