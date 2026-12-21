import "@party/ui";
import "../../games/fish/src/style.css";
import { Coins, Plus } from "lucide";
import { iconEl } from "@party/ui";
import { slotEl } from "../../games/fish/src/bag";
import { SPECIES } from "../../games/fish/src/fishes";
import type { Catch } from "../../games/fish/src/types";

/**
 * 창고 늘리기 시안 (돈·서버·저장 없음): 창고 칸 맨 끝에 + 칸. 누르면 아래 줄에 "+5칸 · 값 · 늘리기".
 * 처음 30칸, 5칸씩 5,000 (늘 같은 값), 돈으로는 100칸까지 (14번, 모두 7만). 100~200칸은 출시 때 과금으로.
 */
const START = 30;
const STEP = 5;
const PRICE = 5000;
const MAX = 100;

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
const won = (n: number) => n.toLocaleString("ko-KR");

const root = document.getElementById("stash-grow")!;
const tools = el("div", "seg");
const win = el("div", "panel panel-window sheet");
const head = el("header", "panel-header");
const title = el("h2", "panel-title");
const coinPill = el("div", "pill coins small");
const coinNum = el("span");
coinPill.append(iconEl(Coins), coinNum);
head.append(title, coinPill);
const body = el("div", "sheet-body");
const box = el("div", "panel-content stash-box");
const grid = el("div", "slots");
box.append(grid);
const bagHead = el("h3", "sheet-fixed stash-head");
const bagBox = el("div", "panel-content stash-box");
const bagGrid = el("div", "slots");
bagBox.append(bagGrid);
const detail = el("footer", "sheet-fixed bag-detail stash-detail");
body.append(box, bagHead, bagBox, detail);
win.append(head, body);
root.append(tools, win);

let max = START;
let coins = 20000;
let picking = false;
const items: Catch[] = Array.from({ length: 27 }, (_, i) => fish(i * 7 + 3));
const bag: Catch[] = [4, 9, 14, 21, 26].map(fish);

function plusSlot() {
  const s = el("button", "slot stash-plus");
  if (picking) s.classList.add("on");
  s.append(iconEl(Plus));
  s.onclick = () => {
    picking = !picking;
    render();
  };
  return s;
}

function renderDetail() {
  detail.hidden = !picking || max >= MAX;
  if (detail.hidden) return detail.replaceChildren();
  const art = el("div", "detail-art");
  art.append(iconEl(Plus));
  const info = el("div", "detail-info");
  const tags = el("div", "tags");
  const tag = el("span", "tag price");
  tag.append(iconEl(Coins), document.createTextNode(won(PRICE)));
  tags.append(tag);
  info.append(el("b", "card-name", `창고 +${STEP}칸`), el("span", "card-size", `${max} → ${max + STEP}`), tags);
  const btns = el("div", "detail-btns");
  const go = el("button", "btn small", "늘리기");
  go.disabled = coins < PRICE;
  go.onclick = () => {
    coins -= PRICE;
    max += STEP;
    picking = max < MAX;
    render();
  };
  btns.append(go);
  detail.replaceChildren(art, info, btns);
}

function render() {
  title.textContent = `창고 ${items.length}/${max}`;
  coinNum.textContent = won(coins);
  bagHead.textContent = `가방 ${bag.length}/20`;
  const cells = [
    ...items.map((c) => slotEl(c)),
    ...Array.from({ length: max - items.length }, () => slotEl(undefined)),
  ];
  if (max < MAX) cells.push(plusSlot());
  grid.replaceChildren(...cells);
  bagGrid.replaceChildren(...bag.map((c) => slotEl(c)), ...Array.from({ length: 20 - bag.length }, () => slotEl(undefined)));
  renderDetail();
}

const tool = (label: string, fn: () => void) => {
  const b = el("button", "", label);
  b.onclick = () => {
    fn();
    render();
  };
  return b;
};
tools.append(
  tool("돈 +5만", () => { coins += 50000; }),
  tool(`${MAX - STEP}칸으로`, () => { max = MAX - STEP; picking = false; }),
  tool("처음으로", () => { max = START; coins = 20000; picking = false; }),
);

render();
