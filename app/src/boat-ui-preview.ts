import { Coins, Palette } from "lucide";
import "@party/ui";
import { iconEl } from "@party/ui";
import "../../games/fish/src/style.css";
import { drawBoatBack, drawBoatFront } from "../../games/fish/src/boat";
import type { ShownBoat } from "../../games/fish/src/boatctl";
import { BOAT_KINDS, RENT_PRICE } from "../../games/fish/src/boats";
import { fitLine } from "../../games/fish/src/fit";

/**
 * 배 꾸미기 UI 시안 (돈·서버·저장 없음): 배 가게 창(사기·적용·꾸미기 입구) + 꾸미기 창(미리보기·탭·옵션 칸·적용).
 * 통통배·쾌속선·고래호는 꾸미기 없음, 중형·대형 선박만 꾸민다.
 * 옵션 그림과 중형·대형 배 그림은 자리표시 (실제 그림은 boat-preview.html 의 것을 옮겨 올 때 넣는다. 미리보기는 게임의 쾌속선·고래호로 대신).
 */
/** 가게 줄: 앞 3종은 꾸미기 없음, 뒤 2종(중형·대형)만 꾸민다. art: 자리표시로 그릴 게임 배 종류 */
const SHIPS = [
  { name: "통통배", fx: "2명", price: 10000, art: 0, dress: false },
  { name: "쾌속선", fx: "2명", price: 30000, art: 1, dress: false },
  { name: "고래호", fx: "4명", price: 100000, art: 2, dress: false },
  { name: "중형 선박", fx: "4명", price: 200000, art: 1, dress: true },
  { name: "대형 선박", fx: "6명", price: 400000, art: 2, dress: true },
];
const COLORS: [string, string][] = [
  ["청록", "#5fa6a3"], ["남색", "#3f5f8f"], ["산호", "#c96e61"], ["하늘", "#79a9c4"], ["민트", "#9dc3a5"], ["올리브", "#8e9964"],
  ["겨자", "#d8ad59"], ["벽돌", "#bd805f"], ["장미", "#cd92a2"], ["라벤더", "#a495bf"], ["모래", "#dac3a2"], ["먹색", "#67727a"],
];
const WALLS: [string, string][] = [["크림", "#f4e6cf"], ["세이지", "#cad6b6"], ["하늘 줄무늬", "#d7e8ea"], ["살구 도트", "#f0d8c6"], ["연보라 줄무늬", "#e5deed"]];
const FLOORS: [string, string][] = [["밝은 나무", "#efd0a4"], ["꿀빛 나무", "#d5a574"], ["회갈색 나무", "#bea795"], ["청록 타일", "#c4d6ce"], ["크림 타일", "#ecdbc0"]];
const CABINS = Array.from({ length: 24 }, (_, i) => `선실 ${i + 1}`);
const SAILS = ["없음", ...Array.from({ length: 14 }, (_, i) => `돛 ${i + 1}`)];
const HULLS = Array.from({ length: 18 }, (_, i) => `선체 ${i + 1}`);
const DECKS = ["나무", "짙은 나무", "줄무늬"];

type Pick = { hull: number; cabin: number; sail: number; deck: number; color: number; roof: number; wall: number; floor: number };

/**
 * 가격: 기본형은 종류마다 같은 값, 테마형은 그림 손이 간 만큼 (시안 그리는 코드 줄 수를 기준으로 4단계).
 * 산 옵션은 영구 소장 (바꿔 쓰기 공짜), 색만 바꿀 때마다 값을 낸다.
 */
