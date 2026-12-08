import { Frown, Hand, Heart, Laugh, Music, PartyPopper, Smile, ThumbsUp, type IconNode } from "lucide";
import { typing } from "@party/core";
import { iconEl, iconImage } from "@party/ui";
import type { Vec } from "./types";

/** 감정 표현 (머리 위 동그라미). 키 1~8 */
export const EMOTES: { icon: IconNode; color: string; fill?: boolean }[] = [
  { icon: Heart, color: "#ff6b8a", fill: true },
  { icon: Smile, color: "#f2a93a" },
  { icon: Laugh, color: "#f2a93a" },
  { icon: ThumbsUp, color: "#4a9be0" },
  { icon: PartyPopper, color: "#b06ad9" },
  { icon: Hand, color: "#e08a4f" },
  { icon: Music, color: "#4fae7e" },
  { icon: Frown, color: "#7d8aa8" },
];
export const EMOTE_TIME = 2.6;
/** 연달아 누르기 막기 (초) */
const EMOTE_GAP = 0.8;

let images: HTMLImageElement[] | null = null;
const imageOf = (e: number) =>
  (images ??= EMOTES.map((m) => iconImage(m.icon, m.color, m.fill ? m.color : "none", 2.4)))[e];

/** 머리 위 감정 동그라미. age: 나온 지 (톡 튀어나옴), lift: 말풍선이 있으면 그 위로 */
export function drawEmote(ctx: CanvasRenderingContext2D, p: Vec, e: number, age: number, left: number, lift: number): void {
  const img = imageOf(e);
  if (!img?.complete) return;
  const pop = Math.min(1, age / 0.18);
  const s = (pop < 1 ? pop * 1.15 : 1 + Math.sin(age * 6) * 0.04) * Math.min(1, left / 0.3);
  const y = p.y - 64 - lift;
  ctx.save();
  ctx.translate(p.x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = EMOTES[e].color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.moveTo(-5, 17);
  ctx.lineTo(0, 25);
  ctx.lineTo(5, 17);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(img, -12, -12, 24, 24);
  ctx.restore();
}

/** 감정 표현 고르는 작은 창 (버튼 옆에 뜬다) + 숫자 키 */
export function createEmotePicker(btn: HTMLButtonElement, pop: HTMLElement, send: (e: number) => void) {
  let wait = 0;
  const pick = (e: number) => {
    pop.hidden = true;
    const now = performance.now();
    if (now < wait) return;
    wait = now + EMOTE_GAP * 1000;
    send(e);
  };
  pop.replaceChildren(
    ...EMOTES.map((m, i) => {
      const b = document.createElement("button");
      b.className = "emote";
      b.style.setProperty("--c", m.color);
      b.append(iconEl(m.icon, m.fill ? { fill: m.color } : {}));
      b.onclick = () => pick(i);
      return b;
    }),
  );
  btn.onclick = () => (pop.hidden = !pop.hidden);
  const outside = (e: PointerEvent) => {
    if (!pop.hidden && !pop.contains(e.target as Node) && !btn.contains(e.target as Node)) pop.hidden = true;
  };
  const onKey = (e: KeyboardEvent) => {
    if (typing(e)) return;
    const n = Number(e.key);
    if (!e.repeat && n >= 1 && n <= EMOTES.length) pick(n - 1);
  };
  addEventListener("pointerdown", outside);
  addEventListener("keydown", onKey);
  return {
    close: () => (pop.hidden = true),
    destroy() {
      removeEventListener("pointerdown", outside);
      removeEventListener("keydown", onKey);
    },
  };
}
