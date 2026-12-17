import type { Lang } from "@party/ui/lang";
import { WORDS } from "./saywords";

/**
 * 단어 찾기: 한국어는 자모로 풀어서 본다 (입력 중인 "머"도 "먹어"를 찾는다), 자음만 치면 초성으로 (ㅂㄱ → 배고파).
 * 일본어는 가타카나를 히라가나로 맞춰 본다 (ねこ → ネコ), 한자 단어는 읽기(kana)로.
 */

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const JUNG = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅛ", "ㅜ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅠ", "ㅡ", "ㅡㅣ", "ㅣ"];
const JONG = ["", "ㄱ", "ㄲ", "ㄱㅅ", "ㄴ", "ㄴㅈ", "ㄴㅎ", "ㄷ", "ㄹ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅍ", "ㄹㅎ", "ㅁ", "ㅂ", "ㅂㅅ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
/** 겹자모 한 글자 (입력 중에 따로 나올 때) */
const SPLIT: Record<string, string> = {
  ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ",
  ㅘ: "ㅗㅏ", ㅙ: "ㅗㅐ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅔ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ",
};
const HANGUL = 0xac00;

/** 소문자 · 가타카나 → 히라가나 · 빈칸 없이 (한글 자모가 바뀌지 않게 NFKC 는 안 쓴다) */
const norm = (s: string) => s.toLowerCase().replace(/\s/gu, "").replace(/[ァ-ヶ]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 한글 음절 → 자모 (밥 → ㅂㅏㅂ) */
function jamo(s: string): string {
  let out = "";
  for (const c of s) {
    const i = c.charCodeAt(0) - HANGUL;
    if (i >= 0 && i < 11172) out += CHO[Math.floor(i / 588)] + JUNG[Math.floor((i % 588) / 28)] + JONG[i % 28];
    else out += SPLIT[c] ?? c;
  }
  return out;
}

/** 한글 음절 → 첫 자음 (배고파 → ㅂㄱㅍ) */
function initials(s: string): string {
  let out = "";
  for (const c of s) {
    const i = c.charCodeAt(0) - HANGUL;
    out += i >= 0 && i < 11172 ? CHO[Math.floor(i / 588)] : c;
  }
  return out;
}

/** 찾는 말에 맞는 단어 번호들 (똑같은 것 → 앞이 맞는 것 → 안에 있는 것, 같으면 단어가 비슷한 말보다 먼저, 그다음 표 순서) */
export function findWords(query: string, lang: Lang): number[] {
  const q = norm(query);
  if (!q) return [];
  const choOnly = lang === "ko" && [...q].every((c) => CHO.includes(c));
  const want = choOnly ? q : jamo(q);
  const shape = (s: string) => (choOnly ? initials(norm(s)) : jamo(norm(s)));
  const ranked: { id: number; rank: number }[] = [];
  WORDS.forEach((w, id) => {
    const main = [w[lang], w.kana ?? ""].filter(Boolean);
    let rank = Infinity;
    for (const [keys, extra] of [[main, 0], [w.also ?? [], 1]] as const) {
      for (const k of keys) {
        const s = shape(k);
        if (s === want) rank = Math.min(rank, extra);
        else if (s.startsWith(want)) rank = Math.min(rank, 2 + extra);
        else if (s.includes(want)) rank = Math.min(rank, 4 + extra);
      }
    }
    if (rank < Infinity) ranked.push({ id, rank });
  });
  return ranked.sort((a, b) => a.rank - b.rank || a.id - b.id).map((r) => r.id);
}
