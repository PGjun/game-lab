import { Check, Copy, Users } from "lucide";
import { getLang, iconEl, type GameModule } from "@party/ui";
import { GAMES } from "./games";
import { ui } from "./ui";

export const minOf = (g: GameModule) => g.minPlayers ?? 2;
export const maxOf = (g: GameModule) => g.maxPlayers ?? 2;
/** 지금 인원(n)으로 시작할 수 있나 */
export const fits = (g: GameModule, n: number) => n >= minOf(g) && n <= maxOf(g);

/** count: 방에 있는 사람 수 (나 포함) */
type ListState = { isHost: boolean; code: string; count: number; pick: (id: string) => void };
let last: ListState | null = null;

/** 게임 목록. 방장만 누를 수 있다. 인원이 안 맞는 게임은 흐리게 + 몇 명 게임인지 표시 */
export function renderList(st: ListState): void {
  last = st;
  const lang = getLang();
  ui.listCode.textContent = st.code;
  ui.listNote.hidden = st.isHost;
  ui.listWait.hidden = st.count > 1;
  ui.games.replaceChildren(
    ...GAMES.map((g) => {
      const off = !fits(g, st.count);
      const card = document.createElement("button");
      card.className = off ? "game-card off" : "game-card";
      card.disabled = !st.isHost || off;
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

/** 언어가 바뀌면 다시 그림 */
export const refreshList = () => last && renderList(last);

ui.copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(ui.listCode.textContent ?? "");
  } catch {
    return;
  }
  ui.copy.replaceChildren(iconEl(Check));
  setTimeout(() => ui.copy.replaceChildren(iconEl(Copy)), 1500);
};
