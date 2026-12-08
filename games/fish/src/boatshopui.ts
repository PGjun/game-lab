import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { drawBoatBack, drawBoatFront } from "./boat";
import type { ShownBoat } from "./boatctl";
import { BOAT_KINDS, RENT_PRICE } from "./boats";
import { goodsPrice, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { BOATS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

const ICON = 46;

/** 배 그림 (가게 줄 왼쪽 동그라미 안에 맞춰서) */
function boatIcon(kind: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = ICON * dpr;
  c.style.width = c.style.height = `${ICON}px`;
  const ctx = c.getContext("2d")!;
  const k = (40 / (110 * BOAT_KINDS[kind].art)) * dpr;
  ctx.setTransform(k, 0, 0, k, (ICON / 2) * dpr, (ICON / 2 + 8) * dpr);
  const b: ShownBoat = { id: 0, kind, owner: -1, x: 0, y: 0, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false };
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
 * 배 가게 창: 통통배 한 번 빌리기 · 배 3종 사기 · 사 둔 배 띄우기.
 * 셈은 서버가 한다 (빌리기·띄우기는 배 목록이, 사기는 저장이 바뀌어 오면 refresh 로 다시 그린다)
 */
export function createBoatShop(
  v: FishView,
  save: Save,
  panels: Panels,
  on: { rent(): void; launch(kind: number): void; buy(g: Goods): void; out(): boolean },
) {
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

    const rent = coinBtn(RENT_PRICE);
    rent.disabled = out || save.coins < RENT_PRICE;
    go(rent, on.rent);
    const rows = [row(boatIcon(0), tx.rentBoat, tx.rentOnce, rent)];

    BOAT_KINDS.forEach((k, i) => {
      const fx = tx.seatsN.replace("{n}", String(k.seats)) + (i === 1 ? ` · ${tx.fast}` : "");
      let btn: HTMLButtonElement;
      if (save.boats.includes(i)) {
        btn = document.createElement("button");
        btn.className = "btn";
        btn.textContent = tx.launch;
        btn.disabled = out;
        go(btn, () => on.launch(i));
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
      rows.push(row(boatIcon(i), BOATS[i][lang], fx, btn));
    });
    v.boatShopList.replaceChildren(...rows);
  };

  return {
    open() {
      render();
      panels.open(v.boatShopPanel);
    },
    refresh: () => !v.boatShopPanel.hidden && render(),
  };
}