const HULL_PRICE = [4000, 4000, 4000, 4000, 4000, 4000, /* 고래 */ 30000, /* 외륜선 */ 11000, /* 백조 */ 17000, /* 바다거북 */ 30000, /* 별밤 */ 17000, /* 해돋이 */ 7000, /* 노을 */ 11000, /* 제비 */ 17000, /* 새잎 */ 17000, /* 가오리연 */ 11000, /* 파도 */ 17000, /* 줄무늬 */ 7000];
const CABIN_PRICE = [/* 꽃상자 */ 11000, /* 조종실 유리 */ 7000, /* 고양이 */ 17000, /* 낚시점 */ 17000, /* 증기선 */ 11000, /* 카페 차양 */ 17000, /* 유리 온실 */ 30000, /* 개방형 조타실 */ 7000, 4000, 4000, 4000, 4000, /* 천체 관측실 */ 30000, /* 등껍질 */ 17000, /* 깃털·왕관 */ 30000, /* 외륜 여객선 */ 17000, /* 고래 지느러미 */ 17000, /* 해돋이 */ 11000, /* 한옥 */ 30000, /* 날개 */ 17000, /* 새잎 */ 11000, /* 천막 */ 17000, /* 파도 */ 17000, /* 성곽 */ 11000];
const SAIL_PRICE = [0, /* 흰 돛 */ 2000, /* 줄무늬 */ 3000, /* 초승달 */ 4500, /* 해돋이 */ 4500, /* 노을 */ 6500, /* 제비 */ 6500, /* 새잎 */ 4500, /* 가오리연 */ 6500, /* 파도 */ 6500, /* 별밤 */ 6500, /* 거북 */ 6500, /* 백조 */ 4500, /* 외륜선 */ 4500, /* 고래 */ 9000];
const DECK_PRICE = [0, 1500, 2500];
const WALL_PRICE = [0, 1500, 2500, 2500, 2500];
const FLOOR_PRICE = [0, 1500, 1500, 2500, 2500];
const COLOR_PRICE = 2000;
/**
 * 가구: 배마다 개수 제한 없이 사서 가방에 두고, 선실 안 배치 모드에서 놓는다 (사는 즉시 반영, 적용 없음).
 * 어항은 배 안에만 놓는다. 어항 크기마다 넣는 물고기 수가 다르다. 개인 창고는 마을 창고와 같은 보관함을 배에서도 여는 자리
 */
const FURNITURE = [
  { name: "작은 어항", fx: "물고기 3마리", price: 5000, color: "#8fd0e8" },
  { name: "중간 어항", fx: "물고기 6마리", price: 15000, color: "#6fbfe0" },
  { name: "큰 어항", fx: "물고기 12마리", price: 40000, color: "#4fa8d6" },
  { name: "개인 창고", fx: "", price: 20000, color: "#c9a27a" },
];
const PRICES: Record<keyof Pick, number[] | number> = { hull: HULL_PRICE, cabin: CABIN_PRICE, sail: SAIL_PRICE, deck: DECK_PRICE, color: COLOR_PRICE, roof: COLOR_PRICE, wall: WALL_PRICE, floor: FLOOR_PRICE };
const priceOf = (field: keyof Pick, index: number) => { const p = PRICES[field]; return typeof p === "number" ? p : p[index]; };
/** 영구 소장하는 종류 (색은 아님) */
const KEPT: (keyof Pick)[] = ["hull", "cabin", "sail", "deck", "wall", "floor"];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const coins = (n: number) => {
  const s = el("span");
  s.append(iconEl(Coins), String(n));
  return s;
};
const sheet = (title: string) => {
  const root = el("div", "panel panel-window sheet fixed");
  const head = el("header", "panel-header");
  head.append(el("h2", "panel-title", title));
  const body = el("div", "sheet-body");
  root.append(head, body);
  return { root, body };
};

