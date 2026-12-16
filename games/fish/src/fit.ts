/** 한 줄 글자가 칸보다 길면 글자 크기를 줄여 맞춘다 (칸 크기가 바뀌면 다시). 끝까지 줄여도 넘치면 말줄임. */
const MIN = 8;

const ro = new ResizeObserver((entries) => {
  for (const e of entries) fit(e.target as HTMLElement);
});

function fit(el: HTMLElement) {
  if (!el.clientWidth) return;
  el.style.fontSize = "";
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth && size > MIN) {
    size -= 0.5;
    el.style.fontSize = `${size}px`;
  }
}

export function fitLine(el: HTMLElement): HTMLElement {
  el.classList.add("fit-line");
  ro.observe(el);
  return el;
}
