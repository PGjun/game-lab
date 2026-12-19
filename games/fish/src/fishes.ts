import { DAY_LEN, PART_START } from "./types";


/** 물고기가 사는 곳 (open: 먼바다, 배를 타야 닿는다) */
export type Zone = "river" | "pond" | "sea" | "deep" | "open";
/** 하루: 아침 · 낮 · 저녁 · 밤 */
export type DayPart = 0 | 1 | 2 | 3;
/** 등급: 흔함 · 보통 · 귀함 · 아주 귀함 · 전설 */
export type Rarity = 0 | 1 | 2 | 3 | 4;

export type Species = {
  /** 이름 (한국어·일본어) */
  name: { ko: string; ja: string };
  zone: Zone;
  rarity: Rarity;
  /** 크기 범위 (cm) */
  min: number;
  max: number;
  /** 나오는 시간 (없으면 하루 종일) */
  when?: DayPart[];
  /** 몸 색, 지느러미 색 */
  color: string;
  fin: string;
  /** 몸 모양 (기본: 길쭉) */
  shape?: "round" | "flat" | "eel" | "squid" | "octopus";
  /** 같은 등급 안에서 더·덜 나오게 (기본 1): 등급 안 비율만 바꾸고 등급 몫은 그대로 */
  odds?: number;
};

