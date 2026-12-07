import { Gamepad2, Sparkles, Spline, Swords } from "lucide";
import { helpIconList, helpSection, type GameModule } from "@party/ui";
import { ITEM_LOOK } from "./look";
import { startRope } from "./play";
import { t } from "./texts";
import type { ItemKind } from "./types";

/** 한 줄: 둘이 털실로 이어져서 밤송이를 잘라요 */
export const rope: GameModule = {
  id: "rope",
  name: { ko: "한 줄", ja: "ひとすじ" },
  desc: { ko: "둘이 줄로 밤송이를 잘라요", ja: "ふたりのひもでイガを切ろう" },
  icon: Spline,
  color: "#ff8fc7",
  start: startRope,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.keys, tx.touch]);
    helpSection(el, Swords, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4]);
    helpIconList(
      el,
      Sparkles,
      tx.items,
      (Object.keys(ITEM_LOOK) as ItemKind[]).map((k) => ({ ...ITEM_LOOK[k], text: tx[`help_${k}`] })),
    );
  },
};
