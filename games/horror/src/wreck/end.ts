import { drawKid } from "@party/fish/kid";
import { addWreckOwed } from "@party/fish/wreckowed";
import { kidOf } from "../looks";
import type { WreckText } from "../texts";
import { drawDoll } from "./dollart";
import { worth } from "./goods";
import { goodCanvas } from "./goodsart";
import { cargo, goal, here, type Player, RESCUE, type Sim } from "./sim";
import { faceCanvas } from "./thingart";

/** 이 기기의 가장 많이 번 값 */
const BEST = "haunt.wreck.best";
const readBest = (): number => {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
};
const keepBest = (v: number): void => {
  try {
    localStorage.setItem(BEST, String(v));
  } catch {
    /* 저장을 못 하는 기기 */
  }
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
};
/** 합계가 올라가는 때 (초) */
const COUNT = 1.2;

/** 끝 화면: 배에 탄 사람끼리 실은 값을 똑같이 나눈다. 못 탄 사람은 인형인 채로 빈손. 내 몫은 진짜 냥이다. 매 프레임 부를 함수를 돌려준다 */
export function showEnd(result: HTMLElement, goods: HTMLElement, s: Sim, me: Player, T: WreckText): (dt: number) => void {
  const gone = s.over === "left",
    safe = gone && s.aboard.includes(me.id),
    crew = s.players.filter((p) => !p.left),
    missing = crew.filter((p) => !s.aboard.includes(p.id)).length,
    sum = gone ? Math.max(0, cargo(s) - missing * RESCUE) : 0,
    each = gone ? Math.floor(sum / s.aboard.length / 10) * 10 : 0,
    best = readBest();
  if (safe && sum > best) keepBest(sum);
  // 내 몫은 마을로 돌아가면 냥으로 받는다
  if (safe) addWreckOwed(each);

  const total = el("div", "wk-sum", "0"),
    share = el("div", "wk-share"),
    parts = !gone || s.players.length < 2 ? [] : crew;
  const faces = parts.map((p) => {
    const back = s.aboard.includes(p.id),
      box = el("div", back ? "" : "lost"),
      money = el("span", "", "0"),
      look = kidOf(p.id),
      face = faceCanvas(
        (c) => {
          if (back) drawKid(c, { x: 0, y: -16 }, look.color, 1, { ...look, look: { x: 0, y: 0 }, step: 0, stride: 0, crouch: 0, bodyShadowAlpha: 0 });
          else drawDoll(c, look, 0, 1);
        },
        48,
        58,
        54,
      );
    box.append(face, money);
    share.append(box);
    return { back, box, money };
  });
  const notes: HTMLElement[] = [];
  if (!gone) notes.push(el("p", "wk-note", `${T.end.cargo} ${cargo(s).toLocaleString()} / ${goal(here(s)).toLocaleString()}`));
  if (gone && missing) notes.push(el("p", "wk-note", `${T.end.missing(missing)} -${(missing * RESCUE).toLocaleString()}`));
  const top = safe ? Math.max(best, sum) : best;
  if (top) notes.push(el("p", "wk-note", safe && sum > best && best ? T.end.record : `${T.end.best} ${top.toLocaleString()}`));
  result.replaceChildren(
    el("h2", "", safe ? T.end.safe : s.over === "short" ? T.end.short : T.end.lost),
    ...(safe ? [total] : []),
    ...(faces.length ? [share] : []),
    ...notes,
  );
  goods.replaceChildren(
    ...(safe ? s.items.filter((i) => i.loaded && !i.gone) : [])
      .sort((a, b) => worth(b) - worth(a))
      .map((i) => {
        const d = el("div", i.hp < 0.99 ? "hurt" : "");
        d.append(goodCanvas(i.kind, 36), el("span", "", worth(i).toLocaleString()));
        return d;
      }),
  );

  let t = 0;
  return (dt) => {
    if (t >= COUNT) return;
    t += dt;
    const k = Math.min(1, t / COUNT);
    total.textContent = (Math.round((sum * k) / 10) * 10).toLocaleString();
    if (k === 1)
      for (const q of faces)
        if (q.back) {
          q.money.textContent = each.toLocaleString();
          q.box.classList.add("on");
        }
  };
}