export const SPECIES: Species[] = [
  // 강
  { name: { ko: "송사리", ja: "メダカ" }, zone: "river", rarity: 0, min: 3, max: 5, color: "#c9d6a3", fin: "#9fb07a" },
  { name: { ko: "피라미", ja: "オイカワ" }, zone: "river", rarity: 0, min: 8, max: 16, color: "#b9d3e8", fin: "#e89a9a" },
  { name: { ko: "붕어", ja: "フナ" }, zone: "river", rarity: 1, min: 15, max: 35, color: "#b59a62", fin: "#8a7344" },
  { name: { ko: "은어", ja: "アユ" }, zone: "river", rarity: 1, min: 15, max: 30, when: [0, 1], color: "#cfe0d8", fin: "#f2d36b" },
  { name: { ko: "쏘가리", ja: "コウライケツギョ" }, zone: "river", rarity: 2, min: 25, max: 50, color: "#e0b85f", fin: "#7a5a2e", odds: 0.5 },
  { name: { ko: "메기", ja: "ナマズ" }, zone: "river", rarity: 1, min: 30, max: 90, when: [2, 3], color: "#7d7466", fin: "#5b544a" },
  { name: { ko: "산천어", ja: "ヤマメ" }, zone: "river", rarity: 3, min: 25, max: 45, when: [0, 2], color: "#a9c4d9", fin: "#e8889a", odds: 0.25 },
  // 연못
  { name: { ko: "금붕어", ja: "キンギョ" }, zone: "pond", rarity: 0, min: 5, max: 15, color: "#ff8a5c", fin: "#ffc1a0" },
  { name: { ko: "잉어", ja: "コイ" }, zone: "pond", rarity: 1, min: 30, max: 80, color: "#a8865a", fin: "#7d6040" },
  { name: { ko: "가물치", ja: "ライギョ" }, zone: "pond", rarity: 2, min: 50, max: 90, color: "#6b7558", fin: "#4a5240" },
  { name: { ko: "비단잉어", ja: "ニシキゴイ" }, zone: "pond", rarity: 3, min: 40, max: 90, color: "#fff4ec", fin: "#ff6a4d" },
  { name: { ko: "황금잉어", ja: "きんのコイ" }, zone: "pond", rarity: 4, min: 60, max: 100, when: [2], color: "#ffd04d", fin: "#f29a2e" },
  // 바다 (모래사장에서)
  { name: { ko: "전갱이", ja: "アジ" }, zone: "sea", rarity: 0, min: 15, max: 30, color: "#b6c8d6", fin: "#e8d36b" },
  { name: { ko: "고등어", ja: "サバ" }, zone: "sea", rarity: 0, min: 25, max: 45, color: "#7fa8c9", fin: "#4d7396" },
  { name: { ko: "쥐치", ja: "カワハギ" }, zone: "sea", rarity: 1, min: 15, max: 30, color: "#d9c9a3", fin: "#a8956a", shape: "round" },
  { name: { ko: "복어", ja: "フグ" }, zone: "sea", rarity: 1, min: 15, max: 35, color: "#f2df9b", fin: "#9b8a5a", shape: "round" },
  { name: { ko: "도미", ja: "タイ" }, zone: "sea", rarity: 2, min: 30, max: 70, color: "#ff9fa8", fin: "#e8707d" },
  { name: { ko: "넙치", ja: "ヒラメ" }, zone: "sea", rarity: 2, min: 40, max: 80, when: [3, 0], color: "#a8957a", fin: "#7d6d55", shape: "flat" },
  // 깊은 바다 (선착장 끝에서)
  { name: { ko: "갈치", ja: "タチウオ" }, zone: "deep", rarity: 1, min: 60, max: 120, when: [2, 3], color: "#e6ecf2", fin: "#b9c6d2" },
  { name: { ko: "가오리", ja: "エイ" }, zone: "deep", rarity: 2, min: 60, max: 150, color: "#9a8f84", fin: "#7a7066", shape: "flat" },
  { name: { ko: "참치", ja: "マグロ" }, zone: "deep", rarity: 3, min: 100, max: 200, when: [0, 1], color: "#4f6f99", fin: "#f2d36b" },
  { name: { ko: "개복치", ja: "マンボウ" }, zone: "deep", rarity: 4, min: 150, max: 300, when: [1, 2], color: "#c9d3dc", fin: "#9aa6b2", shape: "round" },
  { name: { ko: "달빛 물고기", ja: "つきのさかな" }, zone: "deep", rarity: 4, min: 40, max: 70, when: [3], color: "#d9e4ff", fin: "#a9b8ff" },
  // 먼바다 (배를 타고). 도감·가방이 번호로 기억하니 새 물고기는 늘 맨 뒤에 붙인다
  { name: { ko: "날치", ja: "トビウオ" }, zone: "open", rarity: 1, min: 20, max: 40, when: [0, 1], color: "#9cc3e8", fin: "#d6ecff" },
  { name: { ko: "방어", ja: "ブリ" }, zone: "open", rarity: 1, min: 50, max: 110, color: "#8fa9c4", fin: "#f2d36b" },
  { name: { ko: "삼치", ja: "サワラ" }, zone: "open", rarity: 1, min: 50, max: 100, color: "#a9bfd4", fin: "#6f8aa6" },
  { name: { ko: "금눈돔", ja: "キンメダイ" }, zone: "open", rarity: 2, min: 25, max: 55, when: [2, 3], color: "#ff6b5c", fin: "#ffb0a3" },
  { name: { ko: "만새기", ja: "シイラ" }, zone: "open", rarity: 2, min: 60, max: 160, when: [0, 1, 2], color: "#7fc99a", fin: "#f2d36b" },
  { name: { ko: "돗돔", ja: "イシナギ" }, zone: "open", rarity: 3, min: 100, max: 200, when: [3, 0], color: "#6d6a63", fin: "#55524c" },
  { name: { ko: "청상아리", ja: "アオザメ" }, zone: "open", rarity: 3, min: 150, max: 320, color: "#8a9bb0", fin: "#6f8096" },
  { name: { ko: "청새치", ja: "カジキ" }, zone: "open", rarity: 3, min: 150, max: 380, when: [0, 1], color: "#3f6fa8", fin: "#6fa8e0" },
  { name: { ko: "고래상어", ja: "ジンベエザメ" }, zone: "open", rarity: 4, min: 400, max: 1000, when: [1], color: "#5d7a99", fin: "#7d97b3", shape: "flat" },
  { name: { ko: "무지개 물고기", ja: "にじのさかな" }, zone: "open", rarity: 4, min: 50, max: 90, when: [0], color: "#ffc6e6", fin: "#9fe0ff" },
  { name: { ko: "붕장어", ja: "マアナゴ" }, zone: "sea", rarity: 1, min: 35, max: 85, when: [3], color: "#ad8e6b", fin: "#f5d9b2", shape: "eel" },
  { name: { ko: "살오징어", ja: "スルメイカ" }, zone: "open", rarity: 1, min: 15, max: 35, when: [2, 3], color: "#d1a1a6", fin: "#875873", shape: "squid" },
  { name: { ko: "문어", ja: "タコ" }, zone: "open", rarity: 3, min: 35, max: 90, when: [3], color: "#c76f64", fin: "#f1b095", shape: "octopus" },
  { name: { ko: "흰동가리", ja: "クマノミ" }, zone: "sea", rarity: 0, min: 6, max: 11, color: "#ee9958", fin: "#d78a4f" },
  { name: { ko: "나비고기", ja: "チョウチョウウオ" }, zone: "sea", rarity: 1, min: 12, max: 20, when: [1], color: "#e5bd6b", fin: "#baa05b", shape: "round" },
  { name: { ko: "연어", ja: "サケ" }, zone: "river", rarity: 2, min: 50, max: 90, when: [0, 2], color: "#9baeb4", fin: "#75898d", odds: 0.3 },
  { name: { ko: "아귀", ja: "アンコウ" }, zone: "deep", rarity: 2, min: 40, max: 100, when: [3], color: "#9e8977", fin: "#76665c", shape: "round", odds: 0.4 },
  { name: { ko: "철갑상어", ja: "チョウザメ" }, zone: "river", rarity: 3, min: 80, max: 200, when: [3, 0], color: "#82968e", fin: "#667e77", odds: 0.25 },
  { name: { ko: "대구", ja: "タラ" }, zone: "deep", rarity: 1, min: 40, max: 90, color: "#aaa688", fin: "#827f69", odds: 0.4 },
  { name: { ko: "병어", ja: "マナガツオ" }, zone: "sea", rarity: 1, min: 20, max: 40, color: "#afc4cc", fin: "#859fac", shape: "round" },
  { name: { ko: "블루탱", ja: "ナンヨウハギ" }, zone: "sea", rarity: 2, min: 15, max: 30, when: [1], color: "#638fce", fin: "#455c83", shape: "round" },
  { name: { ko: "진주 물고기", ja: "しんじゅのさかな" }, zone: "sea", rarity: 4, min: 30, max: 60, when: [2], color: "#bcaecb", fin: "#a6bcbf" },
  { name: { ko: "악마가오리", ja: "イトマキエイ" }, zone: "open", rarity: 4, min: 400, max: 700, when: [2], color: "#465663", fin: "#394955", shape: "flat" },
  { name: { ko: "볼락", ja: "メバル" }, zone: "deep", rarity: 1, min: 15, max: 30, color: "#a18c69", fin: "#897453" },
  { name: { ko: "정어리", ja: "イワシ" }, zone: "deep", rarity: 1, min: 15, max: 25, color: "#9cb5c1", fin: "#7794a5" },
  { name: { ko: "부시리", ja: "ヒラマサ" }, zone: "deep", rarity: 1, min: 80, max: 200, color: "#819fa7", fin: "#b4a15e" },
  { name: { ko: "민어", ja: "ホンニベ" }, zone: "deep", rarity: 2, min: 60, max: 150, color: "#9a9e96", fin: "#aaa56c" },
  { name: { ko: "다금바리", ja: "アラ" }, zone: "deep", rarity: 3, min: 40, max: 100, color: "#7d746c", fin: "#4b4440" },
  { name: { ko: "황다랑어", ja: "キハダ" }, zone: "open", rarity: 2, min: 120, max: 250, color: "#8aa9bd", fin: "#e8cc3a" },
  { name: { ko: "쏠배감펭", ja: "ミノカサゴ" }, zone: "sea", rarity: 3, min: 20, max: 38, color: "#f1d6bd", fin: "#b0594b" },
  { name: { ko: "돌돔", ja: "イシダイ" }, zone: "sea", rarity: 3, min: 30, max: 60, color: "#b1b4ab", fin: "#767e78" },
  { name: { ko: "타이멘", ja: "イトウ" }, zone: "river", rarity: 4, min: 80, max: 150, when: [2], color: "#8a8466", fin: "#b0503a" },
  { name: { ko: "청새리상어", ja: "ヨシキリザメ" }, zone: "open", rarity: 1, min: 150, max: 300, color: "#5b8fc4", fin: "#4a7db3" },
  { name: { ko: "날쌔기", ja: "スギ" }, zone: "open", rarity: 1, min: 80, max: 180, color: "#5a4c40", fin: "#55493e" },
  { name: { ko: "기름치", ja: "アブラソコムツ" }, zone: "open", rarity: 1, min: 100, max: 200, color: "#6f716b", fin: "#80837d" },
];

