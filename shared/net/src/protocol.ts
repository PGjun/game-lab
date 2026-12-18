/**
 * 브라우저 ↔ 방 서버 메시지. 서버와 클라이언트가 같이 쓴다.
 * 방 만들기/입장은 접속 주소로 정한다: /ws (만들기), /ws?join=1234 (입장). 둘 다 내 id·열쇠(pid·key)를 붙인다
 * 자리(seat): 비어 있는 가장 작은 번호 (0~7). 방장(host): 만든 사람, 나가면 가장 먼저 들어온 사람이 물려받는다.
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
/** 로컬 개발 때 방 서버(wrangler dev) 포트 */
export const DEV_PORT = 8787;
