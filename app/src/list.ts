import { getLang, iconEl } from "@party/ui";
import { GAMES } from "./games";
import { ui } from "./ui";

let last: { isHost: boolean; code: string; pick: (id: string) => void } | null = null;

/** 게임 목록. 방장만 누를 수 있다. */
export function renderList(isHost: boolean, code: string, pick: (id: string) => void): void {
  last = { isHost, code, pick };
  const lang = getLang();
  ui.listCode.textContent = code;
  ui.listNote.hidden = isHost;
  ui.games.replaceChildren(
    ...GAMES.map((g) => {
      const card = document.createElement("button");
      card.className = "game-card";
      card.disabled = !isHost;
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
      card.onclick = () => pick(g.id);
      return card;
    }),
  );
}

/** 언어가 바뀌면 다시 그림 */
export const refreshList = () => last && renderList(last.isHost, last.code, last.pick);
