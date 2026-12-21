import { Coins, Megaphone } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { itemCanvas, priceTag, rarityTag, variantTags } from "./cards";
import { itemColor, itemName, itemTitle } from "./catalog";
import { isDirty } from "./digs";
import { decoCanvas } from "./decoart";
import { CROPS } from "./crops";
import { DECO_KINDS, FURN_DECO } from "./decos";
import { fitLine } from "./fit";
import { DECOS } from "./shop";
import { bagUsed, itemPrice, stacksOf, type Save, type Stock, type StockKey, type StockKind } from "./economy";
import { cropArt, drawPlant, drawSeedPacket } from "./gardenart";
import type { Panels } from "./panels";
import { drawSack } from "./petfoodart";
import { FOOD_SACK } from "./pets";
import { t } from "./texts";
import type { Catch } from "./types";
import type { FishView } from "./view";

/** 장식품·씨앗·작물·사료 칸 (n: 그 칸에 겹친 개수, 씨앗만 여럿 · 사료는 남은 횟수) */
export type FarmSlot = { kind: StockKind; id: number; n?: number };

export function farmCanvas(item: FarmSlot, color: number): HTMLCanvasElement {
  if (item.kind === "structure") return decoCanvas(item.id, 44, 30, color);
  const canvas = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  canvas.width = 44 * dpr;
  canvas.height = 30 * dpr;
  canvas.style.width = "44px";
  canvas.style.height = "30px";
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 22 * dpr, 18 * dpr);
  if (item.kind === "seed") {
    ctx.scale(1.65, 1.65);
    drawSeedPacket(ctx, item.id, 0, 2);
  } else if (item.kind === "food") {
    ctx.scale(0.85, 0.85);
    drawSack(ctx);
  } else {
    ctx.scale(0.74, 0.74);
    drawPlant(ctx, cropArt[item.id], 3, 0, 0, true);
  }
  return canvas;
}

/** 장식품·씨앗·작물·사료 칸 이름 */
export function farmName(item: FarmSlot): string {
  const lang = getLang();
  if (item.kind === "food") return t().petFood;
  if (item.kind === "structure") return DECOS[item.id][lang];
  const name = CROPS[item.id][lang];
  return item.kind === "seed" ? `${name} ${t().seeds}` : name;
}

/** 가방·창고에서 물고기·곤충·주운 것 다음 칸들: 장식품·씨앗·작물 (씨앗은 겹쳐서, 서버 칸 번호와 같은 순서) */
export function farmSlotsOf(st: Stock): FarmSlot[] {
  const stacks = (kind: StockKind, key: StockKey, id: number) => stacksOf(key, st[key][id] ?? 0).map((n) => ({ kind, id, n }));
  return [
    ...DECO_KINDS.flatMap((_, id) => stacks("structure", "decos", id)),
    ...CROPS.flatMap((_, id) => stacks("seed", "seeds", id)),
    ...CROPS.flatMap((_, id) => stacks("produce", "produce", id)),
    ...stacks("food", "food", 0),
  ];
}

/** 칸 1행: 이름 (넘치면 글자를 줄인다) */
function nameEl(text: string): HTMLElement {
  const n = document.createElement("small");
  n.className = "slot-name";
  n.textContent = text;
  return fitLine(n);
}

/** 칸 2행: 크기·값 (넘치면 글자를 줄인다) */
function metaEl(...parts: HTMLElement[]): HTMLElement {
  const m = document.createElement("small");
  m.className = "slot-meta";
  m.append(...parts);
  return fitLine(m);
}

function unknownEl(): HTMLElement {
  const c = document.createElement("span");
  c.textContent = "?";
  return c;
}

function coinsEl(price: number): HTMLElement {
  const c = document.createElement("span");
  c.append(iconEl(Coins), String(price));
  return c;
}

/** 칸에 겹친 수: 씨앗은 ×개수, 사료는 남은 횟수/한 봉투 */
const stackText = (item: FarmSlot) => (item.kind === "seed" ? `×${item.n ?? 1}` : item.kind === "food" ? `${item.n ?? FOOD_SACK}/${FOOD_SACK}` : "");

/** 장식품·씨앗·작물·사료 칸 하나 (팔기: 값도) */
export function farmSlotEl(item: FarmSlot, color: number, price?: number): HTMLButtonElement {
  const s = document.createElement("button");
  s.className = "slot";
  const stack = stackText(item);
  s.setAttribute("aria-label", `${farmName(item)} ${stack}`.trim());
  s.append(farmCanvas(item, color), nameEl(farmName(item)));
  if (stack) {
    const n = document.createElement("b");
    n.className = "stack-n";
    n.textContent = stack;
    s.append(n);
  }
  if (price !== undefined) s.append(metaEl(coinsEl(price)));
  return s;
}

/** 가방 칸 하나 (가방: 크기와 값, 상점 팔기: 값. 파낸 것은 크기 없이 값만, 감정 전 유물은 "?") */
export function slotEl(c: Catch | undefined, price?: number): HTMLButtonElement {
  const b = document.createElement("button");
  if (!c) {
    b.className = "slot empty";
    b.disabled = true;
    return b;
  }
  b.className = "slot";
  const dirty = c.dig && isDirty(c);
  // 감정 전 유물은 등급 점이 없다 (등급 · 값은 감정해야 안다)
  if (!dirty) {
    const dot = document.createElement("span");
    dot.className = "dot-r";
    dot.style.setProperty("--c", itemColor(c));
    b.append(dot);
  }
  b.append(itemCanvas(c, 58, 30), nameEl(itemName(c)));
  const coins = dirty ? unknownEl() : coinsEl(price ?? itemPrice(c));
  if (price === undefined && !c.dig) {
    const size = document.createElement("span");
    size.textContent = `${c.size}cm`;
    b.append(metaEl(size, coins));
  } else {
    b.append(metaEl(coins));
  }
  return b;
}

