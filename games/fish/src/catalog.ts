import { getLang } from "@party/ui";
import { BUGS } from "./bugs";
import { FINDS } from "./finds";
import { RARITY, SPECIES } from "./fishes";
import type { Catch } from "./types";

/** 가방에 든 것 (물고기·곤충·주운 것) 이름 · 등급 · 등급 색 (값은 economy.ts) */
type Item = Pick<Catch, "sp" | "bug" | "find">;
const info = (c: Item) => (c.find ? FINDS[c.sp] : c.bug ? BUGS[c.sp] : SPECIES[c.sp]);

export const itemName = (c: Item) => info(c).name[getLang()];
export const itemRarity = (c: Item) => info(c).rarity;
export const itemColor = (c: Item) => RARITY[itemRarity(c)].color;
