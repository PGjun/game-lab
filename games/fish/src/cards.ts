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

function itemNotice(box: HTMLElement, c: Catch, titleText: string, showSize: boolean): HTMLDivElement {
  const notice = document.createElement("div");
  notice.className = "discovery-notice";

  const art = document.createElement("div");
  art.className = "discovery-art";
  art.setAttribute("aria-hidden", "true");
  art.append(itemCanvas(c, 36, 34));

  const text = document.createElement("div");
  const title = document.createElement("div");
  title.className = "discovery-title";
  title.textContent = titleText;
  const name = document.createElement("strong");
  name.textContent = itemName(c);
  text.append(title, name);
  if (showSize) {
    const size = document.createElement("span");
    size.className = "discovery-size";
    size.textContent = `${c.size} cm`;
    text.append(" ", size);
  }

  notice.append(art, text);
  notice.addEventListener("animationend", () => notice.remove(), { once: true });
  box.replaceChildren(notice);
  return notice;
}

/** 첫 포획과 최고 크기 갱신을 HUD 아래에 잠깐 보여 준다. */
export function catchNotice(box: HTMLElement, c: Catch, kind: "isNew" | "isBest"): void {
  itemNotice(box, c, t()[kind], kind === "isBest");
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
