const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const ui = {
  back: $<HTMLButtonElement>("back"),
  corner: $("corner"),
  helpBtn: $<HTMLButtonElement>("help-btn"),
  home: $("home"),
  create: $<HTMLButtonElement>("create"),
  joinForm: $<HTMLFormElement>("join-form"),
  code: $<HTMLInputElement>("code"),
  msg: $("msg"),
  wait: $("wait"),
  roomCode: $("room-code"),
  copy: $<HTMLButtonElement>("copy"),
  cancel: $<HTMLButtonElement>("cancel"),
  list: $("list"),
  listCode: $("list-code"),
  games: $("games"),
  listNote: $("list-note"),
  leave: $<HTMLButtonElement>("leave"),
  play: $("play"),
  help: $("help"),
  helpTitle: $("help-title"),
  helpContent: $("help-content"),
  helpClose: $<HTMLButtonElement>("help-close"),
};

export type Screen = "home" | "wait" | "list" | "play";

/** 화면 하나만 보이게. 뒤로 버튼은 게임 중 방장만, 도움말은 게임 중에만. */
export function show(screen: Screen, isHost = false): void {
  ui.home.hidden = screen !== "home";
  ui.wait.hidden = screen !== "wait";
  ui.list.hidden = screen !== "list";
  ui.play.hidden = screen !== "play";
  ui.back.hidden = !(screen === "play" && isHost);
  ui.helpBtn.hidden = screen !== "play";
  ui.help.hidden = true;
}
