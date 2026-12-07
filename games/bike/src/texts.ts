import { makeTexts } from "@party/ui";

const ko = {
  steer: "핸들!",
  pedal: "페달!",
  over: "끝!",
  best: "최고",
  newBest: "새 기록",
  again: "다시",
  controls: "조작",
  key_steer: "핸들: ← → · A D (폰: 화면 끌기)",
  key_pedal: "페달: ← → 번갈아 · Space 점프 (폰: 아래 버튼)",
  rules: "규칙",
  rule1: "한 명은 핸들, 한 명은 페달. 판마다 바꿔요",
  rule2: "왼발·오른발을 번갈아 밟아야 빨라져요",
  rule3: "하트 3개, 멀리 갈수록 길이 험해져요",
  rule4: "점수 = 달린 미터 + 사과",
  road: "길 위",
  o_rock: "바위: 핸들로 피하기 (점프로 못 넘어요)",
  o_log: "통나무: 점프로 넘기",
  o_puddle: "웅덩이: 빠지면 느려져요",
  o_boost: "바람 발판: 밟으면 빨라져요",
  o_apple: "사과: +5점",
};

type Texts = typeof ko;

const ja: Texts = {
  steer: "ハンドル!",
  pedal: "ペダル!",
  over: "おわり!",
  best: "さいこう",
  newBest: "新記録",
  again: "もう一回",
  controls: "操作",
  key_steer: "ハンドル: ← → · A D (スマホ: 画面をひく)",
  key_pedal: "ペダル: ← → こうごに · Space ジャンプ (スマホ: 下のボタン)",
  rules: "ルール",
  rule1: "ひとりはハンドル、ひとりはペダル。毎回交代",
  rule2: "左足・右足をこうごにふむと速くなる",
  rule3: "ハート3つ、遠くへ行くほど道がけわしくなる",
  rule4: "点数 = 走ったメートル + りんご",
  road: "道の上",
  o_rock: "岩: ハンドルでよける (ジャンプでこえられない)",
  o_log: "丸太: ジャンプでこえる",
  o_puddle: "水たまり: 入るとおそくなる",
  o_boost: "風の板: ふむと速くなる",
  o_apple: "りんご: +5点",
};

export const t = makeTexts<Texts>({ ko, ja });
