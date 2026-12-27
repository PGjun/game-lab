import { kidOf } from "../looks";
import type { WreckText } from "../texts";
import type { Ctx } from "./brush";
import { type Deed, deedOf } from "./deeds";
import { alone } from "./doll";
import { drawDoll } from "./dollart";
import { type KindId, LIFT } from "./goods";
import { goodCanvas } from "./goodsart";
import { createInput } from "./input";
import { panelOf } from "./lift";
import { SINK_AT } from "./sea";
import type { Player, Sim } from "./sim";

/** 화면 조각. hr- 로 시작하는 이름은 같이 시작하기(meet.ts)가 찾는다 */
export const HTML = `
  <canvas class="wk-stage"></canvas>
  <div class="wk-hud" hidden>
    <div class="wk-fires"></div>
    <div class="wk-leave" hidden></div>
    <p class="wk-stall" role="status" hidden></p>
    <div class="wk-stick" hidden><i></i></div>
    <div class="wk-ride" hidden>
      <button type="button" class="wk-up"><svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg></button>
      <button type="button" class="wk-down"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button>
    </div>
    <button type="button" class="wk-leap"></button>
    <button type="button" class="wk-hand"><canvas width="104" height="104"></canvas><span></span></button>
  </div>
  <section class="wk-sheet wk-title">
    <h1></h1>
    <p></p>
    <p class="hr-wait" role="status"></p>
    <button type="button" class="wk-go hr-start"></button>
  </section>
  <section class="wk-sheet wk-end" hidden>
    <div class="wk-result"></div>
    <p class="wk-note hr-wait2"></p>
    <button type="button" class="wk-go hr-again"></button>
    <div class="wk-goods"></div>
  </section>`;

/** 손 버튼 그림: 104 네모 안에 굵은 선으로 */
const path = (c: Ctx, d: string, fill = false): void => (fill ? c.fill(new Path2D(d)) : c.stroke(new Path2D(d)));
const ICONS: Partial<Record<NonNullable<Deed>, (c: Ctx) => void>> = {
  bell(c) {
    path(c, "M24 74Q34 64 34 44Q36 24 52 24Q68 24 70 44Q70 64 80 74Z", true);
    path(c, "M44 84a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", true);
  },
  hide: (c) => path(c, "M16 50Q52 86 88 50M30 66L22 78M52 70V86M74 66L82 78"),
  squeak(c) {
    path(c, "M18 42H34L52 26V78L34 62H18Z", true);
    c.lineWidth = 7;
    c.beginPath();
    c.arc(54, 52, 16, -0.9, 0.9);
    c.moveTo(74.6, 26);
    c.arc(54, 52, 33, -0.9, 0.9);
    c.stroke();
  },
  wiggle: (c) => path(c, "M20 60L36 38L52 66L68 38L84 60"),
  clear: (c) => path(c, "M14 78H30M74 78H90M74 60L42 18"),
  plank: (c) => path(c, "M14 66H30M74 66H90M20 46H84"),
  out(c) {
    path(c, "M16 54Q52 16 88 54Q52 90 16 54");
    path(c, "M41 54a11 11 0 1 0 22 0a11 11 0 1 0 -22 0", true);
  },
  send: (c) => path(c, "M52 78V26M32 44L52 24L72 44"),
  call: (c) => path(c, "M52 26V78M32 60L52 80L72 60"),
};
ICONS.short = ICONS.bell;

/** 버튼에 띄우는 물건 그림: 종류마다 한 번만 그린다 */
const goods = new Map<KindId, HTMLCanvasElement>();
function goodIcon(kind: KindId): HTMLCanvasElement {
  let c = goods.get(kind);
  if (!c) goods.set(kind, (c = goodCanvas(kind, 52)));
  return c;
}
function fireEl(): SVGElement {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    p = document.createElementNS(s.namespaceURI, "path");
  s.setAttribute("viewBox", "0 0 20 24");
  p.setAttribute("d", "M10 0c1 6 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-3 0-7 2-12z");
  s.append(p);
  return s as SVGElement;
}

