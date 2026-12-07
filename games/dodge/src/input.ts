import { isDown } from "@party/core";
import { createJoystick, type Joystick } from "@party/ui";
import type { Role } from "./hud";
import type { Move, Vec } from "./types";

export type InputHandlers = {
  /** 던지기. aim: 던질 방향 (없으면 자동으로 피하는 쪽을 겨눔) */
  onThrow(m: Move, aim?: Vec): void;
  onDash(): void;
  /** 마우스 화면 좌표 → 게임 좌표 */
  toWorld(clientX: number, clientY: number): Vec;
  myPos(): Vec;
};

type Pads = { canvas: HTMLCanvasElement; padL: HTMLElement; padR: HTMLElement };

/**
 * 키보드: 방향키·WASD 이동, Space 대시/자동 던지기, Q 큰 밤송이, E 세 갈래, 클릭 조준 던지기.
 * 폰: 피할 때는 화면 어디나 조이스틱. 던질 때는 왼쪽 절반 이동, 오른쪽 절반 끌어서 조준(톡 치면 자동).
 */
export function createInput(root: HTMLElement, pads: Pads, h: InputHandlers) {
  let role: Role | null = null;
  let move: Joystick | null = null;
  let aim: Joystick | null = null;
  /** 마우스가 가리키는 곳 (화면 좌표, 마우스일 때만) */
  let mouse: { x: number; y: number } | null = null;

  const clearSticks = () => {
    move?.destroy();
    aim?.destroy();
    move = aim = null;
  };

  const setRole = (r: Role) => {
    if (r === role) return;
    role = r;
    clearSticks();
    const throwing = r === "throw";
    pads.padL.hidden = pads.padR.hidden = !throwing;
    if (!throwing) {
      move = createJoystick(pads.canvas);
      return;
    }
    move = createJoystick(pads.padL, { touchOnly: true });
    aim = createJoystick(pads.padR, {
      touchOnly: true,
      onEnd: (dir, amount) => h.onThrow("nut", amount > 0.3 ? dir : undefined),
    });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (role === "dodge") h.onDash();
      else h.onThrow("nut");
    } else if (role === "throw" && e.code === "KeyQ") h.onThrow("big");
    else if (role === "throw" && e.code === "KeyE") h.onThrow("fan");
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || role !== "throw") return;
    if (e.target !== pads.padL && e.target !== pads.padR) return;
    const w = h.toWorld(e.clientX, e.clientY);
    const p = h.myPos();
    h.onThrow("nut", { x: w.x - p.x, y: w.y - p.y });
  };
  const onMove = (e: PointerEvent) => {
    mouse = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
  };
  const onLeave = () => (mouse = null);

  addEventListener("keydown", onKey);
  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerleave", onLeave);

  return {
    setRole,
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
      return move?.dir() ?? { x: 0, y: 0 };
    },
    /** 조준 표시: 던질 방향 (게임 좌표 기준, 없으면 null) */
    aimDir(): Vec | null {
      if (role !== "throw") return null;
      const d = aim?.dir();
      if (d && (d.x || d.y)) return d;
      if (!mouse) return null;
      const w = h.toWorld(mouse.x, mouse.y);
      const p = h.myPos();
      return { x: w.x - p.x, y: w.y - p.y };
    },
    destroy() {
      clearSticks();
      removeEventListener("keydown", onKey);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    },
  };
}
