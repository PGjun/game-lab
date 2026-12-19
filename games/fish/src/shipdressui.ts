import { Coins } from "lucide";
import { getLang, iconEl } from "@party/ui";
import type { Save } from "./economy";
import { fitLine } from "./fit";
import type { Panels } from "./panels";
import { drawRoomView } from "./cabinroom";
import { drawShipAt, fitShip, partThumb } from "./shipthumb";
import { FLOORS, KEPT, LOOK_COUNT, lookCost, lookPrice, ROOM_CELL, ROOM_STEPS, roomPrice, SHIP_COLORS, SHIP_FIRST, shipRoom, SPEED_PCT, SPEED_STEPS, type Look, type LookField, type ShipSave } from "./ships";
import { BOATS, SHIP_COLOR_NAMES, SHIP_DECKS, SHIP_FLOORS, SHIP_WALLS } from "./shop";
import { t } from "./texts";
import type { FishView } from "./view";

type Tab = "outer" | "inner" | "perf";
const SUBS: Record<Tab, string[]> = { outer: ["hull", "cabin", "sail", "deck", "color", "roof"], inner: ["wall", "floor", "room"], perf: ["speed"] };
const TABS: Tab[] = ["outer", "inner", "perf"];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const coins = (n: number) => {
  const s = el("span", "coins-tag");
  s.append(iconEl(Coins), String(n));
  return s;
};

/** 꾸미기 창 위의 배 그림 (고른 모양 그대로), inner: 선실 한 층을 보일 때 */
function drawLook(canvas: HTMLCanvasElement, kind: number, look: Look, inner: { ship: ShipSave; floor: number } | null) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 110;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d")!;
  if (inner) {
    ctx.fillStyle = "#e9ded0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return drawRoomView(ctx, w, h, dpr, kind - SHIP_FIRST, look, inner.ship.furn, inner.ship.rooms, inner.floor, 0);
  }
  fitShip(ctx, kind, w, h, dpr);
  drawShipAt(ctx, kind, look);
}

/**
 * 중형·대형 선박 꾸미기 창 (배 가게에서만 연다): 외관(선체·선실·돛·갑판·색) · 내부(벽지·바닥·넓히기) · 성능(속도).
 * 고른 것은 적용을 눌러야 서버가 값을 받는다. 값 셈은 ships.ts (서버와 같은 것). 속도·넓히기는 사는 즉시.
 */