export const isNightOnly = (sp: number) => SPECIES[sp].when?.length === 1 && SPECIES[sp].when[0] === 3;

/** 등급별: 값, 나오는 비율 (곤충·줍는 것이 쓴다, 물고기는 FISH_TIER_SHARE), 원이 안 나올 확률, 원 횟수 범위, 칸 크기(도), 바늘 빠르기(도/초), 봐주는 횟수 */
export const RARITY = [
  { price: 15, weight: 50, noRing: 0.6, rings: [1, 1], zone: 110, speed: 200, misses: 2, color: "#a3865f" },
  { price: 40, weight: 28, noRing: 0.4, rings: [1, 2], zone: 90, speed: 230, misses: 1, color: "#4fae7e" },
  { price: 110, weight: 14, noRing: 0.2, rings: [1, 3], zone: 72, speed: 270, misses: 1, color: "#4a9be0" },
  { price: 280, weight: 6, noRing: 0.1, rings: [2, 3], zone: 58, speed: 300, misses: 1, color: "#b06ad9" },
  { price: 900, weight: 2.5, noRing: 0, rings: [2, 4], zone: 48, speed: 330, misses: 1, color: "#f2b53a" },
] as const;

/** 물고기 등급 몫 (%, 합 100, 등급 순: 흔함 · 보통 · 귀함 · 아주 귀함 · 전설): 곳·때와 상관없이 물고기가 하나 생길 때 그 등급일 확률 */
export const FISH_TIER_SHARE = [40, 33.2, 17, 7, 2.8] as const;

