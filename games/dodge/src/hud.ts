import { Footprints, Heart, Nut, Split, Star, Sun, Target, Wind, type IconNode } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { ready, winner } from "./sim";
import { t } from "./texts";
import { BIG_CD, DASH_CD, FAN_CD, HEARTS, RELOAD, ROUND_TIME, dodgerOf, roundScore, type Move, type State } from "./types";
import type { DodgeView } from "./view";

export type Role = "dodge" | "throw";
type Act = Move | "dash";

const BUTTONS: Record<Role, { a: Act; icon: IconNode; color: string }[]> = {
  dodge: [{ a: "dash", icon: Wind, color: "var(--mint)" }],
  throw: [
    { a: "fan", icon: Split, color: "var(--sky)" },
    { a: "big", icon: Sun, color: "var(--apricot)" },
    { a: "nut", icon: Nut, color: "#c48b55" },
  ],
};

/** 위쪽 하트·시간·점수, 가운데 알림판, 행동 버튼, 결과 창 */
export function createHud(v: DodgeView, onAct: (a: Act) => void) {
  let role: Role | null = null;
  let buttons: { a: Act; el: HTMLButtonElement; cool: HTMLElement }[] = [];
  let shown = "";

  const setRole = (r: Role) => {
    if (r === role) return;
    role = r;
    buttons = BUTTONS[r].map(({ a, icon, color }) => {
      const el = document.createElement("button");
      el.className = "act-btn";
      el.style.setProperty("--c", color);
      el.append(iconEl(icon));
      const cool = document.createElement("span");
      cool.className = "cool";
      el.append(cool);
      el.onpointerdown = (e) => {
        e.preventDefault();
        onAct(a);
      };
      return { a, el, cool };
    });
    v.actions.replaceChildren(...buttons.map((b) => b.el));
  };

  /** 남은 쿨타임 비율 (0 이면 쓸 수 있음) */
  const coolOf = (s: State, a: Act, dashCd: number): number => {
    if (a === "dash") return dashCd / DASH_CD;
    if (a === "big") return s.cdBig / BIG_CD;
    if (a === "fan") return s.cdFan / FAN_CD;
    return s.ammo > 0 ? 0 : 1 - s.reload / RELOAD;
  };

  const setBanner = (icon: IconNode | null, color: string, text: string, num: string) => {
    v.banner.hidden = !icon;
    const key = `${text}|${num}|${color}`;
    if (!icon || key === shown) return;
    shown = key;
    v.bannerIcon.style.setProperty("--c", color);
    v.bannerIcon.replaceChildren(iconEl(icon, icon === Star ? { fill: "currentColor" } : {}));
    v.bannerText.textContent = text;
    v.bannerNum.textContent = num;
  };

  let hearts = -1;
  let score = -1;
  let time = -1;
  let finalKey = "";

  return {
    update(s: State, me: 0 | 1, dashCd: number) {
      const tx = t();
      const d = dodgerOf(s.round);
      setRole(d === me ? "dodge" : "throw");

      if (s.hearts !== hearts) {
        const lost = s.hearts < hearts;
        hearts = s.hearts;
        v.hearts.replaceChildren(
          ...Array.from({ length: HEARTS }, (_, i) => {
            const full = i < s.hearts;
            const el = iconEl(Heart, full ? { fill: "currentColor" } : {});
            el.classList.add(full ? "heart" : "heart-empty");
            return el;
          }),
        );
        if (lost) bump(v.hearts, "shake");
      }
      const sc = roundScore(s);
      if (sc !== score) {
        if (sc > score && score >= 0) bump(v.score, "bump");
        score = sc;
        v.score.textContent = String(sc);
      }
      const sec = s.phase === "play" ? Math.ceil(s.timer) : s.phase === "ready" ? ROUND_TIME : 0;
      if (sec !== time) {
        time = sec;
        v.time.textContent = String(sec);
        v.time.parentElement!.classList.toggle("low", s.phase === "play" && sec <= 5);
      }

      for (const b of buttons) {
        const usable = b.a === "dash" ? s.phase === "play" && dashCd <= 0 : ready(s, b.a);
        b.cool.style.setProperty("--p", String(Math.max(0, Math.min(1, coolOf(s, b.a, dashCd)))));
        b.el.classList.toggle("off", !usable);
      }
      v.actions.hidden = s.phase === "final";

      if (s.phase === "ready") {
        const dodging = d === me;
        setBanner(dodging ? Footprints : Target, dodging ? "var(--mint)" : "var(--apricot)",
          dodging ? tx.dodge : tx.throw, String(Math.ceil(s.timer)));
      } else if (s.phase === "end") {
        setBanner(Star, d === 0 ? "var(--pink)" : "var(--sky)", String(s.scores[d] ?? 0), "");
      } else setBanner(null, "", "", "");

      const fk = s.phase === "final" ? `${s.game}|${getLang()}` : "";
      if (fk !== finalKey) {
        finalKey = fk;
        v.final.hidden = !fk;
        if (fk) {
          const w = winner(s);
          v.finalTitle.textContent = w === -1 ? tx.draw : w === me ? tx.win : tx.lose;
          v.finalScores.forEach((el, i) => {
            el.querySelector(".fs-num")!.textContent = String(s.scores[i] ?? 0);
            el.classList.toggle("win", w === i);
          });
        }
      }
    },
  };
}

function bump(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
