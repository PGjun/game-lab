import { Apple, Bike, ChevronsUp, Droplets, Gamepad2, Mountain, Swords, TreePine } from "lucide";
import { helpIconList, helpSection, type GameModule } from "@party/ui";
import { startBike } from "./play";
import { t } from "./texts";

export const bike: GameModule = {
  id: "bike",
  name: { ko: "두 바퀴", ja: "ふたりのり" },
  desc: { ko: "한 명은 핸들, 한 명은 페달", ja: "ひとりはハンドル、ひとりはペダル" },
  icon: Bike,
  color: "#4fae7e",
  start: startBike,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.key_steer, tx.key_pedal]);
    helpSection(el, Swords, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4]);
    helpIconList(el, TreePine, tx.road, [
      { icon: Mountain, color: "#8f877d", text: tx.o_rock },
      { icon: TreePine, color: "#b07a45", text: tx.o_log },
      { icon: Droplets, color: "#7cc8ff", text: tx.o_puddle },
      { icon: ChevronsUp, color: "#f2b53a", text: tx.o_boost },
      { icon: Apple, color: "#e85d6a", text: tx.o_apple },
    ]);
  },
};
