const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const ui = {
  canvas: $<HTMLCanvasElement>("game"),
  hud: $("hud"),
  hearts: $("hearts"),
  effects: $("effects"),
  score: $("score"),
  corner: $("corner"),
  helpBtn: $<HTMLButtonElement>("help-btn"),
  lobby: $("lobby"),
  create: $<HTMLButtonElement>("create"),
  joinForm: $<HTMLFormElement>("join-form"),
  code: $<HTMLInputElement>("code"),
  msg: $("msg"),
  wait: $("wait"),
  roomCode: $("room-code"),
  copy: $<HTMLButtonElement>("copy"),
  cancel: $<HTMLButtonElement>("cancel"),
  over: $("over"),
  final: $("final"),
  best: $("best"),
  newBest: $("new-best"),
  again: $<HTMLButtonElement>("again"),
  exit: $<HTMLButtonElement>("exit"),
  help: $("help"),
  helpClose: $<HTMLButtonElement>("help-close"),
  helpItems: $("help-items"),
};

type Screen = "lobby" | "wait" | "game";

export function show(screen: Screen): void {
  ui.lobby.hidden = screen !== "lobby";
  ui.wait.hidden = screen !== "wait";
  ui.canvas.hidden = screen !== "game";
  ui.hud.hidden = screen !== "game";
  ui.over.hidden = true;
}
