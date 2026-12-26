import {
  ArrowDownToLine, ArrowLeft, CircleQuestionMark, Copy, DoorOpen, House, KeyRound, LogIn, Menu, Plus, RefreshCw, Settings,
  TriangleAlert, UserRound, X,
} from "lucide";
import { applyTexts, mountIcons, mountSettings, onLangChange } from "@party/ui";
import "./style.css";
import { greetAccount, refreshAccount, setupAccount } from "./accountui";
import { refreshHall } from "./hall";
import { refreshHaunt } from "./haunt";
import { refreshMsg, setMsg, setupHome } from "./home";
import { drawRecent, refreshRecent } from "./recentui";
import { t } from "./texts";
import { renew, showRejoin, takeRejoin } from "./rejoin";
import { currentGame, currentRoom, enterTown, townCalm } from "./town";
import { copyText, show, ui } from "./ui";
import { watchUpdate } from "./update";

const settings = mountSettings();
// 방 번호 · 나가기는 설정 창 안에 (방에 있을 때만 보인다), 그 아래 계정 코드. 내 닉네임은 마을의 내 정보 창에
settings.panel.append(ui.roomRows);
const account = setupAccount(settings.panel);
mountIcons(document, {
  ArrowDownToLine, ArrowLeft, CircleQuestionMark, Copy, DoorOpen, House, KeyRound, LogIn, Menu, Plus, RefreshCw, Settings,
  TriangleAlert, UserRound, X,
});

// 오른쪽 위 메뉴: 게임이 넣는 줄 · 가이드 · 설정. 줄을 고르거나 밖을 누르면 닫힌다
const showMenu = (open: boolean) => {
  ui.menuPop.hidden = !open;
  ui.menuBtn.setAttribute("aria-expanded", String(open));
};
ui.menuBtn.onclick = () => showMenu(ui.menuPop.hidden);
ui.menuPop.addEventListener("click", (e) => {
  if ((e.target as Element).closest(".menu-item")) showMenu(false);
});
document.addEventListener("pointerdown", (e) => {
  if (!ui.menuPop.hidden && !ui.corner.contains(e.target as Node)) showMenu(false);
});
ui.settingsBtn.onclick = ui.titleSettings.onclick = () => {
  account.open();
  settings.open();
};

function renderHelp() {
  const game = currentGame();
  if (!game) return;
  ui.helpContent.replaceChildren();
  game.help(ui.helpContent);
}

function applyLang() {
  const tx = t();
  applyTexts(document.body, tx);
  document.title = tx.title;
  refreshMsg();
  refreshAccount();
  drawRecent();
  refreshHall();
  refreshHaunt();
  if (!ui.help.hidden) renderHelp();
}
applyLang();
onLangChange(applyLang);

const home = setupHome((room) =>
  enterTown(room, (msgKey) => {
    setMsg(msgKey);
    show("home");
    void refreshRecent();
  }, import.meta.env.DEV ? settings.panel : undefined),
);

show("home");

// 끊겨서 새로 불러온 페이지면 그 방에 바로 다시 들어간다 (못 들어가면 첫 화면에 까닭)
const again = takeRejoin();
if (again) {
  showRejoin(true, again.renewed ? "updating" : "reconnecting");
  void home.join(again.code).finally(() => showRejoin(false));
} else greetAccount();

void refreshRecent();

// 새 버전이 나오면 한가할 때 스스로 바꾼다: 열린 창이 없고, 마을에서는 하던 일이 없을 때, 첫 화면에서는 입력 중이 아닐 때
watchUpdate(() => {
  if (document.querySelector(".overlay:not([hidden])") || !ui.menuPop.hidden || !ui.ask.hidden) return false;
  if (currentGame()) return townCalm();
  return !ui.create.disabled && !ui.guest.disabled && !ui.code.value && ui.loadPanel.hidden;
}, () => renew(currentRoom()));

ui.helpBtn.onclick = () => {
  renderHelp();
  ui.help.hidden = false;
  ui.helpContent.scrollTop = 0;
};
ui.helpClose.onclick = () => (ui.help.hidden = true);
ui.help.onclick = (e) => {
  if (e.target === ui.help) ui.help.hidden = true;
};

ui.leave.addEventListener("click", settings.close);
ui.copy.onclick = () => copyText(ui.copy, ui.roomCode.textContent ?? "");
