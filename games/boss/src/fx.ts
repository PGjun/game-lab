import { PETALS, type Fx } from "@party/art";
import type { GameEvent } from "./types";

/** 게임 사건 → 화면 효과 (베기 궤적은 render 가 따로 그림) */
export function applyEvent(fx: Fx, ev: GameEvent): void {
  switch (ev.e) {
    case "bossHit":
      fx.burst(ev.x, ev.y, ["#ffffff", "#f2b53a", "#c48b55"], 8);
      break;
    case "bossDown":
      fx.burst(ev.x, ev.y, [...PETALS, "#ffb27d", "#7cc8ff", "#f2b53a"], 60);
      fx.shake = 0.5;
      break;
    case "hurt":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#ffffff"], 18);
      fx.hurt();
      break;
    case "slam":
      fx.burst(ev.x, ev.y, ["#c48b55", "#f1e3c3", "#8fd06a"], 30);
      fx.shake = Math.max(fx.shake, 0.3);
      break;
    case "apple":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#8fd06a", "#ffffff"], 16);
      fx.float(ev.x, ev.y - 6, "+1", "#e85d6a");
      break;
    case "spin":
      fx.burst(ev.x, ev.y, ["#ffffff", "#ff8fc7", "#fff1a6"], 20);
      break;
    case "block":
      fx.burst(ev.x, ev.y, ["#7cc8ff", "#ffffff"], 10);
      break;
    case "skill":
    case "swing":
      break;
  }
}
