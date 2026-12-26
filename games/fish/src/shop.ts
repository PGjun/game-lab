/** 상점 물건 이름 (값·사기 셈은 economy.ts, 서버가 한다) */
type Name = { ko: string; ja: string };

/** 낚싯대 단계 이름 (0 = 처음 것) */
export const RODS: Name[] = [
  { ko: "대나무 낚싯대", ja: "竹のつりざお" },
  { ko: "튼튼한 낚싯대", ja: "じょうぶなつりざお" },
  { ko: "은빛 낚싯대", ja: "銀のつりざお" },
  { ko: "금빛 낚싯대", ja: "金のつりざお" },
];

/** 머리 장식 이름 (옷가게, 상대 화면에도 보인다). 값은 economy.ts 의 HAT_PRICE, 그림은 hats.ts */
export const HATS: Name[] = [
  { ko: "밀짚모자", ja: "むぎわらぼうし" },
  { ko: "리본", ja: "リボン" },
  { ko: "꽃관", ja: "花かんむり" },
  { ko: "어부 모자", ja: "りょうしのぼうし" },
  { ko: "왕관", ja: "おうかん" },
  { ko: "토끼 귀", ja: "うさみみ" },
  { ko: "털모자", ja: "ニットぼう" },
  { ko: "별 머리핀", ja: "星のヘアピン" },
  { ko: "마법사 모자", ja: "まほうつかいのぼうし" },
  { ko: "고양이 귀", ja: "ネコみみ" },
  { ko: "루돌프 코와 뿔 머리띠", ja: "トナカイの赤鼻と角" },
  { ko: "눈사람 얼굴", ja: "雪だるまの顔" },
  { ko: "산타모자", ja: "サンタの帽子" },
  { ko: "크리스마스트리 모자", ja: "ツリーの帽子" },
  { ko: "눈꽃 머리핀", ja: "雪の結晶のヘアピン" },
  { ko: "별빛 모자", ja: "星のとんがり帽子" },
  { ko: "딸기 베레모", ja: "いちごベレー" },
  { ko: "비행 고글", ja: "飛行ゴーグル" },
  { ko: "수련 머리핀", ja: "スイレンの髪飾り" },
  { ko: "데님 볼캡", ja: "デニムキャップ" },
  { ko: "민트 헤드폰", ja: "ミントヘッドホン" },
  // 21~24 업적 보상 전용 (feats.ts, 그림 rewardhatart.ts)
  { ko: "스노클 마스크", ja: "シュノーケルマスク" },
  { ko: "선장 모자", ja: "船長帽子" },
  { ko: "고래 모자", ja: "クジラ帽子" },
  { ko: "보석 티아라", ja: "宝石ティアラ" },
  // 25~27 우주 뽑기 전용 (gacha.ts, 그림 spaceart.ts)
  { ko: "문어 모자", ja: "タコぼうし" },
  { ko: "행성 머리핀", ja: "惑星のヘアピン" },
  { ko: "우주복 모자", ja: "宇宙ヘルメット" },
  // 28~30 대마법사 뽑기 전용 (그림 mageart.ts)
  { ko: "부엉이 모자", ja: "フクロウのぼうし" },
  { ko: "물약 머리핀", ja: "くすりびんのヘアピン" },
  { ko: "대마법사 모자", ja: "大魔法使いのぼうし" },
  // 31~32 크리스마스 뽑기 전용 (그림 xmasart.ts)
  { ko: "지팡이 사탕 머리핀", ja: "キャンディケインのヘアピン" },
  { ko: "전구 리스 머리띠", ja: "ライトリースのカチューシャ" },
];

/** 따로 이름이 있는 머리 모양 (뽑기 전용, 나머지는 "머리 1" 처럼 번호) */
export const HAIR_NAMES: Partial<Record<number, Name>> = { 12: { ko: "곱슬머리", ja: "くせっ毛" }, 13: { ko: "땋은 머리", ja: "みつあみ" }, 14: { ko: "방울 양갈래", ja: "ポンポンツイン" } };

/** 낚싯대 모습 이름 (뽑기 전용, 그림 rodart.ts) · 따라다니는 효과 이름 (그림 fxart.ts) */
export const ROD_SKINS: Name[] = [{ ko: "우주 낚싯대", ja: "宇宙のつりざお" }, { ko: "지팡이 낚싯대", ja: "魔法のつえのつりざお" }, { ko: "지팡이 사탕 낚싯대", ja: "キャンディケインのつりざお" }];
export const FX_NAMES: Name[] = [{ ko: "따라다니는 별", ja: "ついてくる星" }, { ko: "따라다니는 책", ja: "ついてくる本" }, { ko: "따라다니는 선물 썰매", ja: "ついてくるプレゼントのそり" }];

