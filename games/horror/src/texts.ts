import { getLang } from "@party/ui/lang";
import type { SayKey as CoopSay } from "./coop-game";
import type { SpotKind as HouseSpot } from "./house";
import type { SpotKind as SchoolSpot } from "./school-map";
import type { SayKey as SchoolSay } from "./school-game";
import type { ShellText } from "./shell";
import type { SayKey as SoloSay } from "./solo-game";

/** 게임을 켤 때의 언어로 한 번 고른다 */
const pick = <T>(ko: T, ja: T): T => (getLang() === "ja" ? ja : ko);

const both = () => pick(
  { run: "달리기", radio: "무전", start: "시작", again: "다시", wait: "친구 기다리는 중", close: "닫기", erase: "지우기", knock: "두드리기", go: "나가기", allOut: "모두 나왔다", out: "나왔다", stay: "남겨졌다", wentOut: "나감", quit: "끊김" },
  { run: "走る", radio: "無線", start: "始める", again: "もう一度", wait: "友だちを待つ", close: "閉じる", erase: "消す", knock: "叩く", go: "逃げる", allOut: "みんな出られた", out: "出られた", stay: "残された", wentOut: "脱出", quit: "退室" },
);

/** 제목과 규칙 (제목 화면 · 도움말) */
export const schoolIntro = () => pick(
  { title: "출석", rules: "이름표를 찾아 책상에 놓아라\n비추면 멈추고, 눈을 떼면 온다\n다 놓으면 현관이 열린다" },
  { title: "出席", rules: "名札を見つけて机に置け\n照らせば止まり、目を離せば来る\nすべて置けば玄関が開く" },
);
export const houseIntro = () => pick(
  { title: "술래", rules: "현관문으로 나가라\n뛰는 소리와 불빛은 들킨다\n이어폰 추천" },
  { title: "鬼", rules: "玄関から逃げろ\n走る音と灯りは気づかれる\nイヤホン推奨" },
);
export const coopIntro = () => pick(
  { title: "술래", rules: "흩어진 채 깨어난다\n무전으로 알리고 같이 나가라\n발소리·불빛·무전은 들킨다" },
  { title: "鬼", rules: "離ればなれで目が覚める\n無線で伝え、一緒に逃げろ\n足音・灯り・無線は気づかれる" },
);

export function schoolText(): { shell: ShellText; say: Record<SchoolSay, string>; act: Record<SchoolSpot, string>; t: ReturnType<typeof both> & Record<"wake" | "put" | "none" | "stayed" | "set" | "hour" | "minute", string> } {
  const b = both();
  return {
    shell: { ...b, ...schoolIntro(), look: pick("보기", "見る") },
    say: pick(
      { goal: "교실이다. 책상이 비어 있다", nothing: "아무것도 없다", head: "모형의 머리", headless: "머리가 없다", tag: "이름표", locked: "쇠사슬이 감겨 있다", seated: "자리에 앉으세요", freed: "깨어났다", bell: "출석을 부르겠습니다", open: "현관이 열렸다", one: "한 명 남았구나", gone: "어디 갔지" },
      { goal: "教室だ。机が空いている", nothing: "何もない", head: "模型の頭", headless: "頭がない", tag: "名札", locked: "鎖が巻かれている", seated: "席に着きなさい", freed: "目が覚めた", bell: "出席を取ります", open: "玄関が開いた", one: "あと一人", gone: "どこへ" },
    ),
    act: pick(
      { search: "뒤지기", score: "보기", stopped: "보기", piano: "치기", clock: "맞추기", model: "보기", exit: "열기", desk: "놓기", drop: "줍기", seat: "깨우기" },
      { search: "探す", score: "見る", stopped: "見る", piano: "弾く", clock: "合わせる", model: "見る", exit: "開ける", desk: "置く", drop: "拾う", seat: "起こす" },
    ),
    t: { ...b, ...pick(
      { wake: "깨기", put: "끼우기", none: "전원 출석", stayed: "앉음", set: "맞추기", hour: "시", minute: "분" },
      { wake: "目覚める", put: "はめる", none: "全員出席", stayed: "着席", set: "合わせる", hour: "時", minute: "分" },
    ) },
  };
}

