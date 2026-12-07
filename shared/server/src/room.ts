import { DurableObject } from "cloudflare:workers";
import { HOST_SEAT, ROOM_SIZE, type ClientMsg, type ServerMsg } from "@party/net/protocol";

const send = (ws: WebSocket, msg: ServerMsg) => ws.send(JSON.stringify(msg));
/** 소켓마다 붙여 둔 자리 번호 (잠들었다 깨도 남는다) */
const seatOf = (ws: WebSocket) => (ws.deserializeAttachment() as { seat: number } | null)?.seat ?? -1;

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

    const taken = members.map(seatOf);
    let seat = HOST_SEAT;
    if (mode !== "create") while (taken.includes(seat)) seat++;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat });
    if (mode === "create") {
      send(server, { t: "created", code, seat });
    } else {
      send(server, { t: "joined", code, seat, peers: taken });
      for (const m of members) send(m, { t: "peer-join", seat });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return;
    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.t !== "relay") return;
    const out = JSON.stringify({ t: "relay", from: seatOf(ws), data: msg.data } satisfies ServerMsg);
    for (const m of this.ctx.getWebSockets()) {
      if (m !== ws && (msg.to === undefined || seatOf(m) === msg.to)) m.send(out);
    }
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

  /** 방장이 나가면 방이 끝난다: 모두에게 알리고 닫는다 (번호도 다시 쓸 수 있게) */
  private leave(ws: WebSocket) {
    const seat = seatOf(ws);
    for (const m of this.ctx.getWebSockets()) {
      if (m === ws) continue;
      send(m, { t: "peer-leave", seat });
      if (seat === HOST_SEAT) m.close(1000, "host-left");
    }
  }
}
