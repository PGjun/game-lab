import { CODE_RE, tidyCode } from "@party/net/account-code";
import type { Env } from "./index";
import { ID_RE, KEY_RE } from "./room";

/** 요청 글 최대 크기 (글자) */
const BODY_MAX = 400;
/** 개발 중엔 게임 주소(vite)와 서버 주소가 달라 누구나 읽게 둔다 (비밀은 요청 글에만 있다) */
const CORS = { "Access-Control-Allow-Origin": "*" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * 계정 코드 (기기 옮기기). 글은 JSON 을 text/plain 으로 받는다 (다른 주소에서 와도 미리 묻기 요청 없이).
 *   POST /account/code   {pid, key, renew} → {code}  내 코드 보기 (renew: 새로 만들고 예전 것은 못 쓰게)
 *   POST /account/redeem {code, key}       → {pid}   코드로 이 기기를 그 사람에 더한다 (key: 이 기기가 새로 만든 열쇠)
 * 틀리면 code 는 403, redeem 은 404. 저장은 코드를 만들거나 쓸 때만 (Player · Transfer).
 */
export async function account(req: Request, env: Env, path: string): Promise<Response> {
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  const text = await req.text();
  if (text.length > BODY_MAX) return reply({ error: "size" }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return reply({ error: "json" }, 400);
  }
  const key = str(body?.key);
  if (!KEY_RE.test(key)) return reply({ error: "key" }, 400);

  if (path === "/account/code") {
    const pid = str(body.pid);
    if (!ID_RE.test(pid)) return reply({ error: "pid" }, 400);
    const code = await env.PLAYERS.get(env.PLAYERS.idFromName(pid)).code(pid, key, body.renew === true);
    return code ? reply({ code }) : reply({ error: "auth" }, 403);
  }
  if (path === "/account/redeem") {
    const code = tidyCode(str(body.code));
    if (!CODE_RE.test(code)) return reply({ error: "code" }, 404);
    const pid = await env.TRANSFERS.get(env.TRANSFERS.idFromName(code)).pid();
    const ok = pid !== null && (await env.PLAYERS.get(env.PLAYERS.idFromName(pid)).redeem(code, key));
    return ok ? reply({ pid }) : reply({ error: "code" }, 404);
  }
  return reply({ error: "path" }, 404);
}
