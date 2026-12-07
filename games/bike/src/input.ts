import { isDown } from "@party/core";
import { createJoystick, type Joystick } from "@party/ui";
import type { Foot } from "./types";
import type { BikeView } from "./view";

/**
 * 핸들: ← → · A D, 폰은 화면 어디나 누른 자리 조이스틱 (좌우만).
 * 페달: ← → · A D 를 번갈아, Space·↑·W 점프. 폰은 아래 버튼.
 */
export function createInput(
  v: BikeView,
  steering: () => boolean,
  on: { pedal(foot: Foot): void; jump(): void },
) {
  /** 핸들일 때만 조이스틱 */
  let stick: Joystick | null = null;

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || steering()) return;
    const c = e.code;
    if (c === "ArrowLeft" || c === "KeyA") on.pedal("L");
    else if (c === "ArrowRight" || c === "KeyD") on.pedal("R");
    else if (c === "Space" || c === "ArrowUp" || c === "KeyW") on.jump();
    else return;
    e.preventDefault();
  };
  addEventListener("keydown", onKey);

  const press = (el: HTMLElement, fn: () => void) => {
    el.onpointerdown = (e) => {
      e.preventDefault();
      fn();
    };
  };
  press(v.pedalL, () => on.pedal("L"));
  press(v.pedalR, () => on.pedal("R"));
  press(v.jump, () => on.jump());

  return {
    /** 핸들 역할이 바뀌면 조이스틱을 만들거나 없앤다 */
    sync() {
      if (steering() === !!stick) return;
      stick?.destroy();
      stick = steering() ? createJoystick(v.canvas) : null;
    },
    /** 핸들 방향 (-1 ~ 1) */
    steerX(): number {
      let x = 0;
      if (isDown("ArrowLeft") || isDown("KeyA")) x -= 1;
      if (isDown("ArrowRight") || isDown("KeyD")) x += 1;
      return x || (stick?.dir().x ?? 0);
    },
    destroy() {
      stick?.destroy();
      removeEventListener("keydown", onKey);
    },
  };
}
