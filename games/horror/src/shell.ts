import { startLoop, typing } from "@party/core";
import { createInput } from "@party/fish/input";
import { type GameContext, iconEl } from "@party/ui";
import { Eye, Flashlight, Footprints, Radio, X } from "lucide";
import "./horror.css";
import { setCast } from "./looks";
import { createHorrorSound } from "./sound";

/**
 * 공포게임 셋이 같이 쓰는 틀: 화면 조각(버튼·창·제목·끝 화면), 조작, 소리, 매 프레임.
 * 게임을 나가면 stop 이 건 것(듣기·타이머·소리·돌리기)을 모두 거둔다.
 */
export type ShellText = { title: string; rules: string; look: string; run: string; radio: string; start: string; again: string; wait: string };
export type Controls = {
  /** 행동 버튼 (Space·E) · 무전 (R) · 손전등/보기 (F, 누르고 있는 동안 true) */
  act(): void; talk(): void; look(on: boolean): void;
  start(): void; again(): void;
  frame(t: number, dt: number): void;
  /** 화면 뒤에서 하던 소리를 이어도 되나 (판이 있나) */
  live(): boolean;
};

const HTML = `
  <canvas class="stage"></canvas>
  <div class="hr-items"></div>
  <p class="hr-say" aria-live="polite"></p>
  <div class="hr-friends"></div>
  <ul class="hr-log" aria-live="polite"></ul>
  <div class="hr-side" hidden>
    <button type="button" class="hr-talk"><kbd>R</kbd></button>
    <button type="button" class="hr-light"><kbd>F</kbd></button>
    <button type="button" class="hr-run"><kbd>Shift</kbd></button>
    <button type="button" class="hr-act" disabled><span></span><kbd>Space</kbd></button>
  </div>
  <div class="hr-panel" hidden>
    <div class="hr-panel-box">
      <button type="button" class="hr-close"></button>
      <div class="hr-panel-body"></div>
    </div>
  </div>
  <div class="hr-cover hr-title">
    <h1></h1>
    <p class="hr-rules"></p>
    <p class="hr-wait" role="status"></p>
    <button type="button" class="hr-start"></button>
  </div>
  <div class="hr-cover hr-end" hidden>
    <h1 class="hr-result"></h1>
    <ul class="hr-list"></ul>
    <p class="hr-time"></p>
    <p class="hr-wait2"></p>
    <button type="button" class="hr-again"></button>
  </div>`;

export type Shell = ReturnType<typeof createShell>;
export function createShell(ctx: GameContext, text: ShellText, on: Controls) {
  const root = document.createElement("div");
  root.className = "g-fish hr";
  root.innerHTML = HTML;
  ctx.root.replaceChildren(root);
  const get = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const canvas = get<HTMLCanvasElement>(".stage");
  const side = get(".hr-side"), actBtn = get<HTMLButtonElement>(".hr-act"), runBtn = get<HTMLButtonElement>(".hr-run");
  const lookBtn = get<HTMLButtonElement>(".hr-light"), talkBtn = get<HTMLButtonElement>(".hr-talk");
  const actText = actBtn.querySelector("span")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sound = createHorrorSound();
  const off = new AbortController();
  const { signal } = off;

  get(".hr-title h1").textContent = text.title;
  get(".hr-rules").textContent = text.rules;
  get(".hr-start").textContent = text.start;
  get(".hr-again").textContent = text.again;
  lookBtn.setAttribute("aria-label", text.look);
  runBtn.setAttribute("aria-label", text.run);
  talkBtn.setAttribute("aria-label", text.radio);
  get(".hr-close").append(iconEl(X));
  runBtn.prepend(iconEl(Footprints));
  talkBtn.prepend(iconEl(Radio));
  const torchIcon = iconEl(Flashlight), eyeIcon = iconEl(Eye);
  lookBtn.prepend(torchIcon, eyeIcon);

  // ---------- 조작 ----------
  let running = false;
  const letGo = () => { running = false; on.look(false); };
  const input = createInput(canvas, { tap: () => {}, act: on.act, actUp: () => {}, bag: () => {} });
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => sound.unlock(), { capture: true, signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) sound.pause(); else if (on.live()) sound.unlock(); }, { signal });
  const hold = (b: HTMLButtonElement, set: (v: boolean) => void) => {
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
    for (const e of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(e, () => set(false));
  };
  hold(runBtn, (v) => { running = v; });
  hold(lookBtn, on.look);
  actBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); on.act(); });
  talkBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); on.talk(); });
  for (const b of [actBtn, lookBtn, runBtn, talkBtn]) {
    // Space 는 행동 키라서, 눌렀던 버튼에 남은 초점이 같이 눌리지 않게
    b.tabIndex = -1;
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  get(".hr-start").onclick = on.start;
  get(".hr-again").onclick = on.again;
  addEventListener("keydown", (e) => {
    if (typing(e)) return;
    if (e.key === "Shift") running = true;
    if (e.repeat) return;
    if (e.code === "KeyF") on.look(true);
    if (e.code === "KeyE") on.act();
    if (e.code === "KeyR") on.talk();
  }, { signal });
  addEventListener("keyup", (e) => { if (e.key === "Shift") running = false; if (e.code === "KeyF") on.look(false); }, { signal });
  addEventListener("blur", letGo, { signal });

  // ---------- 타이머 · 한마디 ----------
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  };
  let sayTimer = 0;
  const line = get(".hr-say");
  const hush = () => { clearTimeout(sayTimer); line.classList.remove("show"); };

  const stopLoop = startLoop((dt) => on.frame(performance.now() / 1000, Math.min(dt, 0.05)));

  return {
    root, get, canvas, side, actBtn, actText, runBtn, lookBtn, talkBtn, torchIcon, eyeIcon, reduced, sound, input, signal, later, hush,
    get running() { return running; },
    /** 어둠 속 한마디 (eerie: 크고 천천히) */
    say(words: string, eerie: boolean, ms = eerie ? 2600 : 1900): void {
      line.textContent = words;
      line.className = `hr-say show${eerie ? " eerie" : ""}`;
      clearTimeout(sayTimer);
      sayTimer = later(() => line.classList.remove("show"), ms);
    },
    /** 판을 새로 열기 전 · 끝난 뒤 치우기 */
    clear(): void {
      side.hidden = true;
      input.release();
      letGo();
      hush();
      root.classList.remove("seized");
      for (const s of [".hr-items", ".hr-friends", ".hr-log"]) get(s).replaceChildren();
    },
    letGo(): void { input.release(); letGo(); },
    stop(): void {
      stopLoop();
      off.abort();
      timers.forEach((id) => clearTimeout(id));
      input.destroy();
      sound.destroy();
      setCast([]);
      root.remove();
    },
  };
}
export const clock = (sec: number): string => `${Math.floor(sec / 60)}:${String(Math.floor(sec) % 60).padStart(2, "0")}`;
