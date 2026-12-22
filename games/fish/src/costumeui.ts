import { PLAYER_COLORS } from "@party/art";
import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { HAT_PRICE, OUTFIT_PRICE, goodsPrice, STYLE_PRICE, type Goods, type Save } from "./economy";
import { clothesCanvas, kidCanvas, type KidLookPick } from "./kid";
import type { Panels } from "./panels";
import { BLUSHES, EYES, HATS, OUTFITS, SHAPES } from "./shop";
import { t } from "./texts";
import { HAIR_COUNT } from "./types";
import type { FishView } from "./view";

type Tab = "hair" | "outfit" | "hat" | "color" | "eye" | "blush" | "shape";

// 저장에 쓰는 번호는 그대로 두고 가격이 없는 선물은 맨 뒤에 표시한다.
function priceOrder(prices: readonly (number | undefined)[]) {
  return Array.from(prices.keys()).sort((a, b) =>
    (prices[a] ?? Infinity) - (prices[b] ?? Infinity) || a - b);
}
export const OUTFIT_ORDER = priceOrder(OUTFIT_PRICE);
export const HAT_ORDER = priceOrder(HAT_PRICE);

/** 내 꼬마 작은 그림 (머리·윗몸) · 옷만 크게 · 얼굴만 크게 */
const preview = (color: number, o: KidLookPick) => kidCanvas(color, o, 46, 0.8, 27);
const clothesPic = (color: number, o: KidLookPick) => clothesCanvas(color, o, 46);
const facePic = (color: number, o: KidLookPick) => kidCanvas(color, o, 46, 1.25, 25);

/**
 * 옷가게 창: 옷(사서 입기) · 머리 장식(사서 쓰기) · 머리 모양·눈·볼·얼굴형(바꿀 때마다 돈) · 색(공짜, 남이 쓰는 색은 못 고름).
 * 셈은 서버가 한다: 누르면 on.* 로 보내고, 바뀐 저장이 오면 refresh 로 다시 그린다
 */
export function createCostume(
  v: FishView,
  save: Save,
  panels: Panels,
  colors: { mine(): number },
  on: { buy(g: Goods): void; color(color: number): void; hair(hair: number): void; face(eye: number, blush: number, shape: number): void; dress(outfit: number): void; wear(hat: number): void },
) {
  let tab: Tab = "outfit";

  const btn = (text: string, cls: string, click: (() => void) | null) => {
    const b = document.createElement("button");
    b.className = cls;
    b.textContent = text;
    if (click) b.onclick = click;
    else b.disabled = true;
    return b;
  };

  /** 값 버튼: 돈이 모자라면 못 누름 */
  const payBtn = (price: number, pay: () => void) => {
    const b = document.createElement("button");
    b.className = "btn mint";
    b.append(iconEl(Coins), String(price));
    b.disabled = save.coins < price;
    b.onclick = () => {
      b.disabled = true;
      pay();
    };
    return b;
  };
  const buyBtn = (g: Goods) => payBtn(goodsPrice(save, g) ?? 0, () => on.buy(g));
  /** 머리·얼굴 바꾸기: 지금 것은 "지금", 아니면 값 버튼 */
  const styleBtn = (now: boolean, change: () => void) => (now ? btn(t().now, "btn ghost", null) : payBtn(STYLE_PRICE, change));

  const row = (pic: HTMLCanvasElement, name: string, b: HTMLButtonElement) => {
    const r = document.createElement("div");
    r.className = "buy-row";
    const ic = document.createElement("span");
    ic.className = "buy-icon";
    ic.append(pic);
    const text = document.createElement("span");
    text.className = "buy-text";
    const n = document.createElement("b");
    n.textContent = name;
    text.append(n);
    r.append(ic, text, b);
    return r;
  };

  /** 지금 내 모습 (patch 만 바꿔서) */
  const lookWith = (patch: Partial<KidLookPick>): KidLookPick => ({
    hair: save.hair, eye: save.eye, blush: save.blush, shape: save.shape, outfit: save.outfit, hat: save.hat, ...patch,
  });

  /** 색: 내 모습 그대로 색만 바꾼 그림 칸들 (지금 색은 테두리) */
  const colorGrid = (): HTMLElement => {
    const grid = document.createElement("div");
    grid.className = "color-grid";
    const mine = colors.mine();
    for (let c = 0; c < PLAYER_COLORS.length; c++) {
      const b = document.createElement("button");
      b.className = c === mine ? "color-pick on" : "color-pick";
      b.append(kidCanvas(c, lookWith({}), 64, 1, 30));
      if (c !== mine) b.onclick = () => on.color(c);
      grid.append(b);
    }
    return grid;
  };

  const rows = (): HTMLElement[] => {
    const tx = t();
    const lang = getLang();
    const me = colors.mine();
    if (tab === "color") return [colorGrid()];
    if (tab === "hair") {
      return Array.from({ length: HAIR_COUNT }, (_, i) =>
        row(preview(me, lookWith({ hair: i, hat: -1 })), `${tx.hairNo} ${i + 1}`, styleBtn(save.hair === i, () => on.hair(i))));
    }
    if (tab === "eye" || tab === "blush" || tab === "shape") {
      const names = tab === "eye" ? EYES : tab === "blush" ? BLUSHES : SHAPES;
      return names.map((n, i) => {
        const face = { eye: save.eye, blush: save.blush, shape: save.shape, [tab]: i };
        return row(facePic(me, lookWith(face)), n[lang], styleBtn(save[tab] === i, () => on.face(face.eye, face.blush, face.shape)));
      });
    }
    if (tab === "outfit") {
      return OUTFIT_ORDER.map(i => {
        const o = OUTFITS[i];
        const look = lookWith({ outfit: i });
        if (!save.outfits.includes(i)) return row(clothesPic(me, look), o[lang], buyBtn({ kind: "outfit", outfit: i }));
        const worn = save.outfit === i;
        return row(clothesPic(me, look), o[lang], btn(worn ? tx.unwear : tx.dress, worn ? "btn ghost" : "btn", () => on.dress(worn ? -1 : i)));
      });
    }
    return HAT_ORDER.flatMap(i => {
      if (HAT_PRICE[i] === undefined && !save.hats.includes(i)) return [];
      const h = HATS[i];
      const look = lookWith({ hat: i });
      if (!save.hats.includes(i)) return row(preview(me, look), h[lang], buyBtn({ kind: "hat", hat: i }));
      const worn = save.hat === i;
      return row(preview(me, look), h[lang], btn(worn ? tx.unwear : tx.wear, worn ? "btn ghost" : "btn", () => on.wear(worn ? -1 : i)));
    });
  };

  const render = () => {
    v.costumeCoins.textContent = String(save.coins);
    v.costumeTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    v.costumeList.replaceChildren(...rows());
  };
  v.costumeTabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
    b.onclick = () => {
      tab = b.dataset.tab as Tab;
      render();
    };
  });

  return {
    open() {
      render();
      panels.open(v.costumePanel);
    },
    refresh: () => !v.costumePanel.hidden && render(),
  };
}
