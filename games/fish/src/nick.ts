import { isBanned } from "./nickban";

/**
 * 닉네임 규칙 (서버와 기기가 같이 쓴다, DOM 없음). 처음 들어오면 자동 이름(randomNick, 꾸밈말+동물+숫자 4자리)으로 들어가고,
 * 설정 창에서 바꾼다. 남과 겹치면 안 된다 (겹침은 방 서버가 이름 목록 shared/server/src/nick.ts 에 묻는다). 금칙어는 nickban.ts.
 */

/** 글자 수 (글자 하나 = 한글 한 자·가나 한 자·영문 한 자). 가장 긴 자동 이름(げんきなペンギン1234)이 들어가게 */
export const NICK_MIN = 2;
export const NICK_MAX = 12;

/** 입력 중 다듬기: 제어 글자 빼고, 빈칸은 하나로, 앞 빈칸 없이, NICK_MAX 글자까지 */
export function tidyNick(v: string): string {
  const s = v.replace(/\p{C}/gu, "").replace(/\s+/gu, " ").replace(/^ /u, "");
  return [...s].slice(0, NICK_MAX).join("");
}

export const nickLen = (v: string) => [...v.trim()].length;

/** 정할 수 없는 까닭 (되면 null): 짧음 · 글자(글자·숫자·가운데 빈칸만) · 금칙어 */
export type NickProblem = "short" | "char" | "banned";
export function nickProblem(v: string): NickProblem | null {
  const s = v.trim();
  if (!/^[\p{L}\p{N} ]*$/u.test(s)) return "char";
  if (isBanned(s)) return "banned";
  if (nickLen(s) < NICK_MIN) return "short";
  return null;
}

/** 받은 값 → 쓸 수 있는 이름 (안 되면 null). 서버가 정할 때와 저장을 읽을 때 */
export function cleanNick(v: unknown): string | null {
  if (typeof v !== "string" || v.length > NICK_MAX * 8) return null;
  const s = tidyNick(v).trim();
  return s && !nickProblem(s) ? s : null;
}

/** 자동 이름·주사위 낱말: 꾸밈말 + 동물 (금칙어에 안 걸리는지 check-map 이 모두 본다) */
export const NICK_WORDS = {
  ko: {
    a: ["졸린", "신난", "배고픈", "용감한", "느긋한", "반짝", "몽글", "새침한"],
    b: ["수달", "펭귄", "고래", "다람쥐", "너구리", "해달", "병아리", "고슴도치"],
  },
  ja: {
    a: ["ねむい", "げんきな", "はらぺこ", "のんびり", "きらきら", "ふわふわ"],
    b: ["ラッコ", "ペンギン", "クジラ", "リス", "タヌキ", "ヒヨコ"],
  },
};
const any = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** 아무 이름: tag 면 붙여서 숫자 4자리까지 (처음 들어올 때 자동 이름, 용감한수달4551), 아니면 꾸밈말 동물 (주사위) */
export function randomNick(lang: keyof typeof NICK_WORDS, tag: boolean): string {
  const w = NICK_WORDS[lang];
  if (tag) return any(w.a) + any(w.b) + String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return any(w.a) + (lang === "ko" ? " " : "") + any(w.b);
}

/** 겹침을 볼 때 같은 이름으로 치는 열쇠: 호환 글자 맞추기 · 소문자 · 빈칸 없이 (모모 = 모 모, Momo = momo) */
export const nickKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/\s/gu, "");
