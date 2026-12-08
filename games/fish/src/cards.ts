import { PLAYER_COLORS } from "@party/art";
import { Coins, Heart } from "lucide";
import { iconEl } from "@party/ui";
import { bugCanvas } from "./bugart";
import { itemColor, itemName, itemRarity } from "./catalog";
import { itemPrice } from "./economy";
import { findCanvas } from "./findart";
import { fishCanvas } from "./fishart";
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
export const rarityTag = (c: Catch) => tag(t()[`r${itemRarity(c)}` as "r0"], itemColor(c));
export function priceTag(c: Catch): HTMLElement {
  const el = tag(String(itemPrice(c)), "", "price");
  el.prepend(iconEl(Coins));
  return el;
}

/** 물고기·곤충·주운 것 그림 (dark: 아직 못 잡음) */
export const itemCanvas = (c: Pick<Catch, "sp" | "bug" | "find">, w: number, h: number, dark = false) =>
  c.find ? findCanvas(c.sp, w, h, dark) : c.bug ? bugCanvas(c.sp, w, h, dark) : fishCanvas(c.sp, w, h, dark);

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

/** 내가 잡은 물고기·곤충·주운 것 카드 */
export function catchCard(box: HTMLElement, c: Catch, isNew: boolean, isBest: boolean): void {
  const tx = t();
  const card = el("div", "card");
  const tags = el("div", "tags");
  tags.append(
    rarityTag(c),
    ...(isNew ? [tag(tx.isNew, "var(--danger)")] : []),
    ...(isBest ? [tag(tx.isBest, "var(--gold)")] : []),
    priceTag(c),
  );
  card.append(itemCanvas(c, 140, 70), el("b", "card-name", itemName(c)), el("span", "card-size", `${c.size}cm`), tags);
  card.onclick = () => card.remove();
  show(box, card, 2.8);
}

/** 누가 자랑한 카드 (하트로 답하기). color: 자랑한 사람 색 번호 (점) */
export function bragCard(box: HTMLElement, color: number, c: Catch, onCheer: () => void): void {
  const tx = t();
  box.querySelectorAll(".brag").forEach((c) => c.remove()); // 새 자랑이 앞 자랑을 바꾼다
  const card = el("div", "card brag");
  const head = el("div", "card-who");
  const dot = el("span", "dot");
  dot.style.setProperty("--c", PLAYER_COLORS[color % PLAYER_COLORS.length][0]);
  head.append(dot, tx.bragging);
  const tags = el("div", "tags");
  tags.append(rarityTag(c));
  const btn = el("button", "btn small cheer");
  btn.append(iconEl(Heart), tx.nice);
  btn.onclick = () => {
    onCheer();
    btn.disabled = true;
  };
  card.append(head, itemCanvas(c, 120, 60), el("b", "card-name", itemName(c)), el("span", "card-size", `${c.size}cm`), tags, btn);
  show(box, card, 7);
}
