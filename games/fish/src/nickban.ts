/**
 * 닉네임 금칙어 (기본만). 서버와 기기가 같이 쓴다: 기기는 미리 알려 주고, 서버가 다시 본다.
 * 늘릴 때는 여기 목록에만 한 줄. 적을 때는 소문자·빈칸 없이, 가타카나는 히라가나로 (flat 이 그렇게 바꿔서 비교한다).
 */

/** 이름 안 어디에 있어도 막는다 */
const PART = [
  // 운영자 사칭
  "운영자", "운영진", "운영팀", "관리자", "admin", "うんえい", "運営", "管理者",
  // 욕·성적인 말
  "씨발", "시발", "ㅅㅂ", "ㅆㅂ", "병신", "ㅂㅅ", "개새", "좆", "존나", "지랄", "엠창", "느금", "니애미", "섹스", "보지", "자지",
  "fuck", "shit", "bitch", "nigg", "porn",
  "死ね", "殺す", "ころす", "ちんこ", "まんこ", "きちがい", "がいじ",
];
/** 이름 전체가 이것일 때만 (짧아서 다른 이름 속에 흔히 들어가는 것) */
const WHOLE = ["gm", "しね", "sex"];

/** 비교용: 호환 글자 맞추기 · 소문자 · 빈칸과 숫자 빼기 (씨1발 → 씨발) · 가타카나 → 히라가나 */
const flat = (v: string) =>
  v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{N}]/gu, "")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

export function isBanned(name: string): boolean {
  const s = flat(name);
  return WHOLE.includes(s) || PART.some((w) => s.includes(w));
}
