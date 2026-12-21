import { Coins, Plus } from "lucide";
import { iconEl } from "@party/ui";
import { bagFull, bagUsed, goodsPrice, STASH_STEP, stashFull, stashUsed, useFull, type Save, type Stock } from "./economy";
import { farmSlotEl, farmSlotsOf, isUse, slotEl, type FarmSlot } from "./bag";
import { tag } from "./cards";
import type { Panels } from "./panels";
import { t } from "./texts";
import type { Catch, WorldIn } from "./types";
import type { FishView } from "./view";

/**
 * 개인 창고 창: 위는 창고, 아래는 가방 (빈 칸까지). 칸을 누르면 반대쪽으로 옮긴다 (서버가 옮기고 저장을 돌려준다). 칸 번호는 서버와 같은 순서.
 * 창고 칸 끝 + 칸을 누르면 아래 줄에 "창고 +5칸 · 값 · 늘리기" (돈으로 늘릴 수 있는 데까지만 + 칸이 보인다)
 */
export function createStash(v: FishView, save: Save, panels: Panels, color: () => number, send: (m: WorldIn) => void) {
  /** 보낸 뒤 답이 올 때까지 (칸 번호가 밀리지 않게 한 번에 하나만) */
  let busy = false;
  /** + 칸을 골라 아래 줄에 늘리기가 보이는 중 */
  let growing = false;

  /** 한쪽 칸들: 물고기·곤충·주운 것 → 장식품·씨앗·작물 → 빈 칸. 누르면 k 로 보낸다 (칸 번호 = 서버 칸 번호) */
  /** blocked: 받는 쪽이 꽉 찼나 (물고기·곤충·주운 것은 null, 소모품은 받는 쪽 소모품 칸으로 본다) */
  const cells = (items: Catch[], stock: Stock, max: number, k: "stash" | "unstash", blocked: (item: FarmSlot | null) => boolean) => {
    const farm = farmSlotsOf(stock);
    const full = [
      ...items.map((c) => slotEl(c)),
      ...farm.map((item) => farmSlotEl(item, color())),
    ];
    full.forEach((s, i) => {
      s.disabled = busy || blocked(farm[i - items.length] ?? null);
      s.onclick = () => {
        busy = true;
        send({ k, i });
        render();
      };
    });
    return [...full, ...Array.from({ length: Math.max(0, max - full.length) }, () => slotEl(undefined))];
  };

  const plusSlot = () => {
    const s = document.createElement("button");
    s.className = growing ? "slot stash-plus on" : "slot stash-plus";
    s.setAttribute("aria-label", t().stashUp);
    s.append(iconEl(Plus));
    s.onclick = () => {
      growing = !growing;
      render();
    };
    return s;
  };

  const renderDetail = (price: number | null) => {
    const d = v.stashDetail;
    d.hidden = !growing || price === null;
    if (d.hidden || price === null) return d.replaceChildren();
    const tx = t();
    const art = document.createElement("div");
    art.className = "detail-art";
    art.append(iconEl(Plus));
    const info = document.createElement("div");
    info.className = "detail-info";
    const name = document.createElement("b");
    name.className = "card-name";
    name.textContent = tx.stashUp;
    const size = document.createElement("span");
    size.className = "card-size";
    size.textContent = `${save.stashMax} → ${save.stashMax + STASH_STEP}`;
    const tags = document.createElement("div");
    tags.className = "tags";
    const cost = tag(String(price), "", "price");
    cost.prepend(iconEl(Coins));
    tags.append(cost);
    info.append(name, size, tags);
    const btns = document.createElement("div");
    btns.className = "detail-btns";
    const go = document.createElement("button");
    go.className = "btn small";
    go.textContent = tx.grow;
    go.disabled = busy || save.coins < price;
    go.onclick = () => {
      busy = true;
      send({ k: "buy", g: { kind: "stash" } });
      render();
    };
    btns.append(go);
    d.replaceChildren(art, info, btns);
  };

  const render = () => {
    const price = goodsPrice(save, { kind: "stash" });
    if (price === null) growing = false;
    v.stashCount.textContent = `${stashUsed(save)}/${save.stashMax}`;
    v.stashCoins.textContent = String(save.coins);
    v.stashBagCount.textContent = `${bagUsed(save)}/${save.bagMax}`;
    // 꺼낼 때: 씨앗·사료는 소모품 칸, 나머지는 가방 칸이 차 있으면 못 꺼낸다
    const grid = cells(save.stash.items, save.stash, save.stashMax, "unstash", (item) => (item && isUse(item.kind) ? useFull(save) : bagFull(save)));
    if (price !== null) grid.push(plusSlot());
    v.stashGrid.replaceChildren(...grid);
    v.stashBag.replaceChildren(...cells(save.bag, save, save.bagMax, "stash", () => stashFull(save)));
    renderDetail(price);
  };

  return {
    open() {
      busy = false;
      growing = false;
      render();
      panels.open(v.stashPanel);
      for (const box of v.stashPanel.querySelectorAll(".stash-box")) box.scrollTop = 0;
    },
    /** 새 저장이 왔거나 언어가 바뀜 */
    refresh() {
      busy = false;
      if (!v.stashPanel.hidden) render();
    },
    /** 서버가 안 받아 줌 */
    rejected() {
      busy = false;
      if (!v.stashPanel.hidden) render();
    },
  };
}
