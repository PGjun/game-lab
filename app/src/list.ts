import { Check, Copy, Users } from "lucide";
import { getLang, iconEl } from "@party/ui";
import { GAMES } from "./games";
import { ui } from "./ui";

type ListState = { isHost: boolean; code: string; together: boolean; pick: (id: string) => void };
let last: ListState | null = null;

/** 게임 목록. 방장만 누를 수 있다. 혼자면 혼자 되는 게임만 (나머지는 "2" 표시) */
export function renderList(st: ListState): void {
  last = st;
  const lang = getLang();
  ui.listCode.textContent = st.code;
  ui.listNote.hidden = st.isHost;
  ui.listWait.hidden = st.together;
  ui.games.replaceChildren(
    ...GAMES.map((g) => {
      const needTwo = !st.together && (g.minPlayers ?? 2) > 1;
      const card = document.createElement("button");
      card.className = needTwo ? "game-card need-two" : "game-card";
      card.disabled = !st.isHost || needTwo;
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
      if (needTwo) {
        const need = document.createElement("span");
        need.className = "need";
        need.append(iconEl(Users), "2");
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
