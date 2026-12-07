import { PETALS, type Fx } from "@party/art";
import { APPLE_POINTS, type GameEvent } from "./types";

/** 게임 사건 → 화면 효과 */
export function applyEvent(fx: Fx, ev: GameEvent): void {
  switch (ev.e) {
    case "hit":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#ffffff", "#a39a8f"], 18);
      fx.hurt();
      break;
    case "splash":
      fx.burst(ev.x, ev.y, ["#9fd3ff", "#ffffff", "#7cc8ff"], 16);
      break;
    case "apple":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#8fd06a", ...PETALS], 12);
      fx.float(ev.x, ev.y - 6, `+${APPLE_POINTS}`, "#e85d6a");
      break;
    case "boost":
      fx.burst(ev.x, ev.y, ["#fff1a6", "#f2b53a", "#ffffff"], 16);
      break;
    case "land":
      fx.burst(ev.x, ev.y + 20, ["#e8cf9a", "#f6e6c3"], 8);
      break;
  }
}