/** 크기가 범위의 몇 % 쯤인가 (0~1) */
export const sizeRatio = (sp: number, size: number) => {
  const s = SPECIES[sp];
  return Math.min(1, Math.max(0, (size - s.min) / Math.max(1, s.max - s.min)));
};

/**
 * 크기 구간 (모든 곳 같다): 범위 안 위치(sizeRatio)가 to 까지인 구간이 odds 만큼 나오고, 구간 끝에서 값 배율이 price 가 된다 (구간 안은 곧게 잇는다).
 * 작음~보통이 대부분이고 클수록 드물고 확 비싸다.
 */
export const SIZE_FLOOR = 0.8;
export const SIZE_BANDS = [
  { to: 0.5, odds: 0.7, price: 1.05 },
  { to: 0.75, odds: 0.2, price: 1.5 },
  { to: 0.9, odds: 0.08, price: 2 },
  { to: 0.97, odds: 0.017, price: 2.5 },
  { to: 1, odds: 0.003, price: 3.5 },
] as const;

/** 새 물고기 크기: SIZE_BANDS 몫대로. rnd: 정해진 씨앗의 난수 (한 번만 뽑고, 서버와 같은 값이 나오게 더하기·곱하기만 쓴다) */
export function rollSize(sp: number, rnd: () => number): number {
  const s = SPECIES[sp];
  let r = rnd();
  let from = 0;
  let at = 1;
  for (const b of SIZE_BANDS) {
    if (r < b.odds) {
      at = from + ((b.to - from) * r) / b.odds;
      break;
    }
    r -= b.odds;
    from = b.to;
  }
  return Math.round(s.min + (s.max - s.min) * at);
}