/** 가방 칸을 고르면 물건에 맞는 행동을 아래에 보여 준다. */
export function createBag(v: FishView, save: Save, panels: Panels, on: {
  brag(c: Catch): void; drop(i: number): void; place(kind: number): boolean;
  /** 선실 가구(어항·창고) 놓기: 선실 안이 아니면 false */
  furn(f: number): boolean; inCabin(): boolean;
  color(): number; seed(): number | null; holdSeed(crop: number | null): void;
}) {
  let pick = -1;
  let farmSlots: FarmSlot[] = [];

  /** 버리기 (모든 물건, 버튼 줄 맨 왼쪽, 글자만): 누르면 이 줄 버튼을 다 막고 새 저장을 기다린다 */
  const dropBtn = (btns: HTMLElement) => {
    const b = document.createElement("button");
    b.className = "btn ghost small";
    b.textContent = t().drop;
    b.onclick = () => {
      on.drop(pick);
      pick = -1;
      btns.querySelectorAll("button").forEach((x) => (x.disabled = true));
    };
    return b;
  };

  const detail = () => {
    const c = save.bag[pick];
    const item = farmSlots[pick - save.bag.length];
    // 안 골랐으면 빈 칸 (칸은 늘 같은 크기로 보인다)
    if (!c && !item) v.bagDetail.replaceChildren();
    if (item) {
      const art = document.createElement("div");
      art.className = "detail-art";
      art.append(farmCanvas(item, on.color()));
      const info = document.createElement("div");
      info.className = "detail-info";
      const name = document.createElement("b");
      name.className = "card-name";
      name.textContent = farmName(item);
      info.append(name);
      if (stackText(item)) {
        const n = document.createElement("span");
        n.className = "card-size";
        n.textContent = stackText(item);
        info.append(n);
      }
      const actions = document.createElement("div");
      actions.className = "detail-btns";
      actions.append(dropBtn(actions));
      if (item.kind === "produce") {
        const price = document.createElement("span");
        price.className = "card-size";
        price.append(iconEl(Coins), String(CROPS[item.id].sale));
        info.append(price);
      } else if (item.kind !== "food") {
        // 사료는 배고픈 펫 곁의 버튼으로 준다 (여기서는 버리기만)
        const action = document.createElement("button");
        action.className = "btn small";
        const holding = on.seed() === item.id;
        action.textContent = item.kind === "seed" ? (holding ? t().stowSeed : t().holdSeed) : t().act_place;
        // 선실 가구는 선실 안에서만 놓는다
        const furn = item.kind === "structure" && item.id >= FURN_DECO;
        action.disabled = furn && !on.inCabin();
        action.onclick = () => {
          if (item.kind === "seed") on.holdSeed(holding ? null : item.id);
          else if (furn) {
            if (!on.furn(item.id - FURN_DECO)) return;
          } else if (!on.place(item.id)) return;
          panels.close();
        };
        actions.append(action);
      }
      v.bagDetail.replaceChildren(art, info, actions);
      return;
    }
    if (!c) return;
    const tx = t();
    const art = document.createElement("div");
    art.className = "detail-art";
    art.setAttribute("aria-hidden", "true");
    art.append(itemCanvas(c, 44, 28));
    const info = document.createElement("div");
    info.className = "detail-info";
    const name = document.createElement("b");
    name.className = "card-name";
    name.textContent = itemTitle(c);
    const tags = document.createElement("div");
    tags.className = "tags";
    if (!(c.dig && isDirty(c))) tags.append(rarityTag(c));
    tags.append(...variantTags(c), priceTag(c));
    if (c.dig) info.append(name, tags);
    else {
      const size = document.createElement("span");
      size.className = "card-size";
      size.textContent = `${c.size}cm`;
      info.append(name, size, tags);
    }
    const btns = document.createElement("div");
    btns.className = "detail-btns";
    const brag = document.createElement("button");
    brag.className = "btn small";
    brag.append(iconEl(Megaphone), tx.brag);
    brag.onclick = () => {
      on.brag(c);
      panels.close();
    };
    btns.append(dropBtn(btns), brag);
    v.bagDetail.replaceChildren(art, info, btns);
  };

  const render = () => {
    farmSlots = farmSlotsOf(save);
    const used = bagUsed(save);
    v.bagTitleCount.textContent = `${used}/${save.bagMax}`;
    const cells: HTMLElement[] = [];
    for (let i = 0; i < Math.max(save.bagMax, used); i++) {
      const item = farmSlots[i - save.bag.length];
      const s = item ? farmSlotEl(item, on.color()) : slotEl(save.bag[i]);
      if (item || save.bag[i]) {
        if (i === pick) s.classList.add("on");
        s.onclick = () => {
          pick = pick === i ? -1 : i;
          render();
        };
      }
      cells.push(s);
    }
    v.bagGrid.replaceChildren(...cells);
    detail();
  };

  return {
    open() {
      pick = save.bag.length ? save.bag.length - 1 : -1;
      render();
      panels.open(v.bagPanel);
    },
    /** 언어가 바뀌면 열린 창 다시 */
    refresh: () => !v.bagPanel.hidden && render(),
  };
}
