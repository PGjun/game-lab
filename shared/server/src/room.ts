import { DurableObject } from "cloudflare:workers";
import { createVillage, TICK_HZ, type Village } from "@party/fish/village";
import type { WorldIn } from "@party/fish/types";
import { ROOM_SIZE, type ClientMsg, type ServerMsg } from "@party/net/protocol";

const send = (ws: WebSocket, msg: ServerMsg) => ws.send(JSON.stringify(msg));
/** 소켓마다 붙여 둔 자리 번호와 들어온 때 (잠들었다 깨도 남는다) */
type Tag = { seat: number; at: number };
const tagOf = (ws: WebSocket) => (ws.deserializeAttachment() as Tag | null) ?? { seat: -1, at: Infinity };

/**
 * 방 번호 하나 = Room 하나. 들어온 소켓끼리 메시지를 중계하고, 마을(@party/fish/village)을 돌린다.
 * 방장은 가장 먼저 들어온 사람: 나가면 그다음 사람이 물려받고 방은 그대로 남는다.
 */
export class Room extends DurableObject {
  /** 나간 소켓 (닫힘·오류가 둘 다 와도 한 번만) */
  private gone = new WeakSet<WebSocket>();
  private village: Village | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private last = 0;

  private members() {
    return this.ctx.getWebSockets().filter((m) => !this.gone.has(m));
  }

  /** 지금 방장 자리 (가장 먼저 들어온 사람) */
  private host(members = this.members()): number {
    let best = { seat: -1, at: Infinity };
    for (const m of members) {
      const tag = tagOf(m);
      if (tag.at < best.at) best = tag;
    }
    return best.seat;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode");
    const code = url.searchParams.get("code") ?? "";
    const members = this.members();

    if (mode === "create" && members.length > 0) return new Response(null, { status: 409 });

    const [client, server] = Object.values(new WebSocketPair());
    if (mode === "join" && (members.length === 0 || members.length >= ROOM_SIZE)) {
      // 방에 넣지 않고(acceptWebSocket X) 이유만 알리고 닫는다
      server.accept();
      send(server, { t: "error", reason: members.length === 0 ? "no-room" : "full" });
      server.close(1000, "rejected");
      return new Response(null, { status: 101, webSocket: client });
    }

    const taken = members.map((m) => tagOf(m).seat);
    let seat = 0;
    while (taken.includes(seat)) seat++;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat, at: Date.now() } satisfies Tag);
    if (mode === "create") {
      send(server, { t: "created", code, seat });
    } else {
      send(server, { t: "joined", code, seat, peers: taken, host: this.host(members) });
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
    const seat = tagOf(ws).seat;
    if (msg.t === "world") return this.toVillage(seat, msg.data as WorldIn);
    if (msg.t !== "relay") return;
    const out = JSON.stringify({ t: "relay", from: seat, data: msg.data } satisfies ServerMsg);
    for (const m of this.members()) {
      if (m !== ws && (msg.to === undefined || tagOf(m).seat === msg.to)) m.send(out);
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

  private leave(ws: WebSocket) {
    if (this.gone.has(ws)) return;
    this.gone.add(ws);
    const seat = tagOf(ws).seat;
    this.toVillage(seat, { k: "leave" });
    const rest = this.members();
    const host = this.host(rest);
    for (const m of rest) send(m, { t: "peer-leave", seat, host });
  }

  // ---------- 마을: 누가 있으면 1초에 TICK_HZ 번 진행하고, 사람마다 근처 것만 보낸다 ----------
  private toVillage(seat: number, m: WorldIn) {
    if (!m || typeof m !== "object") return;
    if (!this.village) {
      if (m.k !== "join") return;
      this.village = createVillage();
    }
    this.village.take(seat, m);
    if (this.village.busy() && !this.timer) {
      this.last = Date.now();
      this.timer = setInterval(() => this.tick(), 1000 / TICK_HZ);
    }
  }

  private tick() {
    const v = this.village;
    if (!v || !v.busy()) {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      return;
    }
    const now = Date.now();
    v.tick(Math.min(0.2, (now - this.last) / 1000));
    this.last = now;
    for (const m of this.members()) {
      const seat = tagOf(m).seat;
      if (!v.has(seat)) continue;
      try {
        send(m, { t: "world", data: v.view(seat) });
      } catch {
        // 닫히는 중
      }
    }
    v.flush();
  }
}
