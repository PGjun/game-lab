import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { CROPS } from "./crops";
import { farmCanvas, slotEl } from "./bag";
import { itemName } from "./catalog";
import { GARDEN_DECO, TENT_DECO } from "./decos";
import { bagFull, COINS_MAX, goodsPrice, itemPrice, supplyStock, type Goods, type Save, type StockKind, type SupplySale } from "./economy";
import type { Panels } from "./panels";
import { DECOS } from "./shop";
import { coinBtn } from "./shopui";
import { t } from "./texts";
import type { WorldIn } from "./types";
import type { FishView } from "./view";

export function createFarmUI(v: FishView, save: Save, panels: Panels, color: () => number, send: (msg: WorldIn) => void) {
  let tab: "buy" | "sell" = "buy";
  const tabs = [...v.supplyTabs.querySelectorAll<HTMLButtonElement>("button")];
  type SaleItem = { kind: "catch" | StockKind; id: number; price: number };
  let saleItems: SaleItem[] = [];
  const picks = new Set<number>();
  let selling = false;
  const button = (price: number | string, label: string, action: () => void, disabled: boolean) => {
    const b = typeof price === "number" ? coinBtn(price) : document.createElement("button");
    b.type = "button";
    if (typeof price === "string") {
      b.className = "btn ghost";
      b.textContent = price;
    } else b.setAttribute("aria-label", `${label} · ${price}`);
    b.disabled = disabled;
    b.onclick = () => {
      v.supplyStatus.textContent = "";
      b.disabled = true;
      action();
    };
    return b;
  };
  const row = (label: string, info: string, action: HTMLButtonElement, icon: HTMLCanvasElement) => {
    const r = document.createElement("div");
    r.className = "buy-row";
    const picture = document.createElement("span");
    picture.className = "buy-icon";
    picture.append(icon);
    const text = document.createElement("span");
    text.className = "buy-text";
    const name = document.createElement("b");
    name.textContent = label;
    text.append(name);
    if (info) {
      const details = document.createElement("small");
      details.textContent = info;
      text.append(details);
    }
    r.append(picture, text, action);
    return r;
  };
  const renderSell = () => {
    const lang = getLang();
    const tx = t();
    saleItems = [
      ...save.bag.map((c, id) => ({ kind: "catch" as const, id, price: itemPrice(c) })),
      ...supplyStock(save).flatMap(({ kind, counts, prices }) => prices.flatMap((price, id) =>
        Array.from({ length: counts[id] ?? 0 }, () => ({ kind, id, price })))),
    ];
    const cells = saleItems.map((item, i) => {
      let cell: HTMLButtonElement;
      let name: string;
      if (item.kind === "catch") {
        const c = save.bag[item.id];
        cell = slotEl(c, item.price);
        name = itemName(c);
      } else {
        cell = document.createElement("button");
        cell.className = "slot";
        name = item.kind === "structure" ? DECOS[item.id][lang] : CROPS[item.id][lang];
        if (item.kind === "seed") name += ` ${tx.seeds}`;
        const label = document.createElement("small");
        label.textContent = name;
        const price = document.createElement("small");
        price.append(iconEl(Coins), String(item.price));
        cell.append(farmCanvas({ kind: item.kind, id: item.id }, color()), label, price);
      }
      cell.type = "button";
      cell.setAttribute("aria-label", `${name} · ${item.price}`);
      cell.setAttribute("aria-pressed", String(picks.has(i)));
      cell.classList.toggle("on", picks.has(i));
      cell.disabled = selling;
      cell.onclick = () => {
        if (picks.has(i)) picks.delete(i);
        else picks.add(i);
        renderSell();
        v.supplySellGrid.querySelectorAll("button")[i]?.focus({ preventScroll: true });
      };
      return cell;
    });
    if (cells.length) v.supplySellGrid.replaceChildren(...cells);
    else {
      const empty = document.createElement("p");
      empty.className = "slots-empty";
      empty.textContent = tx.empty;
      v.supplySellGrid.replaceChildren(empty);
    }
    const total = [...picks].reduce((sum, i) => sum + (saleItems[i]?.price ?? 0), 0);
    v.supplySellSum.replaceChildren(...(picks.size ? [iconEl(Coins), String(total)] : [tx.pick]));
    v.supplySellAll.disabled = selling || !saleItems.length;
    v.supplySellGo.disabled = selling || !picks.size || save.coins + total > COINS_MAX;
  };
  v.supplySellAll.onclick = () => {
    const all = picks.size === saleItems.length;
    picks.clear();
    if (!all) saleItems.forEach((_, i) => picks.add(i));
    renderSell();
  };
  v.supplySellGo.onclick = () => {
    const catches: number[] = [];
    const stock = new Map<string, SupplySale["stock"][number]>();
    for (const i of picks) {
      const item = saleItems[i];
      if (!item) continue;
      const { kind, id } = item;
      if (kind === "catch") catches.push(id);
      else {
        const key = `${kind}:${id}`;
        const line = stock.get(key);
        if (line) line.count++;
        else stock.set(key, { kind, id, count: 1 });
      }
    }
    selling = true;
    v.supplyStatus.textContent = "";
    renderSell();
    send({ k: "supply-sell", catches, stock: [...stock.values()] });
  };
  const renderSupply = () => {
    const lang = getLang();
    const tx = t();
    v.supplyCoins.textContent = String(save.coins);
    for (const b of tabs) {
      const selected = b.dataset.tab === tab;
      b.classList.toggle("on", selected);
      b.setAttribute("aria-pressed", String(selected));
    }
    v.supplySell.hidden = tab !== "sell";
    v.supplyList.hidden = tab !== "buy";
    if (tab === "sell") return renderSell();
    const full = bagFull(save);
    const buyRow = (label: string, count: number, g: Goods, icon: HTMLCanvasElement) => {
      const price = goodsPrice(save, g);
      return row(label, count ? `${tx.have} ${count}` : "", button(full ? tx.act_full : price ?? tx.max, `${label} ${tx.buy}`, () => send({ k: "buy", g }), price === null || save.coins < price), icon);
    };
    const structures = [GARDEN_DECO, TENT_DECO].map((deco) =>
      buyRow(DECOS[deco][lang], save.decos[deco] ?? 0, { kind: "deco", deco }, farmCanvas({ kind: "structure", id: deco }, color())));
    const seeds = CROPS.map((crop, i) => buyRow(`${crop[lang]} ${tx.seeds}`, save.seeds[i] ?? 0, { kind: "seed", crop: i }, farmCanvas({ kind: "seed", id: i }, color())));
    v.supplyList.replaceChildren(...structures, ...seeds);
  };
  for (const b of tabs) b.onclick = () => {
    tab = b.dataset.tab === "sell" ? "sell" : "buy";
    v.supplyStatus.textContent = "";
    renderSupply();
    v.supplyList.scrollTop = 0;
  };
  return {
    refresh() {
      v.supplyStatus.textContent = "";
      picks.clear();
      selling = false;
      if (panels.current() === v.supplyPanel) renderSupply();
    },
    reject(key: string) {
      if (key !== "supply" || panels.current() !== v.supplyPanel) return false;
      picks.clear();
      selling = false;
      renderSupply();
      v.supplyStatus.textContent = t().farmRejected;
      return true;
    },
    supply() {
      tab = "buy";
      picks.clear();
      selling = false;
      renderSupply();
      panels.open(v.supplyPanel);
    },
  };
}