/** 크기 값 배율: SIZE_BANDS 의 구간 끝 배율을 곧게 잇는다 */
export function sizePrice(ratio: number): number {
  let from = 0;
  let price: number = SIZE_FLOOR;
  for (const b of SIZE_BANDS) {
    if (ratio <= b.to) return price + ((b.price - price) * (ratio - from)) / (b.to - from);
    from = b.to;
    price = b.price;
  }
  return price;
}

/**
 * 이 곳·때 종류마다 나올 몫 (합 1, 등급 순): 등급 몫(FISH_TIER_SHARE)을 먼저 정하고 그 안을 odds 비율로 나눈다.
 * 그래서 종류를 늘리거나 odds 를 바꿔도 등급 몫은 그대로다 (odds 는 같은 등급 안 비율만 바꾼다).
 * 비거나 덜 받은 몫은 그때 있는 가장 흔한 등급이 갖는다.
 */
export function speciesShares(zone: Zone, part: DayPart): [number, number][] {
  const tiers = RARITY.map(() => [] as number[]);
  SPECIES.forEach((s, i) => {
    if (s.zone === zone && (!s.when || s.when.includes(part))) tiers[s.rarity].push(i);
  });
  const odds = (i: number) => SPECIES[i].odds ?? 1;
  const sums = tiers.map((t) => t.reduce((a, i) => a + odds(i), 0));
  const all = FISH_TIER_SHARE.reduce((a, w) => a + w, 0);
  const shares = FISH_TIER_SHARE.map((w, k) => (sums[k] ? w / all : 0));
  const base = tiers.findIndex((t) => t.length);
  shares[base] += 1 - shares.reduce((a, b) => a + b, 0);
  return tiers.flatMap((t, k) => t.map((i): [number, number] => [i, (shares[k] * odds(i)) / sums[k]]));
}

/** 지금 이 곳·시간에 나오는 물고기 하나 고르기 (speciesShares 몫대로, rnd 는 한 번만 뽑는다) */
export function rollSpecies(zone: Zone, part: DayPart, rnd: () => number): number {
  const list = speciesShares(zone, part);
  let r = rnd();
  for (const [i, p] of list) {
    r -= p;
    if (r <= 0) return i;
  }
  return list[list.length - 1][0];
}

/**
 * 물고기 값 배율: 낚시가 메인 돈벌이라 등급 값보다 비싸게 (곤충·줍는 것은 등급 값에 따로 곱한다).
 * 같은 등급이면 어디서 잡든 같은 값이다: 곳마다 수입은 값이 아니라 무엇이 나오느냐(등급 몫·나오는 때)로 맞춘다.
 * 가방·창고에 든 물고기 값도 같이 바뀌니 한 번에 크게 흔들리지 않게 한다.
 */
export const FISH_PRICE = 2.25;

/** 때 배율의 세기: 하루 중 짧게 나오는 물고기일수록 값을 더 준다 (하루 종일 ×1, 하루의 1/3 만 나오면 전설 ×1.33 · 나머지 ×1.2) */
export const TIME_PRICE = 0.3;
export const TIME_PRICE_LEGEND = 0.5;
const PART_LEN = [0, 1, 2, 3].map((p) => (p < 3 ? PART_START[p + 1] : DAY_LEN) - PART_START[p]);
/** 하루 중 이 물고기가 나오는 몫 (0~1, 하루 종일이면 1) */
export const whenShare = (sp: number) => {
  const when = SPECIES[sp].when;
  return when ? when.reduce((a: number, p) => a + PART_LEN[p], 0) / DAY_LEN : 1;
};
/** 때 배율 */
export const timePrice = (sp: number) => 1 + (SPECIES[sp].rarity === 4 ? TIME_PRICE_LEGEND : TIME_PRICE) * (1 - whenShare(sp));

/** 상점에 팔 때 값: 등급 값 × 배율 × 때 배율 × 크기 (큰 것일수록 비싸다, sizePrice) */
export const priceOf = (sp: number, size: number) =>
  Math.round(RARITY[SPECIES[sp].rarity].price * FISH_PRICE * timePrice(sp) * sizePrice(sizeRatio(sp, size)));

