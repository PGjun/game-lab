import { iconEl } from "@party/ui";
import { Check, Copy } from "lucide";
import { titleBackdrop } from "./title-backdrop";
import { titleMusic } from "./title-music";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const ui = {
  back: $<HTMLButtonElement>("back"),
  corner: $("corner"),
  menuBtn: $<HTMLButtonElement>("menu-btn"),
  titleSettings: $<HTMLButtonElement>("title-settings"),
  menuPop: $("menu-pop"),
  menuGame: $("menu-game"),
  helpBtn: $<HTMLButtonElement>("help-btn"),
  settingsBtn: $<HTMLButtonElement>("settings-btn"),
  home: $("home"),
  titleBg: $<HTMLCanvasElement>("title-bg"),
  homePanel: $("home-panel"),
  guestPanel: $("guest-panel"),
  guest: $<HTMLButtonElement>("guest"),
  loadPanel: $<HTMLFormElement>("load-panel"),
  loadBack: $<HTMLButtonElement>("load-back"),
  acctInput: $<HTMLInputElement>("acct-input"),
  acctWarn: $("acct-warn"),
  acctGo: $<HTMLButtonElement>("acct-go"),
  acctMsg: $("acct-msg"),
  acctLink: $<HTMLButtonElement>("acct-link"),
  acctToast: $("acct-toast"),
  acctRows: $("acct-rows"),
  acctShow: $<HTMLButtonElement>("acct-show"),
  acctRenew: $<HTMLButtonElement>("acct-renew"),
  acctCodeShow: $("acct-code-show"),
  acctCode: $("acct-code"),
  acctCopy: $<HTMLButtonElement>("acct-copy"),
  acctNote: $("acct-note"),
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
  nickRow: $("nick-row"),
  nickName: $("nick-name"),
  nickEdit: $<HTMLButtonElement>("nick-edit"),
  roomRows: $("room-rows"),
  roomCode: $("room-code"),
  copy: $<HTMLButtonElement>("copy"),
  leave: $<HTMLButtonElement>("leave"),
  help: $("help"),
  helpContent: $("help-content"),
  helpClose: $<HTMLButtonElement>("help-close"),
  reconnect: $("reconnect"),
};

/** 글을 복사하고 버튼 아이콘을 잠깐 체크로 (방 번호·계정 코드) */
export async function copyText(btn: HTMLButtonElement, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    return;
  }
  btn.replaceChildren(iconEl(Check));
  setTimeout(() => btn.replaceChildren(iconEl(Copy)), 1500);
}

export type Screen = "home" | "play";

/**
 * 화면 하나만 보이게. 메뉴의 가이드·방 줄은 방에 있을 때만, 뒤로(마을로) 버튼은 따로 켠다. 마을 배경은 첫 화면에서만.
 * 첫 화면은 메뉴 대신 설정 버튼 (메뉴에 설정뿐이라)
 */
export function show(screen: Screen): void {
  ui.home.hidden = screen !== "home";
  ui.titleSettings.hidden = screen !== "home";
  ui.menuBtn.hidden = screen === "home";
  ui.menuPop.hidden = true;
  ui.menuBtn.setAttribute("aria-expanded", "false");
  titleBackdrop(ui.titleBg, screen === "home");
  titleMusic(screen === "home");
  ui.play.hidden = screen !== "play";
  ui.back.hidden = true;
  ui.helpBtn.hidden = screen !== "play";
  ui.roomRows.hidden = screen !== "play";
  ui.nickRow.hidden = screen !== "play" || !ui.nickName.textContent;
  ui.help.hidden = true;
  ui.hall.hidden = true;
}
