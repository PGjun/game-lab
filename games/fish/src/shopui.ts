import { drawBlob } from "@party/art";
import { Backpack, Coins, FishingRod, Worm, type IconNode } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { slotEl } from "./bag";
import { priceOf } from "./fishes";
import type { Panels } from "./panels";
import { drawHat } from "./props";
import { writeSave, type Save } from "./save";
import { buy, goodsPrice, HATS, RODS, sell, type Goods } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

/** 모자 쓴 내 캐릭터 작은 그림 */
function hatPreview(i: 0 | 1, hat: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = c.height = 46 * dpr;
  c.style.width = c.style.height = "46px";
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.translate(23, 28);
  ctx.scale(1.05, 1.05);
  drawBlob(ctx, { x: 0, y: 0 }, i, 0, { look: { x: 0, y: 0.3 }, me: false });
  drawHat(ctx, { x: 0, y: 0 }, hat, 0);
  return c;
}

function coinBtn(price: number, cls = "btn mint"): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = cls;
  b.append(iconEl(Coins), String(price));
  return b;
}

/** 냥이 상점 창: 팔기(골라서) · 사기(낚싯대 · 가방 · 미끼 · 모자) */
export function createShop(v: FishView, save: Save, me: 0 | 1, panels: Panels, on: { change(): void; thanks(): void }) {
  let tab: "sell" | "buy" = "sell";
  const picks = new Set<number>();

  const renderSell = () => {
    const tx = t();
    const cells = save.bag.map((c, i) => {
      const s = slotEl(c, priceOf(c.sp, c.size));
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
    const sum = [...picks].reduce((a, i) => a + priceOf(save.bag[i].sp, save.bag[i].size), 0);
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
    sell(save, [...picks]);
    picks.clear();
    writeSave(save);
    on.change();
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
      b.textContent = t().max;
      b.disabled = true;
      return b;
    }
    const b = coinBtn(price);
    b.disabled = save.coins < price;
    b.onclick = () => {
      if (!buy(save, g)) return;
      writeSave(save);
      on.change();
      on.thanks();
      render();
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
    ];
    const sub = document.createElement("h3");
    sub.className = "buy-sub";
    sub.textContent = tx.hats;
    rows.push(sub);
    HATS.forEach((h, i) => {
      let btn: HTMLButtonElement;
      if (save.hats.includes(i)) {
        const worn = save.hat === i;
        btn = document.createElement("button");
        btn.className = worn ? "btn ghost" : "btn";
        btn.textContent = worn ? tx.unwear : tx.wear;
        btn.onclick = () => {
          save.hat = worn ? -1 : i;
          writeSave(save);
          on.change();
          renderBuy();
        };
      } else btn = buyBtn({ kind: "hat", hat: i });
      rows.push(row(hatPreview(me, i), h.name[lang], "", btn));
    });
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