/** 색 묶음 하나가 나올 확률 */
export const PALETTE_RATE = 1 / 320;
/** 색변종 색 묶음 수 (그림은 fishart.ts 의 PALETTES, 같은 순서·같은 수) */
export const COLOR_PALETTES = 8;
/** 드문 색 묶음 (흑요·백금, 변종 번호): 이만큼 덜 나오고 보너스는 이만큼 더 */
export const RARE_PALETTES: readonly number[] = [7, 8];
export const RARE_PALETTE = 1.5;
/** 변종 보너스: 원래 값에 더한다 (등급 순: 흔함 · 보통 · 귀함 · 아주 귀함 · 전설) */
export const VARIANT_BONUS = [300, 400, 500, 700, 1000] as const;
/** 빛나는 것: 색 굴림과 따로 굴린다. 색변종이면 더 잘 빛난다. 보너스는 색 보너스에 더한다 */
export const SHINE_RATE = 1 / 800;
export const SHINE_RATE_COLOR = 1 / 50;
export const SHINE_BONUS = [2000, 2500, 3000, 4000, 6000] as const;

/**
 * 변종 번호 (0: 보통, 1~COLOR_PALETTES: 색변종 색 묶음). 저장이 번호를 쓰니 새 변종(빛나는 것 등)은 맨 뒤에 붙인다.
 * VARIANT_KIND·VARIANT_RATE 는 번호마다. 서버가 잡을 때 정하고 기기는 받은 값을 그린다
 */
export type VariantKind = "none" | "color";
export const VARIANT_KIND: readonly VariantKind[] = ["none", ...Array<VariantKind>(COLOR_PALETTES).fill("color")];
const rare = (v: number) => (RARE_PALETTES.includes(v) ? RARE_PALETTE : 1);
const VARIANT_RATE: readonly number[] = VARIANT_KIND.map((k, v) => (k === "color" ? PALETTE_RATE / rare(v) : 0));
export const VARIANT_COUNT = VARIANT_KIND.length;
/** 이 물고기·변종이 원래 값에 더 받는 돈 (보통이면 0) */
export const variantBonus = (sp: number, v = 0) => (v ? Math.round(VARIANT_BONUS[SPECIES[sp].rarity] * rare(v)) : 0);
export const shineBonus = (sp: number, shine?: boolean) => (shine ? SHINE_BONUS[SPECIES[sp].rarity] : 0);
const shineRate = (v: number) => (v ? SHINE_RATE_COLOR : SHINE_RATE);
/** 이 물고기 한 마리가 변종·빛남으로 더 받는 돈의 기대값 (밸런스 표용) */
export function variantGain(sp: number): number {
  const plain = 1 - VARIANT_RATE.reduce((a, r) => a + r, 0);
  const shine = SHINE_BONUS[SPECIES[sp].rarity];
  return VARIANT_RATE.reduce((a, r, v) => a + r * (variantBonus(sp, v) + shineRate(v) * shine), plain * SHINE_RATE * shine);
}

/** 씨앗·이름표·소금으로 정해진 0~1 (rnd 순서를 건드리지 않는다. 숙련 효과 rank.ts 도 쓴다, 소금은 저마다 다르게) */
export function keyRoll(seed: number, key: string, salt: number): number {
  let h = (seed ^ salt) | 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 2 ** 32;
}

/** 물고기 이름표(key)마다 정해진 변종 */
export function fishVariant(seed: number, key: string): number {
  const r = keyRoll(seed, key, 0x9e3779b9);
  let edge = 0;
  for (let v = VARIANT_COUNT - 1; v > 0; v--) if (r < (edge += VARIANT_RATE[v])) return v;
  return 0;
}

/** 물고기 이름표(key)마다 정해진 빛남 (v: 그 물고기 변종, 색변종이면 더 잘 빛난다) */
export const fishShine = (seed: number, key: string, v: number) => keyRoll(seed, key, 0x5bd1e995) < shineRate(v);
