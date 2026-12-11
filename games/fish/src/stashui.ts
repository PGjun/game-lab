import { bagFull, bagUsed, STASH_MAX, stashUsed, type Save, type Stock } from "./economy";
import { farmSlotEl, farmSlotsOf, slotEl } from "./bag";
import type { Panels } from "./panels";
import type { Catch, WorldIn } from "./types";
import type { FishView } from "./view";

/** 개인 창고 창: 위는 창고, 아래는 가방 (빈 칸까지). 칸을 누르면 반대쪽으로 옮긴다 (서버가 옮기고 저장을 돌려준다). 칸 번호는 서버와 같은 순서 */
export function createStash(v: FishView, save: Save, panels: Panels, color: () => number, send: (m: WorldIn) => void) {
  /** 보낸 뒤 답이 올 때까지 (칸 번호가 밀리지 않게 한 번에 하나만) */
  let busy = false;

  /** 한쪽 칸들: 물고기·곤충·주운 것 → 장식품·씨앗·작물 → 빈 칸. 누르면 k 로 보낸다 (칸 번호 = 서버 칸 번호) */
  const cells = (items: Catch[], stock: Stock, max: number, k: "stash" | "unstash", blocked: boolean) => {
    const full = [
      ...items.map((c) => slotEl(c)),
      ...farmSlotsOf(stock).map((item) => farmSlotEl(item, color())),
    ];
    full.forEach((s, i) => {
      s.disabled = busy || blocked;
      s.onclick = () => {
        busy = true;
        send({ k, i });
        render();
      };
    });
    return [...full, ...Array.from({ length: Math.max(0, max - full.length) }, () => slotEl(undefined))];
  };

  const render = () => {
    v.stashCount.textContent = `${stashUsed(save)}/${STASH_MAX}`;
    v.stashBagCount.textContent = `${bagUsed(save)}/${save.bagMax}`;
    v.stashGrid.replaceChildren(...cells(save.stash.items, save.stash, STASH_MAX, "unstash", bagFull(save)));
    v.stashBag.replaceChildren(...cells(save.bag, save, save.bagMax, "stash", stashUsed(save) >= STASH_MAX));
  };

  return {
    open() {
      busy = false;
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
