import { DurableObject } from "cloudflare:workers";
import { ROOM_SIZE, type ServerMsg } from "@party/net/protocol";

const send = (ws: WebSocket, msg: ServerMsg) => ws.send(JSON.stringify(msg));

/** 방 번호 하나 = Room 하나. 들어온 소켓끼리 메시지를 중계한다. */
export class Room extends DurableObject {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode");
    const code = url.searchParams.get("code") ?? "";
    const members = this.ctx.getWebSockets();

    if (mode === "create" && members.length > 0) return new Response(null, { status: 409 });

    const [client, server] = Object.values(new WebSocketPair());
    if (mode === "join" && (members.length === 0 || members.length >= ROOM_SIZE)) {
      // 방에 넣지 않고(acceptWebSocket X) 이유만 알리고 닫는다
      server.accept();
      send(server, { t: "error", reason: members.length === 0 ? "no-room" : "full" });
      server.close(1000, "rejected");
      return new Response(null, { status: 101, webSocket: client });
    }

    this.ctx.acceptWebSocket(server);
    if (mode === "create") {
      send(server, { t: "created", code });
    } else {
      send(server, { t: "joined", code });
      for (const m of members) send(m, { t: "peer-join" });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, msg: string | ArrayBuffer) {
    // 클라이언트가 보내는 {"t":"relay",...} 는 서버 메시지와 모양이 같아서 그대로 넘긴다
    if (typeof msg !== "string" || !msg.startsWith('{"t":"relay"')) return;
    for (const m of this.ctx.getWebSockets()) if (m !== ws) m.send(msg);
  }

  webSocketClose(ws: WebSocket, code: number, reason: string) {
    this.leave(ws);
    try {
      ws.close(code, reason);
    } catch {
      // 이미 닫힘
    }
  }

  webSocketError(ws: WebSocket) {
    this.leave(ws);
  }

  private leave(ws: WebSocket) {
    for (const m of this.ctx.getWebSockets()) {
      if (m !== ws) send(m, { t: "peer-leave" });
    }
  }
}
