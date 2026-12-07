import { startLoop } from "@party/core";
import type { Room } from "@party/net";
import { Fx } from "./fx";
import { resetHud, updateHud } from "./hud";
import { bindPointer, readDir } from "./input";
import { draw, fit } from "./render";
import { moveEnemies, moveSelf, newState, ropeMax, step } from "./sim";
import { t, type TextKey } from "./texts";
import { ui } from "./ui";
import { SEND_HZ, type GameEvent, type NetMsg, type State, type Vec } from "./types";

const ctx = ui.canvas.getContext("2d")!;
let view = fit(ui.canvas);
bindPointer(ui.canvas, () => view);

export const fx = new Fx((kind) => t()[`item_${kind}`]);

const BEST_KEY = "rope.best";

/**
 * 방장: 게임을 계산하고 상태를 보낸다.
 * 손님: 내 캐릭터는 바로 움직이고(지연 없음) 위치만 보낸다. 나머지는 받은 상태를 그린다.
 * onEnd(msgKey): 게임이 끝나 로비로 갈 때 (null = 직접 나감)
 */
export function startGame(room: Room, onEnd: (msgKey: TextKey | null) => void): void {
  const host = room.isHost;
  const me: 0 | 1 = host ? 0 : 1;
  let state = newState();
  let guestPos: Vec = { ...state.players[1] }; // 방장: 손님이 보낸 위치
  let myPos: Vec = { ...state.players[1] }; // 손님: 내 위치
  let hostShown: Vec = { ...state.players[0] }; // 손님: 부드럽게 보이는 방장 위치
  let bossShown: Vec | null = null; // 손님: 부드럽게 보이는 보스 위치
  let pending: GameEvent[] = [];
  let sendIn = 0;
  let lastSent = "";
  let wasOver = false;
  let time = 0;
  const prev: [Vec, Vec] = [{ ...state.players[0] }, { ...state.players[1] }];
  const looks: [Vec, Vec] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

  fx.clear();
  resetHud();

  const restart = () => {
    if (!host) return room.send({ k: "restart" } satisfies NetMsg);
    state = newState(state.round + 1);
    guestPos = { ...state.players[1] };
    fx.clear();
  };

  room.onMessage = (data) => {
    const m = data as NetMsg;
    if (host) {
      if (m.k === "pos") guestPos = { x: m.x, y: m.y };
      else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      if (m.s.round !== state.round) {
        myPos = { ...m.s.players[1] };
        hostShown = { ...m.s.players[0] };
        fx.clear();
      }
      state = m.s;
      m.ev.forEach((e) => fx.apply(e));
    }
  };

  const stop = (msgKey: TextKey | null) => {
    stopLoop();
    room.close();
    ui.again.onclick = ui.exit.onclick = null;
    onEnd(msgKey);
  };
  room.onPeerLeave = () => stop("peerLeft");
  room.onDisconnect = () => stop("disconnected");
  ui.again.onclick = restart;
  ui.exit.onclick = () => stop(null);

  const stopLoop = startLoop((dt) => {
    time += dt;
    view = fit(ui.canvas);
    sendIn -= dt;
    let shown: State;

    if (host) {
      const ev = step(state, readDir(state.players[0]), guestPos, dt);
      ev.forEach((e) => fx.apply(e));
      pending.push(...ev);
      if (sendIn <= 0) {
        sendIn = 1 / SEND_HZ;
        room.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      }
      shown = state;
    } else {
      if (!state.over) moveSelf(myPos, readDir(myPos), hostShown, ropeMax(state), dt);
      if (sendIn <= 0) {
        sendIn = 1 / SEND_HZ;
        const key = `${myPos.x.toFixed(1)},${myPos.y.toFixed(1)}`;
        if (key !== lastSent) {
          lastSent = key;
          room.send({ k: "pos", x: myPos.x, y: myPos.y } satisfies NetMsg);
        }
      }
      const k = 1 - Math.exp(-dt * 15);
      hostShown.x += (state.players[0].x - hostShown.x) * k;
      hostShown.y += (state.players[0].y - hostShown.y) * k;
      if (!state.over) moveEnemies(state, dt); // 다음 상태가 올 때까지 미리 움직임
      const boss = state.boss;
      if (!boss) bossShown = null;
      else if (!bossShown) bossShown = { x: boss.x, y: boss.y };
      else {
        bossShown.x += (boss.x - bossShown.x) * k;
        bossShown.y += (boss.y - bossShown.y) * k;
      }
      shown = {
        ...state,
        players: [hostShown, myPos],
        boss: boss && bossShown ? { ...boss, x: bossShown.x, y: bossShown.y } : null,
      };
    }

    // 눈이 움직이는 쪽을 보게
    shown.players.forEach((p, i) => {
      const dx = p.x - prev[i].x;
      const dy = p.y - prev[i].y;
      const d = Math.hypot(dx, dy);
      if (d > 0.3) looks[i] = { x: dx / d, y: dy / d };
      prev[i] = { ...p };
    });

    fx.update(dt);
    draw(ctx, view, { s: shown, me, t: time, fx, looks });
    updateHud(shown);

    if (shown.over !== wasOver) {
      wasOver = shown.over;
      if (shown.over) showResult(shown.score);
      ui.over.hidden = !shown.over;
    }
  });
}

function showResult(score: number) {
  const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
  const isNew = score > best;
  if (isNew) localStorage.setItem(BEST_KEY, String(score));
  ui.final.textContent = String(score);
  ui.best.textContent = String(Math.max(best, score));
  ui.newBest.hidden = !isNew;
}
