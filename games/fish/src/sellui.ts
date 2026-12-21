import { Coins } from "lucide";
import { iconEl } from "@party/ui";
import { farmLocked, farmName, farmSlotEl, isUse, lockMark, slotEl } from "./bag";
import { itemName, itemRarity } from "./catalog";
import { isDirty } from "./digs";
import { COINS_MAX, itemPrice, saleStock, stacksOf, STOCK_KEY, type Sale, type Save, type StockKind } from "./economy";
import { RARITY } from "./fishes";
import { t } from "./texts";
import type { WorldIn } from "./types";

/** 빠른 선택 줄: 흔함 · 보통 · 귀함 · 아주 귀함 (누르면 그 등급까지 아래를 다 고른다) */
const LEVELS = [0, 1, 2, 3];

/** 1만 이상은 "1.2만", 10만 이상은 "12만" (폰 폭에서 팔기 버튼이 아랫줄로 안 내려가게) */
function short(n: number) {
  const man = t().tenK;
  if (n < 10000) return String(n);
  if (n < 100000) return `${Math.floor(n / 1000) / 10}${man}`;
  return `${Math.floor(n / 10000)}${man}`;
}

/**
 * 팔기 칸 (냥이 상점·잡화점·배 가게·유물가게가 같이 쓴다): 가방의 모든 물건을 한 목록에 (소모품은 맨 뒤) 골라서 판다. 셈은 서버가 한다.
 * 아래 줄: 모두 선택 · 빠른 선택 (위로 뜨는 메뉴에 등급 색 점, 누르면 그 등급까지 아래를 다 고른다. 색변종·빛나는 것은 빼고) · 팔기 (합계가 버튼 안에).
 * 잠근 것은 칸에 자물쇠가 보이고 고를 수 없다.
 */
export function createSell(
  el: { grid: HTMLElement; all: HTMLButtonElement; go: HTMLButtonElement },
  save: Save,
  color: () => number,
  send: (m: WorldIn) => void,
  sold?: () => void,
) {
  /** 팔기 칸 하나 (n: 그 칸에 겹친 개수, price: 칸 전체 값) */
  type SaleItem = { kind: "catch" | StockKind; id: number; price: number; n: number; locked: boolean };
  let items: SaleItem[] = [];
  const picks = new Set<number>();
  /** 보낸 뒤 새 저장(또는 거절)이 올 때까지 */
  let selling = false;
  let menuOpen = false;

  // 빠른 선택: 모두 선택 옆 버튼 하나 + 위로 뜨는 메뉴 (오른쪽 위 메뉴와 같은 panel menu-pop · menu-item)
  const quick = document.createElement("div");
  quick.className = "sell-quick";
  const quickBtn = document.createElement("button");
  quickBtn.type = "button";
  quickBtn.className = "btn ghost small";
  const pop = document.createElement("div");
  pop.className = "panel menu-pop sell-quick-pop";
  pop.hidden = true;
  quick.append(quickBtn, pop);
  el.all.after(quick);
  quickBtn.onclick = (e) => {
    e.stopPropagation();
    menuOpen = !menuOpen;
    render();
  };
  // 바깥을 누르면 닫힌다
  document.addEventListener("click", (e) => {
    if (!menuOpen || pop.contains(e.target as Node)) return;
    menuOpen = false;
    render();
  });

  /** 그 등급 칸 번호 (잠긴 것 · 색변종 · 빛나는 것 빼고) */
  const tierIds = (tier: number) => items.flatMap((item, i) => {
    const c = item.kind === "catch" ? save.bag[item.id] : null;
    return c && !item.locked && !c.v && !c.shine && itemRarity(c) === tier ? [i] : [];
  });
  const has = (ids: number[]) => ids.length > 0 && ids.every((i) => picks.has(i));

  const render = () => {
    const tx = t();
    const stock = saleStock(save).flatMap(({ kind, counts, prices }) => prices.flatMap((price, id) =>
      stacksOf(STOCK_KEY[kind], counts[id] ?? 0).map((n) => ({ kind, id, price: price * n, n, locked: farmLocked(save, { kind, id }) }))));
    items = [
      // 감정 전 유물은 못 판다 (유물가게에서 감정부터)
      ...save.bag.flatMap((c, id) => (c.dig && isDirty(c) ? [] : [{ kind: "catch" as const, id, price: itemPrice(c), n: 1, locked: !!c.lock }])),
      ...stock.filter((x) => !isUse(x.kind)),
      ...stock.filter((x) => isUse(x.kind)),
    ];
    for (const i of picks) if (!items[i] || items[i].locked) picks.delete(i);
    const cells = items.map((item, i) => {
      const c = item.kind === "catch" ? save.bag[item.id] : null;
      const cell = c ? slotEl(c, item.price) : farmSlotEl({ kind: item.kind as StockKind, id: item.id, n: item.n }, color(), item.price);
      cell.type = "button";
      cell.setAttribute("aria-label", `${c ? itemName(c) : farmName({ kind: item.kind as StockKind, id: item.id })} · ${item.price}`);
      if (item.locked) {
        lockMark(cell);
        cell.classList.add("locked");
        cell.disabled = true;
        return cell;
      }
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

    const free = items.flatMap((item, i) => (item.locked ? [] : [i]));
    const levelIds = LEVELS.map(tierIds);
    /** 아래 등급부터 이어서 다 골라진 맨 위 등급 (-1 없음, 가방에 없는 등급은 건너뛴다) */
    let top = -1;
    for (const [k, ids] of levelIds.entries()) {
      if (!ids.length) continue;
      if (!has(ids)) break;
      top = k;
    }
    const allOn = free.length > 0 && free.length === picks.size;
    el.all.classList.toggle("ghost", !allOn);
    el.all.disabled = selling || !free.length;
    quickBtn.classList.toggle("ghost", top < 0);
    quickBtn.textContent = tx.quick;
    quickBtn.disabled = selling || !levelIds.flat().length;
    if (quickBtn.disabled) menuOpen = false;
    pop.hidden = !menuOpen;
    pop.replaceChildren(...LEVELS.map((tier, k) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = k === top ? "menu-item on" : "menu-item";
      row.setAttribute("aria-label", tx[`r${tier}` as "r0"]);
      row.disabled = !levelIds.slice(0, k + 1).flat().length;
      const dot = document.createElement("span");
      dot.className = "quick-dot";
      dot.style.background = RARITY[tier].color;
      row.append(dot);
      row.onclick = (e) => {
        e.stopPropagation();
        // 등급 고른 것을 비우고, 지금 고른 줄을 다시 누른 게 아니면 그 등급까지 아래를 다 고른다
        levelIds.flat().forEach((i) => picks.delete(i));
        if (top !== k) levelIds.slice(0, k + 1).flat().forEach((i) => picks.add(i));
        menuOpen = false;
        render();
      };
      return row;
    }));

    const total = [...picks].reduce((sum, i) => sum + (items[i]?.price ?? 0), 0);
    el.go.replaceChildren(tx.sell, ...(picks.size ? [iconEl(Coins), short(total)] : []));
    el.go.disabled = selling || !picks.size || save.coins + total > COINS_MAX;
  };

  el.all.onclick = () => {
    const free = items.flatMap((item, i) => (item.locked ? [] : [i]));
    const all = free.length === picks.size;
    picks.clear();
    if (!all) free.forEach((i) => picks.add(i));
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
    menuOpen = false;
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
      menuOpen = false;
    },
  };
}
