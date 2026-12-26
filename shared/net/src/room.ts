import { identityQuery } from "./identity";
import { DEV_PORT, PING, PING_MS, PONG, type ClientMsg, type ServerMsg } from "./protocol";

export type RoomErrorReason = "no-room" | "full" | "connect";
/** 끊긴 까닭: elsewhere 같은 사람이 다른 곳(새 탭)에서 들어옴 · refused 서버가 내보냄 (열쇠가 틀림·너무 많이 보냄) · banned 이용 정지 · lost 그 밖 (배포·통신 끊김: 다시 들어가도 된다) */
export type DisconnectWhy = "elsewhere" | "refused" | "banned" | "lost";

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

/** 방마다 접속 인원 (-1: 없는 방). 못 물으면 빈 것 */
export async function roomCounts(codes: string[], url = defaultServerUrl()): Promise<Record<string, number>> {
  if (!codes.length) return {};
  try {
    const http = url.replace(/^ws/, "http").replace(/\/ws$/, "/rooms");
    const res = await fetch(`${http}?codes=${codes.join(",")}`);
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}

/** 방 하나에 들어가 있는 연결. 자리(seat)로 서로를 구분한다. */
export class Room {
  /** from: 보낸 사람 자리 */
  onMessage: (data: unknown, from: number) => void = () => {};
  /** 서버가 돌리는 마을에서 온 것 */
  onWorld: (data: unknown) => void = () => {};
  onPeerJoin: (seat: number) => void = () => {};
  /** wasHost: 나간 사람이 방장이었나 (그러면 host 가 바뀌었다) */
  onPeerLeave: (seat: number, wasHost: boolean) => void = () => {};
  /** 서버 연결이 끊김 (close() 로 직접 닫은 건 제외) */
  onDisconnect: (why: DisconnectWhy) => void = () => {};
  /** 나 말고 방에 있는 자리들 */
  readonly peers: Set<number>;
  private closed = false;

  constructor(
    private ws: WebSocket,
    readonly code: string,
    readonly seat: number,
    peers: number[],
    /** 방장 자리 (방장이 나가면 바뀐다) */
    public host: number,
  ) {
    this.peers = new Set(peers);
    // 살아 있다는 표시 (서버는 이게 오래 없으면 끊긴 연결로 보고 자리를 비운다)
    const ping = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) ws.send(PING);
    }, PING_MS);
    ws.addEventListener("message", (e) => {
      if (e.data === PONG) return;
      const msg = JSON.parse(e.data) as ServerMsg;
      if (msg.t === "world") this.onWorld(msg.data);
      else if (msg.t === "relay") this.onMessage(msg.data, msg.from);
      else if (msg.t === "peer-join" && !this.peers.has(msg.seat)) {
        this.peers.add(msg.seat);
        this.onPeerJoin(msg.seat);
      } else if (msg.t === "peer-leave" && this.peers.delete(msg.seat)) {
        const wasHost = msg.seat === this.host;
        this.host = msg.host;
        this.onPeerLeave(msg.seat, wasHost);
      }
    });
    ws.addEventListener("close", (e) => {
      clearInterval(ping);
      if (!this.closed) this.onDisconnect(e.code === 4002 ? "elsewhere" : e.code === 4004 ? "banned" : e.code === 4001 || e.code === 1008 ? "refused" : "lost");
    });
  }

  get isHost(): boolean {
    return this.seat === this.host;
  }

  /** to 가 있으면 그 자리(들)에만, 없으면 모두에게 */
  send(data: unknown, to?: number | number[]): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "relay", data, to } satisfies ClientMsg));
    }
  }

  /** 서버가 돌리는 마을에게 */
  sendWorld(data: unknown): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ t: "world", data } satisfies ClientMsg));
  }

  close(): void {
    this.closed = true;
    this.ws.close();
  }
}

export async function createRoom(url = defaultServerUrl()): Promise<Room> {
  const ws = await connect(`${url}?${identityQuery()}`);
  const msg = await firstMessage(ws);
  if (msg.t !== "created") {
    ws.close();
    throw new RoomError("connect");
  }
  return new Room(ws, msg.code, msg.seat, [], msg.seat);
}

export async function joinRoom(code: string, url = defaultServerUrl()): Promise<Room> {
  const ws = await connect(`${url}?join=${encodeURIComponent(code)}&${identityQuery()}`);
  const msg = await firstMessage(ws);
  if (msg.t !== "joined") {
    ws.close();
    throw new RoomError(msg.t === "error" ? msg.reason : "connect");
  }
  return new Room(ws, msg.code, msg.seat, msg.peers, msg.host);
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
