import { getLang } from "@party/ui";
import { BUGS, bugPrice } from "./bugs";
import { priceOf, RARITY, SPECIES } from "./fishes";
import type { Catch } from "./types";

/** 가방에 든 것 (물고기·곤충) 이름 · 등급 · 값 · 등급 색 */
type Item = Pick<Catch, "sp" | "bug">;
const info = (c: Item) => (c.bug ? BUGS[c.sp] : SPECIES[c.sp]);

export const itemName = (c: Item) => info(c).name[getLang()];
export const itemRarity = (c: Item) => info(c).rarity;
export const itemColor = (c: Item) => RARITY[itemRarity(c)].color;
export const itemPrice = (c: Catch) => (c.bug ? bugPrice(c.sp, c.size) : priceOf(c.sp, c.size));
