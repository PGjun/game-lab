import { Footprints, Navigation } from "lucide";
import { bump, createBanner, renderHearts } from "@party/ui";
import { canJump } from "./sim";
import { t } from "./texts";
import { HEARTS, JUMP_CD, MAX_SPEED, meters, score, steererOf, type State } from "./types";
import type { BikeView } from "./view";

const BEST_KEY = "bike.best";

/** 위쪽 하트·거리·사과·빠르기, 알림판, 페달 버튼, 결과 창 */
export function createHud(v: BikeView) {
  const setBanner = createBanner(v);
  let hearts = -1;
  let dist = -1;
  let apples = -1;
  let overKey = -1;

  return {
    update(s: State, me: 0 | 1) {
      const tx = t();
      const steering = steererOf(s.game) === me;

      if (s.hearts !== hearts) {
        if (s.hearts < hearts) bump(v.hearts, "shake");
        hearts = s.hearts;
        renderHearts(v.hearts, s.hearts, HEARTS);
      }
      const m = meters(s);
      if (m !== dist) {
        dist = m;
        v.dist.textContent = String(m);
      }
      if (s.apples !== apples) {
        if (s.apples > apples && apples >= 0) bump(v.apples.parentElement!, "bump");
        apples = s.apples;
        v.apples.textContent = String(s.apples);
      }
      v.speedFill.style.width = `${(s.speed / MAX_SPEED) * 100}%`;

      // 페달 쪽만 버튼. 다음에 밟을 발을 밝게
      v.pedals.hidden = steering || s.phase === "over";
      v.pedalL.classList.toggle("next", s.lastFoot !== "L");
      v.pedalR.classList.toggle("next", s.lastFoot !== "R");
      v.jump.classList.toggle("off", !canJump(s));
      v.jumpCool.style.setProperty("--p", String(s.air > 0 ? 1 : s.jumpCd / JUMP_CD));

      if (s.phase === "ready") {
        setBanner(steering ? Navigation : Footprints, steering ? "var(--mint)" : "var(--sky)",
          steering ? tx.steer : tx.pedal, String(Math.ceil(s.timer)));
      } else setBanner(null);

      const ok = s.phase === "over" ? s.game : -1;
      if (ok !== overKey) {
        overKey = ok;
        v.over.hidden = ok < 0;
        if (ok >= 0) showResult(s);
      }
    },
  };

  function showResult(s: State) {
    const sc = score(s);
    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    const isNew = sc > best;
    if (isNew) localStorage.setItem(BEST_KEY, String(sc));
    v.final.textContent = String(sc);
    v.best.textContent = String(Math.max(best, sc));
    v.newBest.hidden = !isNew;
  }
}
