import { House, Users, X } from "lucide";
import { ROOM_SIZE, roomCounts } from "@party/net";
import { iconEl } from "@party/ui";
import { forgetRoom, recentRooms } from "./recent";
import { t } from "./texts";
import { ui } from "./ui";

/**
 * 첫 화면 최근 방 목록. 줄 하나 = 방 하나: 집 아이콘 · 이름(지금은 번호) · 접속 인원 · 빼기.
 * 방 이름·자물쇠는 나중에 .room-name 옆에 붙인다. 목록이 길면 안에서 스크롤.
 */
let counts: Record<string, number> = {};
let onJoin: (code: string) => void = () => {};

export function setRecentJoin(join: (code: string) => void): void {
  onJoin = join;
}

function row(code: string): HTMLElement {
  const li = document.createElement("li");
  li.className = "room-row";
  const go = document.createElement("button");
  go.type = "button";
  go.className = "room-go";
  const icon = document.createElement("span");
  icon.className = "room-icon";
  icon.append(iconEl(House));
  const name = document.createElement("span");
  name.className = "room-name";
  name.textContent = code;
  const n = counts[code];
  const people = document.createElement("span");
  people.className = `room-people${n > 0 ? " on" : ""}`;
  people.append(iconEl(Users), n === undefined ? "-" : `${n}/${ROOM_SIZE}`);
  go.append(icon, name, people);
  go.onclick = () => onJoin(code);
  const del = document.createElement("button");
  del.type = "button";
  del.className = "room-del";
  del.setAttribute("aria-label", t().forget);
  del.append(iconEl(X));
  del.onclick = () => {
    forgetRoom(code);
    drawRecent();
  };
  li.append(go, del);
  return li;
}

/** 지금 아는 인원으로 다시 그린다 */
export function drawRecent(): void {
  const list = recentRooms();
  ui.recent.hidden = list.length === 0;
  ui.recentList.replaceChildren(...list.map(row));
}

/** 첫 화면이 보일 때 한 번: 인원을 물어 와서 그린다 (없어진 방은 목록에서 뺀다) */
export async function refreshRecent(): Promise<void> {
  drawRecent();
  const list = recentRooms();
  if (!list.length) return;
  counts = await roomCounts(list);
  for (const code of list) if (counts[code] === -1) forgetRoom(code);
  drawRecent();
}
