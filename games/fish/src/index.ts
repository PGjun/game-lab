import { Award, Fish, Gamepad2, Swords } from "lucide";
import { helpSection, type GameModule } from "@party/ui";
import { startFish } from "./play";
import { t } from "./texts";

export const fish: GameModule = {
  id: "fish",
  name: { ko: "느긋한 낚시", ja: "のんびりつり" },
  desc: { ko: "해 질 때까지 낚고 자랑해요", ja: "日がしずむまでつって見せあう" },
  icon: Fish,
  color: "#4a9be0",
  start: startFish,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.key_move, tx.key_cast, tx.key_hook, tx.key_ring]);
    helpSection(el, Swords, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4]);
    helpSection(el, Award, tx.awards, [tx.aw_count, tx.aw_big, tx.aw_rare, tx.aw_kinds]);
  },
};
