import {
  ArrowLeft, Check, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Plus, X,
} from "lucide";
import { applyTexts, iconEl, mountIcons, mountSettings, onLangChange } from "@party/ui";
import "./style.css";
import { refreshHall } from "./hall";
import { refreshMsg, setMsg, setupHome } from "./home";
import { t } from "./texts";
import { currentGame, enterTown } from "./town";
import { show, ui } from "./ui";

const settings = mountSettings(ui.corner);
// 방 번호 · 나가기는 설정 창 안에 (방에 있을 때만 보인다)
settings.panel.append(ui.roomRows);
mountIcons(document, { ArrowLeft, Check, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Plus, X });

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
  refreshHall();
  if (!ui.help.hidden) renderHelp();
}
applyLang();
onLangChange(applyLang);

setupHome((room) =>
  enterTown(room, (msgKey) => {
    setMsg(msgKey);
    show("home");
  }, import.meta.env.DEV ? settings.panel : undefined),
);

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
