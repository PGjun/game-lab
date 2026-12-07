import { DEV_PORT, HOST_SEAT, type ClientMsg, type ServerMsg } from "./protocol";

export type RoomErrorReason = "no-room" | "full" | "connect";

export class RoomError extends Error {
  constructor(readonly reason: RoomErrorReason) {
    super(reason);
  }
}

/** 배포: 페이지와 같은 주소의 /ws. 개발(vite): 같은 컴퓨터의 wrangler dev. */
export function defaultServerUrl(): string {
  if (import.meta.env.DEV) return `ws://${location.hostname}:${DEV_PORT}/ws`;
  return `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`;
}

/** 방 하나에 들어가 있는 연결. 자리(seat)로 서로를 구분한다 (방장 0). */
export class Room {
  /** from: 보낸 사람 자리 */
  onMessage: (data: unknown, from: number) => void = () => {};
  onPeerJoin: (seat: number) => void = () => {};
  onPeerLeave: (seat: number) => void = () => {};
  /** 서버 연결이 끊김 (close() 로 직접 닫은 건 제외) */
  onDisconnect: () => void = () => {};
  /** 나 말고 방에 있는 자리들 */
  readonly peers: Set<number>;
  private closed = false;

  constructor(
    private ws: WebSocket,
    readonly code: string,
    readonly seat: number,
    peers: number[],
  ) {
    this.peers = new Set(peers);
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data) as ServerMsg;
      if (msg.t === "relay") this.onMessage(msg.data, msg.from);
      else if (msg.t === "peer-join" && !this.peers.has(msg.seat)) {
        this.peers.add(msg.seat);
        this.onPeerJoin(msg.seat);
      } else if (msg.t === "peer-leave" && this.peers.delete(msg.seat)) this.onPeerLeave(msg.seat);
    });
    ws.addEventListener("close", () => {
      if (!this.closed) this.onDisconnect();
    });
  }

  get isHost(): boolean {
    return this.seat === HOST_SEAT;
  }

  /** to 가 있으면 그 자리에만, 없으면 모두에게 */
  send(data: unknown, to?: number): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "relay", data, to } satisfies ClientMsg));
    }
  }

  close(): void {
    this.closed = true;
    this.ws.close();
  }
}

export async function createRoom(url = defaultServerUrl()): Promise<Room> {
  const ws = await connect(url);
  const msg = await firstMessage(ws);
  if (msg.t !== "created") {
    ws.close();
    throw new RoomError("connect");
  }
  return new Room(ws, msg.code, msg.seat, []);
}

export async function joinRoom(code: string, url = defaultServerUrl()): Promise<Room> {
  const ws = await connect(`${url}?join=${encodeURIComponent(code)}`);
  const msg = await firstMessage(ws);
  if (msg.t !== "joined") {
    ws.close();
    throw new RoomError(msg.t === "error" ? msg.reason : "connect");
  }
  return new Room(ws, msg.code, msg.seat, msg.peers);
}

function connect(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener("open", () => resolve(ws), { once: true });
    ws.addEventListener("error", () => reject(new RoomError("connect")), { once: true });
  });
}

/** 접속하면 서버가 바로 보내는 첫 메시지 (created / joined / error) */
function firstMessage(ws: WebSocket): Promise<ServerMsg> {
  return new Promise((resolve, reject) => {
    ws.addEventListener("message", (e) => resolve(JSON.parse(e.data)), { once: true });
    ws.addEventListener("close", () => reject(new RoomError("connect")), { once: true });
  });
}