/** 배 그림 (게임 기본 배 3종: 색만 바꿔 미리보기) */
function drawBoat(canvas: HTMLCanvasElement, kind: number, width: number, side?: string) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.clientWidth * dpr || width * dpr;
  const h = canvas.height = (canvas.clientHeight || canvas.width / dpr / 2) * dpr;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, h);
  const k = ((width * dpr) / (110 * BOAT_KINDS[kind].art));
  ctx.setTransform(k, 0, 0, k, canvas.width / 2, h * 0.62);
  const b: ShownBoat = { id: 0, kind, owner: -1, x: 0, y: 0, f: 1, helm: -1, riders: [], vx: 0, vy: 0, moving: false };
  const colors = BOAT_KINDS[kind].colors;
  const keep = colors.wall;
  if (side) colors.wall = side;
  drawBoatBack(ctx, b, 0);
  drawBoatFront(ctx, b, 0);
  colors.wall = keep;
}

// ---------- 배 가게 ----------
function mountShop(root: HTMLElement, open: (kind: number) => void) {
  const { root: win, body } = sheet("배 가게");
  const top = el("div", "sheet-fixed shop-top end");
  const pill = el("div", "pill coins small");
  pill.append(iconEl(Coins), el("span", "", "52,000"));
  top.append(pill);
  const list = el("div", "panel-content shop-buy");
  body.append(top, list);
  root.append(win);
  const owned = new Set([0, 3]);
  let used = 3;

  const row = (icon: HTMLElement, name: string, fx: string, ...btns: HTMLElement[]) => {
    const r = el("div", "buy-row");
    const ic = el("span", "buy-icon");
    ic.append(icon);
    const text = el("span", "buy-text");
    text.append(el("b", "", name), el("small", "", fx));
    r.append(ic, text);
    if (btns.length > 1) {
      const wrap = el("div", "row-btns");
      wrap.append(...btns);
      r.append(wrap);
    } else r.append(...btns);
    return r;
  };
  const icon = (kind: number) => {
    const c = el("canvas");
    c.style.cssText = "width:46px;height:46px";
    requestAnimationFrame(() => drawBoat(c, kind, 40));
    return c;
  };
  const coinBtn = (n: number) => {
    const b = el("button", "btn mint");
    b.append(iconEl(Coins), String(n));
    return b;
  };
  const render = () => {
    const rent = coinBtn(RENT_PRICE);
    const rows = [row(icon(0), "빌리기", "통통배 한 번", rent)];
    SHIPS.forEach((k, i) => {
      const fx = k.fx;
      if (!owned.has(i)) {
        const buy = coinBtn(k.price);
        buy.onclick = () => {
          owned.add(i);
          used = i;
          render();
        };
        rows.push(row(icon(k.art), k.name, fx, buy));
        return;
      }
      const on = used === i;
      const use = el("button", on ? "btn ghost" : "btn", on ? "해제" : "적용");
      use.onclick = () => {
        used = on ? -1 : i;
        render();
      };
      if (!k.dress) {
        rows.push(row(icon(k.art), k.name, fx, use));
        return;
      }
      const dress = el("button", "icon-btn");
      dress.setAttribute("aria-label", "꾸미기");
      dress.append(iconEl(Palette));
      dress.onclick = () => open(i);
      rows.push(row(icon(k.art), k.name, fx, dress, use));
    });
    list.replaceChildren(...rows);
  };
  render();
}

// ---------- 배 꾸미기 ----------
type Tab = "outer" | "inner" | "perf";
const SUBS: Record<Tab, { id: string; label: string }[]> = {
  outer: [{ id: "hull", label: "선체" }, { id: "cabin", label: "선실" }, { id: "sail", label: "돛" }, { id: "deck", label: "갑판" }, { id: "color", label: "색" }],
  inner: [{ id: "tank", label: "가구" }, { id: "wall", label: "벽지" }, { id: "floor", label: "바닥" }],
  perf: [{ id: "speed", label: "속도" }],
};
/** 속도 업그레이드: 단계마다 값이 오르고, 적용 없이 사는 즉시 반영 */
const SPEED_STEPS = [2000, 4000, 8000, 16000, 32000];

