import { ArrowDownToLine, Coins, Megaphone, Waves } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { itemCanvas, priceTag, rarityTag } from "./cards";
import { itemColor, itemName } from "./catalog";
import { decoCanvas } from "./decoart";
import { CROPS } from "./crops";
import { DECO_KINDS } from "./decos";
import { DECOS } from "./shop";
import { bagUsed, itemPrice, type Save } from "./economy";
import { cropArt, drawPlant, drawSeedPacket } from "./gardenart";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { Catch } from "./types";
import type { FishView } from "./view";

type FarmSlot = { kind: "structure" | "seed" | "produce"; id: number };

export function farmCanvas(item: FarmSlot, color: number): HTMLCanvasElement {
  if (item.kind === "structure") return decoCanvas(item.id, 44, 30, color);
  const canvas = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  canvas.width = 44 * dpr;
  canvas.height = 30 * dpr;
  canvas.style.width = "44px";
  canvas.style.height = "30px";
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 22 * dpr, 18 * dpr);
  if (item.kind === "seed") {
    ctx.scale(1.65, 1.65);
    drawSeedPacket(ctx, item.id, 0, 2);
  } else {
    ctx.scale(0.74, 0.74);
    drawPlant(ctx, cropArt[item.id], 3, 0, 0, true);
  }
  return canvas;
}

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

/** 가방 칸을 고르면 물건에 맞는 행동을 아래에 보여 준다. */
export function createBag(v: FishView, save: Save, panels: Panels, on: {
  brag(c: Catch): void; release(i: number): void; place(kind: number): boolean;
  color(): number; seed(): number | null; holdSeed(crop: number | null): void;
}) {
  let pick = -1;
  let farmSlots: FarmSlot[] = [];
  const farmName = (item: FarmSlot) => {
    const lang = getLang();
    if (item.kind === "structure") return DECOS[item.id][lang];
    const name = CROPS[item.id][lang];
    return item.kind === "seed" ? `${name} ${t().seeds}` : name;
  };

  const detail = () => {
    const c = save.bag[pick];
    const item = farmSlots[pick - save.bag.length];
    v.bagDetail.hidden = !c && !item;
    if (item) {
      const art = document.createElement("div");
      art.className = "detail-art";
      art.append(farmCanvas(item, on.color()));
      const info = document.createElement("div");
      info.className = "detail-info";
      const name = document.createElement("b");
      name.className = "card-name";
      name.textContent = farmName(item);
      info.append(name);
      const actions = document.createElement("div");
      actions.className = "detail-btns";
      if (item.kind === "produce") {
        const price = document.createElement("span");
        price.className = "card-size";
        price.append(iconEl(Coins), String(CROPS[item.id].sale));
        info.append(price);
      } else {
        const action = document.createElement("button");
        action.className = "btn small";
        const holding = on.seed() === item.id;
        action.textContent = item.kind === "seed" ? (holding ? t().stowSeed : t().holdSeed) : t().act_place;
        action.onclick = () => {
          if (item.kind === "seed") on.holdSeed(holding ? null : item.id);
          else if (!on.place(item.id)) return;
          panels.close();
        };
        actions.append(action);
      }
      v.bagDetail.replaceChildren(art, info, actions);
      return;
    }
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
    const repeat = (kind: FarmSlot["kind"], id: number, n: number) => Array.from({ length: n }, () => ({ kind, id }));
    farmSlots = [
      ...DECO_KINDS.flatMap((_, id) => repeat("structure", id, save.decos[id] ?? 0)),
      ...CROPS.flatMap((_, id) => repeat("seed", id, save.seeds[id] ?? 0)),
      ...CROPS.flatMap((_, id) => repeat("produce", id, save.produce[id] ?? 0)),
    ];
    const used = bagUsed(save);
    v.bagTitleCount.textContent = `${used}/${save.bagMax}`;
    const cells: HTMLElement[] = [];
    for (let i = 0; i < Math.max(save.bagMax, used); i++) {
      const item = farmSlots[i - save.bag.length];
      const s = item ? document.createElement("button") : slotEl(save.bag[i]);
      if (item) {
        s.className = "slot";
        s.setAttribute("aria-label", farmName(item));
        const label = document.createElement("small");
        label.textContent = farmName(item);
        s.append(farmCanvas(item, on.color()), label);
      }
      if (item || save.bag[i]) {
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
