import { MARKS } from "./crayon";
import { ROOM_IDS } from "./school-map";

/** 무전 낱말: 이름으로 보내 받는 사람 언어로 보인다. 앞말(선생님·표시)을 고른 뒤 뒷말을 누르면 붙어서 간다 */
export const CALLS = ["here", "come", "watch", "mine", "run", "help", "yes", "no"] as const;
export const HEADS = ["teacher", ...MARKS] as const;
export const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
export type Word = (typeof CALLS)[number] | (typeof HEADS)[number] | (typeof ROOM_IDS)[number] | (typeof DIGITS)[number];

const KO: Record<Word, string> = {
  here: "여기야", come: "이리 와", watch: "비춰 줘", mine: "내가 볼게", run: "뛰어", help: "도와줘", yes: "응", no: "아니",
  teacher: "선생님", flower: "꽃", star: "별", fish: "물고기", apple: "사과",
  class: "교실", infirm: "보건실", music: "음악실", office: "교무실", entry: "현관", corr: "복도", toilet: "화장실", science: "과학실", art: "미술실", library: "도서실", cast: "방송실",
  0: "0", 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9",
};
const JA: Record<Word, string> = {
  ...KO,
  here: "ここだよ", come: "来て", watch: "照らして", mine: "私が見る", run: "走って", help: "助けて", yes: "うん", no: "ううん",
  teacher: "先生", flower: "花", star: "星", fish: "魚", apple: "りんご",
  class: "教室", infirm: "保健室", music: "音楽室", office: "職員室", entry: "玄関", corr: "廊下", toilet: "トイレ", science: "理科室", art: "美術室", library: "図書室", cast: "放送室",
};
export const wordText = (w: Word, ja: boolean): string => (ja ? JA : KO)[w];

/** 받은 말 확인 (모르는 낱말은 버린다, 두 낱말까지) */
export function cleanWords(raw: unknown): Word[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 2) return null;
  return raw.every((w) => typeof w === "string" && Object.hasOwn(KO, w)) ? (raw as Word[]) : null;
}
