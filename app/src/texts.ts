import { makeTexts } from "@party/ui";

const ko = {
  title: "아워타운",
  create: "방 만들기",
  or: "또는",
  join: "입장",
  room: "방 번호",
  copy: "번호 복사",
  leave: "나가기",
  back: "마을로",
  help: "가이드",
  close: "닫기",
  hall: "게임장",
  leaderPicks: "파티장이 골라요",
  partyAsk: "파티 할래요?",
  yes: "좋아",
  no: "싫어",
  partySent: "요청했어요",
  partyOn: "파티!",
  partyNo: "거절했어요",
  partyOut: "파티 끝",
  partyLeave: "파티 나가기",
  err_noRoom: "없는 방이에요",
  err_full: "꽉 찬 방이에요",
  err_connect: "연결 실패",
  disconnected: "연결이 끊겼어요",
  elsewhere: "다른 곳에서 들어왔어요",
};

export type TextKey = keyof typeof ko;
type Texts = Record<TextKey, string>;

const ja: Texts = {
  title: "アワータウン",
  create: "ルームを作る",
  or: "または",
  join: "入る",
  room: "ルーム番号",
  copy: "番号をコピー",
  leave: "退出",
  back: "村へ",
  help: "ガイド",
  close: "閉じる",
  hall: "ゲームホール",
  leaderPicks: "リーダーがえらびます",
  partyAsk: "パーティーくむ?",
  yes: "いいよ",
  no: "やめる",
  partySent: "さそいました",
  partyOn: "パーティー!",
  partyNo: "ことわられました",
  partyOut: "パーティー終わり",
  partyLeave: "パーティーをぬける",
  err_noRoom: "ルームがありません",
  err_full: "満員です",
  err_connect: "接続できません",
  disconnected: "接続が切れました",
  elsewhere: "ほかの場所で入りました",
};

export const t = makeTexts<Texts>({ ko, ja });
