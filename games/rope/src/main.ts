import { CircleQuestionMark, Copy, Gamepad2, LogIn, LogOut, Plus, RotateCcw, Sparkles, Star, Swords, Trophy, Users, X } from "lucide";
import { applyTexts, iconEl, mountIcons, mountSettings, onLangChange } from "@party/ui";
import "./style.css";
import { fx, startGame } from "./game";
import { setMsg, refreshMsg, setupLobby } from "./lobby";
import { ITEM_LOOK } from "./look";
import { t } from "./texts";
import { show, ui } from "./ui";
import type { ItemKind } from "./types";

mountIcons(document, {
  CircleQuestionMark, Copy, Gamepad2, LogIn, LogOut, Plus, RotateCcw, Sparkles, Star, Swords, Trophy, Users, X,
});
mountSettings(ui.corner);

// 도움말의 아이템 목록 (아이콘 + 설명)
const helpItemText: Record<ItemKind, HTMLElement> = {} as Record<ItemKind, HTMLElement>;
for (const kind of Object.keys(ITEM_LOOK) as ItemKind[]) {
  const { color, icon, fill } = ITEM_LOOK[kind];
  const li = document.createElement("li");
  const badge = document.createElement("span");
  badge.className = "item-badge";
  badge.style.background = color;
  badge.append(iconEl(icon, fill ? { fill: "currentColor" } : {}));
  const text = document.createElement("span");
  li.append(badge, text);
  ui.helpItems.append(li);
  helpItemText[kind] = text;
}

function applyLang() {
  const tx = t();
  applyTexts(document, tx);
  document.title = tx.title;
  for (const kind of Object.keys(helpItemText) as ItemKind[]) helpItemText[kind].textContent = tx[`help_${kind}`];
  fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");
  refreshMsg();
}
applyLang();
onLangChange(applyLang);

setupLobby((room) => {
  show("game");
  startGame(room, (msgKey) => {
    setMsg(msgKey);
    show("lobby");
  });
});

ui.helpBtn.onclick = () => (ui.help.hidden = false);
ui.helpClose.onclick = () => (ui.help.hidden = true);
ui.help.onclick = (e) => {
  if (e.target === ui.help) ui.help.hidden = true;
};
