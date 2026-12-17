/**
 * 내 id 와 비밀 열쇠 (이 기기에 남는다). 서버가 내 저장(돈·가방)을 찾고, 남이 못 열게 지킨다.
 * 다른 기기로는 계정 코드로 옮긴다 (account.ts): 새 기기는 제 열쇠를 만들어 그 사람에 더한다.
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

/** 새 비밀 열쇠 */
export const newKey = () => hex(crypto.getRandomValues(new Uint8Array(24)));

/** 이 기기에 남은 것 (없거나 깨졌으면 null) */
function stored(): Identity | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Identity | null;
    if (v && /^[0-9a-f-]{36}$/.test(v.pid) && /^[0-9a-f]{32,64}$/.test(v.key)) return v;
  } catch {
    // 깨졌으면 없는 것
  }
  return null;
}

/** 이 기기에 계정이 있나 (첫 화면 "게스트로 시작"은 없을 때만) */
export const hasIdentity = () => stored() !== null;

/** 내 id·열쇠 (없으면 새로 만든다 = 게스트) */
export function identity(): Identity {
  const had = stored();
  if (had) return had;
  const v = { pid: uuid(), key: newKey() };
  setIdentity(v);
  return v;
}

/** 다른 계정으로 바꾼다 (계정 코드로 불러왔을 때). 지금 계정은 이 기기에서 사라진다 */
export function setIdentity(v: Identity): void {
  localStorage.setItem(KEY, JSON.stringify(v));
}

/** 접속 주소에 붙일 것 */
export const identityQuery = () => {
  const { pid, key } = identity();
  return `pid=${pid}&key=${key}`;
};
