import { kidColors } from "@party/fish/kid";
import { cleanSay } from "@party/fish/saywords";
import { createSay, sayText } from "@party/fish/sayui";
import { type Bubble, drawBubble } from "@party/fish/sprites";
import { t } from "@party/fish/texts";
import { createTyping } from "@party/fish/typing";
import { iconEl } from "@party/ui";
import { MessageCircle } from "lucide";
import { kidOf } from "../looks";
import type { Wire } from "../meet";
import { type Ctx, line } from "./brush";
import type { P } from "./map";
import type { Player, Sim } from "./sim";

/** 말풍선이 떠 있는 때 (초, 움직이며 읽으니 마을보다 길게) · 말과 말 사이 (ms) */
const HOLD = 4,
  GAP = 1000;
/** 화면 가장자리와 띄우는 만큼: 옆 · 위. 아래는 버튼에 가리지 않는 데까지 (화면 높이에서) */
const SIDE = 18,
  TOP = 74,
  LOW = 0.7;
type Msg = ({ k: "say" } & Parameters<Parameters<typeof createSay>[1]>[0]) | { k: "typing"; on: boolean };

/**
 * 친구와 말하기: 마을 말풍선 창(sayui.ts)을 그대로 띄운다. 번호로 보내 받는 사람 언어로 보이고, 판의 셈(sim.ts)과는 상관없다.
 * 다른 층에 있어 안 보이는 친구의 말은 화면 가장자리에서 그쪽을 가리킨다.
 */
export function createTalk(root: HTMLElement, signal: AbortSignal) {
  const box = document.createElement("div"),
    tool = document.createElement("div"),
    btn = document.createElement("button");
  // 창 모양은 마을 것 (.g-fish .say-…)
  box.className = "g-fish wk-talk";
  tool.className = "quick-tool";
  btn.type = "button";
  btn.className = "wk-say";
  btn.ariaLabel = t().speech;
  btn.append(iconEl(MessageCircle));
  tool.append(btn);
  box.append(tool);
  root.querySelector(".wk-hud")!.append(box);

  let wire: Wire | null = null,
    seats: readonly number[] = [],
    bubbles: Bubble[] = [],
    font = "",
    next = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)"),
    send = (m: Msg) => wire?.send(m),
    typing = createTyping((on) => send({ k: "typing", on })),
    put = (who: number, text: string) => {
      bubbles = [...bubbles.filter((b) => b.who !== who), { who, text, t: HOLD }];
    },
    say = createSay(
      btn,
      (p) => {
        const now = performance.now();
        if (!wire || now < next) return typing.quit();
        next = now + GAP;
        put(seats.indexOf(wire.seat), sayText(p));
        send({ k: "say", ...p });
        typing.said();
      },
      typing,
    );
  btn.onclick = () => {
    // Space 는 뛰기라서 초점을 남기지 않는다
    btn.blur();
    say.toggle();
  };
  addEventListener(
    "pointerdown",
    (e) => {
      if (!tool.contains(e.target as Node)) say.close();
    },
    { signal },
  );
  addEventListener("keydown", (e) => e.key === "Escape" && say.close(), { signal });

  return {
    close: say.close,
    /** 새 판 */
    begin(w: Wire, s: readonly number[]): void {
      say.close();
      wire = w;
      seats = s;
      bubbles = [];
      font = getComputedStyle(root).fontFamily;
      for (const [i] of s.entries()) typing.hear(i, false);
    },
    /** 친구가 보낸 말이면 받는다 */
    take(data: unknown, from: number): boolean {
      const m = data as Msg,
        who = seats.indexOf(from);
      if (m?.k !== "say" && m?.k !== "typing") return false;
      if (who < 0 || from === wire?.seat) return true;
      const p = m.k === "say" ? cleanSay(m) : null;
      if (p) put(who, sayText(p));
      typing.hear(who, m.k === "typing" && m.on === true);
      return true;
    },
    /** 매 프레임, 화면을 다 그린 뒤. place: 배 안 자리 → 화면 자리 (px) */
    draw(ctx: Ctx, s: Sim, me: Player, dt: number, dpr: number, place: (p: P) => P): void {
      if (me.taken > 0 && !me.doll) say.close();
      for (const b of bubbles) b.t -= dt;
      bubbles = bubbles.filter((b) => b.t > 0);
      const here = s.players.filter((p) => !p.out),
        W = ctx.canvas.width / dpr,
        HH = ctx.canvas.height / dpr,
        drawn: P[] = [];
      for (const b of typing.step(
        dt,
        here.map((p) => ({ seat: p.id })),
        bubbles,
        still.matches,
      )) {
        const p = here.find((q) => q.id === b.who);
        if (!p) continue;
        ctx.font = `16px ${font}`;
        const at = place({ x: p.x, y: p.y - (p.doll ? 44 : 72) }),
          x = at.x / dpr,
          y = at.y / dpr,
          half = (b.dots === undefined ? ctx.measureText(b.text).width + 20 : 42) / 2,
          q = { x: Math.max(SIDE + half, Math.min(W - SIDE - half, x)), y: Math.max(TOP, Math.min(HH * LOW, y)) },
          far = Math.hypot(Math.max(0, Math.abs(x - q.x) - half), y - q.y) > 8,
          col = kidColors(kidOf(p.id).color)[1];
        // 같은 가장자리에 둘이 겹치면 아래로 민다
        while (drawn.some((o) => Math.abs(o.y - q.y) < 32 && Math.abs(o.x - q.x) < half + 40)) q.y += 34;
        drawn.push(q);
        ctx.save();
        ctx.scale(dpr, dpr);
        // drawBubble 의 꼬리 끝은 받은 자리에서 29 위
        drawBubble(ctx, { x: q.x, y: q.y + 29 }, b.text, col, font, Math.min(1, b.t * 2), b.dots);
        if (far) {
          const a = Math.atan2(y - q.y, x - q.x),
            // 말풍선 테두리 바로 바깥
            c = { x: q.x, y: q.y - 20 },
            r = Math.min((half + 9) / Math.max(0.01, Math.abs(Math.cos(a))), 24 / Math.max(0.01, Math.abs(Math.sin(a))));
          ctx.globalAlpha = Math.min(1, b.t * 2);
          ctx.translate(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
          ctx.rotate(a);
          line(ctx, "rgba(8,10,18,0.75)", 8, -4, -7, 3, 0, -4, 7);
          line(ctx, col, 4, -4, -7, 3, 0, -4, 7);
        }
        ctx.restore();
      }
    },
    stop: say.stop,
  };
}
