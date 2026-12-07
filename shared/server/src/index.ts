/**
 * Cloudflare Worker: /ws 로 들어온 연결을 방(Durable Object)에 이어 준다.
 * 나머지 주소는 dist/ 의 게임 파일이 그대로 나간다 (wrangler.jsonc 의 assets).
 *   /ws          → 새 방 만들기
 *   /ws?join=1234 → 1234번 방 들어가기
 */
import type { ServerMsg } from "@party/net/protocol";
export { Room } from "./room";
import type { Room } from "./room";

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname !== "/ws") return new Response("Not found", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });

    const join = url.searchParams.get("join");
    if (join !== null) {
      if (!/^\d{4}$/.test(join)) return reject({ t: "error", reason: "no-room" });
      return roomFetch(env, req, "join", join);
    }
    // 빈 번호가 나올 때까지 몇 번 뽑는다 (쓰는 중인 방은 409)
    for (let i = 0; i < 20; i++) {
      const code = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
      const res = await roomFetch(env, req, "create", code);
      if (res.status !== 409) return res;
    }
    return new Response("No free room", { status: 503 });
  },
} satisfies ExportedHandler<Env>;

function roomFetch(env: Env, req: Request, mode: "create" | "join", code: string) {
  const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
  return stub.fetch(new Request(`https://room/?mode=${mode}&code=${code}`, req));
}

/** 소켓을 열자마자 이유를 보내고 닫는다 */
function reject(msg: ServerMsg): Response {
  const [client, server] = Object.values(new WebSocketPair());
  server.accept();
  server.send(JSON.stringify(msg));
  server.close(1000, "rejected");
  return new Response(null, { status: 101, webSocket: client });
}
