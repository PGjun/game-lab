import { makeTexts } from "@party/ui";

const ko = {
  title: "둘이서",
  create: "방 만들기",
  or: "또는",
  join: "입장",
  roomCode: "방 번호",
  waiting: "기다리는 중",
  cancel: "취소",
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
  peerLeft: "상대가 나갔어요",
  disconnected: "연결이 끊겼어요",
};

export type TextKey = keyof typeof ko;
type Texts = Record<TextKey, string>;

const ja: Texts = {
  title: "ふたりで",
  create: "ルームを作る",
  or: "または",
  join: "入る",
  roomCode: "ルーム番号",
  waiting: "待っています",
  cancel: "キャンセル",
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
  peerLeft: "相手が退出しました",
  disconnected: "接続が切れました",
};

export const t = makeTexts<Texts>({ ko, ja });
