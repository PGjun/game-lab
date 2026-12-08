/**
 * 내 id 와 비밀 열쇠 (이 기기에 남는다). 서버가 내 저장(돈·가방)을 찾고, 남이 못 열게 지킨다.
 * 기기를 바꾸면 새 사람이 된다 (나중에 로그인으로 옮길 수 있게 따로 둔다).
 */
const KEY = "party.id";

export type Identity = { pid: string; key: string };

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/** uuid 모양 (http 로 폰에서 열어도 되게 randomUUID 대신 직접) */
function uuid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function identity(): Identity {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Identity | null;
    if (v && /^[0-9a-f-]{36}$/.test(v.pid) && /^[0-9a-f]{32,64}$/.test(v.key)) return v;
  } catch {
    // 깨졌으면 새로
  }
  const v = { pid: uuid(), key: hex(crypto.getRandomValues(new Uint8Array(24))) };
  localStorage.setItem(KEY, JSON.stringify(v));
  return v;
}

/** 접속 주소에 붙일 것 */
export const identityQuery = () => {
  const { pid, key } = identity();
  return `pid=${pid}&key=${key}`;
};
