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
    // 두 번째 손가락은 무시. 첫 손가락(isPrimary)인데 누가 쥐고 있으면 그 손가락은 이미 없다: 넘겨받는다
    if (id !== null && !e.isPrimary) return;
    if (opts.touchOnly && e.pointerType === "mouse") return;
    id = e.pointerId;
    ox = e.clientX;
    oy = e.clientY;
    dx = dy = 0;
    base.style.left = `${ox}px`;
    base.style.top = `${oy}px`;
    knob.style.transform = "";
    base.hidden = false;
    area.setPointerCapture(id);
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
  // 아이폰은 확대·글자 선택·앱 바꾸기로 손가락을 가져가며 뗐다는 신호를 빠뜨릴 때가 있다: 여기 닿은 손가락이 없으면 놓는다 (보기만 하고 막지 않는다)
  const touches = (e: TouchEvent) => {
    if (id !== null && ![...e.touches].some((t) => t.target === area)) reset();
  };
  const hidden = () => { if (document.hidden) reset(); };
  const off = new AbortController();
  const watch = { signal: off.signal, passive: true };
  addEventListener("touchend", touches, watch);
  addEventListener("touchcancel", touches, watch);
  addEventListener("blur", reset, watch);
  document.addEventListener("visibilitychange", hidden, watch);
  area.addEventListener("lostpointercapture", end);
  area.addEventListener("pointerdown", down);
  area.addEventListener("pointermove", move);
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);

  return {
    dir,
    reset,
    destroy() {
      off.abort();
      area.removeEventListener("lostpointercapture", end);
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerup", end);
      area.removeEventListener("pointercancel", end);
      base.remove();
    },
  };
}