export function houseText(): { shell: ShellText; say: Record<SoloSay, string>; act: Record<HouseSpot, string>; t: ReturnType<typeof both> & Record<"leave" | "more", string> } {
  const b = both();
  return {
    shell: { ...b, ...houseIntro(), look: pick("손전등", "懐中電灯") },
    say: pick(
      { goal: "여기서 나가야 해", locked: "잠겼다", nothing: "아무것도 없다", rusty: "녹슨 열쇠", nopower: "전기가 안 들어온다", front: "현관 열쇠", hidden: "다 숨었니", found: "찾았다" },
      { goal: "ここから出なきゃ", locked: "鍵がかかっている", nothing: "何もない", rusty: "錆びた鍵", nopower: "電気が来ていない", front: "玄関の鍵", hidden: "もういいかい", found: "みいつけた" },
    ),
    act: pick(
      { torch: "줍기", draw: "보기", search: "뒤지기", hide: "숨기", fuse: "보기", safe: "보기", exit: "열기", lock: "열기" },
      { torch: "拾う", draw: "見る", search: "探す", hide: "隠れる", fuse: "見る", safe: "見る", exit: "開ける", lock: "開ける" },
    ),
    t: { ...b, ...pick({ leave: "나오기", more: "또 놀자" }, { leave: "出る", more: "またあそぼ" }) },
  };
}

export function coopText(): { shell: ShellText; say: Record<CoopSay, string>; act: Record<HouseSpot, string>; t: ReturnType<typeof both> & Record<"leave" | "hold" | "release" | "save" | "none" | "stayed" | "pull" | "switches" | "wrong", string> & { candles: string[] } } {
  const b = both();
  return {
    shell: { ...b, ...coopIntro(), look: pick("손전등", "懐中電灯") },
    say: pick(
      { goal: "거기 누구 있어?", locked: "잠겼다", nothing: "아무것도 없다", handle: "두꺼비집 손잡이", nohandle: "손잡이가 없다", nopower: "전기가 안 들어온다", front: "현관 열쇠", caged: "갇혔다", freed: "풀려났다", opened: "문이 열렸다", hidden: "다 숨었니", found: "찾았다" },
      { goal: "誰かいる？", locked: "鍵がかかっている", nothing: "何もない", handle: "ブレーカーの取っ手", nohandle: "取っ手がない", nopower: "電気が来ていない", front: "玄関の鍵", caged: "閉じ込められた", freed: "出られた", opened: "扉が開いた", hidden: "もういいかい", found: "みいつけた" },
    ),
    act: pick(
      { torch: "보기", draw: "보기", search: "뒤지기", hide: "숨기", fuse: "보기", safe: "보기", exit: "열기", lock: "열기" },
      { torch: "見る", draw: "見る", search: "探す", hide: "隠れる", fuse: "見る", safe: "見る", exit: "開ける", lock: "開ける" },
    ),
    t: { ...b, ...pick(
      { leave: "나오기", hold: "당기기", release: "놓기", save: "구하기", none: "다 찾았다", stayed: "남음", pull: "올리기",
        // 꺼진 촛불이 하나 · 둘 · 셋
        candles: ["촛불이 하나만 꺼져 있다…\n무슨 의미일까?", "촛불이 두 개만 꺼져 있다…\n무슨 의미일까?", "촛불이 세 개나 꺼져 있다…\n무슨 의미일까?"],
        switches: "스위치가 다섯 개…\n뭘 보고 맞추지?", wrong: "이게 아니다…\n친구는 뭔가 봤을까?" },
      { leave: "出る", hold: "引く", release: "放す", save: "助ける", none: "みんなみつけた", stayed: "残った", pull: "上げる",
        candles: ["ろうそくが一本だけ消えている…\nどういう意味だろう？", "ろうそくが二本だけ消えている…\nどういう意味だろう？", "ろうそくが三本も消えている…\nどういう意味だろう？"],
        switches: "スイッチが五つ…\n何を見て合わせるんだろう？", wrong: "違う…\n友だちは何か見たかな？" },
    ) },
  };
}

