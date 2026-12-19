import { drawFish } from "../../games/fish/src/fishart";
import { RARITY, SPECIES } from "../../games/fish/src/fishes";
import { fishTables, TIERS, type Cell } from "../../games/fish/tools/data/tables";

/** 물고기 데이터 페이지: 표는 tables.ts (명령 `pnpm fish-data` 와 같다), 여기선 그리기만 */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", cls = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};

function fishCell(sp: number) {
  const box = el("div", "", "fish-name");
  const c = document.createElement("canvas");
  c.width = 112;
  c.height = 56;
  const ctx = c.getContext("2d")!;
  ctx.scale(2, 2);
  drawFish(ctx, sp, 28, 14, 46);
  const name = el("div");
  name.append(el("b", SPECIES[sp].name.ko), el("small", SPECIES[sp].name.ja));
  box.append(c, name);
  return box;
}

function cellEl(c: Cell) {
  const td = el("td");
  if (typeof c === "number") {
    td.textContent = c.toLocaleString("ko-KR");
    td.classList.add("num");
  } else if (typeof c === "string") {
    td.textContent = c;
    if (/^[\d,.~/%×+\-→ ]+$/.test(c)) td.classList.add("num");
  } else if ("tier" in c) {
    const tag = el("span", TIERS[c.tier], "tier");
    tag.style.background = RARITY[c.tier].color;
    td.append(tag);
  } else if ("fish" in c) {
    td.append(fishCell(c.fish));
  } else {
    td.textContent = c.bad;
    td.classList.add("num", "bad");
  }
  return td;
}

const root = document.querySelector(".fish-data")!;
for (const t of fishTables()) {
  const s = el("section", "", "fish-table");
  s.append(el("h2", t.title));
  if (t.note) s.append(el("p", t.note, "note"));
  const table = el("table");
  const head = el("tr");
  for (const h of t.head) head.append(el("th", h));
  table.append(head);
  for (const r of t.rows) {
    const tr = el("tr");
    for (const c of r) tr.append(cellEl(c));
    table.append(tr);
  }
  s.append(table);
  root.append(s);
}
