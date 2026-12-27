import { typing } from "@party/core";
import type { Input } from "./sim";

/** 조작: 누른 자리에 고정되는 조이스틱으로 걷기(살짝 = 살금살금, 위·아래 = 계단·헤엄) + 뛰기 + 손(톡 = 들기·놓기, 꾹 = 던지기) + 승강기 위·아래 버튼. PC 는 WASD·Space·E·R·F, Shift 살금살금 */
const REACH = 50,
  DEAD = 6,
  HOLD = 0.3;
export type Stick = { x: number; y: number; dx: number; dy: number; soft: boolean } | null;
export function createInput(stage: HTMLElement, hand: HTMLElement, leap: HTMLElement, up: HTMLElement, down1: HTMLElement, signal: AbortSignal) {
  let at: { id: number; x: number; y: number; tx: number; ty: number } | null = null,
    act = false,
    toss = false,
    jump = false,
    down = 0,
    ride = 0;
  const keys = new Set<string>(),
    on = (...k: string[]) => k.some((q) => keys.has(q)),
    now = () => performance.now() / 1000,
    press = () => {
      down = now();
    },
    lift = () => {
      if (!down) return;
      if (now() - down > HOLD) toss = true;
      else act = true;
      down = 0;
    };
  stage.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button, a, .wk-sheet, .say-pop")) return;
    e.preventDefault();
    if (at && !e.isPrimary) return;
    at = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: e.clientX, ty: e.clientY };
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* 이미 뗀 손가락 */
    }
  });
  stage.addEventListener("pointermove", (e) => {
    if (at?.id !== e.pointerId) return;
    at.tx = e.clientX;
    at.ty = e.clientY;
  });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    stage.addEventListener(n, (e) => {
      if (at?.id === e.pointerId) at = null;
    });
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  hand.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    press();
    try {
      hand.setPointerCapture(e.pointerId);
    } catch {
      /* 이미 뗀 손가락 */
    }
  });
  hand.addEventListener("pointerup", lift);
  hand.addEventListener("pointercancel", () => {
    down = 0;
  });
  leap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    jump = true;
  });
  for (const [b, way] of [
    [up, -1],
    [down1, 1],
  ] as const)
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      ride = way;
    });
  const key = (n: "keydown" | "keyup", f: (e: KeyboardEvent) => void) => addEventListener(n, f, { signal });
  key("keydown", (e) => {
    if (typing(e)) return;
    if (/^(Key[WASDERF]|Arrow|Space|Shift)/.test(e.code) && (e.target as HTMLElement).tagName !== "BUTTON") e.preventDefault();
    if (!e.repeat) {
      if (e.code === "Space") jump = true;
      if (e.code === "KeyE") press();
      if (e.code === "KeyR") ride = -1;
      if (e.code === "KeyF") ride = 1;
    }
    keys.add(e.code);
  });
  key("keyup", (e) => {
    keys.delete(e.code);
    if (e.code === "KeyE") lift();
  });
  addEventListener(
    "blur",
    () => {
      keys.clear();
      at = null;
      down = 0;
    },
    { signal },
  );
  return {
    read(): Input {
      let mx = 0,
        my = 0;
      if (at) {
        mx = at.tx - at.x;
        my = at.ty - at.y;
        const n = Math.hypot(mx, my);
        if (n < DEAD) mx = my = 0;
        else {
          const k = Math.min(1, n / REACH),
            q = k < 0.62 ? 0.5 : 1;
          mx /= n;
          my /= n;
          if (Math.abs(my) < 0.42) {
            mx = Math.sign(mx) * q;
            my = 0;
          } else {
            mx = Math.abs(mx) < 0.35 ? 0 : mx * q;
            my *= k < 0.62 ? 0.55 : 1;
          }
        }
      } else {
        const q = on("ShiftLeft", "ShiftRight") ? 0.5 : 1;
        mx = ((on("KeyD", "ArrowRight") ? 1 : 0) - (on("KeyA", "ArrowLeft") ? 1 : 0)) * q;
        my = ((on("KeyS", "ArrowDown") ? 1 : 0) - (on("KeyW", "ArrowUp") ? 1 : 0)) * (q === 1 ? 1 : 0.55);
      }
      const o = { mx, my, jump, act, toss, ride };
      jump = act = toss = false;
      ride = 0;
      return o;
    },
    clear() {
      keys.clear();
      ride = 0;
      act = toss = jump = false;
      at = null;
      down = 0;
    },
    /** 꾹 누른 정도 (0~1): 던질 채비 */
    wind: () => (down ? Math.min(1, (now() - down) / HOLD) : 0),
    stick(): Stick {
      if (!at) return null;
      let dx = at.tx - at.x,
        dy = at.ty - at.y;
      const n = Math.hypot(dx, dy);
      if (n > REACH) {
        dx *= REACH / n;
        dy *= REACH / n;
      }
      return { x: at.x, y: at.y, dx, dy, soft: n < REACH * 0.62 };
    },
  };
}
