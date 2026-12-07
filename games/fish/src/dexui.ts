import { getLang } from "@party/ui";
import { loadDex } from "./dex";
import { fishCanvas } from "./fishart";
import { SPECIES } from "./fishes";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { FishView } from "./view";

/** 도감 창: 잡아 본 물고기와 가장 큰 크기 (못 잡은 건 그림자 + 등급) */
export function createDex(v: FishView, panels: Panels) {
  const render = () => {
    const dex = loadDex();
    const lang = getLang();
    const tx = t();
    v.dexCount.textContent = `${Object.keys(dex).length}/${SPECIES.length}`;
    v.dexGrid.replaceChildren(
      ...SPECIES.map((s, i) => {
        const got = dex[i] !== undefined;
        const cell = document.createElement("div");
        cell.className = got ? "dex-cell" : "dex-cell none";
        const name = document.createElement("span");
        name.textContent = got ? s.name[lang] : "???";
        const best = document.createElement("small");
        best.textContent = got ? `${dex[i]}cm` : tx[`r${s.rarity}` as "r0"];
        cell.append(fishCanvas(i, 80, 40, !got), name, best);
        return cell;
      }),
    );
  };
  return {
    open() {
      render();
      panels.open(v.dexPanel);
    },
    refresh: () => !v.dexPanel.hidden && render(),
  };
}