export function createShipDress(v: FishView, save: Save, panels: Panels, on: { dress(kind: number, look: Look): void; speed(kind: number): void; room(kind: number, floor: number): void }) {
  const win = v.dressPanel;
  const title = win.querySelector<HTMLElement>(".panel-title")!;
  let kind = SHIP_FIRST;
  let tab: Tab = "outer";
  let sub = "hull";
  let now: Look | null = null;
  /** 넓히기에서 미리 보는 층 */
  let shown = 0;

  const ship = () => save.ships[kind - SHIP_FIRST];

  /** state: 낼 값 · "using" · "own" */
  const slot = (name: string, state: number | "using" | "own", on: boolean, art: HTMLElement, pick: () => void) => {
    const tx = t();
    const b = el("button", `slot${on ? " on" : ""}`);
    const meta = el("small", "slot-meta");
    meta.append(typeof state === "number" ? coins(state) : el("span", "", state === "using" ? tx.dressUsing : tx.dressOwned));
    b.append(art, fitLine(el("small", "slot-name", name)), fitLine(meta));
    b.onclick = pick;
    return b;
  };

  const grid = (field: LookField, items: { name: string; art: HTMLElement }[]) => {
    const g = el("div", "slots");
    const s = ship();
    items.forEach((it, index) => {
      const kept = (KEPT as readonly string[]).includes(field);
      const state = s.look[field] === index ? "using" : kept && s.own[field as (typeof KEPT)[number]] & (1 << index) ? "own" : lookPrice(field, index);
      g.append(slot(it.name, state, now![field] === index, it.art, () => {
        now = { ...now!, [field]: index };
        render();
      }));
    });
    return g;
  };

  const render = () => {
    const tx = t();
    const lang = getLang();
    const s = ship();
    if (!s) return;
    now ??= { ...s.look };
    const num = (tpl: string, n: number) => tpl.replace("{n}", String(n + 1));
    const label: Record<string, string> = { hull: tx.subHull, cabin: tx.subCabin, sail: tx.subSail, deck: tx.subDeck, color: tx.hullColor, roof: tx.cabinColor, wall: tx.subWall, floor: tx.subFloor, room: tx.subRoom, speed: tx.speedName };
    const tabName: Record<Tab, string> = { outer: tx.tabOuter, inner: tx.tabInner, perf: tx.tabPerf };

    v.dressTabs.replaceChildren(...TABS.map((id) => {
      const b = el("button", id === tab ? "on" : "", tabName[id]);
      b.onclick = () => {
        tab = id;
        sub = SUBS[id][0];
        render();
      };
      return b;
    }));
    v.dressSubs.replaceChildren(...SUBS[tab].map((id) => {
      const b = el("button", id === sub ? "on" : "", label[id]);
      b.onclick = () => {
        sub = id;
        render();
      };
      return b;
    }));

    const buyList = sub === "speed" || sub === "room";
    /** 사는 줄 하나: 이름 · 단계 눈금 · 설명 · 값 버튼 (다 샀으면 최대) */
    const buyRow = (name: string, steps: number, lv: number, note: string, price: number | undefined, go: () => void) => {
      const r = el("div", "buy-row");
      const text = el("span", "buy-text");
      const pips = el("small", "speed-pips");
      for (let i = 0; i < steps; i++) pips.append(el("i", i < lv ? "on" : ""));
      text.append(el("b", "", name), ...(steps ? [pips] : []), el("small", "", note));
      const buy = price === undefined ? el("button", "btn ghost", tx.max) : el("button", "btn mint");
      if (price === undefined) buy.disabled = true;
      else {
        buy.append(iconEl(Coins), String(price));
        buy.disabled = save.coins < price;
        buy.onclick = () => {
          buy.disabled = true;
          go();
        };
      }
      r.append(text, buy);
      return r;
    };
    v.dressContent.classList.toggle("shop-buy", buyList);
    v.dressBar.hidden = buyList;
    const content: HTMLElement[] = [];
    if (sub === "speed") {
      content.push(buyRow(tx.speedName, SPEED_STEPS.length, s.speed, `${s.speed}/${SPEED_STEPS.length} · +${s.speed * SPEED_PCT}%`, SPEED_STEPS[s.speed], () => on.speed(kind)));
    } else if (sub === "room") {
      // 층마다 한 줄: 넓이 칸 수 (2층이 없으면 짓기). 줄을 누르면 그 층을 위에 보인다
      for (let f = 0; f < FLOORS; f++) {
        const r = shipRoom(kind - SHIP_FIRST, s.rooms, f);
        const lv = s.rooms[f];
        const size = r ? `${(r.right - r.left) / ROOM_CELL}×${(r.bottom - r.top) / ROOM_CELL}` : "";
        const row = buyRow(tx.floorN.replace("{n}", String(f + 1)), lv === undefined ? 0 : ROOM_STEPS.length, lv ?? 0, size, roomPrice(s.rooms, f), () => on.room(kind, f));
        if (r) {
          row.classList.toggle("on", shown === f);
          row.onclick = () => {
            shown = f;
            render();
          };
        }
        content.push(row);
      }
    } else {
      const range = (f: LookField) => Array.from({ length: LOOK_COUNT[f] }, (_, i) => i);
      if (sub === "hull") content.push(grid("hull", range("hull").map((i) => ({ name: num(tx.hullN, i), art: partThumb(kind, now!, "hull", i) }))));
      else if (sub === "cabin") content.push(grid("cabin", range("cabin").map((i) => ({ name: num(tx.cabinN, i), art: partThumb(kind, now!, "cabin", i) }))));
      else if (sub === "sail") content.push(grid("sail", range("sail").map((i) => ({ name: i === 0 ? tx.noSail : num(tx.sailN, i - 1), art: partThumb(kind, now!, "sail", i) }))));
      else if (sub === "deck") content.push(grid("deck", SHIP_DECKS.map((n, i) => ({ name: n[lang], art: partThumb(kind, now!, "deck", i) }))));
      else if (sub === "color" || sub === "roof") {
        content.push(grid(sub, SHIP_COLORS.map((_, i) => ({ name: SHIP_COLOR_NAMES[i][lang], art: partThumb(kind, now!, sub as LookField, i) }))));
      } else if (sub === "wall") content.push(grid("wall", SHIP_WALLS.map((w, i) => ({ name: w.name[lang], art: partThumb(kind, now!, "wall", i) }))));
      else content.push(grid("floor", SHIP_FLOORS.map((w, i) => ({ name: w.name[lang], art: partThumb(kind, now!, "floor", i) }))));
    }
    v.dressContent.replaceChildren(...content);

    const cost = lookCost(s, now);
    v.dressSum.replaceChildren(...(cost ? [coins(cost)] : []));
    v.dressApply.disabled = cost === 0 && JSON.stringify(now) === JSON.stringify(s.look) ? true : cost > save.coins;
    v.dressUndo.disabled = JSON.stringify(now) === JSON.stringify(s.look);
    title.textContent = tx.dressTitle.replace("{name}", BOATS[kind][lang]);
    if (s.rooms[shown] === undefined) shown = 0;
    drawLook(v.dressCanvas, kind, now, tab === "inner" ? { ship: s, floor: sub === "room" ? shown : 0 } : null);
  };

  v.dressUndo.onclick = () => {
    now = { ...ship().look };
    render();
  };
  v.dressApply.onclick = () => {
    v.dressApply.disabled = true;
    on.dress(kind, now!);
  };

  return {
    open(k: number) {
      kind = k;
      tab = "outer";
      sub = "hull";
      shown = 0;
      now = null;
      render();
      panels.open(win);
      render();
    },
    /** 저장이 바뀌어 왔을 때 (적용·속도 결과): 적용된 모양이면 고른 것을 지금 것으로 맞춘다 */
    refresh() {
      if (win.hidden) return;
      const s = ship();
      if (s && now && lookCost(s, now) === 0) now = { ...s.look, ...now };
      render();
    },
  };
}
