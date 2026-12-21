import { farmSlotEl, farmSlotsOf, slotEl } from "./bag";
import { crateLoot, crateTier, type OpenCrate } from "./crates";
import { bagFull, bagUsed, type Save } from "./economy";
import type { Panels } from "./panels";
import type { WorldIn } from "./types";
import type { FishView } from "./view";

/** 칸이 드러나는 데 걸리는 시간 (초): 잡템 · 낡은 동전 · 낡은 은화 · 해적주화 (귀할수록 오래) */
const REVEAL = [0.6, 0.85, 1.1, 1.7];
const TIER_CLS = ["crate-junk", "crate-copper", "crate-silver", "crate-coin"];

/**
 * 나무 상자 창: 위는 상자 칸 (처음엔 가려져 있고 하나씩 저절로 드러난다), 아래는 가방 (보기만).
 * 드러난 칸을 누르면 가방에 담는다 (서버가 확인, 창고처럼 한 번에 하나). 담을지는 사람이 고른다.
 * 드러난 칸 수는 상자마다 기억해서 다시 열면 이어서.
 */
export function createCrateWindow(v: FishView, save: Save, panels: Panels, color: () => number, seed: () => number, send: (m: WorldIn) => void) {
  let key: string | null = null;
  let loot: number[] = [];
  let taken: number[] = [];
  /** 드러난 칸 수 · 지금 찾는 칸에 든 시간 (0~1) · 방금 드러난 칸 (튀어나오는 모양을 한 번만) */
  let shown = 0;
  let prog = 0;
  let popped = -1;
  /** 보낸 뒤 답이 올 때까지 */
  let busy = false;
  const shownOf = new Map<string, number>();

  const render = () => {
    if (!key) return;
    const full = bagFull(save);
    v.crateGrid.replaceChildren(...loot.map((sp, i) => {
      if (i >= shown) {
        // 아직 가려진 칸: 지금 찾는 칸은 고리가 돌고, 기다리는 칸은 흐린 고리
        const s = document.createElement("button");
        s.className = i === shown ? "slot crate-hidden searching" : "slot crate-hidden";
        s.disabled = true;
        const ring = document.createElement("span");
        ring.className = "crate-ring";
        s.append(ring);
        return s;
      }
      if (taken.includes(i)) return slotEl(undefined);
      const s = slotEl({ sp, size: 0, dig: true });
      s.classList.add(TIER_CLS[crateTier(sp)]);
      if (i === popped) s.classList.add("crate-pop");
      s.disabled = busy || full;
      s.onclick = () => {
        busy = true;
        send({ k: "crate-take", key: key!, i });
        render();
      };
      return s;
    }));
    popped = -1;
    v.crateBagCount.textContent = `${bagUsed(save)}/${save.bagMax}`;
    const items = [...save.bag.map((c) => slotEl(c)), ...farmSlotsOf(save).map((f) => farmSlotEl(f, color()))];
    for (const s of items) s.disabled = true;
    v.crateBag.replaceChildren(...items, ...Array.from({ length: Math.max(0, save.bagMax - items.length) }, () => slotEl(undefined)));
  };

  return {
    /** 내가 연 상자 (서버가 받아 줌) */
    open(c: OpenCrate) {
      key = c.key;
      loot = crateLoot(seed(), key);
      taken = c.taken;
      shown = shownOf.get(key) ?? 0;
      prog = 0;
      busy = false;
      panels.open(v.cratePanel);
      render();
    },
    /** 열린 상자가 바뀜 (누가 담음 · 닫힘) */
    update(c: OpenCrate) {
      if (c.key !== key) return;
      taken = c.taken;
      busy = false;
      render();
    },
    /** 새 저장이 왔거나 언어가 바뀜 · 서버가 안 받아 줌 */
    refresh() {
      busy = false;
      if (!v.cratePanel.hidden) render();
    },
    /** 창이 닫힘: 서버에 알린다 (연 사람이 다 닫으면 잠시 뒤 가라앉는다) */
    closed() {
      if (!key) return;
      send({ k: "crate-close", key });
      if (shownOf.size > 20) shownOf.clear();
      shownOf.set(key, shown);
      key = null;
    },
    /** 열어 둔 상자 (없으면 null) */
    key: () => (v.cratePanel.hidden ? null : key),
    /** 가려진 칸이 하나씩 드러난다 (드러날 때만 다시 그린다) */
    tick(dt: number) {
      if (!key || v.cratePanel.hidden || shown >= loot.length) return;
      prog += dt / REVEAL[crateTier(loot[shown])];
      if (prog < 1) return;
      popped = shown++;
      prog = 0;
      render();
    },
  };
}
