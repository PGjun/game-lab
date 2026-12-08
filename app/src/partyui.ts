import { PLAYER_COLORS } from "@party/art";
import { t, type TextKey } from "./texts";
import { ui } from "./ui";

/** 받은 요청은 이만큼 지나면 거절, 알림은 이만큼 보인다 (ms) */
const ASK_TIME = 15_000;
const TOAST_TIME = 1800;

/** 파티 화면 조각: 받은 요청 묻기 · 짧은 알림 · 내 파티 줄 */
export function createPartyUi() {
  /** 자리마다 색 번호 (마을이 알려 준다, 없으면 자리 번호) */
  let colors: number[] = [];
  let members: number[] = [];
  const fill = (seat: number) => PLAYER_COLORS[(colors[seat] ?? seat) % PLAYER_COLORS.length][0];
  const dot = (seat: number) => {
    const d = document.createElement("span");
    d.className = "party-dot";
    d.style.background = fill(seat);
    return d;
  };
  let asking: { from: number; answer: (yes: boolean) => void; timer: ReturnType<typeof setTimeout> } | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;

  const done = (yes: boolean) => {
    if (!asking) return;
    clearTimeout(asking.timer);
    const a = asking.answer;
    asking = null;
    ui.ask.hidden = true;
    a(yes);
  };
  ui.askYes.onclick = () => done(true);
  ui.askNo.onclick = () => done(false);

  return {
    /** 요청을 묻는다. 이미 묻는 중이면 false */
    ask(from: number, answer: (yes: boolean) => void): boolean {
      if (asking) return false;
      asking = { from, answer, timer: setTimeout(() => done(false), ASK_TIME) };
      ui.askDot.style.background = fill(from);
      ui.ask.hidden = false;
      return true;
    },
    /** 묻던 사람이 나감 */
    drop(seat: number) {
      if (asking?.from === seat) done(false);
    },
    toast(key: TextKey) {
      ui.toast.textContent = t()[key];
      ui.toast.hidden = false;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => (ui.toast.hidden = true), TOAST_TIME);
    },
    /** 내 파티 줄 (파티가 있고 shown 일 때만) */
    bar(list: number[], shown: boolean) {
      members = list;
      ui.partyBar.hidden = !shown || !members.length;
      ui.partyDots.replaceChildren(...members.map(dot));
    },
    /** 자리마다 색이 바뀜: 파티 줄을 다시 칠한다 */
    paint(c: number[]) {
      colors = c;
      ui.partyDots.replaceChildren(...members.map(dot));
    },
    /** 방을 떠남: 모두 닫기 */
    reset() {
      done(false);
      ui.toast.hidden = true;
      ui.partyBar.hidden = true;
      colors = [];
    },
  };
}