/** 눈 이름 (옷가게에서 돈 내고 바꾼다). 순서·그림은 kidface.ts 의 EYES */
export const EYES: Name[] = [
  { ko: "기본 눈", ja: "きほん" },
  { ko: "작은 눈", ja: "小さい目" },
  { ko: "큰 눈", ja: "大きい目" },
  { ko: "반짝 눈", ja: "キラキラ目" },
  { ko: "반짝 속눈썹", ja: "キラキラまつげ" },
  { ko: "동글 눈", ja: "まんまる目" },
  { ko: "나른한 눈", ja: "とろん目" },
  { ko: "네모 눈", ja: "しかく目" },
  { ko: "콩 눈", ja: "まめ目" },
  { ko: "점 눈", ja: "てん目" },
  { ko: "웃는 눈", ja: "にっこり目" },
  { ko: "졸린 눈", ja: "ねむい目" },
  { ko: "하트 눈", ja: "ハート目" },
  { ko: "멍한 눈", ja: "ぽかん目" },
  { ko: "별 눈", ja: "星の目" }, // 대마법사 뽑기 전용
];

/** 볼 이름 (돈 내고 바꾼다). 그림은 kidface.ts */
export const BLUSHES: Name[] = [
  { ko: "기본 볼", ja: "きほん" },
  { ko: "볼 없음", ja: "なし" },
  { ko: "넓은 볼", ja: "ひろいほっぺ" },
  { ko: "빗금 볼", ja: "ななめせん" },
  { ko: "진한 볼", ja: "こいほっぺ" },
  { ko: "주근깨", ja: "そばかす" },
  { ko: "더벅 수염", ja: "もじゃひげ" }, // 우주 뽑기 전용
  { ko: "긴 수염", ja: "ながいひげ" }, // 대마법사 뽑기 전용
  { ko: "산타 수염", ja: "サンタのひげ" }, // 크리스마스 뽑기 전용
];

/** 얼굴형 이름 (돈 내고 바꾼다). 그림은 kidface.ts */
export const SHAPES: Name[] = [
  { ko: "동그란 얼굴", ja: "まるがお" },
  { ko: "넓적한 얼굴", ja: "よこながのかお" },
  { ko: "갸름한 얼굴", ja: "ほそがお" },
  { ko: "찹쌀떡 얼굴", ja: "おもちがお" },
];

/** 배 이름 (boats.ts 의 BOAT_KINDS 순서) */
export const BOATS: Name[] = [
  { ko: "통통배", ja: "ポンポン船" },
  { ko: "쾌속선", ja: "スピードボート" },
  { ko: "고래호", ja: "くじら号" }, // 없앤 배: 번호 자리만 (boats.ts RETIRED_BOATS)
  { ko: "중형 선박", ja: "中型船" },
  { ko: "대형 선박", ja: "大型船" }, // 없앤 배 (boats.ts RETIRED_BOATS)
];

/** 중형·대형 선박 꾸미기 이름 (선체·선실·돛은 번호만): ships.ts 의 번호 순서 */
export const SHIP_DECKS: Name[] = [{ ko: "나무", ja: "木" }, { ko: "짙은 나무", ja: "こい木" }, { ko: "줄무늬", ja: "しま" }];
export const SHIP_COLOR_NAMES: Name[] = [
  { ko: "청록", ja: "ターコイズ" }, { ko: "남색", ja: "ネイビー" }, { ko: "산호", ja: "コーラル" }, { ko: "하늘", ja: "そら" },
  { ko: "민트", ja: "ミント" }, { ko: "올리브", ja: "オリーブ" }, { ko: "겨자", ja: "からし" }, { ko: "벽돌", ja: "レンガ" },
  { ko: "장미", ja: "ばら" }, { ko: "라벤더", ja: "ラベンダー" }, { ko: "모래", ja: "すな" }, { ko: "먹색", ja: "すみ" },
];
/** 선실 벽지 (색 = 바탕, accent = 줄·점·띠, pattern) · 바닥 (바탕, seam = 이음선, tile = 타일 두 번째 색): 시안 그대로 */
export const SHIP_WALLS: { name: Name; color: string; accent: string; pattern?: "stripe" | "dot" }[] = [
  { name: { ko: "크림", ja: "クリーム" }, color: "#fff0d2", accent: "#dcb38a" },
  { name: { ko: "세이지", ja: "セージ" }, color: "#cad6b6", accent: "#97a784" },
  { name: { ko: "하늘 줄무늬", ja: "そらしま" }, color: "#d7e8ea", accent: "#b5d1d8", pattern: "stripe" },
  { name: { ko: "살구 도트", ja: "あんずドット" }, color: "#f0d8c6", accent: "#d4a58c", pattern: "dot" },
  { name: { ko: "연보라 줄무늬", ja: "うすむらさきしま" }, color: "#e5deed", accent: "#cfc2da", pattern: "stripe" },
];
export const SHIP_FLOORS: { name: Name; color: string; seam: string; tile?: string }[] = [
  { name: { ko: "밝은 나무", ja: "あかるい木" }, color: "#efd0a4", seam: "#dab185" },
  { name: { ko: "꿀빛 나무", ja: "はちみつ木" }, color: "#d5a574", seam: "#b4875f" },
  { name: { ko: "회갈색 나무", ja: "グレージュ木" }, color: "#bea795", seam: "#a08b7a" },
  { name: { ko: "청록 타일", ja: "ターコイズタイル" }, color: "#c4d6ce", seam: "#a6beb4", tile: "#abc5bd" },
  { name: { ko: "크림 타일", ja: "クリームタイル" }, color: "#ecdbc0", seam: "#d4bca0", tile: "#e1c7a8" },
];

