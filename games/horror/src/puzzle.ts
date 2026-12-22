import { drawMark, type Mark, MARKS, paintDrawing, PAPER, seeded } from "./crayon";

/**
 * 단서와 잠금: 판마다 번호·열쇠 자리가 바뀐다. 푸는 창(그림 · 두꺼비집 · 금고)은 열려 있는 동안에도 게임이 멈추지 않는다.
 */
/** 그림이 붙은 곳 · 녹슨 열쇠가 있을 수 있는 곳 */
export const DRAWN = ["draw-child", "draw-bed", "draw-bath", "draw-kitchen"] as const;
export const SEARCHED = ["search-bed", "search-living", "search-bath", "search-kitchen"] as const;
export const FUSES = 5;

export type Drawing = { mark: Mark; count: number; near: number; seed: number };
export type Run = {
  drawings: Record<string, Drawing>;
  /** 금고 칸 순서의 표시와 답 */
  slots: Mark[];
  code: number[];
  keyAt: string;
  opened: Set<string>;
  fuses: boolean[];
  power: boolean;
  torch: boolean;
  storeKey: boolean;
  storeOpen: boolean;
  safeOpen: boolean;
  frontKey: boolean;
};

const shuffle = <T>(list: readonly T[], rnd: () => number): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** 누른 것과 양옆이 같이 바뀐다 */
export function flip(f: readonly boolean[], i: number): boolean[] {
  return f.map((v, j) => (Math.abs(i - j) <= 1 ? !v : v));
}

export function newRun(rnd: () => number = Math.random): Run {
  const marks = shuffle(MARKS, rnd);
  const counts = shuffle([2, 3, 4, 5, 6, 7], rnd);
  const drawings: Run["drawings"] = {};
  const near = [0, 1, 2, 3];
  DRAWN.forEach((at, i) => { drawings[at] = { mark: marks[i], count: counts[i], near: near[i], seed: Math.floor(rnd() * 1e6) }; });
  const slots = shuffle(MARKS, rnd);
  // 다 켜진 데서 거꾸로 눌러 만든다: 늘 풀 수 있다
  let fuses = Array<boolean>(FUSES).fill(true);
  const presses = shuffle([0, 1, 2, 3, 4], rnd).slice(0, 3);
  for (const p of presses) fuses = flip(fuses, p);
  if (fuses.every(Boolean)) fuses = flip(fuses, 2);
  return {
    drawings, slots, fuses,
    code: slots.map((m) => counts[marks.indexOf(m)]),
    keyAt: SEARCHED[Math.floor(rnd() * SEARCHED.length)],
    opened: new Set(), power: false, torch: false, storeKey: false, storeOpen: false, safeOpen: false, frontKey: false,
  };
}

export type PanelHooks = {
  click(): void;
  beep(n: number): void;
  wrong(): void;
  power(): void;
  safe(): void;
  closed(): void;
};

/** 푸는 창 하나 (바깥을 누르거나 닫기 · Esc 로 닫는다) */
export function createPanels(root: HTMLElement, label: { close: string; erase: string }, signal: AbortSignal, on: PanelHooks) {
  const box = root.querySelector<HTMLElement>(".hr-panel")!;
  const body = root.querySelector<HTMLElement>(".hr-panel-body")!;
  const x = root.querySelector<HTMLButtonElement>(".hr-close")!;
  x.setAttribute("aria-label", label.close);
  let timer = 0;
  function close(): void {
    if (box.hidden) return;
    clearTimeout(timer);
    box.hidden = true;
    body.replaceChildren();
    keys = null;
    on.closed();
  }
  x.onclick = close;
  box.addEventListener("pointerdown", (e) => { if (e.target === box) close(); });
  /** 금고 숫자를 자판으로도 */
  let keys: ((n: number) => void) | null = null;
  addEventListener("keydown", (e) => {
    if (box.hidden || e.repeat) return;
    if (e.code === "Escape") close();
    else if (keys && /^[0-9]$/.test(e.key)) keys(Number(e.key));
  }, { signal });
  function show(kind: string, ...els: HTMLElement[]): void {
    body.className = `hr-panel-body ${kind}`;
    body.replaceChildren(...els);
    box.hidden = false;
  }
  function paper(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    const k = Math.min(2, devicePixelRatio || 1);
    cv.width = w * k;
    cv.height = h * k;
    const c = cv.getContext("2d")!;
    c.scale(k, k);
    paint(c);
    return cv;
  }

  return {
    get open() { return !box.hidden; },
    close,
    drawing(d: Drawing, gone: boolean): void {
      show("drawing", paper(PAPER.w, PAPER.h, (c) => paintDrawing(c, d.mark, d.count, d.near, gone, d.seed)));
    },
    fuses(run: Run): void {
      const row = document.createElement("div");
      row.className = "hr-fuses";
      const btns = run.fuses.map((_, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.append(document.createElement("i"), document.createElement("span"));
        b.onclick = () => {
          if (run.power) return;
          run.fuses = flip(run.fuses, i);
          on.click();
          paint();
          if (run.fuses.every(Boolean)) {
            run.power = true;
            timer = window.setTimeout(() => { close(); }, 650);
            on.power();
          }
        };
        return b;
      });
      const paint = () => btns.forEach((b, i) => {
        b.classList.toggle("on", run.fuses[i]);
        b.setAttribute("aria-label", String(i + 1));
        b.setAttribute("aria-pressed", String(run.fuses[i]));
      });
      paint();
      row.append(...btns);
      show("fuse", row);
    },
    safe(run: Run): void {
      const slots = document.createElement("div");
      slots.className = "hr-slots";
      const cells = run.slots.map((m, i) => {
        const cell = document.createElement("div");
        const n = document.createElement("b");
        cell.append(paper(46, 52, (c) => drawMark(c, m, 22, 23, 15, seeded(i + 3))), n);
        slots.append(cell);
        return n;
      });
      let typed: number[] = [];
      let busy = false;
      const paint = () => cells.forEach((c, i) => (c.textContent = typed[i] === undefined ? "" : String(typed[i])));
      const press = (n: number) => {
        if (busy || run.safeOpen) return;
        typed.push(n);
        on.beep(n);
        paint();
        if (typed.length < 4) return;
        busy = true;
        const right = typed.every((v, i) => v === run.code[i]);
        timer = window.setTimeout(() => {
          if (right) {
            run.safeOpen = true;
            close();
            on.safe();
          } else {
            typed = [];
            busy = false;
            slots.classList.remove("no");
            void slots.offsetWidth;
            slots.classList.add("no");
            paint();
            on.wrong();
          }
        }, 380);
      };
      const pad = document.createElement("div");
      pad.className = "hr-pad";
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n < 0 ? "←" : String(n);
        if (n < 0) b.setAttribute("aria-label", label.erase);
        b.onclick = () => {
          if (n >= 0) return press(n);
          if (!busy) { typed.pop(); on.click(); paint(); }
        };
        pad.append(b);
      }
      keys = press;
      show("safe", slots, pad);
    },
  };
}
