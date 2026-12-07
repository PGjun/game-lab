import { Heart } from "lucide";
import { iconEl } from "@party/ui";
import { ITEM_LOOK } from "./look";
import { EFFECT_KINDS, EFFECT_TIME, HEARTS, type EffectKind, type State } from "./types";
import type { RopeView } from "./view";

/** 위쪽 하트·효과·점수 (바뀔 때만 다시 그림) */
export function createHud(v: RopeView) {
  const chips = {} as Record<EffectKind, { chip: HTMLElement; bar: HTMLElement }>;
  for (const k of EFFECT_KINDS) {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.style.setProperty("--c", ITEM_LOOK[k].color);
    chip.append(iconEl(ITEM_LOOK[k].icon, ITEM_LOOK[k].fill ? { fill: "currentColor" } : {}));
    const bar = document.createElement("span");
    bar.className = "chip-bar";
    chip.append(bar);
    chip.hidden = true;
    v.effects.append(chip);
    chips[k] = { chip, bar };
  }

  let shownHearts = -1;
  let shownScore = -1;

  return {
    reset() {
      shownHearts = -1;
      shownScore = -1;
    },
    update(s: State) {
      if (s.hearts !== shownHearts) {
        const lost = shownHearts > s.hearts;
        shownHearts = s.hearts;
        v.hearts.replaceChildren(
          ...Array.from({ length: Math.max(HEARTS, s.hearts) }, (_, i) => {
            const full = i < s.hearts;
            const el = iconEl(Heart, full ? { fill: "currentColor" } : {});
            el.classList.add(full ? "heart" : "heart-empty");
            return el;
          }),
        );
        if (lost) bump(v.hearts, "shake");
      }
      if (s.score !== shownScore) {
        const up = s.score > shownScore && shownScore >= 0;
        shownScore = s.score;
        v.score.textContent = String(s.score);
        if (up) bump(v.score, "bump");
      }
      for (const k of EFFECT_KINDS) {
        const left = s.effects[k];
        chips[k].chip.hidden = left <= 0;
        if (left > 0) chips[k].bar.style.width = `${(left / EFFECT_TIME[k]) * 100}%`;
      }
    },
  };
}

function bump(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
