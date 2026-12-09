import { Backpack, Coins, FishingRod, Worm, type IconNode } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { slotEl } from "./bag";
import { decoCanvas } from "./decoart";
import { DECO_KINDS, GARDEN_DECO } from "./decos";
import { bagFull, goodsPrice, itemPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { DECOS, RODS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

export function coinBtn(price: number, cls = "btn mint"): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = cls;
  b.append(iconEl(Coins), String(price));
  return b;
}

/**
 * 냥이 상점 창: 팔기(골라서) · 사기(낚싯대 · 가방 · 미끼 · 장식품). 머리 장식은 옷가게 (costumeui.ts)
 * 셈은 서버가 한다: 누르면 on.* 로 보내고, 바뀐 저장이 오면 refresh 로 다시 그린다
 */
export function createShop(
  v: FishView,
  save: Save,
  panels: Panels,
  on: { sell(picks: number[]): void; buy(g: Goods): void; thanks(): void },
) {
  let tab: "sell" | "buy" = "sell";
  const picks = new Set<number>();

  const renderSell = () => {
    const tx = t();
    const cells = save.bag.map((c, i) => {
      const s = slotEl(c, itemPrice(c));
      if (picks.has(i)) s.classList.add("on");
      s.onclick = () => {
        if (picks.has(i)) picks.delete(i);
        else picks.add(i);
        renderSell();
      };
      return s;
    });
    if (!cells.length) {
      const e = document.createElement("p");
      e.className = "slots-empty";
      e.textContent = tx.empty;
      v.sellGrid.replaceChildren(e);
    } else v.sellGrid.replaceChildren(...cells);
    const sum = [...picks].reduce((a, i) => a + itemPrice(save.bag[i]), 0);
    v.sellSum.replaceChildren(...(picks.size ? [iconEl(Coins), String(sum)] : [tx.pick]));
    v.sellGo.disabled = !picks.size;
    v.sellAll.disabled = !save.bag.length;
  };
  v.sellAll.onclick = () => {
    if (picks.size === save.bag.length) picks.clear();
    else save.bag.forEach((_, i) => picks.add(i));
    renderSell();
  };
  v.sellGo.onclick = () => {
    if (!picks.size) return;
    on.sell([...picks]);
    picks.clear();
    on.thanks();
    render();
  };

  const row = (icon: IconNode | HTMLElement, name: string, fx: string, btn: HTMLButtonElement) => {
    const r = document.createElement("div");
    r.className = "buy-row";
    const ic = document.createElement("span");
    ic.className = "buy-icon";
    ic.append(icon instanceof HTMLElement ? icon : iconEl(icon));
    const text = document.createElement("span");
    text.className = "buy-text";
    const b = document.createElement("b");
    b.textContent = name;
    text.append(b);
    if (fx) {
      const s = document.createElement("small");
      s.textContent = fx;
      text.append(s);
    }
    r.append(ic, text, btn);
    return r;
  };

  /** 사기 버튼: 값이 없으면 "최고", 돈이 모자라면 못 누름 */
  const buyBtn = (g: Goods) => {
    const price = goodsPrice(save, g);
    if (price === null) {
      const b = document.createElement("button");
      b.className = "btn ghost";
      b.textContent = g.kind === "deco" && bagFull(save) ? t().act_full : t().max;
      b.disabled = true;
      return b;
    }
    const b = coinBtn(price);
    b.disabled = save.coins < price;
    b.onclick = () => {
      b.disabled = true;
      on.buy(g);
      on.thanks();
    };
    return b;
  };

  const renderBuy = () => {
    const tx = t();
    const lang = getLang();
    const rodName = RODS[Math.min(RODS.length - 1, save.rod + 1)][lang];
    const rows: HTMLElement[] = [
      row(FishingRod, rodName, tx.rod_fx, buyBtn({ kind: "rod" })),
      row(Backpack, tx.bagUp, tx.bag_fx, buyBtn({ kind: "bag" })),
      row(Worm, tx.bait, tx.bait_fx, buyBtn({ kind: "bait" })),
      // 장식품 (가방의 꾸미기에서 놓는다)
      ...DECO_KINDS.slice(0, GARDEN_DECO).map((_, deco) => {
        const n = save.decos[deco] ?? 0;
        return row(decoCanvas(deco, 34, 30), DECOS[deco][lang], n ? `${tx.have} ${n}` : "", buyBtn({ kind: "deco", deco }));
      }),
    ];
    v.shopBuy.replaceChildren(...rows);
  };

  const render = () => {
    v.shopCoins.textContent = String(save.coins);
    v.shopTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    v.shopSell.hidden = tab !== "sell";
    v.shopBuy.hidden = tab !== "buy";
    if (tab === "sell") renderSell();
    else renderBuy();
  };
  v.shopTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
    b.onclick = () => {
      tab = b.dataset.tab as "sell" | "buy";
      render();
    };
  });

  return {
    open() {
      picks.clear();
      tab = save.bag.length ? "sell" : "buy";
      render();
      panels.open(v.shopPanel);
    },
    refresh: () => !v.shopPanel.hidden && render(),
  };
}
