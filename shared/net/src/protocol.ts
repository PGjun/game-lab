/**
 * 브라우저 ↔ 방 서버 메시지. 서버와 클라이언트가 같이 쓴다.
 * 방 만들기/입장은 접속 주소로 정한다: /ws (만들기), /ws?join=1234 (입장). 둘 다 내 id·열쇠(pid·key)를 붙인다
 * 자리(seat): 비어 있는 가장 작은 번호 (0 ~ ROOM_SEATS-1). 방장(host): 만든 사람, 나가면 가장 먼저 들어온 사람이 물려받는다.
 */
export type ClientMsg =
  /** 다른 사람에게: to 가 있으면 그 자리에만, 없으면 나 빼고 모두에게 */
  | { t: "relay"; data: unknown; to?: number | number[] }
  /** 서버가 돌리는 마을에게 */
  | { t: "world"; data: unknown };

export type ServerMsg =
  | { t: "created"; code: string; seat: number }
  | { t: "joined"; code: string; seat: number; peers: number[]; host: number }
  | { t: "error"; reason: "no-room" | "full" }
  | { t: "peer-join"; seat: number }
  /** host: 나간 뒤의 방장 (바뀌었을 수도) */
  | { t: "peer-leave"; seat: number; host: number }
  | { t: "relay"; from: number; data: unknown }
  /** 마을 심판이 보낸 것 */
  | { t: "world"; data: unknown };

export const ROOM_SIZE = 20;
/** 자리 번호 수: 정원 + 새로고침 중 겹치는 예전 연결 몫 (예전 것은 곧 "elsewhere"로 나간다) */
export const ROOM_SEATS = ROOM_SIZE + 4;
/**
 * 살아 있다는 표시: 방에 들어간 기기는 PING_MS 마다 PING 을 보내고, 방 서버는 깨지 않고 PONG 으로 답한다 (Cloudflare 자동 응답).
 * 폰이 꺼지듯 닫힘 없이 사라진 연결은 서버가 스스로 알 수 없어, PING_DEAD 동안 조용하면 나간 것으로 친다 (뒤에 둔 탭은 타이머가 1분 단위로 밀려 넉넉히)
 */
export const PING = "ping";
export const PONG = "pong";
export const PING_MS = 60_000;
export const PING_DEAD = 3 * 60_000;
/** 로컬 개발 때 방 서버(wrangler dev) 포트 */
export const DEV_PORT = 8787;
