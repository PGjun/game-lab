import { slotEl } from "./bag";
import { itemCanvas, priceTag, rarityTag, variantTags } from "./cards";
import { itemName } from "./catalog";
import type { Save } from "./economy";
import type { Panels } from "./panels";
import { FURN } from "./ships";
import { FURN_NAMES } from "./shop";
import { getLang } from "@party/ui";
import { t } from "./texts";
import { isFish, type Catch, type WorldIn } from "./types";
import type { FishView } from "./view";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/**
 * 어항 창: 위는 어항 칸 · 아래는 가방의 물고기 칸. 칸을 누르면 아래 상세에서 넣기·꺼내기 (서버가 옮기고 저장을 돌려준다).
 * 물고기만 넣는다 (곤충·주운 것은 안 됨)
 */
export function createTank(v: FishView, save: Save, panels: Panels, ship: () => number, send: (m: WorldIn) => void) {
  let at = { cx: -1, cy: -1 };
  let pick: { from: "tank" | "bag"; i: number } | null = null;
  let busy = false;

  const furn = () => save.ships[ship()]?.furn.find((o) => o.cx === at.cx && o.cy === at.cy);

  const detail = (c: Catch, full: boolean) => {
    const a = el("div", "detail-art");
    a.append(itemCanvas(c, 44, 28));
    const info = el("div", "detail-info");
    const tags = el("div", "tags");
    tags.append(rarityTag(c), ...variantTags(c), priceTag(c));
    info.append(el("b", "card-name", itemName(c)), el("span", "card-size", `${c.size}cm`), tags);
    const btns = el("div", "detail-btns");
    const go = el("button", "btn small");
    const tx = t();
    const from = pick!.from;
    const i = pick!.i;
    if (from === "bag") {
      go.textContent = full ? tx.tankFull : tx.tankPut;
      go.disabled = full || busy;
    } else {
      go.className = "btn small ghost";
      go.textContent = tx.tankTake;
      go.disabled = busy;
    }
    go.onclick = () => {
      busy = true;
      send({ k: from === "bag" ? "tank-put" : "tank-take", ...at, i });
      pick = null;
      render();
    };
    btns.append(go);
    v.tankDetail.replaceChildren(a, info, btns);
  };

  const render = () => {
    const f = furn();
    if (!f) return panels.close();
    const max = FURN[f.kind].fish;
    v.tankTitle.textContent = `${FURN_NAMES[f.kind][getLang()]} ${f.fish.length}/${max}`;
    const bagFish = save.bag.map((c, i) => ({ c, i })).filter(({ c }) => isFish(c));
    v.tankBagHead.textContent = `${t().tankBag} ${bagFish.length}`;
    const cellEl = (c: Catch | undefined, from: "tank" | "bag", i: number) => {
      const s = slotEl(c);
      if (!c) return s;
      if (pick?.from === from && pick.i === i) s.classList.add("on");
      s.onclick = () => {
        pick = pick?.from === from && pick.i === i ? null : { from, i };
        render();
      };
      return s;
    };
    v.tankGrid.replaceChildren(...Array.from({ length: max }, (_, n) => cellEl(f.fish[n], "tank", n)));
    v.tankBag.replaceChildren(...bagFish.map(({ c, i }) => cellEl(c, "bag", i)));
    const chosen = pick && (pick.from === "tank" ? f.fish[pick.i] : save.bag[pick.i]);
    if (chosen) detail(chosen, f.fish.length >= max);
    else v.tankDetail.replaceChildren();
  };

  return {
    open(cx: number, cy: number) {
      at = { cx, cy };
      pick = null;
      busy = false;
      render();
      panels.open(v.tankPanel);
    },
    /** 새 저장이 왔거나 서버가 안 받아 줌 */
    refresh() {
      busy = false;
      pick = null;
      if (!v.tankPanel.hidden) render();
    },
  };
}
