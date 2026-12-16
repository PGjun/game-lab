export function discoveryNotice(box: HTMLElement, icon: HTMLCanvasElement, titleText: string, nameText: string, sizeCm?: number): HTMLDivElement {
  const notice = document.createElement("div");
  notice.className = "discovery-notice";

  const art = document.createElement("div");
  art.className = "discovery-art";
  art.setAttribute("aria-hidden", "true");
  art.append(icon);

  const text = document.createElement("div");
  const title = document.createElement("div");
  title.className = "discovery-title";
  title.textContent = titleText;
  const name = document.createElement("strong");
  name.textContent = nameText;
  text.append(title, name);
  if (sizeCm !== undefined) {
    const size = document.createElement("span");
    size.className = "discovery-size";
    size.textContent = `${sizeCm} cm`;
    text.append(" ", size);
  }

  notice.append(art, text);
  notice.addEventListener("animationend", () => notice.remove(), { once: true });
  box.replaceChildren(notice);
  return notice;
}
