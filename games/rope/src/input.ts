import { isDown } from "@party/core";
import { createJoystick } from "@party/ui";
import type { Vec } from "./types";

/** 키보드(방향키/WASD) + 폰 조이스틱(누른 자리) */
export function createInput(canvas: HTMLCanvasElement) {
  const stick = createJoystick(canvas);
  return {
    /** 이번 프레임 이동 방향 (길이 0~1). 키보드 우선, 없으면 조이스틱. */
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
    destroy: () => stick.destroy(),
  };
}
