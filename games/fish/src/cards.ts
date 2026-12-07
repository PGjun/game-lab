import { Coins, Heart } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { fishCanvas } from "./fishart";
import { priceOf, RARITY, SPECIES } from "./fishes";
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
export const rarityTag = (sp: number) => {
  const r = SPECIES[sp].rarity;
  return tag(t()[`r${r}` as "r0"], RARITY[r].color);
};
export function priceTag(c: Catch): HTMLElement {
  const el = tag(String(priceOf(c.sp, c.size)), "", "price");
  el.prepend(iconEl(Coins));
  return el;
}
export const fishName = (sp: number) => SPECIES[sp].name[getLang()];

function el<K extends keyof HTMLElementTagNameMap>(tagName: K, cls: string, text = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tagName);
  e.className = cls;
  e.textContent = text;
  return e;
}

/** 잠깐 떴다 사라지는 카드 */
function show(box: HTMLElement, card: HTMLElement, time: number) {
  box.append(card);
  setTimeout(() => {
    card.classList.add("out");
    setTimeout(() => card.remove(), 260);
  }, time * 1000);
}

/** 내가 잡은 물고기 카드 */
export function catchCard(box: HTMLElement, c: Catch, isNew: boolean, isBest: boolean): void {
  const tx = t();
  const card = el("div", "card");
  const tags = el("div", "tags");
  tags.append(
    rarityTag(c.sp),
    ...(isNew ? [tag(tx.isNew, "var(--danger)")] : []),
    ...(isBest ? [tag(tx.isBest, "var(--gold)")] : []),
    priceTag(c),
  );
  card.append(fishCanvas(c.sp, 140, 70), el("b", "card-name", fishName(c.sp)), el("span", "card-size", `${c.size}cm`), tags);
  card.onclick = () => card.remove();
  show(box, card, 2.8);
}

/** 상대가 자랑한 물고기 카드 (하트로 답하기) */
export function bragCard(box: HTMLElement, who: 0 | 1, c: Catch, onCheer: () => void): void {
  const tx = t();
  box.querySelectorAll(".brag").forEach((c) => c.remove()); // 새 자랑이 앞 자랑을 바꾼다
  const card = el("div", "card brag");
  const head = el("div", "card-who");
  const dot = el("span", "dot");
  dot.style.setProperty("--c", who === 0 ? "var(--pink)" : "var(--sky)");
  head.append(dot, tx.bragging);
  const tags = el("div", "tags");
  tags.append(rarityTag(c.sp));
  const btn = el("button", "btn small cheer");
  btn.append(iconEl(Heart), tx.nice);
  btn.onclick = () => {
    onCheer();
    btn.disabled = true;
  };
  card.append(head, fishCanvas(c.sp, 120, 60), el("b", "card-name", fishName(c.sp)), el("span", "card-size", `${c.size}cm`), tags, btn);
  show(box, card, 7);
}
