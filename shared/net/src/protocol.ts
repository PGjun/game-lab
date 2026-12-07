/**
 * 브라우저 ↔ 방 서버 메시지. 서버와 클라이언트가 같이 쓴다.
 * 방 만들기/입장은 접속 주소로 정한다: /ws (만들기), /ws?join=1234 (입장)
 * 자리(seat): 방장 0, 손님은 비어 있는 가장 작은 번호 (1~7).
 */
/** to 가 있으면 그 자리에만, 없으면 나 빼고 모두에게 */
export type ClientMsg = { t: "relay"; data: unknown; to?: number };

export type ServerMsg =
  | { t: "created"; code: string; seat: number }
  | { t: "joined"; code: string; seat: number; peers: number[] }
  | { t: "error"; reason: "no-room" | "full" }
  | { t: "peer-join"; seat: number }
  | { t: "peer-leave"; seat: number }
  | { t: "relay"; from: number; data: unknown };

export const ROOM_SIZE = 8;
/** 방장 자리 */
export const HOST_SEAT = 0;
/** 로컬 개발 때 방 서버(wrangler dev) 포트 */
export const DEV_PORT = 8787;
