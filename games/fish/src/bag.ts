import { ArrowDownToLine, Coins, Megaphone, Waves } from "lucide";
import { iconEl } from "@party/ui";
import { itemCanvas, priceTag, rarityTag } from "./cards";
import { itemColor, itemName } from "./catalog";
import { itemPrice, type Save } from "./economy";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { Catch } from "./types";
import type { FishView } from "./view";

/** 가방 칸 하나 (가방: 크기와 값, 상점 팔기: 값) */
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
  dot.style.setProperty("--c", itemColor(c));
  const coins = document.createElement("small");
  coins.append(iconEl(Coins), String(price ?? itemPrice(c)));
  b.append(dot, itemCanvas(c, 58, 30));
  if (price === undefined) {
    const size = document.createElement("small");
    size.textContent = `${c.size}cm`;
    b.append(size);
  }
  b.append(coins);
  return b;
}

/** 가방 창: 칸을 누르면 아래에 자세히 (자랑 · 놓아주기, 물고기는 버리기: 펫이 먹는다). 서버가 하고, 바뀐 저장이 오면 refresh */
export function createBag(v: FishView, save: Save, panels: Panels, on: { brag(c: Catch): void; release(i: number): void }) {
  let pick = -1;

  const detail = () => {
    const c = save.bag[pick];
    v.bagDetail.hidden = !c;
    if (!c) return;
    const tx = t();
    const art = document.createElement("div");
    art.className = "detail-art";
    art.setAttribute("aria-hidden", "true");
    art.append(itemCanvas(c, 44, 28));
    const info = document.createElement("div");
    info.className = "detail-info";
    const name = document.createElement("b");
    name.className = "card-name";
    name.textContent = itemName(c);
    const size = document.createElement("span");
    size.className = "card-size";
    size.textContent = `${c.size}cm`;
    const tags = document.createElement("div");
    tags.className = "tags";
    tags.append(rarityTag(c), priceTag(c));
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
    const fish = !c.bug && !c.find;
    free.append(iconEl(fish ? ArrowDownToLine : Waves), fish ? tx.drop : tx.release);
    free.onclick = () => {
      on.release(pick);
      pick = -1;
      free.disabled = brag.disabled = true;
    };
    btns.append(brag, free);
    v.bagDetail.replaceChildren(art, info, btns);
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
