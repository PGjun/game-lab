import { Asterisk, Crown, Hammer, MoveUpRight, RotateCw, Shield, Star, Sword, Wind, Zap, type IconNode } from "lucide";
import { bump, createBanner, getLang, iconEl, renderHearts } from "@party/ui";
import { skillReady, winner } from "./sim";
import { t } from "./texts";
import {
  BOSS_HP, HERO_HP, RAGE_CD, ROLL_CD, ROUND_TIME, SHIELD_CD, SKILL_CD, SPIN_CD, SWING_CD, heroOf, raging, type Skill,
  type State,
} from "./types";
import type { BossView } from "./view";

export type Role = "hero" | "boss";
export type HeroAct = "swing" | "roll" | "spin" | "shield";
export type Act = Skill | HeroAct;
/** 용사 쪽 남은 쿨타임 (내 화면에서만 셈) */
export type HeroCool = Record<HeroAct, number>;
export const HERO_CD: HeroCool = { swing: SWING_CD, roll: ROLL_CD, spin: SPIN_CD, shield: SHIELD_CD };
export const isHeroAct = (a: Act): a is HeroAct => a in HERO_CD;

const BUTTONS: Record<Role, { a: Act; icon: IconNode; color: string }[]> = {
  hero: [
    { a: "shield", icon: Shield, color: "var(--sky)" },
    { a: "spin", icon: RotateCw, color: "var(--pink)" },
    { a: "roll", icon: Wind, color: "var(--mint)" },
    { a: "swing", icon: Sword, color: "var(--apricot)" },
  ],
  boss: [
    { a: "burst", icon: Asterisk, color: "var(--danger)" },
    { a: "charge", icon: Zap, color: "var(--gold)" },
    { a: "slam", icon: Hammer, color: "#c48b55" },
    { a: "shot", icon: MoveUpRight, color: "var(--pink)" },
  ],
};

/** 위쪽 하트·시간·보스 체력, 가운데 알림판, 행동 버튼, 결과 창 */
export function createHud(v: BossView, onAct: (a: Act) => void) {
  let role: Role | null = null;
  let buttons: { a: Act; el: HTMLButtonElement; cool: HTMLElement }[] = [];
  const setBanner = createBanner(v);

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
  const coolOf = (s: State, a: Act, hc: HeroCool): number => {
    if (isHeroAct(a)) return hc[a] / HERO_CD[a];
    return s.cd[a] / (SKILL_CD[a] * (raging(s) ? RAGE_CD : 1));
  };

  let hearts = -1;
  let hp = -1;
  let time = -1;
  let finalKey = "";

  return {
    update(s: State, me: 0 | 1, hc: HeroCool) {
      const tx = t();
      const h = heroOf(s.round);
      setRole(h === me ? "hero" : "boss");

      if (s.heroHp !== hearts) {
        if (s.heroHp < hearts) bump(v.hearts, "shake");
        hearts = s.heroHp;
        renderHearts(v.hearts, s.heroHp, HERO_HP);
      }
      if (s.bossHp !== hp) {
        if (s.bossHp < hp) bump(v.bossHp, "shake");
        hp = s.bossHp;
        v.hpFill.style.width = `${(Math.max(0, s.bossHp) / BOSS_HP) * 100}%`;
        v.bossHp.classList.toggle("rage", raging(s));
      }
      const sec = s.phase === "play" ? Math.ceil(s.timer) : s.phase === "ready" ? ROUND_TIME : 0;
      if (sec !== time) {
        time = sec;
        v.time.textContent = String(sec);
        v.time.parentElement!.classList.toggle("low", s.phase === "play" && sec <= 10);
      }

      for (const b of buttons) {
        const usable =
          s.phase === "play" && (isHeroAct(b.a) ? hc[b.a] <= 0 : skillReady(s, b.a));
        b.cool.style.setProperty("--p", String(Math.max(0, Math.min(1, coolOf(s, b.a, hc)))));
        b.el.classList.toggle("off", !usable);
      }
      v.actions.hidden = s.phase === "final";

      if (s.phase === "ready") {
        const hero = h === me;
        setBanner(hero ? Sword : Crown, hero ? "var(--mint)" : "var(--apricot)", hero ? tx.hero : tx.boss,
          String(Math.ceil(s.timer)));
      } else if (s.phase === "end") {
        setBanner(Star, h === 0 ? "var(--pink)" : "var(--sky)", String(s.scores[h] ?? 0));
      } else setBanner(null);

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
