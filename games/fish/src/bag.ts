import { Coins, Megaphone, Waves } from "lucide";
import { iconEl } from "@party/ui";
import { fishName, priceTag, rarityTag } from "./cards";
import { fishCanvas } from "./fishart";
import { RARITY, SPECIES } from "./fishes";
import type { Panels } from "./panels";
import { writeSave, type Save } from "./save";
import { t } from "./texts";
import type { Catch } from "./types";
import type { FishView } from "./view";

/** 가방 칸 하나 (가방: 크기, 상점 팔기: 값) */
export function slotEl(c: Catch | undefined, price?: number): HTMLButtonElement {
  const b = document.createElement("button");
  if (!c) {
    b.className = "slot empty";
    b.disabled = true;
    return b;
  }
  b.className = "slot";
  const dot = document.createElement("span");
  dot.className = "dot-r";
  dot.style.setProperty("--c", RARITY[SPECIES[c.sp].rarity].color);
  const size = document.createElement("small");
  if (price === undefined) size.textContent = `${c.size}cm`;
  else size.append(iconEl(Coins), String(price));
  b.append(dot, fishCanvas(c.sp, 58, 30), size);
  return b;
}

/** 가방 창: 칸을 누르면 아래에 자세히 (자랑 · 놓아주기) */
export function createBag(v: FishView, save: Save, panels: Panels, on: { brag(c: Catch): void; change(): void }) {
  let pick = -1;

  const detail = () => {
    const c = save.bag[pick];
    v.bagDetail.hidden = !c;
    if (!c) return;
    const tx = t();
    const info = document.createElement("div");
    info.className = "detail-info";
    const name = document.createElement("b");
    name.className = "card-name";
    name.textContent = fishName(c.sp);
    const size = document.createElement("span");
    size.className = "card-size";
    size.textContent = `${c.size}cm`;
    const tags = document.createElement("div");
    tags.className = "tags";
    tags.append(rarityTag(c.sp), priceTag(c));
    info.append(name, size, tags);
    const btns = document.createElement("div");
    btns.className = "detail-btns";
    const brag = document.createElement("button");
    brag.className = "btn small";
    brag.append(iconEl(Megaphone), tx.brag);
    brag.onclick = () => {
      on.brag(c);
      panels.close();
    };
    const free = document.createElement("button");
    free.className = "btn ghost small";
    free.append(iconEl(Waves), tx.release);
    free.onclick = () => {
      save.bag.splice(pick, 1);
      pick = -1;
      writeSave(save);
      on.change();
      render();
    };
    btns.append(brag, free);
    v.bagDetail.replaceChildren(fishCanvas(c.sp, 110, 55), info, btns);
  };

  const render = () => {
    v.bagTitleCount.textContent = `${save.bag.length}/${save.bagMax}`;
    const cells: HTMLElement[] = [];
    for (let i = 0; i < save.bagMax; i++) {
      const s = slotEl(save.bag[i]);
      if (save.bag[i]) {
        if (i === pick) s.classList.add("on");
        s.onclick = () => {
          pick = pick === i ? -1 : i;
          render();
        };
      }
      cells.push(s);
    }
    v.bagGrid.replaceChildren(...cells);
    detail();
  };

  return {
    open() {
      pick = save.bag.length ? save.bag.length - 1 : -1;
      render();
      panels.open(v.bagPanel);
    },
    /** 언어가 바뀌면 열린 창 다시 */
    refresh: () => !v.bagPanel.hidden && render(),
  };
}
