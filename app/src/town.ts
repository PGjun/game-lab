import type { Room } from "@party/net";
import type { GameContext, GameModule } from "@party/ui";
import { getLang, onLangChange } from "@party/ui";
import { gameOf, HAUNTS, TOWN } from "./games";
import { closeHall, fits, minOf, openHall, refreshHall } from "./hall";
import { closeHaunt, openHaunt, refreshHaunt } from "./haunt";
import { createParty } from "./party";
import { createPartyUi } from "./partyui";
import { rejoin, rejoined } from "./rejoin";
import type { TextKey } from "./texts";
import { show, ui } from "./ui";

/**
 * 방 안 메시지 (파티 메시지는 party.ts).
 * t: 마을끼리, start/end: 파티장 → 파티 (미니게임 시작 · 마을로), g: 같은 미니게임끼리 (sid 가 같을 때만)
 */
type ShellMsg =
  | { s: "t"; d: unknown }
  | { s: "start"; game: string; sid: number; m: number[] }
  | { s: "end"; sid: number }
  | { s: "g"; sid: number; d: unknown };
type MsgFn = (d: unknown, from: number) => void;

let current: GameModule | null = null;
/** 지금 화면의 게임 (도움말용) */
export const currentGame = () => current;
/** 지금 있는 방 번호 (첫 화면이면 null) */
let roomCode: string | null = null;
export const currentRoom = () => roomCode;
/** 마을에서 하던 일이 없나 (새 버전으로 바꿔도 되나). 파티 중이거나 미니게임이면 아니다 */
let calm: () => boolean = () => false;
export const townCalm = () => calm();

/**
 * 방에 들어가면 바로 마을. 마을에서 파티를 맺고, 게임장에서 파티장이 고른 미니게임을 파티끼리 한다.
 * 미니게임이 끝나면(파티장이 마을로, 사람이 모자람) 마을로 돌아온다.
 * onLeave: 방을 떠나 첫 화면으로
 */
