import type { Room } from "@party/net";
import type { GameModule } from "@party/ui";
import { GAMES } from "./games";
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

const needsTwo = (g: GameModule) => (g.minPlayers ?? 2) > 1;

/**
 * 방에 들어간 뒤: 게임 목록 ↔ 게임. 방장은 혼자서도 목록에 있고, 혼자 되는 게임은 바로 할 수 있다.
 * 상대가 들어오면 방장이 하던 게임으로 같이 들어온다. onLeave: 방을 떠나 첫 화면으로
 */
export function enterRoom(room: Room, onLeave: (msgKey: TextKey | null) => void): void {
  let sid = 0;
  /** 상대가 방에 있나 (손님은 들어올 때 방장이 있다) */
  let together = !room.isHost;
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
    renderList({ isHost: room.isHost, code: room.code, together, pick });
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
      peerHere: () => together,
    });
    history.pushState({ play: true }, "");
    historyPushed = true;
  };

  /** 방장이 게임을 고름 */
  const pick = (id: string) => {
    const mod = GAMES.find((g) => g.id === id);
    if (!mod || (!together && needsTwo(mod))) return;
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

  room.onPeerJoin = () => {
    together = true;
    // 하던 게임이 있으면 같이, 아니면 목록을 다시 (둘이 하는 게임도 열림)
    if (current) room.send({ s: "start", game: current.id, sid } satisfies ShellMsg);
    else showList();
  };
  room.onPeerLeave = () => {
    if (!room.isHost) return leave("peerLeft");
    // 방장은 같은 번호로 남는다: 혼자 되는 게임이면 계속, 아니면 목록에서 기다림
    together = false;
    if (!current || needsTwo(current)) showList();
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
