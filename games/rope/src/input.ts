import { isDown } from "@party/core";
import { createJoystick } from "@party/ui";
import { ui } from "./ui";
import type { Vec } from "./types";

/** 폰: 화면을 누른 자리에 조이스틱 */
const stick = createJoystick(ui.canvas);

export const resetInput = (): void => stick.reset();

/** 이번 프레임 이동 방향 (길이 0~1). 키보드 우선, 없으면 조이스틱. */
export function readDir(): Vec {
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
}
