import { isBanned } from "./nickban";

/**
 * 닉네임 규칙 (서버와 기기가 같이 쓴다, DOM 없음). 처음 들어올 때 한 번 정하고, 남과 겹치면 안 된다
 * (겹침은 방 서버가 이름 목록 shared/server/src/nick.ts 에 묻는다). 금칙어는 nickban.ts.
 */

/** 글자 수 (글자 하나 = 한글 한 자·가나 한 자·영문 한 자) */
export const NICK_MIN = 2;
export const NICK_MAX = 8;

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

/** 겹침을 볼 때 같은 이름으로 치는 열쇠: 호환 글자 맞추기 · 소문자 · 빈칸 없이 (모모 = 모 모, Momo = momo) */
export const nickKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/\s/gu, "");
