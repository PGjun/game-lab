import { Backpack, Coins, FishingRod, Worm, type IconNode } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { decoCanvas } from "./decoart";
import { DECO_KINDS, GARDEN_DECO } from "./decos";
import { bagFull, bagUsed, goodsPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { createSell } from "./sellui";
import { DECOS, RODS } from "./shop";
import { t } from "./texts";
import type { WorldIn } from "./types";
import type { FishView } from "./view";

export function coinBtn(price: number, cls = "btn mint"): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = cls;
  b.append(iconEl(Coins), String(price));
  return b;
}

/**
 * 냥이 상점 창: 팔기(가방의 모든 물건, sellui.ts) · 사기(낚싯대 · 가방 · 미끼 · 장식품). 머리 장식은 옷가게 (costumeui.ts)
 * 셈은 서버가 한다: 누르면 on.* 로 보내고, 바뀐 저장이 오면 refresh 로 다시 그린다
 */
export function createShop(
  v: FishView,
  save: Save,
  panels: Panels,
  color: () => number,
  send: (m: WorldIn) => void,
  on: { buy(g: Goods): void; thanks(): void },
) {
  let tab: "sell" | "buy" = "sell";
  const sell = createSell({ grid: v.sellGrid, sum: v.sellSum, all: v.sellAll, go: v.sellGo }, save, color, send, on.thanks);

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
    if (tab === "sell") sell.render();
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
      sell.reset();
      tab = bagUsed(save) ? "sell" : "buy";
      render();
      panels.open(v.shopPanel);
    },
    /** 새 저장이 왔거나 팔기가 거절됨 (언어가 바뀌어도) */
    refresh() {
      sell.reset();
      if (!v.shopPanel.hidden) render();
    },
  };
}
