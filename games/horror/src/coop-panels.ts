import { PLAN, paintPlan } from "./coop-art";
import type { Deed, Shared } from "./coop-run";
import { CALLS, DIGITS, HEADS, type Word, wordText } from "./coop-words";
import { drawMark, type Mark, MARKS, paintDrawing, PAPER, seeded } from "./crayon";
import { ROOM_IDS } from "./house";
import type { Drawing } from "./puzzle";

/** 푸는 창 (그림 · 스위치 · 금고)과 무전 창. 답이 맞는지는 앞장 기기가 정한다. 열려 있는 동안에도 게임은 멈추지 않는다 */
export type PanelHooks = {
  click(): void;
  beep(n: number): void;
  deed(d: Deed): void;
  say(w: Word[]): boolean;
  closed(): void;
};

function canvasOf(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  const k = Math.min(2, devicePixelRatio || 1);
  cv.width = w * k;
  cv.height = h * k;
  const c = cv.getContext("2d")!;
  c.scale(k, k);
  paint(c);
  return cv;
}
const button = (cls: string, text = "", press?: () => void): HTMLButtonElement => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  if (press) b.onclick = press;
  return b;
};
export const markIcon = (m: Mark, size: number): HTMLCanvasElement => {
  const cv = canvasOf(size, size, (c) => drawMark(c, m, size / 2, size / 2, size * 0.34, seeded(3)));
  cv.style.width = cv.style.height = `${size}px`;
  return cv;
};

