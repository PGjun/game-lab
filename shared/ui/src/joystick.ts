/**
 * 화면 조이스틱: 처음 누른 자리에 받침이 고정되고, 끌면 손잡이가 따라간다.
 * 손가락이 캐릭터를 가리지 않게, 캐릭터가 아니라 조이스틱 쪽을 누른 채 움직인다.
 */
export type Joystick = {
  /** 지금 방향 (길이 0~1) */
  dir(): { x: number; y: number };
  /** 손을 뗀 것처럼 되돌림 */
  reset(): void;
  /** 화면에서 없애고 그만 듣는다 */
  destroy(): void;
};

export type JoystickOptions = {
  /** 받침 반지름(px) */
  radius?: number;
  /** 손가락·펜만 (마우스는 무시) */
  touchOnly?: boolean;
  /** 손을 뗄 때: 마지막 방향과 끈 정도(0~1) */
  onEnd?: (dir: { x: number; y: number }, amount: number) => void;
};

const DEAD = 0.15;

export function createJoystick(area: HTMLElement, opts: JoystickOptions = {}): Joystick {
  const radius = opts.radius ?? 50;
  const base = document.createElement("div");
  base.className = "joystick";
  base.hidden = true;
  const knob = document.createElement("div");
  knob.className = "joy-knob";
  base.append(knob);
  document.body.append(base);

  let id: number | null = null;
  let ox = 0;
  let oy = 0;
  let dx = 0;
  let dy = 0;

  const dir = () => {
    if (Math.hypot(dx, dy) / radius < DEAD) return { x: 0, y: 0 };
    return { x: dx / radius, y: dy / radius };
  };
  const reset = () => {
    id = null;
    dx = dy = 0;
    base.hidden = true;
  };

  const down = (e: PointerEvent) => {
    if (id !== null) return; // 두 번째 손가락은 무시
    if (opts.touchOnly && e.pointerType === "mouse") return;
    id = e.pointerId;
    area.setPointerCapture(id);
    ox = e.clientX;
    oy = e.clientY;
    dx = dy = 0;
    base.style.left = `${ox}px`;
    base.style.top = `${oy}px`;
    knob.style.transform = "";
    base.hidden = false;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    let x = e.clientX - ox;
    let y = e.clientY - oy;
    const d = Math.hypot(x, y);
    if (d > radius) {
      x *= radius / d;
      y *= radius / d;
    }
    dx = x;
    dy = y;
    knob.style.transform = `translate(${x}px, ${y}px)`;
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const amount = Math.hypot(dx, dy) / radius;
    const last = { x: dx / radius, y: dy / radius };
    reset();
    if (e.type === "pointerup") opts.onEnd?.(last, amount);
  };
  area.addEventListener("pointerdown", down);
  area.addEventListener("pointermove", move);
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);

  return {
    dir,
    reset,
    destroy() {
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerup", end);
      area.removeEventListener("pointercancel", end);
      base.remove();
    },
  };
}
