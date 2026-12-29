import { slotEl } from "./bag";
import { itemCanvas, priceTag, rarityTag, variantTags } from "./cards";
import { itemName } from "./catalog";
import { tankTakes } from "./cabin";
import { bagFull, type Save } from "./economy";
import type { Panels } from "./panels";
import { holdMax, holdOf, holdUsed, type Hold } from "./ships";
import { FURN_NAMES } from "./shop";
import { getLang } from "@party/ui";
import { t } from "./texts";
import type { Catch, WorldIn } from "./types";
import type { FishView } from "./view";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const HOLDS: Hold[] = ["fish", "finds", "bugs"];
const HOLD_TEXT = { fish: "fishes", finds: "finds", bugs: "bugs" } as const;

/**
 * 어항·채집통 창: 위는 든 것 칸 · 아래는 가방에서 넣을 수 있는 것 칸. 칸을 누르면 아래 상세에서 넣기·꺼내기 (서버가 옮기고 저장을 돌려준다).
 * 어항은 물고기와 모래사장에서 주운 것을 탭으로 나눠 따로 세고, 채집통은 곤충만 (무엇을 넣나는 cabin.ts 의 tankTakes)
 */
export function createTank(v: FishView, save: Save, panels: Panels, ship: () => number, send: (m: WorldIn) => void) {
  let at = { cx: -1, cy: -1 };
  let pick: { from: "tank" | "bag"; i: number } | null = null;
  let busy = false;
  let tab: Hold = "fish";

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
      go.textContent = bagFull(save) ? tx.act_full : tx.tankTake;
      go.disabled = bagFull(save) || busy;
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
    const tx = t();
    const holds = HOLDS.filter((h) => holdMax(f, h));
    if (!holds.includes(tab)) tab = holds[0];
    const max = holdMax(f, tab);
    const used = holdUsed(f, tab);
    const count = (h: Hold) => `${holdUsed(f, h)}/${holdMax(f, h)}`;
    const name = FURN_NAMES[f.kind][getLang()];
    v.tankTitle.textContent = holds.length > 1 ? name : `${name} ${count(tab)}`;
    v.tankTabs.hidden = holds.length < 2;
    v.tankTabs.firstElementChild!.replaceChildren(...(holds.length < 2 ? [] : holds.map((h) => {
      const b = el("button", h === tab ? "on" : "", `${tx[HOLD_TEXT[h]]} ${count(h)}`);
      b.type = "button";
      b.setAttribute("aria-pressed", String(h === tab));
      b.onclick = () => {
        tab = h;
        pick = null;
        render();
      };
      return b;
    })));
    const inTank = f.fish.map((c, i) => ({ c, i })).filter(({ c }) => holdOf(c) === tab);
    const inBag = save.bag.map((c, i) => ({ c, i })).filter(({ c }) => tankTakes(f, c) && holdOf(c) === tab);
    v.tankBagHead.textContent = `${tx.tankBag.replace("{k}", tx[HOLD_TEXT[tab]])} ${inBag.length}`;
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
    v.tankGrid.replaceChildren(...Array.from({ length: max }, (_, n) => cellEl(inTank[n]?.c, "tank", inTank[n]?.i ?? -1)));
    v.tankBag.replaceChildren(...inBag.map(({ c, i }) => cellEl(c, "bag", i)));
    const chosen = pick && (pick.from === "tank" ? f.fish[pick.i] : save.bag[pick.i]);
    if (chosen) detail(chosen, used >= max);
    else v.tankDetail.replaceChildren();
  };

  return {
    open(cx: number, cy: number) {
      at = { cx, cy };
      pick = null;
      busy = false;
      tab = "fish";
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
