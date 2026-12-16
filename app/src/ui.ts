const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const ui = {
  back: $<HTMLButtonElement>("back"),
  corner: $("corner"),
  menuBtn: $<HTMLButtonElement>("menu-btn"),
  menuPop: $("menu-pop"),
  menuGame: $("menu-game"),
  helpBtn: $<HTMLButtonElement>("help-btn"),
  settingsBtn: $<HTMLButtonElement>("settings-btn"),
  home: $("home"),
  create: $<HTMLButtonElement>("create"),
  joinForm: $<HTMLFormElement>("join-form"),
  code: $<HTMLInputElement>("code"),
  msg: $("msg"),
  recent: $("recent"),
  recentList: $("recent-list"),
  play: $("play"),
  hall: $("hall"),
  hallClose: $<HTMLButtonElement>("hall-close"),
  games: $("games"),
  hallNote: $("hall-note"),
  partyBar: $("party-bar"),
  partyDots: $("party-dots"),
  partyLeave: $<HTMLButtonElement>("party-leave"),
  ask: $("party-ask"),
  askDot: $("ask-dot"),
  askYes: $<HTMLButtonElement>("ask-yes"),
  askNo: $<HTMLButtonElement>("ask-no"),
  toast: $("party-toast"),
  roomRows: $("room-rows"),
  roomCode: $("room-code"),
  copy: $<HTMLButtonElement>("copy"),
  leave: $<HTMLButtonElement>("leave"),
  help: $("help"),
  helpContent: $("help-content"),
  helpClose: $<HTMLButtonElement>("help-close"),
  reconnect: $("reconnect"),
};

export type Screen = "home" | "play";

/** 화면 하나만 보이게. 메뉴의 가이드·방 줄은 방에 있을 때만, 뒤로(마을로) 버튼은 따로 켠다 */
export function show(screen: Screen): void {
  ui.home.hidden = screen !== "home";
  ui.play.hidden = screen !== "play";
  ui.back.hidden = true;
  ui.helpBtn.hidden = screen !== "play";
  ui.roomRows.hidden = screen !== "play";
  ui.help.hidden = true;
  ui.hall.hidden = true;
}
