import type { IconNode } from "lucide";
import type { Lang } from "./lang";

/** 게임이 방(상대)과 화면을 쓰는 통로. 메인 화면이 만들어 넘긴다. */
export type GameContext = {
  /** 게임이 그릴 자리 (화면 전체) */
  root: HTMLElement;
  isHost: boolean;
  /** 상대에게 보내기 */
  send(data: unknown): void;
  /** 상대가 보낸 것 받기 */
  onMessage(fn: (data: unknown) => void): void;
  /** 상대가 방에 있나 (혼자 하는 게임에서 상대가 들어오고 나갈 수 있다) */
  peerHere(): boolean;
};

/** 게임 목록에 올라가는 게임 하나 */
export type GameModule = {
  id: string;
  name: Record<Lang, string>;
  /** 목록에 보이는 한 줄 소개 */
  desc: Record<Lang, string>;
  icon: IconNode;
  color: string;
  /** 최소 인원: 1 이면 혼자서도 시작 (기본 2) */
  minPlayers?: 1 | 2;
  /** 도움말 창 안을 채운다 (지금 언어로) */
  help(el: HTMLElement): void;
  /** 게임 시작. 끝낼 때 부를 함수를 돌려준다 */
  start(ctx: GameContext): () => void;
};
