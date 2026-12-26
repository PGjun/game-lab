import { PLAYER_COLORS } from "@party/art";
import { iconEl } from "@party/ui";
import { Amphora, Cat, Ghost, NotebookPen, Package, PawPrint, Sailboat, Ship, Shirt, ShoppingBasket, Ticket, type IconNode } from "lucide";
import { screenDpr } from "./camera";
import { HAUNT } from "./hauntsite";
import { kidCanvas, type KidLookPick } from "./kid";
import "./map.css";
import { MAP_BOX, MAP_SEA, paintMap } from "./mapart";
import type { Panels } from "./panels";
import { themeTitle } from "./prizeart";
import { t } from "./texts";
import type { Vec } from "./types";
import type { FishView } from "./view";
import { BOATSHOP, COLLECTOR, COSTUME, DIGSHOP, GACHAS, PETSHOP, SHOP, STASH, SUPPLY } from "./world";

/**
 * 지도 창 (시계 옆 버튼): 먼바다까지 섬 전체, 끌기 · 두 손가락 · 휠 · 버튼으로 확대.
 * 섬 그림은 한 장으로 구워 두고(mapart.ts) 보는 곳이 바뀔 때만 잘라 붙이고, 사람·배는 그 위 요소를 옮기기만 한다.
 * 서버에 새로 묻는 것은 없다: 이 기기가 이미 아는 자리만 보인다.
 */
type Rect = { x: number; y: number; w: number; h: number };
type ShopName = "shop" | "boatShop" | "supply" | "act_petshop" | "costume" | "haunt" | "digShop" | "collectorName" | "stash";
const mid = (r: Rect): Vec => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
/** 가게 표시: 누르면 이름 */
const SHOPS: { name: ShopName | (() => string); at: Vec; icon: IconNode; color: string }[] = [
  { name: "shop", at: mid(SHOP), icon: Cat, color: "#b06535" },
  { name: "boatShop", at: mid(BOATSHOP), icon: Ship, color: "#396c91" },
  { name: "supply", at: mid(SUPPLY), icon: ShoppingBasket, color: "#4b783b" },
  { name: "act_petshop", at: mid(PETSHOP), icon: PawPrint, color: "#a65a72" },
  { name: "costume", at: mid(COSTUME), icon: Shirt, color: "#765990" },
  { name: "haunt", at: mid(HAUNT), icon: Ghost, color: "#5b506d" },
  { name: "digShop", at: mid(DIGSHOP), icon: Amphora, color: "#7d572d" },
  { name: "collectorName", at: COLLECTOR, icon: NotebookPen, color: "#377167" },
  { name: "stash", at: STASH, icon: Package, color: "#6c4f36" },
  // 뽑기 기계는 테마마다 하나 (gacha.ts THEMES 순서)
  ...GACHAS.map((at, i) => ({ name: () => themeTitle(i), at, icon: Ticket, color: ["#b5486a", "#1f7a72", "#b8323c"][i] })),
];
/** 아이콘 하나의 자리 (px, 서로 이만큼 떨어진다) */
const ICON = 21;
/** 창 너비 상한 (px) · 구운 그림 긴 쪽 상한 (너무 크면 폰 메모리가 아깝다) */
const MAX_W = 620;
const BAKE_MAX = 2400;
const MAX_ZOOM = 4;
/** 확대 버튼 한 번에 (세 번이면 끝까지) */
const ZOOM_STEP = 1.6;
/** 이만큼(px) 넘게 움직이면 누르기가 아니라 끌기 */
const DRAG = 6;
/** 내 얼굴은 확대해서 밖으로 나가도 가장자리에 붙는다 (px) */
const ME_EDGE = 18;

