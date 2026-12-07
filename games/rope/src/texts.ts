import { makeTexts } from "@party/ui";

const ko = {
  controls: "조작",
  keys: "방향키 / WASD",
  touch: "폰: 누른 곳에 조이스틱",
  rules: "규칙",
  rule1: "줄로 적을 잘라요",
  rule2: "적에 닿으면 ♥ -1",
  rule3: "♥ 0개면 끝",
  rule4: "30점마다 보스! 잡으면 +10",
  items: "아이템",
  item_heart: "♥ +1",
  item_rope: "줄 길게",
  item_slow: "적 느리게",
  item_shield: "무적",
  help_heart: "♥ +1 (최대 5)",
  help_rope: "줄이 길어져요 (10초)",
  help_slow: "적이 느려져요 (6초)",
  help_shield: "적에 닿아도 괜찮아요 (5초)",
  gameOver: "게임 끝",
  best: "최고",
  newBest: "NEW",
  again: "다시",
};

export type TextKey = keyof typeof ko;
type Texts = Record<TextKey, string>;

const ja: Texts = {
  controls: "操作",
  keys: "矢印キー / WASD",
  touch: "スマホ: 押した所にスティック",
  rules: "ルール",
  rule1: "ひもで敵を切ろう",
  rule2: "敵に当たると ♥ -1",
  rule3: "♥ が 0 でおしまい",
  rule4: "30点ごとにボス！倒すと +10",
  items: "アイテム",
  item_heart: "♥ +1",
  item_rope: "ひも長く",
  item_slow: "敵ゆっくり",
  item_shield: "無敵",
  help_heart: "♥ +1 (最大5)",
  help_rope: "ひもが長くなる (10秒)",
  help_slow: "敵がゆっくりになる (6秒)",
  help_shield: "敵に当たっても大丈夫 (5秒)",
  gameOver: "おしまい",
  best: "ベスト",
  newBest: "NEW",
  again: "もう一回",
};

export const t = makeTexts<Texts>({ ko, ja });
