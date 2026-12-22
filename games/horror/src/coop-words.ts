import { MARKS } from "./crayon";
import { ROOM_IDS } from "./house";

/** 무전으로 하는 말: 번호 없이 낱말 이름으로 보내 받는 사람 언어로 보인다. 앞말(귀신·표시)을 고른 뒤 뒷말을 누르면 붙어서 간다 */
export const CALLS = ["here", "come", "hide", "hush", "help", "ready", "yes", "no"] as const;
export const HEADS = ["ghost", ...MARKS] as const;
export const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
export type Word = (typeof CALLS)[number] | (typeof HEADS)[number] | (typeof ROOM_IDS)[number] | (typeof DIGITS)[number];

const KO: Record<Word, string> = {
  here: "여기야", come: "이리 와", hide: "숨어", hush: "조용히", help: "도와줘", ready: "준비됐어", yes: "응", no: "아니",
  ghost: "귀신", flower: "꽃", star: "별", fish: "물고기", apple: "사과",
  child: "아이 방", hall: "현관", bed: "안방", corr: "복도", living: "거실", bath: "욕실", kitchen: "부엌", store: "창고",
  0: "0", 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9",
};
const JA: Record<Word, string> = {
  ...KO,
  here: "ここだよ", come: "来て", hide: "隠れて", hush: "静かに", help: "助けて", ready: "準備できた", yes: "うん", no: "ううん",
  ghost: "幽霊", flower: "花", star: "星", fish: "魚", apple: "りんご",
  child: "子供部屋", hall: "玄関", bed: "寝室", corr: "廊下", living: "居間", bath: "浴室", kitchen: "台所", store: "物置",
};
export const wordText = (w: Word, ja: boolean): string => (ja ? JA : KO)[w];

/** 받은 말 확인 (모르는 낱말은 버린다, 두 낱말까지) */
export function cleanWords(raw: unknown): Word[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 2) return null;
  return raw.every((w) => typeof w === "string" && Object.hasOwn(KO, w)) ? (raw as Word[]) : null;
}
