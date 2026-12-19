/** 물고기 데이터 표를 글자(마크다운)로: `pnpm fish-data`. 데이터 페이지(fish-data.html)와 같은 표 (tables.ts) */
import { SPECIES } from "../../src/fishes";
import { fishTables, TIERS, type Cell } from "./tables";

const text = (c: Cell): string => {
  if (typeof c !== "object") return String(c);
  if ("tier" in c) return TIERS[c.tier];
  if ("fish" in c) return SPECIES[c.fish].name.ko;
  return `✗${c.bad}`;
};

console.log("# 물고기 데이터\n");
for (const t of fishTables()) {
  console.log(`## ${t.title}\n`);
  if (t.note) console.log(`${t.note}\n`);
  console.log(`| ${t.head.join(" | ")} |`);
  console.log(`|${t.head.map(() => "---").join("|")}|`);
  for (const r of t.rows) console.log(`| ${r.map(text).join(" | ")} |`);
  console.log();
}
