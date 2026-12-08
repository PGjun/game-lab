import type { IconNode } from "lucide";
import type { Lang } from "./lang";

/** 게임이 방(같이 하는 사람들)과 화면을 쓰는 통로. 메인 화면이 만들어 넘긴다. */
export type GameContext = {
  /** 게임이 그릴 자리 (화면 전체) */
  root: HTMLElement;
  isHost: boolean;
  /** 내 자리 번호 (방장 0, 손님 1~7) */
  me: number;
  /** 보내기: to 가 있으면 그 자리에만, 없으면 모두에게 */
  send(data: unknown, to?: number): void;
  /** 받기 (from: 보낸 사람 자리) */
  onMessage(fn: (data: unknown, from: number) => void): void;
  /** 나 말고 방에 있는 자리들 (게임 중에 들어오고 나갈 수 있다) */
  peers(): number[];
  /** 방 서버의 마을(심판·저장)과 주고받기 (onServer 게임만 쓴다) */
  world: { send(data: unknown): void; onMessage(fn: (data: unknown) => void): void };
};

/** 게임 목록에 올라가는 게임 하나 */
export type GameModule = {
  id: string;
  name: Record<Lang, string>;
  /** 목록에 보이는 한 줄 소개 */
  desc: Record<Lang, string>;
  icon: IconNode;
  color: string;
  /** 인원: 이 사이일 때만 시작 (기본 2~2). 최대가 2 넘으면 게임 중에 들어올 수 있다 */
  minPlayers?: number;
  maxPlayers?: number;
  /** 방 서버의 마을을 쓴다: 방장이 나가도 계속된다 (아니면 방장이 나가면 목록으로) */
  onServer?: boolean;
  /** 도움말 창 안을 채운다 (지금 언어로) */
  help(el: HTMLElement): void;
  /** 게임 시작. 끝낼 때 부를 함수를 돌려준다 */
  start(ctx: GameContext): () => void;
};
