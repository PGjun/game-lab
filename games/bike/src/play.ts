import { Fx } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { applyEvent } from "./fx";
import { createHud } from "./hud";
import { createInput } from "./input";
import { draw, fit } from "./render";
import { jump, moveObjs, newState, pedal, steer, step } from "./sim";
import { t } from "./texts";
import { SEND_HZ, steererOf, type Foot, type GameEvent, type NetMsg, type State } from "./types";
import { buildView } from "./view";

/**
 * 방장: 게임을 계산하고 상태를 보낸다.
 * 손님이 핸들이면: 자전거 좌우는 손님 화면에서 바로 움직이고 위치만 보낸다.
 * 손님이 페달이면: 밟기·점프를 보낸다.
 */
export function startBike(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const host = gc.isHost;
  const me: 0 | 1 = host ? 0 : 1;

  let state: State = newState();
  let myX = state.x; // 내가 핸들일 때 내 화면의 자전거 위치
  let shownX = state.x; // 상대가 핸들일 때 부드럽게
  let guestX = state.x; // 방장: 손님이 보낸 위치
  let gameKey = -1;
  let pending: GameEvent[] = [];
  let sendIn = 0;
  let lastSent = "";
  let time = 0;

  const steering = () => steererOf(state.game) === me;
  const emit = (ev: GameEvent[]) => {
    ev.forEach((e) => applyEvent(fx, e));
    pending.push(...ev);
  };

  const doPedal = (foot: Foot) => {
    if (steering()) return;
    if (host) pedal(state, foot);
    else gc.send({ k: "pedal", foot } satisfies NetMsg);
  };
  const doJump = () => {
    if (steering()) return;
    if (host) jump(state);
    else gc.send({ k: "jump" } satisfies NetMsg);
  };

  const hud = createHud(v);
  const input = createInput(v, steering, { pedal: doPedal, jump: doJump });

  const texts = () => {
    applyTexts(gc.root, t());
    fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");
  };
  texts();
  const offLang = onLangChange(texts);

  const restart = () => {
    if (!host) return gc.send({ k: "restart" } satisfies NetMsg);
    state = newState(state.game + 1);
  };
  v.again.onclick = restart;

  gc.onMessage((data) => {
    const m = data as NetMsg;
    if (host) {
      const guestSteers = steererOf(state.game) === 1;
      if (m.k === "x") {
        if (guestSteers && state.phase === "play") guestX = m.x;
      } else if (m.k === "pedal") {
        if (!guestSteers) pedal(state, m.foot);
      } else if (m.k === "jump") {
        if (!guestSteers) jump(state);
      } else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      state = m.s;
      m.ev.forEach((e) => applyEvent(fx, e));
    }
  });

  /** 새 판이면 위치·효과를 처음으로 */
  const syncGame = () => {
    if (state.game === gameKey) return;
    gameKey = state.game;
    myX = shownX = guestX = state.x;
    fx.clear();
  };

  const stopLoop = startLoop((dt) => {
    time += dt;
    const view = fit(v.canvas);
    syncGame();
    input.sync();

    if (state.phase === "play" && steering()) myX = steer(myX, input.steerX(), dt);

    if (host) {
      state.x = steering() ? myX : guestX;
      emit(step(state, dt));
      syncGame();
    } else if (state.phase === "play") {
      // 다음 상태가 올 때까지 미리 움직임
      moveObjs(state.objs, state.speed, dt);
      state.dist += state.speed * dt;
      state.air = Math.max(0, state.air - dt);
    }

    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 1 / SEND_HZ;
      if (host) {
        gc.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      } else if (steering()) {
        const key = myX.toFixed(1);
        if (key !== lastSent) {
          lastSent = key;
          gc.send({ k: "x", x: myX } satisfies NetMsg);
        }
      }
    }

    const k = 1 - Math.exp(-dt * 15);
    shownX += (state.x - shownX) * k;

    fx.update(dt);
    draw(ctx, view, { s: state, x: steering() ? myX : shownX, me, t: time, fx, blink: state.inv });
    hud.update(state, me);
  });

  return () => {
    stopLoop();
    input.destroy();
    offLang();
  };
}