/** 지도에 보일 사람 (look 이 바뀌면 얼굴을 다시 그린다) */
export type MapPerson = { seat: number; pos: Vec; color: number; look: KidLookPick };
/** 매 프레임 지도에 넘길 것: 나 · 다른 사람 · 띄워 둔 내 배 (타고 있거나 없으면 null) */
export type MapNow = { me: MapPerson; others: MapPerson[]; boat: Vec | null };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const move = (el: HTMLElement, p: Vec) => (el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`);

/** 바탕 없는 아이콘: 굵은 흰 선을 밑에 깔아 땅·바다와 떼어 놓는다 */
function glyph(icon: IconNode, color: string): HTMLElement {
  const el = document.createElement("span");
  el.className = "map-glyph";
  el.style.color = color;
  el.append(iconEl(icon), iconEl(icon));
  return el;
}
/** 가까운 표시끼리 겹치지 않게 조금씩 민다 (px) */
function spread(at: Vec[]): Vec[] {
  for (let n = 0; n < 60; n++) {
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const [a, b] = [at[i], at[j]];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= ICON) continue;
        const m = (ICON - d) / 2 / d;
        a.x -= dx * m; a.y -= dy * m;
        b.x += dx * m; b.y += dy * m;
      }
    }
  }
  return at;
}

export function createMap(v: FishView, panels: Panels) {
  const panel = v.mapPanel;
  const box = v.mapBox;
  const view = box.querySelector("canvas")!;
  const ctx = view.getContext("2d")!;
  const pins = box.querySelector<HTMLElement>(".map-pins")!;
  const [zoomOut, zoomIn] = box.querySelectorAll<HTMLButtonElement>(".map-zoom button");
  const baked = { cv: document.createElement("canvas"), key: "" };
  /** 지도 크기 (px), 딱 맞는 배율, 확대, 끌어 옮긴 만큼 (마을) */
  let [w, h] = [0, 0];
  let fit = 1;
  let zoom = 1;
  let pan: Vec = { x: 0, y: 0 };
  /** 보는 곳이 바뀌었다 (그림과 가게 표시를 다시 놓는다) */
  let dirty = true;
  /** 이름을 보일 가게 (없으면 -1) · 가게 표시가 실제로 놓인 곳 (px, 서로 비킨 뒤) */
  let picked = -1;
  let shopAt: Vec[] = [];

  const pin = (tag: "div" | "button", cls: string, ...kids: HTMLElement[]) => {
    const el = document.createElement(tag);
    el.className = `map-pin ${cls}`;
    el.append(...kids);
    pins.append(el);
    return el;
  };
  const shops = SHOPS.map((s, i) => {
    const name = document.createElement("span");
    name.className = "map-name";
    name.hidden = true;
    const el = pin("button", "map-shop", glyph(s.icon, s.color), name);
    el.onclick = () => {
      picked = picked === i ? -1 : i;
      dirty = true;
    };
    return { el, name };
  });
  const boat = pin("div", "", glyph(Sailboat, "#1f5f93"));
  const ring = document.createElement("span");
  ring.className = "map-ring";
  const mine = pin("div", "map-me", ring);
  /** 자리마다 얼굴 (한 번 그려 두고 옮기기만) */
  const faces = new Map<number, { el: HTMLElement; key: string }>();
  let mineKey = "";

  const lookKey = ({ color, look: k }: MapPerson) => `${color} ${k.hat} ${k.hair} ${k.eye} ${k.blush} ${k.shape} ${k.outfit}`;
  const face = (p: MapPerson) => {
    const { hat, hair, eye, blush, shape, outfit } = p.look;
    const cv = kidCanvas(p.color, { hat, hair, eye, blush, shape, outfit }, 30, 0.62, 15.5);
    cv.className = "map-face";
    cv.removeAttribute("style");
    cv.style.setProperty("--c", PLAYER_COLORS[p.color % PLAYER_COLORS.length][0]);
    return cv;
  };

  /** 마을 좌표 → 지도 px */
  const place = (p: Vec): Vec => {
    const s = fit * zoom;
    return { x: w / 2 + (p.x - MAP_BOX.x - MAP_BOX.w / 2 - pan.x) * s, y: h / 2 + (p.y - MAP_BOX.y - MAP_BOX.h / 2 - pan.y) * s };
  };
  /** 창 크기에 맞춰 지도 크기를 정하고, 섬을 (크기가 바뀌었으면) 다시 굽는다 */
  function layout() {
    if (panel.hidden) return;
    const pad = getComputedStyle(panel);
    const mw = Math.min(MAX_W, panel.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight));
    const mh = panel.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
    fit = Math.min(mw / MAP_BOX.w, mh / MAP_BOX.h);
    [w, h] = [Math.round(MAP_BOX.w * fit), Math.round(MAP_BOX.h * fit)];
    panel.style.setProperty("--panel-width", `${w}px`);
    box.style.height = `${h}px`;
    const dpr = screenDpr();
    view.width = Math.round(w * dpr);
    view.height = Math.round(h * dpr);
    // 확대해도 흐리지 않게 두 배로 굽는다
    const k = Math.min(BAKE_MAX / Math.max(MAP_BOX.w, MAP_BOX.h), fit * dpr * 2);
    const key = `${fit.toFixed(4)} ${k.toFixed(4)}`;
    if (key !== baked.key) {
      baked.key = key;
      baked.cv.width = Math.ceil(MAP_BOX.w * k);
      baked.cv.height = Math.ceil(MAP_BOX.h * k);
      const c = baked.cv.getContext("2d")!;
      c.setTransform(k, 0, 0, k, -MAP_BOX.x * k, -MAP_BOX.y * k);
      paintMap(c, 1 / fit);
    }
    dirty = true;
  }

  /** 고른 가게 이름: 아이콘 위 (자리가 없으면 아래), 지도 밖으로 안 나가게 */
  function showName() {
    shops.forEach(({ el, name }, i) => {
      name.hidden = i !== picked;
      el.classList.toggle("on", i === picked);
      if (name.hidden) return;
      const at = shopAt[i];
      const [nw, nh] = [name.offsetWidth, name.offsetHeight];
      const up = ICON / 2 + nh / 2 + 6;
      name.style.left = `${clamp(0, nw / 2 + 6 - at.x, w - nw / 2 - 6 - at.x)}px`;
      name.style.top = `${at.y - up - nh / 2 < 4 ? up : -up}px`;
    });
  }
  function redraw() {
    dirty = false;
    const dpr = view.width / w;
    const s = fit * zoom;
    const at = place(MAP_BOX);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = MAP_SEA;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(baked.cv, at.x, at.y, MAP_BOX.w * s, MAP_BOX.h * s);
    zoomIn.disabled = zoom >= MAX_ZOOM;
    zoomOut.disabled = zoom <= 1;
    shopAt = spread(SHOPS.map((x) => place(x.at)));
    shops.forEach((x, i) => move(x.el, shopAt[i]));
    showName();
  }

  // ---------- 끌기 · 두 손가락 · 휠 · 버튼 ----------
  const fingers = new Map<number, Vec>();
  let dragged = false;
  const local = (e: PointerEvent | WheelEvent): Vec => {
    const b = box.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  /** 지도 밖이 보이지 않게 */
  function limit() {
    const half = (size: number, px: number) => Math.max(0, size / 2 - px / 2 / (fit * zoom));
    const [mx, my] = [half(MAP_BOX.w, w), half(MAP_BOX.h, h)];
    pan = { x: clamp(pan.x, -mx, mx), y: clamp(pan.y, -my, my) };
    dirty = true;
  }
  /** 지도 점 at 이 제자리에 있게 확대 */
  function zoomAt(at: Vec, by: number) {
    const was = fit * zoom;
    zoom = clamp(zoom * by, 1, MAX_ZOOM);
    const less = 1 / was - 1 / (fit * zoom);
    pan = { x: pan.x + (at.x - w / 2) * less, y: pan.y + (at.y - h / 2) * less };
    limit();
  }
  const middle = () => ({ x: w / 2, y: h / 2 });
  zoomIn.onclick = () => zoomAt(middle(), ZOOM_STEP);
  zoomOut.onclick = () => zoomAt(middle(), 1 / ZOOM_STEP);
  const off = new AbortController();
  const { signal } = off;
  panel.addEventListener("pointerdown", () => { if (!fingers.size) dragged = false; }, { capture: true });
  // 끌다가 뗀 것은 누르기가 아니다 (가게 이름이 뜨거나, 창 밖에서 떼면 창이 닫히지 않게)
  panel.addEventListener("click", (e) => { if (dragged) e.stopImmediatePropagation(); }, { capture: true });
  box.addEventListener("pointerdown", (e) => {
    if (!(e.target as Element).closest(".map-zoom")) fingers.set(e.pointerId, local(e));
  });
  addEventListener("pointermove", (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const to = local(e);
    if (!dragged && Math.hypot(to.x - was.x, to.y - was.y) < DRAG) return;
    dragged = true;
    fingers.set(e.pointerId, to);
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    // 두 손가락이면 가운데가 절반씩 움직인다
    const s = fit * zoom * (other ? 2 : 1);
    pan = { x: pan.x - (to.x - was.x) / s, y: pan.y - (to.y - was.y) / s };
    if (!other) return limit();
    const gap = (p: Vec) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
    zoomAt({ x: (to.x + other.x) / 2, y: (to.y + other.y) / 2 }, gap(to) / gap(was));
  }, { signal });
  for (const k of ["pointerup", "pointercancel"] as const) addEventListener(k, (e) => fingers.delete(e.pointerId), { signal });
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomAt(local(e), Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  addEventListener("resize", () => { layout(); if (!panel.hidden) limit(); }, { signal });

  const refresh = () => {
    shops.forEach(({ el, name }, i) => {
      const label = SHOPS[i].name;
      name.textContent = typeof label === "string" ? t()[label] : label();
      el.setAttribute("aria-label", name.textContent);
    });
    dirty = true;
  };
  return {
    refresh,
    open() {
      zoom = 1;
      pan = { x: 0, y: 0 };
      picked = -1;
      fingers.clear();
      panels.open(panel);
      layout();
    },
    /** 창이 열려 있을 때만 매 프레임: 움직이는 표시만 옮긴다 */
    frame(now: () => MapNow) {
      if (panel.hidden) return;
      if (dirty) redraw();
      const { me, others, boat: ship } = now();
      for (const [seat, f] of faces) {
        if (others.some((p) => p.seat === seat)) continue;
        f.el.remove();
        faces.delete(seat);
      }
      for (const p of others) {
        let f = faces.get(p.seat);
        const key = lookKey(p);
        if (!f) faces.set(p.seat, (f = { el: pin("div", "map-friend"), key: "" }));
        if (f.key !== key) {
          f.key = key;
          f.el.replaceChildren(face(p));
        }
        move(f.el, place(p.pos));
      }
      boat.hidden = !ship;
      if (ship) {
        // 배 가게 앞에 세운 배는 가게 표시와 겹치지 않게 비킨다
        const at = place(ship);
        for (const q of shopAt) {
          const d = Math.hypot(at.x - q.x, at.y - q.y) || 1;
          if (d < ICON) Object.assign(at, { x: q.x + ((at.x - q.x) / d) * ICON, y: q.y + ((at.y - q.y) / d) * ICON });
        }
        move(boat, at);
      }
      const key = lookKey(me);
      if (key !== mineKey) {
        mineKey = key;
        mine.replaceChildren(ring, face(me));
      }
      const at = place(me.pos);
      move(mine, { x: clamp(at.x, ME_EDGE, w - ME_EDGE), y: clamp(at.y, ME_EDGE, h - ME_EDGE) });
    },
    destroy: () => off.abort(),
  };
}