/** 선실 가구 이름 (ships.ts 의 FURN 순서) */
export const FURN_NAMES: Name[] = [{ ko: "소형 어항", ja: "小型水槽" }, { ko: "가로형 어항", ja: "横長水槽" }, { ko: "전시 어항", ja: "展示水槽" }, { ko: "개인 창고", ja: "こじん倉庫" }];

/** 펫 종류 이름 (pets.ts 의 PET_KINDS 순서) */
export const PETS: Name[] = [
  { ko: "리트리버", ja: "レトリバー" },
  { ko: "치와와", ja: "チワワ" },
  { ko: "닥스훈트", ja: "ダックスフンド" },
  { ko: "랙돌", ja: "ラグドール" },
  { ko: "회색 고양이", ja: "灰色の猫" },
  { ko: "삼색 고양이", ja: "三毛猫" },
  { ko: "푸들", ja: "プードル" },
  { ko: "비숑", ja: "ビション" },
  { ko: "진돗개", ja: "珍島犬" },
];

/** 장식품 이름 (decos.ts 의 DECO_KINDS 순서) */
export const DECOS: Name[] = [
  { ko: "꽃 화분", ja: "花のはち" },
  { ko: "나무 울타리", ja: "木のさく" },
  { ko: "벤치", ja: "ベンチ" },
  { ko: "등불", ja: "ちょうちん" },
  { ko: "텃밭", ja: "菜園" },
  { ko: "텐트", ja: "テント" },
  ...FURN_NAMES,
];

/** 옷 이름 (기본 옷은 따로). 값은 economy.ts 의 OUTFIT_PRICE, 그림은 kid.ts */
export const OUTFITS: Name[] = [
  { ko: "줄무늬 티", ja: "しましまTシャツ" },
  { ko: "멜빵바지", ja: "オーバーオール" },
  { ko: "원피스", ja: "ワンピース" },
  { ko: "낚시 조끼", ja: "つりベスト" },
  { ko: "유카타", ja: "ゆかた" },
  { ko: "고양이 후드", ja: "ネコのフード" },
  { ko: "노란 우비", ja: "きいろいレインコート" },
  { ko: "별 파자마", ja: "星のパジャマ" },
  { ko: "곰돌이 후드", ja: "こぐまのフード" },
  { ko: "마법사 로브", ja: "魔法使いのローブ" },
  { ko: "딸기 드레스", ja: "いちごドレス" },
  { ko: "비행 재킷", ja: "飛行ジャケット" },
  { ko: "꽃잎 드레스", ja: "花びらドレス" },
  { ko: "야구 점퍼", ja: "スタジャン" },
  { ko: "캠핑 셔츠", ja: "キャンプシャツ" },
  { ko: "개구리 우비", ja: "カエルのレインコート" },
  { ko: "체크 셔츠", ja: "チェックシャツ" },
  { ko: "턱시도", ja: "タキシード" },
  { ko: "세일러복", ja: "セーラー服" },
  // 19~21 우주 뽑기 전용 (gacha.ts, 그림 spaceart.ts)
  { ko: "꽈배기 스웨터", ja: "ケーブルセーター" },
  { ko: "문어 옷", ja: "タコのふく" },
  { ko: "우주복", ja: "宇宙服" },
  // 22~23 대마법사 뽑기 전용 (그림 mageart.ts)
  { ko: "부엉이 옷", ja: "フクロウのふく" },
  { ko: "대마법사 로브", ja: "大魔法使いのローブ" },
  // 24~27 크리스마스 뽑기 전용 (그림 xmasart.ts)
  { ko: "눈꽃 스웨터", ja: "雪の結晶セーター" },
  { ko: "루돌프 옷", ja: "トナカイのふく" },
  { ko: "눈사람 옷", ja: "雪だるまのふく" },
  { ko: "산타 코트", ja: "サンタのコート" },
];
