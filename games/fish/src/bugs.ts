import { RARITY, type DayPart, type Rarity } from "./fishes";

/** 곤충 모양 (날갯짓·움직임이 다르다) */
export type BugKind = "butterfly" | "dragonfly" | "firefly" | "moth" | "beetle";
/** 사는 곳: 꽃밭(가끔 마을) · 물가 · 불빛(모닥불·등불) · 숲 */
export type Habitat = "field" | "water" | "light" | "forest";
/** 딱정벌레 생김새: 점박이 · 긴 더듬이 · 뿔 · 큰 턱 · 반짝 · 달빛 */
export type BeetleLook = "dots" | "long" | "horn" | "jaw" | "shine" | "moonStag";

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
  /** 날개(딱정벌레는 등껍질) 색, 무늬·테두리 색 */
  wing: string;
  mark: string;
  /** 딱정벌레만 */
  look?: BeetleLook;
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
  // 밤: 나방은 불빛 둘레, 반딧불이는 숲
  { name: { ko: "나방", ja: "ガ" }, kind: "moth", home: "light", rarity: 0, min: 3, max: 6, when: [3], wing: "#c9b99a", mark: "#7d6d55" },
  { name: { ko: "반딧불이", ja: "ホタル" }, kind: "firefly", home: "forest", rarity: 1, min: 1, max: 2, when: [3], wing: "#4a3a2a", mark: "#e8ff7a" },
  { name: { ko: "산누에나방", ja: "ヤママユ" }, kind: "moth", home: "light", rarity: 3, min: 11, max: 15, when: [3], wing: "#e0b46b", mark: "#8a5a2e" },
  { name: { ko: "별빛 반딧불", ja: "ほしあかりホタル" }, kind: "firefly", home: "forest", rarity: 4, min: 2, max: 3, when: [3], wing: "#3a3f6a", mark: "#bfe0ff" },
  // 숲에서만: 딱정벌레 (하루 종일. 밤 숲이 반딧불이만으로 차면 별빛 반딧불이 너무 자주 나온다. 비단벌레는 낮, 달빛사슴벌레는 밤에만)
  { name: { ko: "무당벌레", ja: "テントウムシ" }, kind: "beetle", home: "forest", rarity: 0, min: 1, max: 2, when: [0, 1, 2, 3], wing: "#e8463c", mark: "#2a2420", look: "dots" },
  { name: { ko: "하늘소", ja: "カミキリムシ" }, kind: "beetle", home: "forest", rarity: 1, min: 3, max: 5, when: [0, 1, 2, 3], wing: "#2f3440", mark: "#e8e8f0", look: "long" },
  { name: { ko: "장수풍뎅이", ja: "カブトムシ" }, kind: "beetle", home: "forest", rarity: 2, min: 5, max: 8, when: [0, 1, 2, 3], wing: "#6b3a1f", mark: "#3a1f10", look: "horn" },
  { name: { ko: "사슴벌레", ja: "クワガタ" }, kind: "beetle", home: "forest", rarity: 3, min: 4, max: 7, when: [0, 1, 2, 3], wing: "#3a2416", mark: "#1f130b", look: "jaw" },
  { name: { ko: "비단벌레", ja: "タマムシ" }, kind: "beetle", home: "forest", rarity: 3, min: 3, max: 4, when: [1], wing: "#2fae7a", mark: "#c83a8a", look: "shine" },
  { name: { ko: "달빛사슴벌레", ja: "月光クワガタ" }, kind: "beetle", home: "forest", rarity: 4, min: 8, max: 10, when: [3], wing: "#587bb0", mark: "#f3cf79", look: "moonStag" },
];

/** 곤충 값은 같은 등급 물고기보다 싸다 (등급마다: 귀함·아주 귀함은 많이 잡혀서 더 싸게) */
const BUG_PRICE = [0.8, 0.8, 0.56, 0.56, 0.8];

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

/** 등급마다 나오는 확률 배율 (등급 무게에 곱한다): 곤충은 많이 잡혀서 귀함부터 덜 나오게 */
const BUG_ODDS = [1, 1, 0.9, 0.9, 0.9];

/** 이 곳·시간에 나오는 곤충 하나 (없으면 -1) */
export function rollBug(home: Habitat, part: DayPart, rnd: () => number): number {
  const pool = BUGS.map((b, i) => ({ b, i })).filter(({ b }) => b.home === home && b.when.includes(part));
  if (!pool.length) return -1;
  const weight = (b: BugSpecies) => RARITY[b.rarity].weight * BUG_ODDS[b.rarity];
  const total = pool.reduce((a, { b }) => a + weight(b), 0);
  let r = rnd() * total;
  for (const { b, i } of pool) {
    r -= weight(b);
    if (r <= 0) return i;
  }
  return pool[0].i;
}

export const bugPrice = (sp: number, size: number) =>
  Math.round(RARITY[BUGS[sp].rarity].price * BUG_PRICE[BUGS[sp].rarity] * (0.8 + 0.5 * bugRatio(sp, size)));
