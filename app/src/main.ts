import {
  ArrowLeft, Check, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Menu, Plus, Settings, X,
} from "lucide";
import { applyTexts, iconEl, mountIcons, mountSettings, onLangChange } from "@party/ui";
import "./style.css";
import { refreshHall } from "./hall";
import { refreshMsg, setMsg, setupHome } from "./home";
import { drawRecent, refreshRecent } from "./recentui";
import { t } from "./texts";
import { showRejoin, takeRejoin } from "./rejoin";
import { currentGame, enterTown } from "./town";
import { show, ui } from "./ui";

const settings = mountSettings();
// 방 번호 · 나가기는 설정 창 안에 (방에 있을 때만 보인다)
settings.panel.append(ui.roomRows);
mountIcons(document, { ArrowLeft, Check, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Menu, Plus, Settings, X });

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
ui.settingsBtn.onclick = settings.open;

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
  drawRecent();
  refreshHall();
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

// 끊겨서 새로 불러온 페이지면 그 방에 바로 다시 들어간다 (못 들어가면 첫 화면에 까닭)
const again = takeRejoin();
if (again) {
  showRejoin(true);
  void home.join(again).finally(() => showRejoin(false));
}

void refreshRecent();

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
ui.copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(ui.roomCode.textContent ?? "");
  } catch {
    return;
  }
  ui.copy.replaceChildren(iconEl(Check));
  setTimeout(() => ui.copy.replaceChildren(iconEl(Copy)), 1500);
};
