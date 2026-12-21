import { Coins, Heart } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { bugCanvas } from "./bugart";
import { digCanvas } from "./digart";
import { CONDITIONS, isDirty, SHINY } from "./digs";
import { discoveryNotice } from "./discovery";
import { itemColor, itemName, itemRarity, itemTitle } from "./catalog";
import { itemPrice } from "./economy";
import { findCanvas } from "./findart";
import { fishCanvas } from "./fishart";
import { VARIANT_KIND } from "./fishes";
import { t } from "./texts";
import type { Catch } from "./types";

/** 작은 표 (등급·처음·값 등) */
export function tag(text: string, color: string, cls = ""): HTMLElement {
  const el = document.createElement("span");
  el.className = `tag ${cls}`;
  el.style.setProperty("--c", color);
  el.textContent = text;
  return el;
}
/** 감정한 유물의 상태 표 (낡음 · 보통 · 깨끗 · 빛남, 색은 등급 색) */
export function condTag(cond: number): HTMLElement {
  const name = CONDITIONS[cond].name[getLang()];
  return cond === SHINY ? tag(name, "", "shine") : tag(name, CONDITIONS[cond].color);
}
/** 등급 표. 감정한 유물은 등급 대신 상태 (감정 전 유물에는 붙이지 않는다) */
export const rarityTag = (c: Catch) => (c.dig && c.cond !== undefined ? condTag(c.cond) : tag(t()[`r${itemRarity(c)}` as "r0"], itemColor(c)));
/** 변종 표 (보통 물고기면 없음) */
/** 변종 표: 빛나는 것(금빛 .tag.shine)과 색 묶음 이름(그라데이션 .tag.variant), 보통 물고기면 없음 */
export function variantTags(c: Catch): HTMLElement[] {
  const out: HTMLElement[] = [];
  if (c.shine) out.push(tag(t().shine, "", "shine"));
  if (c.v && VARIANT_KIND[c.v] === "color") out.push(tag(t()[`v${c.v}` as "v1"], "", "variant"));
  return out;
}
export function priceTag(c: Catch): HTMLElement {
  const el = tag(c.dig && isDirty(c) ? "?" : String(itemPrice(c)), "", "price");
  el.prepend(iconEl(Coins));
  return el;
}

/** 물고기·곤충·주운 것·파낸 것 그림 (dark: 아직 못 잡음) */
export const itemCanvas = (c: Pick<Catch, "sp" | "bug" | "find" | "dig" | "cond" | "v" | "shine">, w: number, h: number, dark = false) =>
  c.dig ? digCanvas(c, w, h) : c.find ? findCanvas(c.sp, w, h, dark) : c.bug ? bugCanvas(c.sp, w, h, dark) : fishCanvas(c.sp, w, h, dark, c.v, c.shine);

function itemNotice(box: HTMLElement, c: Catch, titleText: string, showSize: boolean): HTMLDivElement {
  return discoveryNotice(box, itemCanvas(c, 36, 34), titleText, itemTitle(c), showSize && !c.dig ? c.size : undefined);
}

/** 금속탐지기로 파내 들었을 때 (잡템 · 유물 · 보물 · 대박) */
export function digNotice(box: HTMLElement, c: Catch, title: string): void {
  itemNotice(box, c, title, false);
}

/** 첫 포획과 최고 크기 갱신을 HUD 아래에 잠깐 보여 준다. */
export function catchNotice(box: HTMLElement, c: Catch, kind: "isNew" | "isBest"): void {
  itemNotice(box, c, t()[kind], kind === "isBest");
}

/** 숙련 효과로 한 등급 위 물고기가 됐을 때 (rank.ts): 바뀐 물고기 이름 */
export function tierUpNotice(box: HTMLElement, c: Catch): void {
  itemNotice(box, c, t().tierUp, false);
}

/** 변종(색변종·빛나는 것)을 낚을 때마다: 처음·최고 알림 대신 제목·이름·크기 아래 변종 표 */
export function variantNotice(box: HTMLElement, c: Catch): void {
  const tx = t();
  const title = c.v && c.shine ? tx.caughtBoth : c.shine ? tx.caughtShine : tx.caughtColor;
  const notice = itemNotice(box, c, title, true);
  const tags = document.createElement("div");
  tags.className = "tags";
  tags.append(...variantTags(c));
  notice.lastElementChild!.append(tags);
}

/** 다른 사람의 자랑을 보여 주고 하트로 답한다. */
export function bragNotice(box: HTMLElement, c: Catch, color: string, onCheer: () => void): void {
  const tx = t();
  const notice = itemNotice(box, c, tx.bragging, true);
  notice.classList.add("brag-notice");
  notice.style.setProperty("--brag-color", color);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn small cheer";
  const label = document.createTextNode(tx.nice);
  btn.append(iconEl(Heart), label);
  btn.onclick = () => {
    if (btn.disabled) return;
    btn.disabled = true;
    label.data = t().cheerSent;
    onCheer();
  };
  notice.append(btn);
}
