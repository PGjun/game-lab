/**
 * Cloudflare Worker: /ws 로 들어온 연결을 방(Durable Object)에 이어 준다.
 * 나머지 주소는 dist/ 의 게임 파일이 그대로 나간다 (wrangler.jsonc 의 assets).
 *   /ws?pid=…&key=…           → 새 방 만들기
 *   /ws?join=1234&pid=…&key=… → 1234번 방 들어가기 (아무도 없어도 만든 적 있는 방이면)
 *   /rooms?codes=1234,5678    → 방마다 접속 인원 (없는 방은 -1). 첫 화면 최근 방 목록이 열릴 때 한 번
 *   /account/…                → 계정 코드 보기 · 코드로 불러오기 (account.ts)
 * pid·key: 기기가 만든 내 id 와 비밀 열쇠 (저장을 찾고 지킨다)
 */
import type { ServerMsg } from "@party/net/protocol";
import { account } from "./account";
import type { Desk } from "./desk";
import type { Mail } from "./mail";
import type { Nick } from "./nick";
import type { Player } from "./player";
import { ID_RE, KEY_RE, type Room } from "./room";
import type { Transfer } from "./transfer";
export { Desk } from "./desk";
export { Mail } from "./mail";
export { Nick } from "./nick";
export { Player } from "./player";
export { Room } from "./room";
export { Transfer } from "./transfer";

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  PLAYERS: DurableObjectNamespace<Player>;
  TRANSFERS: DurableObjectNamespace<Transfer>;
  NICKS: DurableObjectNamespace<Nick>;
  MAILS: DurableObjectNamespace<Mail>;
  DESKS: DurableObjectNamespace<Desk>;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/rooms") return counts(env, url.searchParams.get("codes") ?? "");
    if (url.pathname.startsWith("/account/")) return account(req, env, url.pathname);
    if (url.pathname !== "/ws") return new Response("Not found", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });

    const pid = url.searchParams.get("pid") ?? "";
    const key = url.searchParams.get("key") ?? "";
    if (!ID_RE.test(pid) || !KEY_RE.test(key)) return new Response("Bad id", { status: 400 });
    const who = `pid=${pid}&key=${key}`;
    const join = url.searchParams.get("join");
    if (join !== null) {
      if (!/^\d{4}$/.test(join)) return reject({ t: "error", reason: "no-room" });
      return roomFetch(env, req, "join", join, who);
    }
    // 빈 번호가 나올 때까지 몇 번 뽑는다 (쓰는 중인 방은 409)
    for (let i = 0; i < 20; i++) {
      const code = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
      const res = await roomFetch(env, req, "create", code, who);
      if (res.status !== 409) return res;
    }
    return new Response("No free room", { status: 503 });
  },
} satisfies ExportedHandler<Env>;

function roomFetch(env: Env, req: Request, mode: "create" | "join", code: string, who: string) {
  const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
  return stub.fetch(new Request(`https://room/?mode=${mode}&code=${code}&${who}`, req));
}

/** 한 번에 물을 수 있는 방 수 */
const COUNT_MAX = 10;

/** 방마다 접속 인원 { "1234": 2, "5678": -1 } (-1: 없는 방). 개발 중엔 게임 주소가 달라 누구나 읽게 둔다 (숫자뿐) */
async function counts(env: Env, raw: string): Promise<Response> {
  const codes = [...new Set(raw.split(",").filter((c) => /^\d{4}$/.test(c)))].slice(0, COUNT_MAX);
  const list = await Promise.all(
    codes.map(async (code) => {
      const res = await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(`https://room/?mode=count&code=${code}`);
      const { n } = (await res.json()) as { n: number };
      return [code, n] as const;
    }),
  );
  return Response.json(Object.fromEntries(list), { headers: { "Access-Control-Allow-Origin": "*" } });
}

/** 소켓을 열자마자 이유를 보내고 닫는다 */
function reject(msg: ServerMsg): Response {
  const [client, server] = Object.values(new WebSocketPair());
  server.accept();
  server.send(JSON.stringify(msg));
  server.close(1000, "rejected");
  return new Response(null, { status: 101, webSocket: client });
}
