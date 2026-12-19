import { drawFish } from "../../games/fish/src/fishart";
import { priceOf, RARITY, SPECIES, type DayPart, type Zone } from "../../games/fish/src/fishes";

/** 물고기 표: 곳마다 등급 순으로, 게임 표(fishes.ts)를 그대로 읽어 나올 확률(rollSpecies 와 같은 무게)과 값 범위를 보인다 */
const ZONES: { zone: Zone; name: string }[] = [
  { zone: "river", name: "강" },
  { zone: "pond", name: "연못" },
  { zone: "sea", name: "바닷가" },
  { zone: "deep", name: "깊은 바다 (선착장 끝)" },
  { zone: "open", name: "먼바다 (배)" },
];
const PARTS: { part: DayPart; name: string }[] = [
  { part: 0, name: "아침" },
  { part: 1, name: "낮" },
  { part: 2, name: "저녁" },
  { part: 3, name: "밤" },
];
const TIERS = ["흔함", "보통", "귀함", "아주 귀함", "전설"];

const weight = (sp: number) => RARITY[SPECIES[sp].rarity].weight * (SPECIES[sp].odds ?? 1);
const shows = (sp: number, part: DayPart) => !SPECIES[sp].when || SPECIES[sp].when!.includes(part);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", cls = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};

function fishIcon(sp: number) {
  const c = document.createElement("canvas");
  c.width = 112;
  c.height = 56;
  const ctx = c.getContext("2d")!;
  ctx.scale(2, 2);
  drawFish(ctx, sp, 28, 14, 46);
  return c;
}

const root = document.querySelector(".fish-tables")!;
for (const { zone, name } of ZONES) {
  const list = SPECIES.map((s, i) => i).filter((i) => SPECIES[i].zone === zone).sort((a, b) => SPECIES[a].rarity - SPECIES[b].rarity || a - b);
  const total = PARTS.map(({ part }) => list.filter((i) => shows(i, part)).reduce((n, i) => n + weight(i), 0));
  const section = el("section", "", "fish-table");
  section.append(el("h2", `${name} · ${list.length}종`));
  const table = el("table");
  const head = el("tr");
  for (const h of ["", "이름", "등급", "크기 (cm)", ...PARTS.map((p) => p.name), "값 (냥)"]) head.append(el("th", h));
  table.append(head);
  for (const sp of list) {
    const s = SPECIES[sp];
    const tr = el("tr");
    const icon = el("td");
    icon.append(fishIcon(sp));
    const tier = el("td");
    const tag = el("span", TIERS[s.rarity], "tier");
    tag.style.background = RARITY[s.rarity].color;
    tier.append(tag);
    const nameCell = el("td");
    nameCell.append(el("b", s.name.ko), el("small", s.name.ja));
    if (s.odds !== undefined) nameCell.append(el("small", s.odds < 1 ? `덜 나옴 ×${s.odds}` : `더 나옴 ×${s.odds}`));
    tr.append(icon, nameCell, tier, el("td", `${s.min}~${s.max}`, "num"));
    PARTS.forEach(({ part }, n) => tr.append(el("td", shows(sp, part) ? `${((weight(sp) / total[n]) * 100).toFixed(1)}%` : "-", "num")));
    tr.append(el("td", `${priceOf(sp, s.min).toLocaleString()}~${priceOf(sp, s.max).toLocaleString()}`, "num"));
    table.append(tr);
  }
  section.append(table);
  root.append(section);
}
