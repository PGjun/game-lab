import { isDown } from "@party/core";
import type { View } from "./render";
import type { Vec } from "./types";

/** 누르고 있는 손가락/마우스 위치 (게임 좌표). 안 누르면 null */
let pointer: Vec | null = null;

export function bindPointer(canvas: HTMLCanvasElement, getView: () => View): void {
  const set = (e: PointerEvent) => {
    const v = getView();
    const r = canvas.getBoundingClientRect();
    pointer = { x: (e.clientX - r.left - v.ox) / v.scale, y: (e.clientY - r.top - v.oy) / v.scale };
  };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    set(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointer) set(e);
  });
  const release = () => (pointer = null);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
}

/** 이번 프레임 이동 방향 (길이 0~1). 키보드 우선, 없으면 누른 곳 쪽으로. */
export function readDir(me: Vec): Vec {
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
  if (pointer) {
    const dx = pointer.x - me.x;
    const dy = pointer.y - me.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) return { x: 0, y: 0 };
    const k = Math.min(1, d / 40) / d; // 가까우면 천천히
    return { x: dx * k, y: dy * k };
  }
  return { x: 0, y: 0 };
}
