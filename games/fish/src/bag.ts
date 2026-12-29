import { Coins, Lock, LockOpen, Megaphone } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { boxCanvas } from "./boxart";
import { BOX_KINDS } from "./boxes";
import { itemCanvas, priceTag, rarityTag, variantTags } from "./cards";
import { itemColor, itemName, itemTitle } from "./catalog";
import { isDirty } from "./digs";
import { decoCanvas } from "./decoart";
import { CROPS } from "./crops";
import { DECO_KINDS, FURN_DECO } from "./decos";
import { fitLine } from "./fit";
import { DECOS } from "./shop";
import { bagUsed, canOpenBox, itemPrice, lockKey, stacksOf, STOCK_KEY, USE_MAX, useUsed, type Save, type Stock, type StockKey, type StockKind } from "./economy";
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

/** 소모품 (씨앗·사료): 가방 창의 소모품 탭, 따로 USE_MAX 칸 */
export const isUse = (kind: StockKind) => kind === "seed" || kind === "food";
/** 잠근 장식품·씨앗·작물·사료 종류인가 */
export const farmLocked = (save: Save, item: FarmSlot) => save.locks.includes(lockKey(STOCK_KEY[item.kind], item.id));

/** 잠근 칸: 왼쪽 위 작은 자물쇠 */
export function lockMark(slot: HTMLElement) {
  const m = document.createElement("span");
  m.className = "slot-lock";
  m.append(iconEl(Lock));
  slot.append(m);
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
  if (stack) s.append(stackEl(stack));
  if (price !== undefined) s.append(metaEl(coinsEl(price)));
  return s;
}

function stackEl(text: string): HTMLElement {
  const n = document.createElement("b");
  n.className = "stack-n";
  n.textContent = text;
  return n;
}

