import { getLang } from "@party/ui";
import { CROP_HOLD, CROPS } from "./crops";
import { farmCanvas } from "./bag";
import { GARDEN_DECO, TENT_DECO } from "./decos";
import { bagFull, goodsPrice, SEED_PACK, seedFits, type Goods, type Save } from "./economy";
import type { Panels } from "./panels";
import { DECOS } from "./shop";
import { createSell } from "./sellui";
import { coinBtn } from "./shopui";
import { t } from "./texts";
import type { WorldIn } from "./types";
import type { FishView } from "./view";

export function createFarmUI(v: FishView, save: Save, panels: Panels, color: () => number, send: (msg: WorldIn) => void) {
  let tab: "buy" | "sell" = "buy";
  const tabs = [...v.supplyTabs.querySelectorAll<HTMLButtonElement>("button")];
  const sell = createSell({ grid: v.supplySellGrid, sum: v.supplySellSum, all: v.supplySellAll, go: v.supplySellGo }, save, color, (m) => {
    v.supplyStatus.textContent = "";
    send(m);
  });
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
    if (tab === "sell") return sell.render();
    /** full: 가방에 자리가 없다 (더 못 드는 것과 따로: "가득") */
    const buyRow = (label: string, count: number, g: Goods, icon: HTMLCanvasElement, full: boolean) => {
      const price = goodsPrice(save, g);
      return row(label, count ? `${tx.have} ${count}` : "", button(full ? tx.act_full : price ?? tx.max, `${label} ${tx.buy}`, () => send({ k: "buy", g }), price === null || save.coins < price), icon);
    };
    const structures = [GARDEN_DECO, TENT_DECO].map((deco) =>
      buyRow(DECOS[deco][lang], save.decos[deco] ?? 0, { kind: "deco", deco }, farmCanvas({ kind: "structure", id: deco }, color()), bagFull(save)));
    // 씨앗은 4개 묶음: 같은 씨앗 칸에 겹칠 자리가 있으면 가방이 차도 산다
    const seeds = CROPS.map((crop, i) => {
      const n = save.seeds[i] ?? 0;
      const full = n + SEED_PACK <= CROP_HOLD && !seedFits(save, i, SEED_PACK);
      return buyRow(`${crop[lang]} ${tx.seeds} ×${SEED_PACK}`, n, { kind: "seed", crop: i }, farmCanvas({ kind: "seed", id: i }, color()), full);
    });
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
      sell.reset();
      if (panels.current() === v.supplyPanel) renderSupply();
    },
    /** 서버가 안 받아 줌: 잡화점 창이 열려 있으면 창에 알린다 (true) */
    reject(key: string) {
      if ((key !== "supply" && key !== "sell") || panels.current() !== v.supplyPanel) return false;
      sell.reset();
      renderSupply();
      v.supplyStatus.textContent = t().farmRejected;
      return true;
    },
    supply() {
      tab = "buy";
      sell.reset();
      renderSupply();
      panels.open(v.supplyPanel);
    },
  };
}
