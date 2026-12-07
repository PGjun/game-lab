import { createRoom, joinRoom, RoomError, type Room, type RoomErrorReason } from "@party/net";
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

/** 방 만들기·입장. 방에 들어가면 onRoom(room) (방장은 혼자서 바로 목록으로) */
export function setupHome(onRoom: (room: Room) => void): void {
  let busy = false;

  const fail = (err: unknown) => {
    setMsg(ERROR_KEY[err instanceof RoomError ? err.reason : "connect"]);
    show("home");
  };

  const run = async (job: () => Promise<void>) => {
    if (busy) return;
    busy = true;
    ui.create.disabled = true;
    setMsg(null);
    try {
      await job();
    } catch (err) {
      fail(err);
    } finally {
      busy = false;
      ui.create.disabled = false;
    }
  };

  ui.create.onclick = () => run(async () => onRoom(await createRoom()));

  ui.code.oninput = () => {
    ui.code.value = ui.code.value.replace(/\D/g, "").slice(0, 4);
  };

  ui.joinForm.onsubmit = (e) => {
    e.preventDefault();
    if (ui.code.value.length !== 4) return;
    run(async () => onRoom(await joinRoom(ui.code.value)));
  };
}
