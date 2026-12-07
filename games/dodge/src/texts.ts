import { makeTexts } from "@party/ui";

const ko = {
  dodge: "피하기!",
  throw: "던지기!",
  win: "이겼다!",
  lose: "졌다…",
  draw: "비김",
  again: "다시",
  controls: "조작",
  key_move: "이동: 방향키 · WASD",
  key_dodge: "피할 때: Space 대시",
  key_throw: "던질 때: 클릭 조준 · Space 자동 · Q · E",
  touch: "폰: 왼쪽 이동 · 오른쪽 끌어서 조준",
  rules: "규칙",
  rule1: "한 판씩 번갈아 피하고 던져요",
  rule2: "피하는 쪽: 30초 버티기 (하트 3개)",
  rule3: "점수 = 버틴 초 + 별",
  rule4: "점수가 높은 쪽이 이겨요",
  moves: "기술",
  m_nut: "도토리: 3개, 금방 다시 차요",
  m_big: "큰 밤송이: 크고 느림 (5초)",
  m_fan: "세 갈래: 3개를 펼쳐 던져요 (7초)",
  m_dash: "대시: 잠깐 무적 (2초)",
  m_star: "별: +5점",
};

type Texts = typeof ko;

const ja: Texts = {
  dodge: "よけて!",
  throw: "なげて!",
  win: "かち!",
  lose: "まけ…",
  draw: "ひきわけ",
  again: "もう一回",
  controls: "操作",
  key_move: "移動: 矢印キー · WASD",
  key_dodge: "よける時: Space ダッシュ",
  key_throw: "なげる時: クリックでねらう · Space 自動 · Q · E",
  touch: "スマホ: 左で移動 · 右をひいてねらう",
  rules: "ルール",
  rule1: "1回ずつ交代でよけて、なげる",
  rule2: "よける人: 30秒たえる (ハート3つ)",
  rule3: "点数 = たえた秒 + 星",
  rule4: "点数が高い方のかち",
  moves: "わざ",
  m_nut: "どんぐり: 3つまで、すぐたまる",
  m_big: "大きいイガ: 大きくておそい (5秒)",
  m_fan: "3方向: 3つ広げてなげる (7秒)",
  m_dash: "ダッシュ: 少しの間むてき (2秒)",
  m_star: "星: +5点",
};

export const t = makeTexts<Texts>({ ko, ja });
