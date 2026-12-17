import { CODE_RE, tidyCode } from "./account-code";
import { identity, newKey, setIdentity } from "./identity";
import { defaultServerUrl } from "./room";

/** 서버가 답이 없으면 이만큼 (ms) 기다리고 연결 실패로 친다 */
const WAIT = 10_000;

/** 계정 코드 요청 (서버 account.ts). 글은 text/plain JSON: 개발 중 다른 주소여도 미리 묻기 요청이 없다 */
async function post(path: "code" | "redeem", body: object, url: string): Promise<Response> {
  const http = url.replace(/^ws/, "http").replace(/\/ws$/, `/account/${path}`);
  return fetch(http, {
    method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT),
  });
}

/** 내 계정 코드 (12자). renew: 새로 만들고 예전 코드는 못 쓰게. 못 받으면 null */
export async function accountCode(renew: boolean, url = defaultServerUrl()): Promise<string | null> {
  try {
    const res = await post("code", { ...identity(), renew }, url);
    if (!res.ok) return null;
    const { code } = (await res.json()) as { code?: unknown };
    return typeof code === "string" && CODE_RE.test(code) ? code : null;
  } catch {
    return null;
  }
}

/** ok: 불러옴 (이 기기의 계정이 바뀜, 페이지를 새로 불러야 한다) · bad: 코드가 틀림·이미 씀 · connect: 서버에 못 닿음 */
export type RedeemResult = "ok" | "bad" | "connect";

/** 계정 코드로 그 계정을 이 기기에 불러온다: 이 기기 열쇠를 새로 만들어 서버에 더한다 */
export async function redeemCode(raw: string, url = defaultServerUrl()): Promise<RedeemResult> {
  const code = tidyCode(raw);
  if (!CODE_RE.test(code)) return "bad";
  const key = newKey();
  try {
    const res = await post("redeem", { code, key }, url);
    if (res.status === 404) return "bad";
    if (!res.ok) return "connect";
    const { pid } = (await res.json()) as { pid?: unknown };
    if (typeof pid !== "string" || !/^[0-9a-f-]{36}$/.test(pid)) return "connect";
    setIdentity({ pid, key });
    return "ok";
  } catch {
    return "connect";
  }
}
