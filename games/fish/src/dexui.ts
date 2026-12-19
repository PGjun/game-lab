import { getLang, iconEl } from "@party/ui";
import { itemCanvas } from "./cards";
import { DEX_LISTS, type DexTab } from "./dex";
import type { Save } from "./economy";
import { RARITY } from "./fishes";
import { DAY_ICONS } from "./hud";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { FishView } from "./view";

/** 도감 창 (물고기 · 곤충 · 줍는 것 탭): 잡아 본 것과 가장 큰 크기 (서버 저장). 등급 · 못 잡은 건 그림자. 물고기·곤충은 나오는 때(아침·낮·저녁·밤)를 못 잡아도 보인다 */
export function createDex(v: FishView, save: Save, panels: Panels) {
  let tab: DexTab = "fish";

  const render = () => {
    const best = save.dex[tab];
    const lang = getLang();
    const tx = t();
    const list = DEX_LISTS[tab];
    v.dexTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    v.dexCount.textContent = `${best.filter((n) => n > 0).length}/${list.length}`;
    v.dexGrid.replaceChildren(
      ...list.map((s, i) => {
        const got = best[i] > 0;
        const cell = document.createElement("div");
        cell.className = got ? "dex-cell" : "dex-cell none";
        const name = document.createElement("span");
        name.textContent = got ? s.name[lang] : "???";
        const size = document.createElement("small");
        size.textContent = got ? `${best[i]}cm` : tx[`r${s.rarity}` as "r0"];
        const dot = document.createElement("span");
        dot.className = "dot-r";
        dot.style.setProperty("--c", RARITY[s.rarity].color);
        cell.append(dot, itemCanvas({ sp: i, bug: tab === "bug", find: tab === "find" }, 80, 40, !got), name, size);
        const when = "when" in s ? s.when : undefined;
        if (tab !== "find") {
          const row = document.createElement("span");
          row.className = "dex-when";
          row.append(...DAY_ICONS.map((icon, p) => iconEl(icon, when && !when.some((w) => w === p) ? { class: "off" } : {})));
          cell.append(row);
        }
        return cell;
      }),
    );
  };
  v.dexTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
    b.onclick = () => {
      tab = b.dataset.tab as DexTab;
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
