/**
 * 화면 조이스틱: 처음 누른 자리에 받침이 고정되고, 끌면 손잡이가 따라간다.
 * 손가락이 캐릭터를 가리지 않게, 캐릭터가 아니라 조이스틱 쪽을 누른 채 움직인다.
 */
export type Joystick = {
  /** 지금 방향 (길이 0~1) */
  dir(): { x: number; y: number };
  /** 손을 뗀 것처럼 되돌림 */
  reset(): void;
};

const DEAD = 0.15;

export function createJoystick(area: HTMLElement, radius = 50): Joystick {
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

  const reset = () => {
    id = null;
    dx = dy = 0;
    base.hidden = true;
  };

  area.addEventListener("pointerdown", (e) => {
    if (id !== null) return; // 두 번째 손가락은 무시
    id = e.pointerId;
    area.setPointerCapture(id);
    ox = e.clientX;
    oy = e.clientY;
    dx = dy = 0;
    base.style.left = `${ox}px`;
    base.style.top = `${oy}px`;
    knob.style.transform = "";
    base.hidden = false;
  });
  area.addEventListener("pointermove", (e) => {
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
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId === id) reset();
  };
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);

  return {
    dir() {
      if (Math.hypot(dx, dy) / radius < DEAD) return { x: 0, y: 0 };
      return { x: dx / radius, y: dy / radius };
    },
    reset,
  };
}