/** 판 위 버튼들: 손(할 일에 따라 그림과 낱말이 바뀐다) · 뛰기 · 승강기 위아래 · 불씨 · 남은 때 */
export function createHud(root: HTMLElement, T: WreckText, signal: AbortSignal) {
  const get = <E extends HTMLElement = HTMLElement>(q: string) => root.querySelector<E>(q)!,
    box = get(".wk-hud"),
    hand = get(".wk-hand"),
    icon = hand.querySelector("canvas")!,
    word = hand.querySelector("span")!,
    leap = get(".wk-leap"),
    fires = get(".wk-fires"),
    leave = get(".wk-leave"),
    stall = get(".wk-stall"),
    ride = get(".wk-ride"),
    up = get(".wk-up"),
    down = get(".wk-down"),
    stick = get(".wk-stick"),
    knob = stick.querySelector("i")!,
    input = createInput(root, hand, leap, up, down, signal);
  leap.textContent = T.leap;
  up.ariaLabel = T.up;
  down.ariaLabel = T.down;
  stall.textContent = T.wait;
  // Space 는 뛰기라서, 눌렀던 버튼에 남은 초점이 같이 눌리지 않게
  for (const b of [hand, leap, up, down]) b.tabIndex = -1;
  let was = "?",
    flames = -1;

  function paintHand(s: Sim, me: Player): void {
    const { deed, item, mate } = deedOf(s, me),
      heavy = !!item && item.k.m > LIFT,
      wind = (!!me.hold || me.mate >= 0) && !heavy && input.wind() >= 1,
      key = `${deed}:${item?.kind ?? mate?.id ?? ""}:${wind}`;
    if (key === was) return;
    was = key;
    hand.classList.toggle("idle", !deed);
    hand.classList.toggle("off", deed === "short");
    hand.classList.toggle("go", deed === "bell" || deed === "send");
    hand.classList.toggle("wind", wind);
    word.textContent = !deed ? "" : wind ? T.hand.toss : deed === "grab" && heavy ? T.hand.pull : T.hand[deed];
    const c = icon.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 104, 104);
    if (item && deed !== "call") c.drawImage(goodIcon(item.kind), 0, 0, 104, 104);
    else if (mate && deed !== "call") {
      c.setTransform(1.6, 0, 0, 1.6, 52, 96);
      drawDoll(c, kidOf(mate.id), 0, 1);
    } else if (deed) {
      c.strokeStyle = c.fillStyle = "#fff2d8";
      c.lineWidth = 9;
      c.lineCap = c.lineJoin = "round";
      ICONS[deed]?.(c);
    }
  }
  return {
    input,
    show(on: boolean): void {
      box.hidden = !on;
    },
    reset(): void {
      input.clear();
      was = "?";
      flames = -1;
    },
    paint(s: Sim, me: Player, stalled: boolean): void {
      // 불씨는 혼자일 때만 (같이 하다 혼자 남아도)
      const left = alone(s) ? me.flames : 0;
      if (flames !== left) {
        if (!fires.children.length && left) fires.replaceChildren(...Array.from({ length: 4 }, fireEl));
        flames = left;
        fires.hidden = !alone(s);
        [...fires.children].forEach((e, i) => e.classList.toggle("off", i >= left));
      }
      box.style.opacity = me.taken > 0 && !me.doll ? "0" : "";
      paintHand(s, me);
      leap.hidden = me.doll && !alone(s);
      const at = panelOf(s, me);
      ride.hidden = !at;
      up.classList.toggle("dim", !at?.up);
      down.classList.toggle("dim", !at?.down);
      const sec = s.depart > 0 ? Math.ceil(s.depart) : SINK_AT - s.t < 10 ? Math.max(0, Math.ceil(SINK_AT - s.t)) : 0;
      leave.hidden = !sec || stalled;
      if (sec) leave.textContent = String(sec);
      stall.hidden = !stalled;
      const q = input.stick();
      stick.hidden = !q;
      if (q) {
        stick.style.transform = `translate(${q.x}px, ${q.y}px)`;
        knob.style.transform = `translate(${q.dx}px, ${q.dy}px)`;
        stick.classList.toggle("soft", q.soft);
      }
    },
  };
}
