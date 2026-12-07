import { Heart, Star, type IconNode } from "lucide";
import { iconEl } from "./icons";

/** 숫자·하트가 바뀔 때 통 튀기 (bump) / 흔들기 (shake) */
export function bump(el: HTMLElement, cls: "bump" | "shake"): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** 하트 줄 (찬 하트 + 빈 하트) */
export function renderHearts(el: HTMLElement, n: number, max: number): void {
  el.replaceChildren(
    ...Array.from({ length: Math.max(max, n) }, (_, i) => {
      const full = i < n;
      const h = iconEl(Heart, full ? { fill: "currentColor" } : {});
      h.classList.add(full ? "heart" : "heart-empty");
      return h;
    }),
  );
}

export type BannerEls = { banner: HTMLElement; bannerIcon: HTMLElement; bannerText: HTMLElement; bannerNum: HTMLElement };

/** 가운데 알림판 (.banner). icon 이 null 이면 숨김. 바뀔 때만 다시 그림 */
export function createBanner(v: BannerEls) {
  let shown = "";
  return (icon: IconNode | null, color = "", text = "", num = "") => {
    v.banner.hidden = !icon;
    const key = `${text}|${num}|${color}`;
    if (!icon || key === shown) return;
    shown = key;
    v.bannerIcon.style.setProperty("--c", color);
    v.bannerIcon.replaceChildren(iconEl(icon, icon === Star ? { fill: "currentColor" } : {}));
    v.bannerText.textContent = text;
    v.bannerNum.textContent = num;
  };
}
