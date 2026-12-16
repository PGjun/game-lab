import { getLang } from "@party/ui";
import { BUGS } from "./bugs";
import { itemCanvas } from "./cards";
import { loadDex } from "./dex";
import { RARITY, SPECIES } from "./fishes";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { FishView } from "./view";

/** 도감 창 (물고기 · 곤충 탭): 잡아 본 것과 가장 큰 크기 (등급 · 못 잡은 건 그림자) */
export function createDex(v: FishView, panels: Panels) {
  let bug = false;

  const render = () => {
    const dex = loadDex(bug);
    const lang = getLang();
    const tx = t();
    const list = bug ? BUGS : SPECIES;
    v.dexTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", (b.dataset.tab === "bug") === bug));
    v.dexCount.textContent = `${Object.keys(dex).length}/${list.length}`;
    v.dexGrid.replaceChildren(
      ...list.map((s, i) => {
        const got = dex[i] !== undefined;
        const cell = document.createElement("div");
        cell.className = got ? "dex-cell" : "dex-cell none";
        const name = document.createElement("span");
        name.textContent = got ? s.name[lang] : "???";
        const best = document.createElement("small");
        best.textContent = got ? `${dex[i]}cm` : tx[`r${s.rarity}` as "r0"];
        const dot = document.createElement("span");
        dot.className = "dot-r";
        dot.style.setProperty("--c", RARITY[s.rarity].color);
        cell.append(dot, itemCanvas({ sp: i, bug }, 80, 40, !got), name, best);
        return cell;
      }),
    );
  };
  v.dexTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
    b.onclick = () => {
      bug = b.dataset.tab === "bug";
      render();
    };
  });

  return {
    open() {
      render();
      panels.open(v.dexPanel);
    },
    refresh: () => !v.dexPanel.hidden && render(),
  };
}
