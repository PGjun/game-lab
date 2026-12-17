/**
 * 계정 코드 (다른 기기로 옮길 때 넣는 비밀 글자, 기기·서버 공용). 12자를 XXXX-XXXX-XXXX 로 보여 준다.
 * 헷갈리는 글자는 안 쓴다 (I·L·O·U 없음): 사람이 잘못 친 O 는 0, I·L 은 1, U 는 V 로 고쳐 읽는다.
 */
export const CODE_CHARS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LEN = 12;
export const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{12}$/;

/** 친 글자를 코드 글자만 남게 (대문자, 헷갈리는 글자 고침, 최대 12자) */
export function tidyCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/U/g, "V")
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, CODE_LEN);
}

/** 보여 줄 모양: 4자마다 - */
export const showCode = (code: string) => code.match(/.{1,4}/g)?.join("-") ?? "";

/** 새 코드 (32 글자라 바이트 & 31 이 고르게 나온다) */
export function newCode(): string {
  return [...crypto.getRandomValues(new Uint8Array(CODE_LEN))].map((b) => CODE_CHARS[b & 31]).join("");
}