function mountDress(root: HTMLElement) {
  const { root: win, body } = sheet("배 꾸미기");
  const title = win.querySelector(".panel-title")!;
  const view = el("div", "sheet-fixed boat-view");
  const canvas = el("canvas", "boat-canvas");
  view.append(canvas);
  const tabs = el("div", "seg dress-tabs");
  const subs = el("div", "dress-subs");
  const top = el("div", "sheet-fixed dress-nav");
  top.append(tabs, subs);
  const content = el("div", "panel-content");
  const bar = el("div", "sheet-fixed sell-bar");
  const undo = el("button", "btn ghost small", "되돌리기");
  const sum = el("span", "sell-sum");
  const apply = el("button", "btn mint small", "적용");
  bar.append(undo, sum, apply);
  body.append(view, top, content, bar);
  root.append(win);

  const base: Pick = { hull: 0, cabin: 8, sail: 1, deck: 0, color: 0, roof: 2, wall: 0, floor: 0 };
  let saved: Pick = { ...base };
  const owned: Record<string, Set<number>> = { hull: new Set([0]), cabin: new Set([8]), sail: new Set([0, 1]), deck: new Set([0]), wall: new Set([0]), floor: new Set([0]) };
  let now: Pick = { ...base };
  let ship = 3;
  let tab: Tab = "outer";
  let sub = "hull";
  const have = FURNITURE.map(() => 0);
  let speed = 0;

  /** 이 옵션을 쓰려면 낼 값 (0 = 이미 내 것) */
  const owes = (field: keyof Pick, index: number) => (KEPT.includes(field) ? (owned[field].has(index) ? 0 : priceOf(field, index)) : index === saved[field] ? 0 : priceOf(field, index));
  const cost = () => (Object.keys(PRICES) as (keyof Pick)[]).reduce((a, k) => a + owes(k, now[k]), 0);

  /** state: 낼 값 · "using" 사용 중 · "own" 보유 (바꿔 쓰기 공짜) */
  const slot = (name: string, state: number | "using" | "own", on: boolean, art: HTMLElement, pick: () => void) => {
    const b = el("button", `slot${on ? " on" : ""}`);
    const n = el("small", "slot-name", name);
    const meta = el("small", "slot-meta");
    meta.append(typeof state === "number" ? coins(state) : el("span", "", state === "using" ? "사용 중" : "보유"));
    b.append(art, fitLine(n), fitLine(meta));
    b.onclick = pick;
    return b;
  };
  const thumb = (color: string, shape: "boat" | "sail" | "cabin" | "swatch") => {
    const s = el("span", `thumb ${shape}`);
    s.style.setProperty("--c", color);
    return s;
  };

  const grid = (items: { name: string; art: HTMLElement; field: keyof Pick; index: number }[]) => {
    const g = el("div", "slots");
    for (const it of items) {
      const on = now[it.field] === it.index;
      const kept = KEPT.includes(it.field);
      const state = saved[it.field] === it.index ? "using" : kept && owned[it.field].has(it.index) ? "own" : priceOf(it.field, it.index);
      g.append(slot(it.name, state, on, it.art, () => {
        now = { ...now, [it.field]: it.index };
        render();
      }));
    }
    return g;
  };
  const head = (text: string) => el("div", "stash-head", text);

  const render = () => {
    tabs.replaceChildren(...(["outer", "inner", "perf"] as Tab[]).map((id) => {
      const b = el("button", id === tab ? "on" : "", id === "outer" ? "외관" : id === "inner" ? "내부" : "성능");
      b.onclick = () => {
        tab = id;
        sub = SUBS[id][0].id;
        render();
      };
      return b;
    }));
    subs.replaceChildren(...SUBS[tab].map((s) => {
      const b = el("button", s.id === sub ? "on" : "", s.label);
      b.onclick = () => {
        sub = s.id;
        render();
      };
      return b;
    }));
    const side = COLORS[now.color][1];
    const buyList = sub === "speed" || sub === "tank";
    content.classList.toggle("shop-buy", buyList);
    bar.hidden = buyList;
    if (sub === "speed") {
      const price = SPEED_STEPS[speed];
      const r = el("div", "buy-row");
      const text = el("span", "buy-text");
      const pips = el("small", "speed-pips");
      for (let i = 0; i < SPEED_STEPS.length; i++) pips.append(el("i", i < speed ? "on" : ""));
      text.append(el("b", "", "속도"), pips, el("small", "", `${speed}/${SPEED_STEPS.length}단계 · +${speed * 8}%`));
      const buy = price === undefined ? el("button", "btn ghost", "최고") : el("button", "btn mint");
      if (price === undefined) buy.disabled = true;
      else {
        buy.append(iconEl(Coins), String(price));
        buy.onclick = () => {
          speed++;
          render();
        };
      }
      r.append(text, buy);
      content.replaceChildren(r);
    } else if (sub === "hull") content.replaceChildren(grid(HULLS.map((name, index) => ({ name, art: thumb(side, "boat"), field: "hull", index }))));
    else if (sub === "cabin") content.replaceChildren(grid(CABINS.map((name, index) => ({ name, art: thumb(COLORS[now.roof][1], "cabin"), field: "cabin", index }))));
    else if (sub === "sail") content.replaceChildren(grid(SAILS.map((name, index) => ({ name, art: thumb("#fffaf2", "sail"), field: "sail", index }))));
    else if (sub === "deck") content.replaceChildren(grid(DECKS.map((name, index) => ({ name, art: thumb(["#d9a86f", "#a77a58", "#ebc38d"][index], "swatch"), field: "deck", index }))));
    else if (sub === "color") {
      content.replaceChildren(
        head("선체색"), grid(COLORS.map(([name, c], index) => ({ name, art: thumb(c, "swatch"), field: "color", index }))),
        head("선실색"), grid(COLORS.map(([name, c], index) => ({ name, art: thumb(c, "swatch"), field: "roof", index }))),
      );
    } else if (sub === "wall") content.replaceChildren(grid(WALLS.map(([name, c], index) => ({ name, art: thumb(c, "swatch"), field: "wall", index }))));
    else if (sub === "floor") content.replaceChildren(grid(FLOORS.map(([name, c], index) => ({ name, art: thumb(c, "swatch"), field: "floor", index }))));
    else {
      const rows = FURNITURE.map((f, i) => {
        const r = el("div", "buy-row");
        const ic = el("span", "buy-icon");
        ic.append(thumb(f.color, "swatch"));
        const text = el("span", "buy-text");
        text.append(el("b", "", f.name), el("small", "", [f.fx, have[i] ? `보유 ${have[i]}` : ""].filter(Boolean).join(" · ")));
        const buy = el("button", "btn mint");
        buy.append(iconEl(Coins), String(f.price));
        buy.onclick = () => {
          have[i]++;
          render();
        };
        r.append(ic, text, buy);
        return r;
      });
      content.replaceChildren(...rows, el("p", "slots-empty", "가구는 선실 안 배치 모드에서 놓아요"));
    }
    const c = cost();
    sum.replaceChildren(...(c ? [coins(c)] : []));
    apply.disabled = c === 0;
    undo.disabled = c === 0;
    title.textContent = `${SHIPS[ship].name} 꾸미기`;
    drawBoat(canvas, SHIPS[ship].art, 190, side);
  };
  undo.onclick = () => {
    now = { ...saved };
    render();
  };
  apply.onclick = () => {
    for (const k of KEPT) owned[k].add(now[k]);
    saved = { ...now };
    render();
  };
  return {
    show(k: number) {
      ship = k;
      sub = SUBS[tab][0].id;
      render();
      win.scrollIntoView({ block: "nearest" });
    },
  };
}

const dress = mountDress(document.getElementById("boat-dress")!);
mountShop(document.getElementById("boat-shop")!, (k) => dress.show(k));
dress.show(3);