export function createCoopPanels(root: HTMLElement, label: { close: string; erase: string; pull: string; candles: readonly string[]; switches: string }, ja: boolean, signal: AbortSignal, on: PanelHooks) {
  const box = root.querySelector<HTMLElement>(".hr-panel")!;
  const body = root.querySelector<HTMLElement>(".hr-panel-body")!;
  const x = root.querySelector<HTMLButtonElement>(".hr-close")!;
  x.setAttribute("aria-label", label.close);
  /** 판이 바뀌면 다시 그릴 것 · 자판 숫자 */
  let refresh: ((s: Shared, power: boolean) => void) | null = null;
  let keys: ((n: number) => void) | null = null;
  let kind = "";
  function close(): void {
    if (box.hidden) return;
    box.hidden = true;
    body.replaceChildren();
    refresh = keys = null;
    kind = "";
    on.closed();
  }
  x.onclick = close;
  box.addEventListener("pointerdown", (e) => { if (e.target === box) close(); });
  addEventListener("keydown", (e) => {
    if (box.hidden || e.repeat) return;
    if (e.code === "Escape") close();
    else if (keys && /^[0-9]$/.test(e.key)) keys(Number(e.key));
  }, { signal });
  function show(k: string, ...els: HTMLElement[]): void {
    kind = k;
    refresh = keys = null;
    body.className = `hr-panel-body ${k}`;
    body.replaceChildren(...els);
    box.hidden = false;
  }

  /** 창 아래 혼잣말 한 줄 */
  const note = (words: string): HTMLElement => {
    const p = document.createElement("p");
    p.className = "hr-note";
    p.textContent = words;
    return p;
  };

  /** 무전 창에서 먼저 고른 앞말 */
  let head: Word | null = null;

  return {
    get open() { return !box.hidden; },
    get kind() { return kind; },
    close,
    refresh(s: Shared, power: boolean): void { refresh?.(s, power); },
    plan(candles: readonly boolean[]): void { show("drawing", canvasOf(PLAN.w, PLAN.h, (c) => paintPlan(c, candles)), note(label.candles[candles.filter((v) => !v).length - 1])); },
    /** 두꺼비집 창의 혼잣말을 바꾼다 (열려 있을 때만) */
    mutter(words: string): void { if (kind === "fuse") body.querySelector(".hr-note")!.textContent = words; },
    drawing(d: Drawing, gone: boolean): void { show("drawing", canvasOf(PAPER.w, PAPER.h, (c) => paintDrawing(c, d.mark, d.count, d.near, gone, d.seed))); },
    fuses(s: Shared): void {
      const row = document.createElement("div");
      row.className = "hr-fuses";
      const btns = s.fuses.map((_, i) => {
        const b = button("", "", () => { on.click(); on.deed({ a: "flip", i }); });
        const n = document.createElement("b");
        n.textContent = String(i + 1);
        b.append(document.createElement("i"), document.createElement("span"), n);
        return b;
      });
      let wait = false;
      const lever = button("hr-pull", label.pull, () => {
        if (wait) return;
        wait = true;
        window.setTimeout(() => (wait = false), 1200);
        on.click();
        on.deed({ a: "lever" });
      });
      row.append(...btns);
      show("fuse", row, lever, note(label.switches));
      refresh = (q) => btns.forEach((b, i) => {
        b.classList.toggle("on", q.fuses[i]);
        b.setAttribute("aria-label", String(i + 1));
        b.setAttribute("aria-pressed", String(q.fuses[i]));
      });
      refresh(s, false);
    },
    safe(s: Shared): void {
      const slots = document.createElement("div");
      slots.className = "hr-slots";
      const cells = s.slots.map((m, i) => {
        const cell = document.createElement("div");
        const n = document.createElement("b");
        cell.append(canvasOf(46, 52, (c) => drawMark(c, m, 22, 23, 15, seeded(i + 3))), n);
        slots.append(cell);
        return n;
      });
      let typed: number[] = [];
      let busy = false, live = true;
      const paint = () => cells.forEach((c, i) => (c.textContent = typed[i] === undefined ? "" : String(typed[i])));
      const press = (n: number) => {
        if (busy || !live) return;
        typed.push(n);
        on.beep(n);
        paint();
        if (typed.length < 4) return;
        busy = true;
        const code = typed;
        window.setTimeout(() => {
          on.deed({ a: "code", n: code });
          typed = [];
          busy = false;
          if (box.hidden || kind !== "safe") return;
          slots.classList.remove("no");
          void slots.offsetWidth;
          slots.classList.add("no");
          paint();
        }, 380);
      };
      const pad = document.createElement("div");
      pad.className = "hr-pad";
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0]) {
        const b = button("", n < 0 ? "←" : String(n), () => {
          if (n >= 0) return press(n);
          if (!busy) { typed.pop(); on.click(); paint(); }
        });
        if (n < 0) b.setAttribute("aria-label", label.erase);
        pad.append(b);
      }
      show("safe", slots, pad);
      keys = press;
      refresh = (q, power) => {
        if (q.key >= 0) return close();
        // 손잡이를 놓치면 꺼진다. 누른 것은 남아 다시 켜지면 이어서 누른다
        live = power;
        slots.classList.toggle("off", !power);
      };
    },
    /** 무전: 귀신·표시를 먼저 고르면 다음에 누른 방·숫자에 붙는다 */
    radio(): void {
      head = null;
      const heads = document.createElement("div");
      heads.className = "hr-heads";
      const send = (w: Word) => {
        const words = head && head !== w ? [head, w] : [w];
        if (!on.say(words)) return;
        head = null;
        mark();
      };
      const headBtns = HEADS.map((h) => {
        const b = button("", h === "ghost" ? wordText(h, ja) : "", () => { on.click(); head = head === h ? null : h; mark(); });
        if ((MARKS as readonly string[]).includes(h)) { b.append(markIcon(h as Mark, 30)); b.setAttribute("aria-label", wordText(h, ja)); }
        return b;
      });
      const mark = () => headBtns.forEach((b, i) => { b.classList.toggle("on", head === HEADS[i]); b.setAttribute("aria-pressed", String(head === HEADS[i])); });
      heads.append(...headBtns);
      const group = (cls: string, words: readonly Word[]) => {
        const g = document.createElement("div");
        g.className = cls;
        g.append(...words.map((w) => button("", wordText(w, ja), () => send(w))));
        return g;
      };
      show("radio", heads, group("hr-digits", DIGITS), group("hr-words rooms", ROOM_IDS), group("hr-words", CALLS));
      keys = (n) => send(String(n) as Word);
      mark();
    },
  };
}
