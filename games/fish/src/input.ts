import { isDown, typing } from "@party/core";
import { createJoystick } from "@party/ui";
import type { Vec } from "./types";

/** 톡 친 것으로 보는 한계 (움직인 거리 px, 시간 ms) */
const TAP_MOVE = 14;
const TAP_TIME = 300;

/**
 * 이동: 화면 끌기(조이스틱) · 방향키 · WASD.
 * 화면 톡: 챔질·원 멈추기 때만 쓴다 (행동 버튼과 같음). Space = 행동 (던지기는 누르는 동안 재고 떼면 던진다), B = 가방.
 */
export function createInput(canvas: HTMLCanvasElement, on: { tap(event: PointerEvent): void; act(): void; actUp(): void; bag(): void }) {
  const stick = createJoystick(canvas);
  let down: { id: number; x: number; y: number; at: number } | null = null;

  const onDown = (e: PointerEvent) => {
    // 첫 손가락이면 앞서 뗐다는 신호가 빠진 것이 남아 있어도 새로 잰다 (joystick.ts 와 같다)
    if (!down || e.isPrimary) down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
  };
  const onUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.at < TAP_TIME;
    down = null;
    if (moved < TAP_MOVE && quick) on.tap(e);
  };
  const onCancel = () => (down = null);
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || typing(e)) return;
    if (e.code === "Space") {
      e.preventDefault();
      on.act();
    } else if (e.code === "KeyB") on.bag();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === "Space") on.actUp();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKeyUp);

  return {
    /** 이동 방향 (길이 0~1). 키보드 우선 */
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
    /** 창이 열리면 조이스틱을 놓는다 */
    release: () => stick.reset(),
    destroy() {
      stick.destroy();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
    },
  };
}
