import { createElement, createIcons, type IconNode } from "lucide";

export type { IconNode };

/** <i data-icon="heart"></i> 같은 자리를 아이콘으로 바꾼다 (icons 에 넘긴 것만) */
export function mountIcons(root: Element | Document, icons: Record<string, IconNode>): void {
  createIcons({ icons, nameAttr: "data-icon", root, attrs: { "aria-hidden": "true" } });
}

/** 아이콘 SVG 요소 하나 */
export function iconEl(node: IconNode, attrs: Record<string, string | number> = {}): SVGElement {
  return createElement(node, { "aria-hidden": "true", ...attrs });
}

/** 캔버스에 그릴 아이콘 그림 */
export function iconImage(node: IconNode, color: string, fill = "none", strokeWidth = 2): HTMLImageElement {
  const inner = node
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `${k}="${v}"`)
        .join(" ");
      return `<${tag} ${a}/>`;
    })
    .join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="${fill}" ` +
    `stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return img;
}
