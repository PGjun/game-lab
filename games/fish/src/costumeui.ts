import { PLAYER_COLORS } from "@party/art";
import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { goodsPrice, type Goods, type Save } from "./economy";
import { kidCanvas } from "./kid";
import type { Panels } from "./panels";
import { HAIRS, HATS, OUTFITS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

type Tab = "hair" | "outfit" | "hat" | "color";

/** 내 꼬마 작은 그림 (머리·윗몸) */
const preview = (color: number, o: { hair: number; outfit: number; hat: number }) => kidCanvas(color, o, 46, 0.8, 27);

/**
 * 옷가게 창: 머리 모양(공짜로 바꾸기) · 옷(사서 입기) · 머리 장식(사서 쓰기) · 색(공짜, 남이 쓰는 색은 못 고름).
 * 셈은 서버가 한다: 누르면 on.* 로 보내고, 바뀐 저장이 오면 refresh 로 다시 그린다
 */
export function createCostume(
  v: FishView,
  save: Save,
  panels: Panels,
  colors: { mine(): number; taken(): number[] },
  on: { buy(g: Goods): void; color(color: number): void; hair(hair: number): void; dress(outfit: number): void; wear(hat: number): void },
) {
  let tab: Tab = "hair";

  const btn = (text: string, cls: string, click: (() => void) | null) => {
    const b = document.createElement("button");
    b.className = cls;
    b.textContent = text;
    if (click) b.onclick = click;
    else b.disabled = true;
    return b;
  };

  /** 사기 버튼: 돈이 모자라면 못 누름 */
  const buyBtn = (g: Goods) => {
    const price = goodsPrice(save, g) ?? 0;
    const b = document.createElement("button");
    b.className = "btn mint";
    b.append(iconEl(Coins), String(price));
    b.disabled = save.coins < price;
    b.onclick = () => {
      b.disabled = true;
      on.buy(g);
    };
    return b;
  };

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

  /** 색: 내 모습 그대로 색만 바꾼 그림 칸들 (지금 색은 테두리, 남이 쓰는 색은 못 누름) */
  const colorGrid = (): HTMLElement => {
    const grid = document.createElement("div");
    grid.className = "color-grid";
    const mine = colors.mine();
    const taken = colors.taken();
    const look = { hair: save.hair, outfit: save.outfit, hat: save.hat };
    for (let c = 0; c < PLAYER_COLORS.length; c++) {
      const b = document.createElement("button");
      b.className = c === mine ? "color-pick on" : "color-pick";
      b.append(kidCanvas(c, look, 64, 1, 30));
      b.disabled = c !== mine && taken.includes(c);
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
      return HAIRS.map((h, i) => {
        const now = save.hair === i;
        return row(preview(me, { hair: i, outfit: save.outfit, hat: -1 }), h[lang], btn(now ? tx.now : tx.change, now ? "btn ghost" : "btn", now ? null : () => on.hair(i)));
      });
    }
    if (tab === "outfit") {
      return OUTFITS.map((o, i) => {
        const look = { hair: save.hair, outfit: i, hat: save.hat };
        if (!save.outfits.includes(i)) return row(preview(me, look), o[lang], buyBtn({ kind: "outfit", outfit: i }));
        const worn = save.outfit === i;
        return row(preview(me, look), o[lang], btn(worn ? tx.unwear : tx.dress, worn ? "btn ghost" : "btn", () => on.dress(worn ? -1 : i)));
      });
    }
    return HATS.map((h, i) => {
      const look = { hair: save.hair, outfit: save.outfit, hat: i };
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
