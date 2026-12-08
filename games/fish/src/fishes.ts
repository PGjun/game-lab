
/** 물고기가 사는 곳 */
export type Zone = "river" | "pond" | "sea" | "deep";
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
  shape?: "round" | "flat";
};

export const SPECIES: Species[] = [
  // 강
  { name: { ko: "송사리", ja: "メダカ" }, zone: "river", rarity: 0, min: 3, max: 5, color: "#c9d6a3", fin: "#9fb07a" },
  { name: { ko: "피라미", ja: "オイカワ" }, zone: "river", rarity: 0, min: 8, max: 16, color: "#b9d3e8", fin: "#e89a9a" },
  { name: { ko: "붕어", ja: "フナ" }, zone: "river", rarity: 1, min: 15, max: 35, color: "#b59a62", fin: "#8a7344" },
  { name: { ko: "은어", ja: "アユ" }, zone: "river", rarity: 2, min: 15, max: 30, when: [0, 1], color: "#cfe0d8", fin: "#f2d36b" },
  { name: { ko: "쏘가리", ja: "コウライケツギョ" }, zone: "river", rarity: 2, min: 25, max: 50, color: "#e0b85f", fin: "#7a5a2e" },
  { name: { ko: "메기", ja: "ナマズ" }, zone: "river", rarity: 2, min: 30, max: 90, when: [2, 3], color: "#7d7466", fin: "#5b544a" },
  { name: { ko: "산천어", ja: "ヤマメ" }, zone: "river", rarity: 3, min: 25, max: 45, when: [0], color: "#a9c4d9", fin: "#e8889a" },
  // 연못
  { name: { ko: "금붕어", ja: "キンギョ" }, zone: "pond", rarity: 0, min: 5, max: 15, color: "#ff8a5c", fin: "#ffc1a0" },
  { name: { ko: "잉어", ja: "コイ" }, zone: "pond", rarity: 1, min: 30, max: 80, color: "#a8865a", fin: "#7d6040" },
  { name: { ko: "가물치", ja: "ライギョ" }, zone: "pond", rarity: 2, min: 50, max: 90, when: [2, 3], color: "#6b7558", fin: "#4a5240" },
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
];

/** 등급별: 값, 나오는 비율, 원이 안 나올 확률, 원 횟수 범위, 칸 크기(도), 바늘 빠르기(도/초), 봐주는 횟수 */
export const RARITY = [
  { price: 15, weight: 50, noRing: 0.6, rings: [1, 1], zone: 110, speed: 200, misses: 2, color: "#a3865f" },
  { price: 40, weight: 28, noRing: 0.4, rings: [1, 2], zone: 90, speed: 230, misses: 1, color: "#4fae7e" },
  { price: 110, weight: 14, noRing: 0.2, rings: [1, 3], zone: 72, speed: 270, misses: 1, color: "#4a9be0" },
  { price: 280, weight: 6, noRing: 0.1, rings: [2, 3], zone: 58, speed: 300, misses: 1, color: "#b06ad9" },
  { price: 900, weight: 2.5, noRing: 0, rings: [2, 4], zone: 48, speed: 330, misses: 1, color: "#f2b53a" },
] as const;

/** 크기가 범위의 몇 % 쯤인가 (0~1) */
export const sizeRatio = (sp: number, size: number) => {
  const s = SPECIES[sp];
  return (size - s.min) / Math.max(1, s.max - s.min);
};

/** 새 물고기 크기: 작은 게 흔하다. rnd: 정해진 씨앗의 난수 (서버와 같은 값이 나오게 sqrt 만 쓴다) */
export function rollSize(sp: number, rnd: () => number): number {
  const s = SPECIES[sp];
  const r = rnd();
  return Math.round(s.min + (s.max - s.min) * r * Math.sqrt(r));
}

/** 지금 이 곳·시간에 나오는 물고기 하나 고르기 */
export function rollSpecies(zone: Zone, part: DayPart, rnd: () => number): number {
  const pool = SPECIES.map((s, i) => ({ s, i })).filter(({ s }) => s.zone === zone && (!s.when || s.when.includes(part)));
  const total = pool.reduce((a, { s }) => a + RARITY[s.rarity].weight, 0);
  let r = rnd() * total;
  for (const { s, i } of pool) {
    r -= RARITY[s.rarity].weight;
    if (r <= 0) return i;
  }
  return pool[0].i;
}

/** 상점에 팔 때 값: 등급 값 × 크기 (큰 것일수록 비싸다) */
export const priceOf = (sp: number, size: number) =>
  Math.round(RARITY[SPECIES[sp].rarity].price * (0.8 + 0.5 * sizeRatio(sp, size)));
