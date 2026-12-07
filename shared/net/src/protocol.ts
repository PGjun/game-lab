/**
 * 브라우저 ↔ 방 서버 메시지. 서버와 클라이언트가 같이 쓴다.
 * 방 만들기/입장은 접속 주소로 정한다: /ws (만들기), /ws?join=1234 (입장)
 */
export type ClientMsg = { t: "relay"; data: unknown };

export type ServerMsg =
  | { t: "created"; code: string }
  | { t: "joined"; code: string }
  | { t: "error"; reason: "no-room" | "full" }
  | { t: "peer-join" }
  | { t: "peer-leave" }
  | { t: "relay"; data: unknown };

export const ROOM_SIZE = 2;
/** 로컬 개발 때 방 서버(wrangler dev) 포트 */
export const DEV_PORT = 8787;