/** 침몰: 규칙은 한 줄만 (적을수록 재밌다) */
export const wreckIntro = () => pick(
  { title: "침몰", rules: "물건을 배로 나르고 탈출하자" },
  { title: "沈没", rules: "荷物をボートに運んで脱出しよう" },
);
export const wreckHelp = () => pick(
  ["끌기 · WASD: 걷기, 계단 오르내리기", "Shift · 살짝 끌기: 살금살금", "Space: 뛰기", "E: 들기·놓기 (꾹 눌렀다 떼면 던지기)", "R · F: 승강기 위 · 아래"],
  ["ドラッグ · WASD: 歩く、階段の上り下り", "Shift · 少しだけドラッグ: 忍び足", "Space: ジャンプ", "E: 持つ・置く (長押しして離すと投げる)", "R · F: エレベーター 上 · 下"],
);
export type WreckText = ReturnType<typeof wreckText>;
export function wreckText() {
  const { start, again, wait } = both();
  return {
    ...wreckIntro(), start, again, wait,
    /** 손 버튼 (낱말 이름은 deeds.ts 의 할 일) */
    hand: pick(
      { drop: "놓기", grab: "들기", bell: "탈출", short: "탈출", call: "부르기", send: "올리기", hide: "숨기", out: "나가기", squeak: "삑", wiggle: "버둥", plank: "걸치기", clear: "치우기", toss: "던지기", pull: "잡기" },
      { drop: "置く", grab: "持つ", bell: "脱出", short: "脱出", call: "呼ぶ", send: "上げる", hide: "隠れる", out: "出る", squeak: "ピッ", wiggle: "もがく", plank: "渡す", clear: "戻す", toss: "投げる", pull: "つかむ" },
    ),
    leap: pick("뛰기", "跳ぶ"), up: pick("위로", "上へ"), down: pick("아래로", "下へ"),
    /** 앵무새 (rascals.ts 의 SAYS 만큼) */
    parrot: pick(["여기야!", "돈이다!", "쉿!", "살려줘!", "누구야!"], ["ここだよ！", "お金だ！", "シーッ！", "助けて！", "だれだ！"]),
    end: pick(
      { safe: "살아서 떠났다", short: "목표를 못 채웠다", lost: "돌아오지 못했다", cargo: "실은 값", missing: (n: number) => `못 돌아온 친구 ${n}명`, best: "최고", record: "최고 기록" },
      { safe: "生きて脱出した", short: "目標に届かなかった", lost: "帰れなかった", cargo: "積んだ額", missing: (n: number) => `帰れなかった友だち ${n}人`, best: "最高", record: "最高記録" },
    ),
  };
}

/** 도움말 */
export const helpText = () => pick(
  { controls: "조작", rules: "규칙", move: "끌기 · WASD: 걷기 (살짝 밀면 돌아보기)", run: "Shift: 달리기", light: "F: 손전등", look: "F: 누르는 동안 비추기", act: "Space: 행동", radio: "R: 무전 (친구가 있을 때)", fail: "불러오지 못했다" },
  { controls: "操作", rules: "ルール", move: "ドラッグ · WASD: 歩く (少しだけで向きを変える)", run: "Shift: 走る", light: "F: 懐中電灯", look: "F: 押している間照らす", act: "Space: 行動", radio: "R: 無線 (友だちがいるとき)", fail: "読み込めなかった" },
);
