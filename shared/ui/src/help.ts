import type { IconNode } from "lucide";
import { iconEl } from "./icons";

/** 도움말 칸 하나: 아이콘 제목 + 줄 목록 */
export function helpSection(el: HTMLElement, icon: IconNode, title: string, lines: string[]): void {
  const h = document.createElement("h3");
  h.append(iconEl(icon), title);
  const ul = document.createElement("ul");
  for (const line of lines) {
    const li = document.createElement("li");
    li.textContent = line;
    ul.append(li);
  }
  el.append(h, ul);
}

export type HelpIconRow = { icon: IconNode; color: string; fill?: boolean; text: string };

/** 도움말 칸 하나: 줄마다 색 동그라미 아이콘 */
export function helpIconList(el: HTMLElement, icon: IconNode, title: string, rows: HelpIconRow[]): void {
  const h = document.createElement("h3");
  h.append(iconEl(icon), title);
  const ul = document.createElement("ul");
  ul.className = "icon-list";
  for (const r of rows) {
    const li = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "icon-badge";
    badge.style.background = r.color;
    badge.append(iconEl(r.icon, r.fill ? { fill: "currentColor" } : {}));
    li.append(badge, r.text);
    ul.append(li);
  }
  el.append(h, ul);
}
