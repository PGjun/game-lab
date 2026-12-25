import { Fish, Gamepad2, Leaf } from "lucide";
import { helpSection, type GameModule } from "@party/ui";
import { startFish } from "./play";
import { t } from "./texts";

export const fish: GameModule = {
  id: "fish",
  name: { ko: "느긋한 낚시", ja: "のんびりつり" },
  desc: { ko: "같이 낚고, 잡고, 자랑해요", ja: "いっしょにつって、とって、じまん" },
  icon: Fish,
  color: "#4a9be0",
  minPlayers: 1,
  maxPlayers: 20,
  start: startFish,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.key_move, tx.key_act, tx.key_cast, tx.key_hook, tx.key_ring, tx.key_panel]);
    helpSection(el, Leaf, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4, tx.rule5, tx.rule6, tx.rule7, tx.rule8, tx.rule9, tx.rule10, tx.rule11, tx.rule12, tx.rule13, tx.rule14, tx.rule15, tx.rule16, tx.rule17, tx.rule18, tx.rule19, tx.rule20, tx.rule21, tx.rule22, tx.rule23, tx.rule24]);
  },
};
