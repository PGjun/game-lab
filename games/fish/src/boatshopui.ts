import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { drawBoatBack, drawBoatFront } from "./boat";
import type { ShownBoat } from "./boatctl";
import { BOAT_KINDS, RENT_PRICE, RETIRED_BOAT } from "./boats";
import { FURN_DECO } from "./decos";
import { FURN, SHIP_FIRST, type Look } from "./ships";
import { bagFull, goodsPrice, type Goods, type Save } from "./economy";
import { furnCanvas } from "./furnart";
import type { Panels } from "./panels";
import { createSell } from "./sellui";
import { BOATS, FURN_NAMES } from "./shop";
import { t } from "./texts";
import type { WorldIn } from "./types";
import type { FishView } from "./view";

const ICON = 46;

/** 배 그림 (가게 줄 왼쪽 동그라미 안에 맞춰서) */
function boatIcon(kind: number, look?: Look): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = ICON * dpr;
  c.style.width = c.style.height = `${ICON}px`;
  const ctx = c.getContext("2d")!;
  const hw = BOAT_KINDS[kind].hw;
  const ship = kind >= SHIP_FIRST;
  const k = ((ship ? 44 / (2 * hw) : 40 / (110 * BOAT_KINDS[kind].art))) * dpr;
  ctx.setTransform(k, 0, 0, k, (ICON / 2) * dpr, (ICON / 2 + (ship ? 14 : 8)) * dpr);
  const b: ShownBoat = { id: 0, kind, owner: -1, x: 0, y: 0, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false, ship: look ? { look, lv: 0 } : undefined };
  drawBoatBack(ctx, b, 0);
  drawBoatFront(ctx, b, 0);
  return c;
}

function coinBtn(price: number): HTMLButtonElement {
  const b = document.createElement("button");
  b.className = "btn mint";
  b.append(iconEl(Coins), String(price));
  return b;
}

/**
 * 배 가게 창: 배 (통통배 한 번 빌리기 · 배 사기 · 산 배 적용/해제) · 내부 (선실 가구 사기) · 팔기 (가방의 모든 물건, sellui.ts).
 * 적용한 배는 물가 어디서든 띄운다. 셈은 서버가 한다 (빌리기는 배 목록이, 사기·적용은 저장이 바뀌어 오면 refresh 로 다시 그린다)
 */
export function createBoatShop(
  v: FishView,
  save: Save,
  panels: Panels,
  color: () => number,
  send: (m: WorldIn) => void,
  on: { rent(): void; use(kind: number): void; buy(g: Goods): void; out(): boolean; dress(kind: number): void },
) {
  let tab: "boat" | "furn" | "sell" = "boat";
  const sell = createSell({ grid: v.boatShopSellGrid, sum: v.boatShopSellSum, all: v.boatShopSellAll, go: v.boatShopSellGo }, save, color, send);
  const tabs = [...v.boatShopTabs.querySelectorAll<HTMLButtonElement>("button")];
  const row = (icon: HTMLCanvasElement, name: string, fx: string, btn: HTMLButtonElement) => {
    const r = document.createElement("div");
    r.className = "buy-row";
    const ic = document.createElement("span");
    ic.className = "buy-icon";
    ic.append(icon);
    const text = document.createElement("span");
    text.className = "buy-text";
    const b = document.createElement("b");
    b.textContent = name;
    const s = document.createElement("small");
    s.textContent = fx;
    text.append(b, s);
    r.append(ic, text, btn);
    return r;
  };

  const go = (b: HTMLButtonElement, f: () => void) => {
    b.onclick = () => {
      f();
      panels.close();
    };
  };

  const render = () => {
    const tx = t();
    const lang = getLang();
    const out = on.out();
    v.boatShopCoins.textContent = String(save.coins);
    for (const b of tabs) {
      b.classList.toggle("on", b.dataset.tab === tab);
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    }
    v.boatShopList.hidden = tab === "sell";
    v.boatShopSell.hidden = tab !== "sell";
    if (tab === "sell") return sell.render();

    const rent = coinBtn(RENT_PRICE);
    rent.disabled = out || save.coins < RENT_PRICE;
    go(rent, on.rent);
    const rows: HTMLElement[] = [];
    if (tab === "boat") rows.push(row(boatIcon(0), tx.rentBoat, tx.rentOnce, rent));

    if (tab === "boat") BOAT_KINDS.forEach((k, i) => {
      if (i === RETIRED_BOAT) return;
      const fx = tx.seatsN.replace("{n}", String(k.seats)) + (i === 1 ? ` · ${tx.fast}` : "");
      let btn: HTMLButtonElement;
      if (save.boats.includes(i)) {
        const used = save.boat === i;
        btn = document.createElement("button");
        btn.className = used ? "btn ghost" : "btn";
        btn.textContent = used ? tx.boatUnuse : tx.boatUse;
        btn.onclick = () => {
          btn.disabled = true;
          on.use(used ? -1 : i);
        };
        if (i >= SHIP_FIRST) {
          const dress = document.createElement("button");
          dress.className = "btn";
          dress.textContent = tx.dressBtn;
          dress.disabled = out;
          dress.onclick = () => on.dress(i);
          const box = document.createElement("span");
          box.className = "buy-btns";
          box.append(dress, btn);
          btn = box as unknown as HTMLButtonElement;
        }
      } else {
        const g: Goods = { kind: "boat", boat: i };
        const price = goodsPrice(save, g) ?? 0;
        btn = coinBtn(price);
        btn.disabled = save.coins < price;
        btn.onclick = () => {
          btn.disabled = true;
          on.buy(g);
        };
      }
      rows.push(row(boatIcon(i, i >= SHIP_FIRST && save.boats.includes(i) ? save.ships[i - SHIP_FIRST]?.look : undefined), BOATS[i][lang], fx, btn));
    });
    // 선실 가구: 장식품처럼 가방에 담긴다 (놓기는 선실 안에서)
    if (tab === "furn") FURN.forEach((f, i) => {
      const g: Goods = { kind: "deco", deco: FURN_DECO + i };
      const price = goodsPrice(save, g);
      const have = save.decos[FURN_DECO + i] ?? 0;
      const only = f.only >= 0 ? BOATS[SHIP_FIRST + f.only][lang] : "";
      const fx = [f.fish ? tx.fishN.replace("{n}", String(f.fish)) : "", only, have ? `${tx.have} ${have}` : ""].filter(Boolean).join(" · ");
      let btn: HTMLButtonElement;
      if (price === null) {
        btn = document.createElement("button");
        btn.className = "btn ghost";
        btn.textContent = bagFull(save) ? tx.act_full : tx.max;
        btn.disabled = true;
      } else {
        btn = coinBtn(price);
        btn.disabled = save.coins < price;
        btn.onclick = () => {
          btn.disabled = true;
          on.buy(g);
        };
      }
      rows.push(row(furnCanvas(i, 44, 30), FURN_NAMES[i][lang], fx, btn));
    });
    v.boatShopList.replaceChildren(...rows);
  };

  for (const b of tabs) {
    b.onclick = () => {
      tab = b.dataset.tab === "sell" ? "sell" : b.dataset.tab === "furn" ? "furn" : "boat";
      sell.reset();
      render();
    };
  }

  return {
    open() {
      tab = "boat";
      sell.reset();
      render();
      panels.open(v.boatShopPanel);
    },
    /** 새 저장이 왔거나 거절됨 */
    refresh() {
      sell.reset();
      if (!v.boatShopPanel.hidden) render();
    },
  };
}