export function enterTown(room: Room, onLeave: (msgKey: TextKey | null) => void, settingsPanel?: HTMLElement): void {
  let sid = 0;
  /** 지금 미니게임을 같이 하는 자리들 (첫째가 파티장). 마을이면 [] */
  let crew: number[] = [];
  let stop: (() => void) | null = null;
  let onTown: MsgFn | null = null;
  let onGame: MsgFn | null = null;
  let onWorld: ((d: unknown) => void) | null = null;
  let devGrantRow: HTMLDivElement | undefined;
  let stopDevGrantLanguage: (() => void) | undefined;
  if (import.meta.env.DEV && settingsPanel) {
    devGrantRow = document.createElement("div");
    devGrantRow.className = "setting-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn ghost wide";
    const render = () => {
      button.textContent = getLang() === "ko" ? "개발용 · 100만 원 지급" : "開発用・100万コインを受け取る";
    };
    render();
    stopDevGrantLanguage = onLangChange(render);
    button.onclick = () => {
      if (current === TOWN) room.sendWorld({ k: "dev-grant-coins" });
    };
    devGrantRow.append(button);
    settingsPanel.append(devGrantRow);
  }

  const pui = createPartyUi();
  const party = createParty(room, {
    ask: (from, answer) => pui.ask(from, answer),
    say: (k) => pui.toast(k),
    changed: () => {
      pui.bar(party.members(), !crew.length);
      refreshHall(hallState());
      refreshHaunt(hauntState());
    },
  });
  const hallState = () => ({ size: Math.max(1, party.members().length), leader: party.isLeader() });
  /** 귀신의 집은 파티가 없으면 혼자 들어간다 */
  const hauntState = () => ({ size: Math.max(1, party.members().length), leader: !party.members().length || party.isLeader() });

  const mount = (mod: GameModule, ctx: Omit<GameContext, "root" | "menu" | "menuDot" | "calm">) => {
    stop?.();
    calm = () => false;
    onTown = onGame = onWorld = null;
    closeHall();
    closeHaunt();
    current = mod;
    if (import.meta.env.DEV && devGrantRow) devGrantRow.hidden = mod !== TOWN;
    const root = document.createElement("div");
    root.className = "game-root";
    ui.play.replaceChildren(root);
    ui.menuGame.replaceChildren();
    ui.menuBtn.classList.remove("has-dot");
    show("play");
    stop = mod.start({ root, menu: ui.menuGame, menuDot: (on) => ui.menuBtn.classList.toggle("has-dot", on), calm: (fn) => (calm = () => !party.members().length && fn()), ...ctx });
  };

  const startTown = () => {
    crew = [];
    mount(TOWN, {
      isHost: room.isHost,
      me: room.seat,
      send: (d, to) => room.send({ s: "t", d } satisfies ShellMsg, to),
      onMessage: (fn) => (onTown = fn),
      peers: () => [...room.peers],
      world: { send: (d) => room.sendWorld(d), onMessage: (fn) => (onWorld = fn) },
      town: {
        party: party.members,
        invite: party.invite,
        openHall: () => openHall({ ...hallState(), pick }),
        openHaunt: () => openHaunt({ ...hauntState(), pick }),
        colors: (c) => pui.paint(c),
      },
    });
    pui.bar(party.members(), true);
  };

  const startGame = (id: string, newSid: number, members: number[]) => {
    const mod = gameOf(id);
    if (!mod) return;
    sid = newSid;
    crew = members;
    const mySid = sid;
    const others = () => crew.filter((s) => s !== room.seat);
    mount(mod, {
      isHost: crew[0] === room.seat,
      me: room.seat,
      send: (d, to) => room.send({ s: "g", sid: mySid, d } satisfies ShellMsg, to ?? others()),
      onMessage: (fn) => (onGame = fn),
      peers: others,
      world: { send: () => {}, onMessage: () => {} },
    });
    pui.bar(party.members(), false);
    ui.back.hidden = crew[0] !== room.seat;
  };

  /** 파티장이 게임장·귀신의 집에서 고름 (귀신의 집은 파티가 없으면 혼자) */
  const pick = (id: string) => {
    const mod = gameOf(id);
    const mates = party.members();
    const alone = !mates.length && !!mod && HAUNTS.includes(mod);
    const members = alone ? [room.seat] : mates;
    if (!mod || (!alone && !party.isLeader()) || !fits(mod, members.length)) return;
    const next = sid + 1;
    if (!alone) room.send({ s: "start", game: id, sid: next, m: members } satisfies ShellMsg, members.filter((s) => s !== room.seat));
    startGame(id, next, members);
  };

  /** 파티장: 모두 마을로 */
  const end = () => {
    if (!crew.length || crew[0] !== room.seat) return;
    const others = crew.filter((s) => s !== room.seat);
    if (others.length) room.send({ s: "end", sid } satisfies ShellMsg, others);
    startTown();
  };

  room.onMessage = (raw, from) => {
    if (!raw || typeof raw !== "object") return;
    const m = raw as ShellMsg;
    if (m.s === "t") onTown?.(m.d, from);
    else if (m.s === "g") {
      if (m.sid === sid && crew.includes(from)) onGame?.(m.d, from);
    } else if (m.s === "start") {
      const members = party.members();
      if (from === members[0] && Array.isArray(m.m) && m.m.includes(room.seat) && typeof m.sid === "number") {
        startGame(m.game, m.sid, m.m.filter((s) => members.includes(s)));
      }
    } else if (m.s === "end") {
      if (crew.length && from === crew[0] && m.sid === sid) startTown();
    } else party.take(m, from);
  };
  room.onWorld = (d) => onWorld?.(d);
  room.onPeerJoin = () => {};
  room.onPeerLeave = (seat) => {
    pui.drop(seat);
    party.peerLeft(seat);
    if (!crew.includes(seat)) return;
    // 미니게임: 파티장이 나가면 마을로, 사람이 모자라면 파티장이 끝낸다
    const leaderLeft = crew[0] === seat;
    crew = crew.filter((s) => s !== seat);
    if (leaderLeft) startTown();
    else if (current && crew.length < minOf(current)) end();
  };

  // 폰 뒤로가기는 페이지를 떠나지 않게 막고, 미니게임 파티장이면 마을로
  // (끊겨서 새로 불러와 이어 들어왔으면 전에 넣은 칸이 그대로 있으니 더 쌓지 않는다)
  if (rejoined() && history.state?.town) history.replaceState({ town: true }, "");
  else history.pushState({ town: true }, "");
  const onPop = () => {
    history.pushState({ town: true }, "");
    end();
  };
  window.addEventListener("popstate", onPop);

  /** 끊겨서 다시 붙는 중이면 그만두기 */
  let stopRejoin: (() => void) | null = null;
  const leave = (msgKey: TextKey | null) => {
    stopRejoin?.();
    stopRejoin = null;
    stop?.();
    stop = null;
    current = null;
    roomCode = null;
    if (import.meta.env.DEV) {
      devGrantRow?.remove();
      stopDevGrantLanguage?.();
    }
    ui.play.replaceChildren();
    ui.menuGame.replaceChildren();
    ui.menuBtn.classList.remove("has-dot");
    pui.reset();
    window.removeEventListener("popstate", onPop);
    history.back();
    room.close();
    onLeave(msgKey);
  };
  // 배포·통신 끊김이면 같은 방에 다시 붙는다 (새 탭에서 들어왔거나 서버가 내보낸 건 첫 화면으로)
  room.onDisconnect = (why) => {
    if (why === "lost") stopRejoin = rejoin(room.code, (gone) => leave(gone ? "err_noRoom" : "disconnected"));
    else leave(why === "elsewhere" ? "elsewhere" : "disconnected");
  };

  ui.roomCode.textContent = roomCode = room.code;
  ui.back.onclick = end;
  ui.leave.onclick = () => leave(null);
  ui.partyLeave.onclick = () => party.leave();
  startTown();
}
