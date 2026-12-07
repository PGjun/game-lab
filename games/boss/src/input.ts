import { isDown } from "@party/core";
import { createJoystick } from "@party/ui";
import type { Act, Role } from "./hud";
import type { Vec } from "./types";

/**
 * 키보드: 방향키·WASD 이동.
 *  용사: Space·J·클릭 베기, Shift·K 구르기, Q 회전 베기, E 방패
 *  보스: Space·J 가시(클릭하면 그쪽으로), Q 내려찍기, E 돌진, R 가시 폭발
 * 폰: 화면 어디나 누른 자리 조이스틱 + 오른쪽 아래 버튼
 */
export function createInput(
  canvas: HTMLCanvasElement,
  role: () => Role,
  onAct: (a: Act, aimAt?: { clientX: number; clientY: number }) => void,
) {
  const stick = createJoystick(canvas, { touchOnly: true });

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const hero = role() === "hero";
    const c = e.code;
    let a: Act | null = null;
    if (c === "Space" || c === "KeyJ") a = hero ? "swing" : "shot";
    else if (hero && (c === "ShiftLeft" || c === "ShiftRight" || c === "KeyK")) a = "roll";
    else if (c === "KeyQ") a = hero ? "spin" : "slam";
    else if (c === "KeyE") a = hero ? "shield" : "charge";
    else if (!hero && c === "KeyR") a = "burst";
    if (!a) return;
    e.preventDefault();
    onAct(a);
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (role() === "hero") onAct("swing");
    else onAct("shot", e);
  };
  addEventListener("keydown", onKey);
  canvas.addEventListener("pointerdown", onDown);

  return {
    /** 이번 프레임 이동 방향 (길이 0~1). 키보드 우선 */
    readDir(): Vec {
      let x = 0;
      let y = 0;
      if (isDown("ArrowLeft") || isDown("KeyA")) x -= 1;
      if (isDown("ArrowRight") || isDown("KeyD")) x += 1;
      if (isDown("ArrowUp") || isDown("KeyW")) y -= 1;
      if (isDown("ArrowDown") || isDown("KeyS")) y += 1;
      if (x || y) {
        const d = Math.hypot(x, y);
        return { x: x / d, y: y / d };
      }
      return stick.dir();
    },
    destroy() {
      stick.destroy();
      removeEventListener("keydown", onKey);
      canvas.removeEventListener("pointerdown", onDown);
    },
  };
}