/** 랜덤 상자 칸 (종류마다 한 칸, 소모품 칸 수에 안 든다: boxes.ts) */
function boxSlotEl(kind: number, n: number): HTMLButtonElement {
  const name = BOX_KINDS[kind].name[getLang()];
  const s = document.createElement("button");
  s.className = "slot";
  s.setAttribute("aria-label", `${name} ×${n}`);
  s.append(boxCanvas(kind, 44, 32, 0.5), nameEl(name), stackEl(`×${n}`));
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
  brag(c: Catch): void; drop(i: number): void; lock(i: number): void; place(kind: number): boolean;
  /** 선실 가구(어항·창고·채집통) 놓기: 선실 안이 아니면 false */
  furn(f: number): boolean; inCabin(): boolean;
  /** 랜덤 상자 열기 */
  openBox(kind: number): void;
  color(): number; seed(): number | null; holdSeed(crop: number | null): void;
}) {
  /** 탭: 일반 (물고기·곤충·주운 것·장식품·작물) · 소모품 (랜덤 상자·씨앗·사료). 고른 칸은 서버 칸 번호 (두 탭이 같은 번호를 쓴다), 랜덤 상자는 -2부터 거꾸로 */
  let tab: "main" | "use" = "main";
  let pick = -1;
  let farmSlots: FarmSlot[] = [];

  /** 버리기 (모든 물건, 버튼 줄 맨 왼쪽, 글자만, 잠그면 막힌다): 누르면 이 줄 버튼을 다 막고 새 저장을 기다린다 */
  const dropBtn = (btns: HTMLElement, locked: boolean) => {
    const b = document.createElement("button");
    b.className = "btn ghost small";
    b.textContent = t().drop;
    b.disabled = locked;
    b.onclick = () => {
      on.drop(pick);
      btns.querySelectorAll("button").forEach((x) => (x.disabled = true));
    };
    return b;
  };

  /** 잠금: 이름 줄 오른쪽 끝 자물쇠 아이콘 (열림·닫힘) */
  const lockBtn = (locked: boolean) => {
    const b = document.createElement("button");
    b.className = "icon-btn lock-btn";
    b.setAttribute("aria-label", locked ? t().unlock : t().lock);
    b.append(iconEl(locked ? Lock : LockOpen));
    b.onclick = () => {
      on.lock(pick);
      b.disabled = true;
    };
    return b;
  };

  /** 랜덤 상자: 열기만 (잠금·버리기가 없다) */
  const boxDetail = (kind: number) => {
    const art = document.createElement("div");
    art.className = "detail-art";
    art.append(boxCanvas(kind, 44, 32, 0.5));
    const info = document.createElement("div");
    info.className = "detail-info";
    const name = document.createElement("b");
    name.className = "card-name";
    name.textContent = BOX_KINDS[kind].name[getLang()];
    const n = document.createElement("span");
    n.className = "card-size";
    n.textContent = `×${save.boxes[kind]}`;
    info.append(name, n);
    const btns = document.createElement("div");
    btns.className = "detail-btns";
    const open = document.createElement("button");
    open.className = "btn mint small";
    open.textContent = t().act_crate;
    open.disabled = !canOpenBox(save, kind);
    open.onclick = () => on.openBox(kind);
    btns.append(open);
    v.bagDetail.hidden = false;
    v.bagDetail.replaceChildren(art, info, btns);
  };

  const detail = () => {
    if (pick <= -2) return boxDetail(-2 - pick);
    const c = save.bag[pick];
    const item = farmSlots[pick - save.bag.length];
    // 이 탭에 물건이 없으면 아래 칸을 숨긴다 (있으면 늘 첫 칸을 골라 둔다)
    v.bagDetail.hidden = !c && !item;
    if (!c && !item) v.bagDetail.replaceChildren();
    if (item) {
      const locked = farmLocked(save, item);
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
      actions.append(dropBtn(actions, locked));
      if (item.kind === "produce") {
        const price = document.createElement("span");
        price.className = "card-size";
        price.append(iconEl(Coins), String(CROPS[item.id].sale));
        info.append(price);
      } else if (item.kind !== "food") {        // 사료는 배고픈 펫 곁의 버튼으로 준다 (여기서는 버리기만)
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
      info.append(lockBtn(locked));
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
    if (c.dig) info.append(name, lockBtn(!!c.lock), tags);
    else {
      const size = document.createElement("span");
      size.className = "card-size";
      size.textContent = `${c.size}cm`;
      info.append(name, size, lockBtn(!!c.lock), tags);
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
    btns.append(dropBtn(btns, !!c.lock), brag);
    v.bagDetail.replaceChildren(art, info, btns);
  };

  const render = () => {
    farmSlots = farmSlotsOf(save);
    const tx = t();
    // 이 탭의 칸들 (서버 칸 번호 · 칸)
    const shown: { i: number; el: HTMLButtonElement; locked: boolean }[] = [];
    if (tab === "main") save.bag.forEach((c, i) => shown.push({ i, el: slotEl(c), locked: !!c.lock }));
    else save.boxes.forEach((n, kind) => n && shown.push({ i: -2 - kind, el: boxSlotEl(kind, n), locked: false }));
    const boxes = shown.filter((x) => x.i <= -2).length;
    farmSlots.forEach((item, j) => {
      if (isUse(item.kind) === (tab === "use")) shown.push({ i: save.bag.length + j, el: farmSlotEl(item, on.color()), locked: farmLocked(save, item) });
    });
    // 고른 칸이 이 탭에 없으면 첫 칸 (아래 줄이 비지 않게)
    if (!shown.some((x) => x.i === pick)) pick = shown[0]?.i ?? -1;
    const used = tab === "main" ? bagUsed(save) : useUsed(save);
    const max = tab === "main" ? save.bagMax : USE_MAX;
    v.bagTitleCount.textContent = `${used}/${max}`;
    const tabBtn = (key: typeof tab, label: string) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = tab === key ? "on" : "";
      b.setAttribute("aria-pressed", String(tab === key));
      b.textContent = label;
      b.onclick = () => {
        if (tab === key) return;
        tab = key;
        pick = -1;
        render();
      };
      return b;
    };
    v.bagTabs.replaceChildren(tabBtn("main", tx.bagMain), tabBtn("use", tx.bagUse));
    const cells: HTMLElement[] = shown.map(({ i, el, locked }) => {
      if (locked) lockMark(el);
      if (i === pick) el.classList.add("on");
      el.onclick = () => {
        pick = i;
        render();
      };
      return el;
    });
    for (let k = cells.length; k < max + boxes; k++) cells.push(slotEl(undefined));
    v.bagGrid.replaceChildren(...cells);
    detail();
  };

  return {
    open() {
      tab = "main";
      pick = -1;
      render();
      panels.open(v.bagPanel);
    },
    /** 언어가 바뀌면 열린 창 다시 */
    refresh: () => !v.bagPanel.hidden && render(),
  };
}
