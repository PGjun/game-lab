import { Footprints, Gamepad2, Nut, Split, Star, Sun, Swords, Target, Wind } from "lucide";
import { helpIconList, helpSection, type GameModule } from "@party/ui";
import { startDodge } from "./play";
import { t } from "./texts";

export const dodge: GameModule = {
  id: "dodge",
  name: { ko: "도토리 피구", ja: "どんぐりドッジ" },
  desc: { ko: "한 명은 던지고, 한 명은 피해요", ja: "ひとりがなげて、ひとりがよける" },
  icon: Target,
  color: "#e0864c",
  start: startDodge,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.key_move, tx.key_dodge, tx.key_throw, tx.touch]);
    helpSection(el, Swords, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4]);
    helpIconList(el, Footprints, tx.moves, [
      { icon: Nut, color: "#c48b55", text: tx.m_nut },
      { icon: Sun, color: "#ffb27d", text: tx.m_big },
      { icon: Split, color: "#7cc8ff", text: tx.m_fan },
      { icon: Wind, color: "#86dbad", text: tx.m_dash },
      { icon: Star, color: "#f2b53a", fill: true, text: tx.m_star },
    ]);
  },
};
