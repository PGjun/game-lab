import { DEV_PORT, type ClientMsg, type ServerMsg } from "./protocol";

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

/** 방 하나에 들어가 있는 연결. send 로 보낸 건 상대에게 그대로 간다. */
export class Room {
  onMessage: (data: unknown) => void = () => {};
  onPeerJoin: () => void = () => {};
  onPeerLeave: () => void = () => {};
  /** 서버 연결이 끊김 (close() 로 직접 닫은 건 제외) */
  onDisconnect: () => void = () => {};
  private closed = false;

  constructor(
    private ws: WebSocket,
    readonly code: string,
    readonly isHost: boolean,
  ) {
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data) as ServerMsg;
      if (msg.t === "relay") this.onMessage(msg.data);
      else if (msg.t === "peer-join") this.onPeerJoin();
      else if (msg.t === "peer-leave") this.onPeerLeave();
    });
    ws.addEventListener("close", () => {
      if (!this.closed) this.onDisconnect();
    });
  }

  send(data: unknown): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "relay", data } satisfies ClientMsg));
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
  return new Room(ws, msg.code, true);
}

export async function joinRoom(code: string, url = defaultServerUrl()): Promise<Room> {
  const ws = await connect(`${url}?join=${encodeURIComponent(code)}`);
  const msg = await firstMessage(ws);
  if (msg.t !== "joined") {
    ws.close();
    throw new RoomError(msg.t === "error" ? msg.reason : "connect");
  }
  return new Room(ws, msg.code, false);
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
