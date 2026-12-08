/** 상점 물건 이름 (값·사기 셈은 economy.ts, 서버가 한다) */
type Name = { ko: string; ja: string };

/** 낚싯대 단계 이름 (0 = 처음 것) */
export const RODS: Name[] = [
  { ko: "대나무 낚싯대", ja: "竹のつりざお" },
  { ko: "튼튼한 낚싯대", ja: "じょうぶなつりざお" },
  { ko: "은빛 낚싯대", ja: "銀のつりざお" },
  { ko: "금빛 낚싯대", ja: "金のつりざお" },
];

/** 모자 이름 (상대 화면에도 보인다). 값은 economy.ts 의 HAT_PRICE */
export const HATS: Name[] = [
  { ko: "밀짚모자", ja: "むぎわらぼうし" },
  { ko: "리본", ja: "リボン" },
  { ko: "꽃관", ja: "花かんむり" },
  { ko: "어부 모자", ja: "りょうしのぼうし" },
  { ko: "왕관", ja: "おうかん" },
];
