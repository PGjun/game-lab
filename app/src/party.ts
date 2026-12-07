import type { Room } from "@party/net";
import type { GameModule } from "@party/ui";
import { GAMES } from "./games";
import { waitForGuest } from "./home";
import { renderList } from "./list";
import type { TextKey } from "./texts";
import { show, ui } from "./ui";

/**
 * 방 안에서 주고받는 메시지.
 * start/list 는 방장이 보내고, g 는 게임끼리 (sid 가 지금 게임과 같을 때만 전달).
 */
type ShellMsg =
  | { s: "start"; game: string; sid: number }
  | { s: "list" }
  | { s: "g"; sid: number; d: unknown };

let current: GameModule | null = null;
/** 지금 하는 게임 (도움말용) */
export const currentGame = () => current;

/** 둘이 방에 모인 뒤: 게임 목록 ↔ 게임. onLeave: 방을 떠나 첫 화면으로 */
export function enterRoom(room: Room, onLeave: (msgKey: TextKey | null) => void): void {
  let sid = 0;
  let stopGame: (() => void) | null = null;
  let onGameMsg: ((d: unknown) => void) | null = null;
  /** 게임 중에는 기록을 하나 넣어 둬서, 폰 뒤로가기가 페이지를 떠나지 않게 */
  let historyPushed = false;

  const stopCurrent = () => {
    stopGame?.();
    stopGame = null;
    onGameMsg = null;
    current = null;
    ui.play.replaceChildren();
    if (historyPushed) {
      historyPushed = false;
      history.back();
    }
  };

  const showList = () => {
    stopCurrent();
    renderList(room.isHost, room.code, pick);
    show("list");
  };

  const startGame = (id: string, newSid: number) => {
    const mod = GAMES.find((g) => g.id === id);
    if (!mod) return;
    stopCurrent();
    sid = newSid;
    current = mod;
    const root = document.createElement("div");
    root.className = "game-root";
    ui.play.replaceChildren(root);
    show("play", room.isHost);
    const mySid = sid;
    stopGame = mod.start({
      root,
      isHost: room.isHost,
      send: (d) => room.send({ s: "g", sid: mySid, d } satisfies ShellMsg),
      onMessage: (fn) => {
        onGameMsg = fn;
      },
    });
    history.pushState({ play: true }, "");
    historyPushed = true;
  };

  /** 방장이 게임을 고름 */
  const pick = (id: string) => {
    const next = sid + 1;
    room.send({ s: "start", game: id, sid: next } satisfies ShellMsg);
    startGame(id, next);
  };

  /** 방장이 목록으로 돌아감 (둘 다 목록으로) */
  const back = () => {
    if (!room.isHost || !current) return;
    room.send({ s: "list" } satisfies ShellMsg);
    showList();
  };

  room.onMessage = (raw) => {
    const m = raw as ShellMsg;
    if (m.s === "start") startGame(m.game, m.sid);
    else if (m.s === "list") showList();
    else if (m.s === "g" && m.sid === sid) onGameMsg?.(m.d);
  };

  const leave = (msgKey: TextKey | null) => {
    stopCurrent();
    window.removeEventListener("popstate", onPop);
    room.close();
    onLeave(msgKey);
  };

  room.onPeerLeave = () => {
    if (!room.isHost) return leave("peerLeft");
    // 방장은 같은 번호로 다시 기다린다
    stopCurrent();
    waitForGuest(room, showList, () => leave(null));
  };
  room.onDisconnect = () => leave("disconnected");

  // 폰 뒤로가기: 방장은 목록으로, 손님은 무시
  const onPop = () => {
    if (!historyPushed) return; // stopCurrent 의 history.back()
    historyPushed = false;
    if (room.isHost) back();
    else {
      history.pushState({ play: true }, "");
      historyPushed = true;
    }
  };
  window.addEventListener("popstate", onPop);

  ui.back.onclick = back;
  ui.leave.onclick = () => leave(null);
  showList();
}
