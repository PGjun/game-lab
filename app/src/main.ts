import {
  ArrowLeft, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Plus, Users, X,
} from "lucide";
import { applyTexts, getLang, mountIcons, mountSettings, onLangChange } from "@party/ui";
import "./style.css";
import { refreshMsg, setMsg, setupHome } from "./home";
import { refreshList } from "./list";
import { currentGame, enterRoom } from "./party";
import { t } from "./texts";
import { show, ui } from "./ui";

mountIcons(document, { ArrowLeft, CircleQuestionMark, Copy, DoorOpen, House, LogIn, Plus, Users, X });
mountSettings(ui.corner);

function renderHelp() {
  const game = currentGame();
  if (!game) return;
  ui.helpTitle.textContent = game.name[getLang()];
  ui.helpContent.replaceChildren();
  game.help(ui.helpContent);
}

function applyLang() {
  const tx = t();
  applyTexts(document.body, tx);
  document.title = tx.title;
  refreshMsg();
  refreshList();
  if (!ui.help.hidden) renderHelp();
}
applyLang();
onLangChange(applyLang);

setupHome((room) =>
  enterRoom(room, (msgKey) => {
    setMsg(msgKey);
    show("home");
  }),
);

ui.helpBtn.onclick = () => {
  renderHelp();
  ui.help.hidden = false;
};
ui.helpClose.onclick = () => (ui.help.hidden = true);
ui.help.onclick = (e) => {
  if (e.target === ui.help) ui.help.hidden = true;
};
