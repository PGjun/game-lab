import { PETALS, type Fx } from "@party/art";
import { ITEM_LOOK } from "./look";
import type { GameEvent, ItemKind } from "./types";

/** 플레이어별 맞은 뒤 깜빡이는 시간 */
export type Hurt = [number, number];

/** 게임 사건 → 화면 효과 */
export function applyEvent(fx: Fx, hurt: Hurt, ev: GameEvent, itemLabel: (k: ItemKind) => string): void {
  switch (ev.e) {
    case "cut":
      fx.burst(ev.x, ev.y, PETALS, 14);
      fx.float(ev.x, ev.y, "+1", "#ffffff");
      break;
    case "hit":
      fx.burst(ev.x, ev.y, ["#e85d6a", "#ffffff"], 18);
      fx.hurt();
      hurt[ev.who] = 0.9;
      break;
    case "block":
      fx.burst(ev.x, ev.y, ["#86dbad", "#ffffff"], 12);
      break;
    case "item": {
      const { color } = ITEM_LOOK[ev.kind];
      fx.burst(ev.x, ev.y, [color, "#ffffff"], 20);
      fx.float(ev.x, ev.y - 6, itemLabel(ev.kind), color);
      break;
    }
    case "bossIn":
      fx.shake = 0.5;
      break;
    case "bossHit":
      fx.burst(ev.x, ev.y, ["#ffd1e3", "#f2b53a", "#ffffff", "#c48b55"], 18);
      fx.shake = Math.max(fx.shake, 0.15);
      break;
    case "bossDown":
      fx.burst(ev.x, ev.y, [...PETALS, "#ffb27d", "#7cc8ff"], 60);
      fx.float(ev.x, ev.y - 20, "+10", "#f2b53a");
      fx.shake = 0.5;
      break;
  }
}
