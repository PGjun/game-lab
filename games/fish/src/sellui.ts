import { Coins } from "lucide";
import { iconEl } from "@party/ui";
import { farmName, farmSlotEl, slotEl } from "./bag";
import { itemName } from "./catalog";
import { isDirty } from "./digs";
import { COINS_MAX, itemPrice, saleStock, stacksOf, STOCK_KEY, type Sale, type Save, type StockKind } from "./economy";
import { t } from "./texts";
import type { WorldIn } from "./types";

/** 팔기 칸 (냥이 상점·잡화점·배 가게·유물가게가 같이 쓴다): 가방의 모든 물건을 골라서 판다. 셈은 서버가 한다 */
export function createSell(
  el: { grid: HTMLElement; sum: HTMLElement; all: HTMLButtonElement; go: HTMLButtonElement },
  save: Save,
  color: () => number,
  send: (m: WorldIn) => void,
  sold?: () => void,
) {
  /** 팔기 칸 하나 (n: 그 칸에 겹친 개수, price: 칸 전체 값) */
  type SaleItem = { kind: "catch" | StockKind; id: number; price: number; n: number };
  let items: SaleItem[] = [];
  const picks = new Set<number>();
  /** 보낸 뒤 새 저장(또는 거절)이 올 때까지 */
  let selling = false;

  const render = () => {
    const tx = t();
    items = [
      // 감정 전 유물은 못 판다 (유물가게에서 감정부터)
      ...save.bag.flatMap((c, id) => (c.dig && isDirty(c) ? [] : [{ kind: "catch" as const, id, price: itemPrice(c), n: 1 }])),
      ...saleStock(save).flatMap(({ kind, counts, prices }) => prices.flatMap((price, id) =>
        stacksOf(STOCK_KEY[kind], counts[id] ?? 0).map((n) => ({ kind, id, price: price * n, n })))),
    ];
    const cells = items.map((item, i) => {
      const c = item.kind === "catch" ? save.bag[item.id] : null;
      const cell = c ? slotEl(c, item.price) : farmSlotEl({ kind: item.kind as StockKind, id: item.id, n: item.n }, color(), item.price);
      cell.type = "button";
      cell.setAttribute("aria-label", `${c ? itemName(c) : farmName({ kind: item.kind as StockKind, id: item.id })} · ${item.price}`);
      cell.setAttribute("aria-pressed", String(picks.has(i)));
      cell.classList.toggle("on", picks.has(i));
      cell.disabled = selling;
      cell.onclick = () => {
        if (picks.has(i)) picks.delete(i);
        else picks.add(i);
        render();
        el.grid.querySelectorAll("button")[i]?.focus({ preventScroll: true });
      };
      return cell;
    });
    if (cells.length) el.grid.replaceChildren(...cells);
    else {
      const empty = document.createElement("p");
      empty.className = "slots-empty";
      empty.textContent = tx.empty;
      el.grid.replaceChildren(empty);
    }
    const total = [...picks].reduce((sum, i) => sum + (items[i]?.price ?? 0), 0);
    el.sum.replaceChildren(...(picks.size ? [iconEl(Coins), String(total)] : [tx.pick]));
    el.all.disabled = selling || !items.length;
    el.go.disabled = selling || !picks.size || save.coins + total > COINS_MAX;
  };

  el.all.onclick = () => {
    const all = picks.size === items.length;
    picks.clear();
    if (!all) items.forEach((_, i) => picks.add(i));
    render();
  };
  el.go.onclick = () => {
    const catches: number[] = [];
    const stock = new Map<string, Sale["stock"][number]>();
    for (const i of picks) {
      const item = items[i];
      if (!item) continue;
      if (item.kind === "catch") catches.push(item.id);
      else {
        const key = `${item.kind}:${item.id}`;
        const line = stock.get(key);
        if (line) line.count += item.n;
        else stock.set(key, { kind: item.kind, id: item.id, count: item.n });
      }
    }
    selling = true;
    render();
    send({ k: "sell", catches, stock: [...stock.values()] });
    sold?.();
  };

  return {
    render,
    /** 새 저장이 왔거나 거절됨 · 창을 새로 열 때: 고른 것 비우기 */
    reset() {
      picks.clear();
      selling = false;
    },
  };
}
