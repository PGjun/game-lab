import { posterCanvas, type Poster } from "@party/horror";
import { getLang, iconEl } from "@party/ui";
import { Users } from "lucide";
import { HAUNTS } from "./games";
import { fits, maxOf, minOf } from "./hall";
import { ui } from "./ui";

/** size: 같이 들어갈 인원 (파티가 없으면 1), leader: 내가 고를 수 있나 (혼자거나 파티장) */
type HauntState = { size: number; leader: boolean; pick: (id: string) => void };
let last: HauntState | null = null;
/** 카드 그림은 창을 처음 열 때 한 번만 그린다 */
const posters = new Map<string, HTMLCanvasElement>();
function poster(id: string): HTMLCanvasElement {
  let cv = posters.get(id);
  if (!cv) posters.set(id, (cv = posterCanvas(id.replace("haunt-", "") as Poster)));
  return cv;
}

/** 귀신의 집 공포게임 목록. 인원이 안 맞는 게임은 흐리게 */
function render(st: HauntState): void {
  last = st;
  const lang = getLang();
  ui.hauntNote.hidden = st.leader;
  ui.haunts.replaceChildren(...HAUNTS.map((g) => {
    const off = !fits(g, st.size), low = minOf(g), high = maxOf(g);
    const card = document.createElement("button"), name = document.createElement("b"), count = document.createElement("span");
    card.type = "button";
    card.className = off ? "haunt-card off" : "haunt-card";
    card.disabled = !st.leader || off;
    name.textContent = g.name[lang];
    count.append(iconEl(Users), `${low === high ? low : `${low}~${high}`}${lang === "ko" ? "명" : "人"}`);
    card.append(poster(g.id), name, count);
    card.onclick = () => st.pick(g.id);
    return card;
  }));
}

export function openHaunt(st: HauntState): void {
  render(st);
  ui.haunt.hidden = false;
  const content = ui.haunt.querySelector<HTMLElement>(".panel-content");
  if (content) content.scrollTop = 0;
}
export const closeHaunt = () => {
  ui.haunt.hidden = true;
  last = null;
};
/** 열려 있으면 다시 그림 (언어 · 파티가 바뀜) */
export function refreshHaunt(st?: Omit<HauntState, "pick">): void {
  if (!last || ui.haunt.hidden) return;
  render(st ? { ...last, ...st } : last);
}

ui.hauntClose.onclick = closeHaunt;
ui.haunt.onclick = (e) => {
  if (e.target === ui.haunt) closeHaunt();
};
