/** 창 열고 닫기 (한 번에 하나). 바깥·X·Esc 로 닫는다 */
export function createPanels(sheets: HTMLElement[], changed: (sheet: HTMLElement, visible: boolean) => void) {
  let open: HTMLElement | null = null;
  const close = () => {
    if (open) { open.hidden = true; changed(open, false); }
    open = null;
  };
  for (const s of sheets) {
    s.querySelector<HTMLButtonElement>(".panel-close")!.onclick = close;
    s.addEventListener("click", (e) => {
      if (e.target === s) close();
    });
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.code === "Escape" && open) close();
  };
  addEventListener("keydown", onKey);
  return {
    open(s: HTMLElement) {
      close();
      s.hidden = false;
      const content = s.querySelector<HTMLElement>(".panel-content");
      if (content) content.scrollTop = 0;
      open = s;
      changed(s, true);
    },
    close,
    /** 열린 창 (없으면 null) */
    current: () => open,
    destroy: () => removeEventListener("keydown", onKey),
  };
}
export type Panels = ReturnType<typeof createPanels>;
