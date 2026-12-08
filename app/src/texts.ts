import { makeTexts } from "@party/ui";

const ko = {
  title: "둘이서",
  create: "방 만들기",
  or: "또는",
  join: "입장",
  waiting: "친구 기다리는 중",
  copy: "번호 복사",
  pickGame: "게임 고르기",
  hostPicks: "방장이 골라요",
  leave: "나가기",
  back: "목록",
  help: "도움말",
  close: "닫기",
  err_noRoom: "없는 방이에요",
  err_full: "꽉 찬 방이에요",
  err_connect: "연결 실패",
  disconnected: "연결이 끊겼어요",
  elsewhere: "다른 곳에서 들어왔어요",
};

export type TextKey = keyof typeof ko;
type Texts = Record<TextKey, string>;

const ja: Texts = {
  title: "ふたりで",
  create: "ルームを作る",
  or: "または",
  join: "入る",
  waiting: "友だちを待っています",
  copy: "番号をコピー",
  pickGame: "ゲームをえらぶ",
  hostPicks: "ホストがえらびます",
  leave: "退出",
  back: "もどる",
  help: "ヘルプ",
  close: "閉じる",
  err_noRoom: "ルームがありません",
  err_full: "満員です",
  err_connect: "接続できません",
  disconnected: "接続が切れました",
  elsewhere: "ほかの場所で入りました",
};

export const t = makeTexts<Texts>({ ko, ja });
