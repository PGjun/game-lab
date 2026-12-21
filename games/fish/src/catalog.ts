import { getLang } from "@party/ui";
import { BUGS } from "./bugs";
import { CONDITIONS, DIGS, isDirty } from "./digs";
import { FINDS } from "./finds";
import { RARITY, SPECIES } from "./fishes";
import { t } from "./texts";
import type { Catch } from "./types";

/** 가방에 든 것 (물고기·곤충·주운 것·파낸 것) 이름 · 등급 · 등급 색 (값은 economy.ts) */
type Item = Pick<Catch, "sp" | "bug" | "find" | "dig">;
const info = (c: Item) => (c.dig ? DIGS[c.sp] : c.find ? FINDS[c.sp] : c.bug ? BUGS[c.sp] : SPECIES[c.sp]);

export const itemName = (c: Item) => info(c).name[getLang()];
/** 알림 · 고른 물건 칸 이름: 감정 전 유물은 "흙 묻은 ○○" (칸에는 좁아서 그림 · "?" 값으로만) */
export const itemTitle = (c: Item & Pick<Catch, "cond">) => (c.dig && isDirty(c) ? t().digDirty : "") + itemName(c);
export const itemRarity = (c: Item) => info(c).rarity;
/** 점 색: 등급 색, 감정한 유물은 상태 색 (등급 색을 그대로 쓴다. 칸에는 글자 없이 점 색으로만) */
export const itemColor = (c: Item & Pick<Catch, "cond">) => (c.dig && c.cond !== undefined ? CONDITIONS[c.cond].color : RARITY[itemRarity(c)].color);
