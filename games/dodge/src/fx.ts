import { PETALS, type Fx } from "@party/art";
import { STAR_POINTS, type GameEvent } from "./types";

/** 게임 사건 → 화면 효과 */
export function applyEvent(fx: Fx, ev: GameEvent): void {
  switch (ev.e) {
    case "throw":
      fx.burst(ev.x, ev.y, ["#c48b55", "#f1e3c3"], ev.kind === "big" ? 10 : 5);
      break;
    case "hit":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#ffffff"], 18);
      fx.hurt();
      break;
    case "star":
      fx.burst(ev.x, ev.y, [...PETALS, "#f2b53a"], 16);
      fx.float(ev.x, ev.y - 6, `+${STAR_POINTS}`, "#f2b53a");
      break;
  }
}
