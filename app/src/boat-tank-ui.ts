import "@party/ui";
import "../../games/fish/src/style.css";
import { slotEl } from "../../games/fish/src/bag";
import { itemCanvas, priceTag, rarityTag } from "../../games/fish/src/cards";
import { itemName } from "../../games/fish/src/catalog";
import { SPECIES } from "../../games/fish/src/fishes";
import type { Catch } from "../../games/fish/src/types";

/**
 * 어항 창 UI 시안 (돈·서버·저장 없음): 선실 안에서 어항 곁에 서서 누르면 열린다.
 * 위는 어항 칸 · 아래는 가방의 물고기 칸. 칸을 누르면 아래 상세에서 넣기·꺼내기. 헤엄치는 모습은 선실에 놓인 어항에서만 보인다.
 * 물고기만 넣는다 (곤충·주운 것은 안 됨). 어항 속 물고기는 가방 칸을 비운다.
 * 어항을 치우려면 물고기를 모두 꺼내야 한다 (치우기는 배치 모드에서). 팔기는 가방에 든 빈 어항을 상점에서
 */
const SIZES = [{ label: "작은 어항", n: 3 }, { label: "중간 어항", n: 6 }, { label: "큰 어항", n: 12 }];
const fish = (sp: number): Catch => {
  const s = SPECIES[sp % SPECIES.length];
  return { sp: sp % SPECIES.length, size: Math.round((s.min + s.max) / 2) };
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

function mount(root: HTMLElement) {
  const controls = el("div", "seg tank-sizes");
  const win = el("div", "panel panel-window sheet");
  const head = el("header", "panel-header");
  const title = el("h2", "panel-title");
  head.append(title);
  const body = el("div", "sheet-body");
  const tankBox = el("div", "panel-content stash-box");
  const tankGrid = el("div", "slots");
  tankBox.append(tankGrid);
  const bagHead = el("h3", "sheet-fixed stash-head");
  const bagBox = el("div", "panel-content stash-box");
  const bagGrid = el("div", "slots");
  bagBox.append(bagGrid);
  const detail = el("footer", "sheet-fixed bag-detail");
  body.append(tankBox, bagHead, bagBox, detail);
  win.append(head, body);
  root.append(controls, win);

  let cap = 1;
  let inTank: Catch[] = [fish(3), fish(20)];
  let bag: Catch[] = [4, 9, 14, 21, 26, 30, 33, 6, 11, 17].map(fish);
  let pick: { from: "tank" | "bag"; i: number } | null = null;

  function renderDetail() {
    const c = pick ? (pick.from === "tank" ? inTank : bag)[pick.i] : undefined;
    if (!c || !pick) return detail.replaceChildren();
    const a = el("div", "detail-art");
    a.append(itemCanvas(c, 44, 28));
    const info = el("div", "detail-info");
    const tags = el("div", "tags");
    tags.append(rarityTag(c), priceTag(c));
    info.append(el("b", "card-name", itemName(c)), el("span", "card-size", `${c.size}cm`), tags);
    const btns = el("div", "detail-btns");
    const go = el("button", "btn small");
    if (pick.from === "bag") {
      const full = inTank.length >= SIZES[cap].n;
      go.textContent = full ? "가득" : "넣기";
      go.disabled = full;
    } else {
      go.className = "btn small ghost";
      go.textContent = "꺼내기";
    }
    const from = pick.from;
    const i = pick.i;
    go.onclick = () => {
      if (from === "bag") inTank.push(...bag.splice(i, 1));
      else bag.push(...inTank.splice(i, 1));
      pick = null;
      render();
    };
    btns.append(go);
    detail.replaceChildren(a, info, btns);
  }

  function render() {
    const n = SIZES[cap].n;
    if (inTank.length > n) bag.push(...inTank.splice(n));
    title.textContent = `${SIZES[cap].label} ${inTank.length}/${n}`;
    bagHead.textContent = `가방 · 물고기 ${bag.length}`;
    const cell = (c: Catch | undefined, from: "tank" | "bag", i: number) => {
      const s = slotEl(c);
      if (!c) return s;
      if (pick?.from === from && pick.i === i) s.classList.add("on");
      s.onclick = () => {
        pick = pick?.from === from && pick.i === i ? null : { from, i };
        render();
      };
      return s;
    };
    tankGrid.replaceChildren(...Array.from({ length: n }, (_, i) => cell(inTank[i], "tank", i)));
    bagGrid.replaceChildren(...bag.map((c, i) => cell(c, "bag", i)));
    controls.replaceChildren(...SIZES.map((s, i) => {
      const b = el("button", i === cap ? "on" : "", s.label);
      b.onclick = () => {
        cap = i;
        pick = null;
        render();
      };
      return b;
    }));
    renderDetail();
  }

  render();
}

mount(document.getElementById("boat-tank")!);
