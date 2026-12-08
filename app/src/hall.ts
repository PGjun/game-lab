import { Users } from "lucide";
import { getLang, iconEl, type GameModule } from "@party/ui";
import { GAMES } from "./games";
import { ui } from "./ui";

export const minOf = (g: GameModule) => g.minPlayers ?? 2;
export const maxOf = (g: GameModule) => g.maxPlayers ?? 2;
/** 지금 인원(n)으로 시작할 수 있나 */
export const fits = (g: GameModule, n: number) => n >= minOf(g) && n <= maxOf(g);

/** size: 파티 인원 (파티가 없으면 1), leader: 내가 고를 수 있나 (파티장) */
type HallState = { size: number; leader: boolean; pick: (id: string) => void };
let last: HallState | null = null;

/** 게임장 미니게임 목록. 파티장만 누를 수 있다. 인원이 안 맞는 게임은 흐리게 + 몇 명 게임인지 */
function render(st: HallState): void {
  last = st;
  const lang = getLang();
  ui.hallNote.hidden = st.leader || st.size < 2;
  ui.games.replaceChildren(
    ...GAMES.map((g) => {
      const off = !fits(g, st.size);
      const card = document.createElement("button");
      card.className = off ? "game-card off" : "game-card";
      card.disabled = !st.leader || off;
      card.style.setProperty("--c", g.color);
      const icon = document.createElement("span");
      icon.className = "game-icon";
      icon.append(iconEl(g.icon));
      const text = document.createElement("span");
      text.className = "game-text";
      const name = document.createElement("b");
      name.textContent = g.name[lang];
      const desc = document.createElement("small");
      desc.textContent = g.desc[lang];
      text.append(name, desc);
      card.append(icon, text);
      if (off) {
        const need = document.createElement("span");
        need.className = "need";
        need.append(iconEl(Users), minOf(g) === maxOf(g) ? `${minOf(g)}` : `${minOf(g)}-${maxOf(g)}`);
        card.append(need);
      }
      card.onclick = () => st.pick(g.id);
      return card;
    }),
  );
}

export function openHall(st: HallState): void {
  render(st);
  ui.hall.hidden = false;
  const content = ui.hall.querySelector<HTMLElement>(".panel-content");
  if (content) content.scrollTop = 0;
}
export const closeHall = () => {
  ui.hall.hidden = true;
  last = null;
};
/** 열려 있으면 다시 그림 (언어 · 파티가 바뀜) */
export function refreshHall(st?: Omit<HallState, "pick">): void {
  if (!last || ui.hall.hidden) return;
  render(st ? { ...last, ...st } : last);
}

ui.hallClose.onclick = closeHall;
ui.hall.onclick = (e) => {
  if (e.target === ui.hall) closeHall();
};
