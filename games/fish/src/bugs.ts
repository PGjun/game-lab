import { RARITY, type DayPart, type Rarity } from "./fishes";

/** 곤충 모양 (날갯짓·움직임이 다르다) */
export type BugKind = "butterfly" | "dragonfly" | "firefly" | "moth";
/** 사는 곳: 꽃밭(뭍 어디나) · 물가 · 불빛(상점·나무 둘레) */
export type Habitat = "field" | "water" | "light";

export type BugSpecies = {
  /** 이름 (한국어·일본어) */
  name: { ko: string; ja: string };
  kind: BugKind;
  home: Habitat;
  rarity: Rarity;
  /** 크기 범위 (cm) */
  min: number;
  max: number;
  /** 나오는 시간 */
  when: DayPart[];
  /** 날개 색, 무늬·테두리 색 */
  wing: string;
  mark: string;
};

export const BUGS: BugSpecies[] = [
  // 나비 (낮, 꽃밭)
  { name: { ko: "흰나비", ja: "モンシロチョウ" }, kind: "butterfly", home: "field", rarity: 0, min: 4, max: 6, when: [0, 1, 2], wing: "#fbfbf4", mark: "#5c5c5c" },
  { name: { ko: "노랑나비", ja: "キチョウ" }, kind: "butterfly", home: "field", rarity: 0, min: 4, max: 6, when: [0, 1], wing: "#ffe36b", mark: "#a88a1c" },
  { name: { ko: "부전나비", ja: "シジミチョウ" }, kind: "butterfly", home: "field", rarity: 1, min: 2, max: 4, when: [0, 1], wing: "#9fc4ff", mark: "#4d6fb3" },
  { name: { ko: "호랑나비", ja: "アゲハ" }, kind: "butterfly", home: "field", rarity: 1, min: 8, max: 12, when: [1], wing: "#ffe08a", mark: "#2e2a26" },
  { name: { ko: "제비나비", ja: "クロアゲハ" }, kind: "butterfly", home: "field", rarity: 2, min: 9, max: 13, when: [1, 2], wing: "#3b3f4a", mark: "#4fb3a0" },
  { name: { ko: "왕나비", ja: "アサギマダラ" }, kind: "butterfly", home: "field", rarity: 3, min: 9, max: 11, when: [0, 2], wing: "#cfe8ef", mark: "#6b3b2a" },
  { name: { ko: "무지개나비", ja: "にじいろチョウ" }, kind: "butterfly", home: "field", rarity: 4, min: 8, max: 12, when: [0], wing: "#ffb3d9", mark: "#8fd3ff" },
  // 잠자리 (물가)
  { name: { ko: "밀잠자리", ja: "シオカラトンボ" }, kind: "dragonfly", home: "water", rarity: 0, min: 4, max: 6, when: [1, 2], wing: "#8fb8d9", mark: "#3f5f7a" },
  { name: { ko: "실잠자리", ja: "イトトンボ" }, kind: "dragonfly", home: "water", rarity: 1, min: 3, max: 4, when: [0, 1], wing: "#7fd6c9", mark: "#2f7a70" },
  { name: { ko: "고추잠자리", ja: "アキアカネ" }, kind: "dragonfly", home: "water", rarity: 1, min: 3, max: 5, when: [2], wing: "#ff6a4d", mark: "#a83a2a" },
  { name: { ko: "왕잠자리", ja: "ギンヤンマ" }, kind: "dragonfly", home: "water", rarity: 2, min: 7, max: 8, when: [1], wing: "#7fcf6a", mark: "#3f6fa8" },
  { name: { ko: "장수잠자리", ja: "オニヤンマ" }, kind: "dragonfly", home: "water", rarity: 3, min: 9, max: 11, when: [0, 1], wing: "#ffd84d", mark: "#2e2a26" },
  // 밤
  { name: { ko: "나방", ja: "ガ" }, kind: "moth", home: "light", rarity: 0, min: 3, max: 6, when: [3], wing: "#c9b99a", mark: "#7d6d55" },
  { name: { ko: "반딧불이", ja: "ホタル" }, kind: "firefly", home: "water", rarity: 1, min: 1, max: 2, when: [3], wing: "#4a3a2a", mark: "#e8ff7a" },
  { name: { ko: "산누에나방", ja: "ヤママユ" }, kind: "moth", home: "light", rarity: 2, min: 11, max: 15, when: [3], wing: "#e0b46b", mark: "#8a5a2e" },
  { name: { ko: "별빛 반딧불", ja: "ほしあかりホタル" }, kind: "firefly", home: "water", rarity: 4, min: 2, max: 3, when: [3], wing: "#3a3f6a", mark: "#bfe0ff" },
];

/** 곤충 값은 같은 등급 물고기보다 조금 싸다 */
const BUG_PRICE = 0.8;

export const bugRatio = (sp: number, size: number) => {
  const b = BUGS[sp];
  return (size - b.min) / Math.max(1, b.max - b.min);
};

/** 곤충 크기 (작은 게 흔하다). rnd: 정해진 씨앗의 난수 */
export function rollBugSize(sp: number, rnd: () => number): number {
  const b = BUGS[sp];
  const r = rnd();
  return Math.round(b.min + (b.max - b.min) * r * Math.sqrt(r));
}

/** 이 곳·시간에 나오는 곤충 하나 (없으면 -1) */
export function rollBug(home: Habitat, part: DayPart, rnd: () => number): number {
  const pool = BUGS.map((b, i) => ({ b, i })).filter(({ b }) => b.home === home && b.when.includes(part));
  if (!pool.length) return -1;
  const total = pool.reduce((a, { b }) => a + RARITY[b.rarity].weight, 0);
  let r = rnd() * total;
  for (const { b, i } of pool) {
    r -= RARITY[b.rarity].weight;
    if (r <= 0) return i;
  }
  return pool[0].i;
}

export const bugPrice = (sp: number, size: number) =>
  Math.round(RARITY[BUGS[sp].rarity].price * BUG_PRICE * (0.8 + 0.5 * bugRatio(sp, size)));
