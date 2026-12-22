import { drawMark, type Mark, MARKS, seeded } from "./crayon";
import { clockFace, paintScore, SHEET } from "./school-art";
import { ROOM_IDS } from "./school-map";
import { type Deed, NOTES } from "./school-run";
import { CALLS, DIGITS, HEADS, type Word, wordText } from "./school-words";

/** 푸는 창 (악보 · 멈춘 시계 · 피아노 · 시계 맞추기)과 무전 창. 답이 맞는지는 앞장 기기가 정한다. 열려 있는 동안에도 게임은 멈추지 않는다 */
export type PanelHooks = {
  click(): void;
  note(i: number): void;
  deed(d: Deed): void;
  say(w: Word[]): boolean;
  closed(): void;
};
export type PanelText = { close: string; set: string; hour: string; minute: string };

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
const div = (cls: string, ...els: Node[]): HTMLElement => { const d = document.createElement("div"); d.className = cls; d.append(...els); return d; };
const markIcon = (m: Mark, size: number): HTMLCanvasElement => {
  const cv = canvasOf(size, size, (c) => drawMark(c, m, size / 2, size / 2, size * 0.34, seeded(3)));
  cv.style.width = cv.style.height = `${size}px`;
  return cv;
};
const DIAL = 240;

export function createSchoolPanels(root: HTMLElement, label: PanelText, ja: boolean, signal: AbortSignal, on: PanelHooks) {
  const box = root.querySelector<HTMLElement>(".hr-panel")!;
  const body = root.querySelector<HTMLElement>(".hr-panel-body")!;
  const x = root.querySelector<HTMLButtonElement>(".hr-close")!;
  x.setAttribute("aria-label", label.close);
  let keys: ((n: number) => void) | null = null;
  let kind = "";
  function close(): void {
    if (box.hidden) return;
    box.hidden = true;
    body.replaceChildren();
    keys = null;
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
    keys = null;
    body.className = `hr-panel-body ${k}`;
    body.replaceChildren(...els);
    box.hidden = false;
  }
  const wrong = (el: HTMLElement) => { el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); };
  let head: Word | null = null;

  return {
    get open() { return !box.hidden; },
    get kind() { return kind; },
    close,
    /** 답이 틀렸다 · 풀렸다 */
    answer(ok: boolean): void { if (ok) close(); else wrong(body); },
    score(s: readonly Mark[]): void { show("paper", canvasOf(SHEET.w, SHEET.h, (c) => paintScore(c, s))); },
    stopped([h, m]: readonly [number, number]): void { show("dial", canvasOf(DIAL, DIAL, (c) => clockFace(c, DIAL / 2, DIAL / 2, DIAL / 2 - 6, h, m, true))); },
    piano(): void {
      let played: Mark[] = [], wait = false;
      const dots = Array.from({ length: NOTES }, () => document.createElement("i"));
      const press = (i: number) => {
        if (wait) return;
        played.push(MARKS[i]);
        on.note(i);
        dots.forEach((d, n) => d.classList.toggle("on", n < played.length));
        if (played.length < NOTES) return;
        wait = true;
        const n = played;
        window.setTimeout(() => { played = []; wait = false; on.deed({ a: "play", n }); dots.forEach((d) => d.classList.remove("on")); }, 520);
      };
      show("piano", div("sc-dots", ...dots), div("sc-keys", ...MARKS.map((m, i) => { const b = button("", "", () => press(i)); b.append(markIcon(m, 40)); b.setAttribute("aria-label", wordText(m, ja)); return b; })));
      keys = (n) => { if (n >= 1 && n <= MARKS.length) press(n - 1); };
    },
    clock(): void {
      let h = 12, m = 0, wait = false;
      const cv = canvasOf(DIAL, DIAL, () => {});
      const paint = () => { const c = cv.getContext("2d")!; c.clearRect(0, 0, DIAL, DIAL); clockFace(c, DIAL / 2, DIAL / 2, DIAL / 2 - 6, h, m, false); };
      const turn = (dh: number, dm: number) => { h = ((h - 1 + dh + 12) % 12) + 1; m = (m + dm + 60) % 60; on.click(); paint(); };
      const row = (name: string, dh: number, dm: number) => {
        const t = document.createElement("b"); t.textContent = name;
        const a = button("", "−", () => turn(-dh, -dm)), b = button("", "+", () => turn(dh, dm));
        a.setAttribute("aria-label", `${name} −`); b.setAttribute("aria-label", `${name} +`);
        return div("sc-turn", a, t, b);
      };
      paint();
      show("dial", cv, div("sc-turns", row(label.hour, 1, 0), row(label.minute, 0, 5)), button("sc-set", label.set, () => {
        if (wait) return;
        wait = true;
        window.setTimeout(() => (wait = false), 1500);
        on.click();
        on.deed({ a: "time", h, m });
      }));
    },
    /** 무전: 선생님·표시를 먼저 고르면 다음에 누른 방·숫자에 붙는다 */
    radio(): void {
      head = null;
      const send = (w: Word) => {
        if (!on.say(head && head !== w ? [head, w] : [w])) return;
        head = null;
        mark();
      };
      const headBtns = HEADS.map((h) => {
        const b = button("", h === "teacher" ? wordText(h, ja) : "", () => { on.click(); head = head === h ? null : h; mark(); });
        if ((MARKS as readonly string[]).includes(h)) { b.append(markIcon(h as Mark, 30)); b.setAttribute("aria-label", wordText(h, ja)); }
        return b;
      });
      const mark = () => headBtns.forEach((b, i) => { b.classList.toggle("on", head === HEADS[i]); b.setAttribute("aria-pressed", String(head === HEADS[i])); });
      const group = (cls: string, words: readonly Word[]) => div(cls, ...words.map((w) => button("", wordText(w, ja), () => send(w))));
      show("radio", div("hr-heads", ...headBtns), group("hr-digits", DIGITS), group("hr-words rooms", ROOM_IDS), group("hr-words", CALLS));
      keys = (n) => send(String(n) as Word);
      mark();
    },
  };
}
