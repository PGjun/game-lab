import type { Room } from "@party/net";
import type { GameModule } from "@party/ui";
import { GAMES } from "./games";
import { fits, maxOf, minOf, renderList } from "./list";
import type { TextKey } from "./texts";
import { show, ui } from "./ui";

/**
 * 방 안에서 주고받는 메시지.
 * start/list 는 방장이 보내고 (start 는 중간에 들어온 사람에게만 보내기도), g 는 게임끼리 (sid 가 지금 게임과 같을 때만 전달).
 */
type ShellMsg =
  | { s: "start"; game: string; sid: number }
  | { s: "list" }
  | { s: "g"; sid: number; d: unknown };
type GameMsgFn = (d: unknown, from: number) => void;

let current: GameModule | null = null;
/** 지금 하는 게임 (도움말용) */
export const currentGame = () => current;

/**
 * 방에 들어간 뒤: 게임 목록 ↔ 게임. 방장은 혼자서도 목록에 있고, 인원이 맞는 게임만 할 수 있다.
 * 자리가 남는 게임이면 새로 들어온 사람도 하던 게임으로 바로 들어온다.
 * 방장이 나가면 가장 먼저 들어온 사람이 물려받는다 (서버가 돌리는 게임은 계속, 아니면 목록으로).
 * onLeave: 방을 떠나 첫 화면으로
 */
export function enterRoom(room: Room, onLeave: (msgKey: TextKey | null) => void): void {
  let sid = 0;
  /** 지금 게임에 들어 있는 자리 (방장만 센다) */
  const players = new Set<number>();
  const count = () => room.peers.size + 1;
  let stopGame: (() => void) | null = null;
  let onGameMsg: GameMsgFn | null = null;
  let onWorldMsg: ((d: unknown) => void) | null = null;
  /** 게임 중에는 기록을 하나 넣어 둬서, 폰 뒤로가기가 페이지를 떠나지 않게 */
  let historyPushed = false;

  const stopCurrent = () => {
    stopGame?.();
    stopGame = null;
    onGameMsg = null;
    onWorldMsg = null;
    current = null;
    players.clear();
    ui.play.replaceChildren();
    if (historyPushed) {
      historyPushed = false;
      history.back();
    }
  };

  const showList = () => {
    stopCurrent();
    renderList({ isHost: room.isHost, code: room.code, count: count(), pick });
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
      me: room.seat,
      send: (d, to) => room.send({ s: "g", sid: mySid, d } satisfies ShellMsg, to),
      onMessage: (fn) => {
        onGameMsg = fn;
      },
      peers: () => [...room.peers],
      world: {
        send: (d) => room.sendWorld(d),
        onMessage: (fn) => {
          onWorldMsg = fn;
        },
      },
    });
    history.pushState({ play: true }, "");
    historyPushed = true;
  };

  /** 방장이 게임을 고름 */
  const pick = (id: string) => {
    const mod = GAMES.find((g) => g.id === id);
    if (!mod || !fits(mod, count())) return;
    const next = sid + 1;
    room.send({ s: "start", game: id, sid: next } satisfies ShellMsg);
    startGame(id, next);
    players.add(room.seat);
    room.peers.forEach((p) => players.add(p));
  };

  /** 방장이 목록으로 돌아감 (모두 목록으로) */
  const back = () => {
    if (!room.isHost || !current) return;
    room.send({ s: "list" } satisfies ShellMsg);
    showList();
  };

  room.onMessage = (raw, from) => {
    const m = raw as ShellMsg;
    if (m.s === "g") {
      if (m.sid === sid) onGameMsg?.(m.d, from);
    } else if (from !== room.host) return;
    else if (m.s === "start") startGame(m.game, m.sid);
    else if (m.s === "list") showList();
  };

  const leave = (msgKey: TextKey | null) => {
    stopCurrent();
    window.removeEventListener("popstate", onPop);
    room.close();
    onLeave(msgKey);
  };

  room.onPeerJoin = (seat) => {
    // 목록이면 다시 그림 (인원이 바뀜). 게임 중이면 자리가 남을 때 그 사람만 게임으로
    if (!current) return showList();
    if (room.isHost && players.size < maxOf(current)) {
      players.add(seat);
      room.send({ s: "start", game: current.id, sid } satisfies ShellMsg, seat);
    }
  };
  room.onWorld = (d) => onWorldMsg?.(d);

  room.onPeerLeave = (seat, wasHost) => {
    if (!current) return showList();
    if (wasHost) {
      // 방장이 하던 게임은 못 이어 가니 모두 목록으로. 서버가 돌리는 게임은 계속 (새 방장이 사람을 센다)
      if (!current.onServer) return showList();
      if (room.isHost) {
        players.clear();
        players.add(room.seat);
        room.peers.forEach((p) => players.add(p));
        ui.back.hidden = false; // 목록 버튼은 방장만
      }
      return;
    }
    // 같이 하던 사람이 빠져 인원이 모자라면 모두 목록으로
    if (room.isHost && players.delete(seat) && players.size < minOf(current)) {
      room.send({ s: "list" } satisfies ShellMsg);
      showList();
    }
  };
  room.onDisconnect = (elsewhere) => leave(elsewhere ? "elsewhere" : "disconnected");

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
