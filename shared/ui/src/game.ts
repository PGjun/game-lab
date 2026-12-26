import type { IconNode } from "lucide";
import type { Lang } from "./lang";

/**
 * 게임이 같이 하는 사람들과 화면을 쓰는 통로. 메인 화면이 만들어 넘긴다.
 * 마을: 방에 있는 모두. 미니게임: 파티만 (isHost 는 파티장).
 */
export type GameContext = {
  /** 게임이 그릴 자리 (화면 전체) */
  root: HTMLElement;
  /** 오른쪽 위 메뉴에서 게임이 채우는 자리 (가이드·설정 위, 게임마다 비워서 준다). 안의 .menu-item 을 누르면 메뉴가 닫힌다 */
  menu: HTMLElement;
  /** 오른쪽 위 메뉴 버튼의 빨간 점 (받을 것이 있을 때, 게임이 바뀌거나 끝나면 지워진다) */
  menuDot(on: boolean): void;
  /** 하던 일이 없는지 물어볼 곳 (새 버전으로 바꾸려고 페이지를 새로 불러와도 될 때만 true). 안 넘기면 하는 동안 안 바꾼다 */
  calm(fn: () => boolean): void;
  isHost: boolean;
  /** 내 자리 번호 (방 자리 0~7) */
  me: number;
  /** 보내기: to 가 있으면 그 자리에만, 없으면 모두에게 (미니게임은 파티 모두) */
  send(data: unknown, to?: number): void;
  /** 받기 (from: 보낸 사람 자리) */
  onMessage(fn: (data: unknown, from: number) => void): void;
  /** 나 말고 같이 하는 자리들 */
  peers(): number[];
  /** 방 서버의 마을(심판·저장)과 주고받기 (마을만 쓴다) */
  world: { send(data: unknown): void; onMessage(fn: (data: unknown) => void): void };
  /** 마을만: 파티 · 게임장 · 귀신의 집 */
  town?: TownLink;
};

/** 마을이 메인 화면에 부탁하는 것 */
export type TownLink = {
  /** 내 파티 자리들 (나 포함, 첫째가 파티장). 파티가 없으면 [] */
  party(): number[];
  /** 그 사람에게 파티 요청 */
  invite(seat: number): void;
  /** 게임장: 파티가 할 미니게임 고르기 */
  openHall(): void;
  /** 귀신의 집: 공포게임 고르기 (혼자도 된다) */
  openHaunt(): void;
  /** 자리마다 색 번호 (옷가게에서 바꾼다, 바뀔 때만 알린다) */
  colors(c: number[]): void;
};

/** 게임 목록에 올라가는 게임 하나 */
export type GameModule = {
  id: string;
  name: Record<Lang, string>;
  /** 목록에 보이는 한 줄 소개 */
  desc: Record<Lang, string>;
  icon: IconNode;
  color: string;
  /** 인원: 파티가 이 사이일 때만 시작 (기본 2~2) */
  minPlayers?: number;
  maxPlayers?: number;
  /** 도움말 창 안을 채운다 (지금 언어로) */
  help(el: HTMLElement): void;
  /** 게임 시작. 끝낼 때 부를 함수를 돌려준다 */
  start(ctx: GameContext): () => void;
};
