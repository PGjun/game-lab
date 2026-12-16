import { createRoom, joinRoom, RoomError, type Room, type RoomErrorReason } from "@party/net";
import { forgetRoom, rememberRoom } from "./recent";
import { drawRecent, setRecentJoin } from "./recentui";
import { t, type TextKey } from "./texts";
import { show, ui } from "./ui";

const ERROR_KEY: Record<RoomErrorReason, TextKey> = {
  "no-room": "err_noRoom",
  full: "err_full",
  connect: "err_connect",
};

let msgKey: TextKey | null = null;

/** 첫 화면 아래 알림 글자 (언어가 바뀌어도 다시 그릴 수 있게 키로 기억) */
export function setMsg(key: TextKey | null): void {
  msgKey = key;
  ui.msg.textContent = key ? t()[key] : "";
}
export const refreshMsg = () => setMsg(msgKey);

/** 방 만들기·입장. 방에 들어가면 onRoom(room) (바로 마을로). 돌려준 join 으로 번호 방에 들어간다 (끊겨서 이어 들어갈 때) */
export function setupHome(onRoom: (room: Room) => void): { join: (code: string) => Promise<void> } {
  let busy = false;
  const enter = (room: Room) => {
    rememberRoom(room.code);
    drawRecent();
    onRoom(room);
  };

  const fail = (err: unknown) => {
    setMsg(ERROR_KEY[err instanceof RoomError ? err.reason : "connect"]);
    show("home");
  };

  let code = "";
  const run = async (job: () => Promise<void>, joining = "") => {
    code = joining;
    if (busy) return;
    busy = true;
    ui.create.disabled = true;
    setMsg(null);
    try {
      await job();
    } catch (err) {
      // 없어진 방은 최근 목록에서 뺀다
      if (err instanceof RoomError && err.reason === "no-room" && code) {
        forgetRoom(code);
        drawRecent();
      }
      fail(err);
    } finally {
      busy = false;
      ui.create.disabled = false;
    }
  };

  ui.create.onclick = () => run(async () => enter(await createRoom()));
  const joinCode = (c: string) => run(async () => enter(await joinRoom(c)), c);
  setRecentJoin(joinCode);

  ui.code.oninput = () => {
    ui.code.value = ui.code.value.replace(/\D/g, "").slice(0, 4);
  };

  ui.joinForm.onsubmit = (e) => {
    e.preventDefault();
    if (ui.code.value.length !== 4) return;
    void joinCode(ui.code.value);
  };
  return { join: joinCode };
}
