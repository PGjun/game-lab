import { Fx, toWorld, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { applyEvent } from "./fx";
import { createHud } from "./hud";
import { createInput } from "./input";
import { draw, fit } from "./render";
import { applyHit, findHit, moveAttacker, moveBalls, moveDodger, newState, ready, step, throwBall } from "./sim";
import { t } from "./texts";
import {
  DASH_CD, DASH_TIME, HURT_INV, SEND_HZ, dodgerOf, type GameEvent, type Move, type NetMsg, type State, type Vec,
} from "./types";
import { buildView } from "./view";

/**
 * 방장: 게임을 계산하고 상태를 보낸다.
 * 손님: 내 캐릭터는 바로 움직이고 위치만 보낸다. 공은 다음 상태가 올 때까지 미리 움직인다.
 * 맞았는지는 피하는 사람 화면에서 정한다 (보이는 대로 맞게).
 */
export function startDodge(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const host = gc.isHost;
  const me: 0 | 1 = host ? 0 : 1;
  const other = (1 - me) as 0 | 1;

  let state: State = newState();
  let view = fit(v.canvas);
  let myPos: Vec = { ...state.players[me] };
  let otherShown: Vec = { ...state.players[other] };
  let guestPos: Vec = { ...state.players[1] }; // 방장: 손님이 보낸 위치
  let roundKey = "";
  let pending: GameEvent[] = [];
  let sendIn = 0;
  let lastSent = "";
  let time = 0;
  // 대시 (내 화면에서만)
  let dashT = 0;
  let dashCd = 0;
  let dashDir: Vec = { x: 0, y: -1 };
  let lastDir: Vec = { x: 0, y: -1 };
  // 손님이 피할 때: 맞았다고 보낸 공, 내 화면 무적
  const spent = new Set<number>();
  let localInv = 0;
  const prev: [Vec, Vec] = [{ ...state.players[0] }, { ...state.players[1] }];
  const looks: [Vec, Vec] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

  const emit = (ev: GameEvent[]) => {
    ev.forEach((e) => applyEvent(fx, e));
    pending.push(...ev);
  };
  const isDodger = () => dodgerOf(state.round) === me;

  const doThrow = (m: Move, aim?: Vec) => {
    if (isDodger() || !ready(state, m)) return;
    if (host) emit(throwBall(state, m, aim));
    else gc.send({ k: "act", a: m, dx: aim?.x, dy: aim?.y } satisfies NetMsg);
  };
  const doDash = () => {
    if (!isDodger() || state.phase !== "play" || dashCd > 0) return;
    dashDir = { ...lastDir };
    dashT = DASH_TIME;
    dashCd = DASH_CD;
    fx.burst(myPos.x, myPos.y, ["#ffffff", "#86dbad"], 10);
  };

  const hud = createHud(v, (a) => (a === "dash" ? doDash() : doThrow(a)));
  const input = createInput(gc.root, v, {
    onThrow: doThrow,
    onDash: doDash,
    toWorld: (x, y) => toWorld(v.canvas, view, x, y),
    myPos: () => myPos,
  });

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
      if (m.k === "pos") {
        if (state.phase === "play") guestPos = { x: m.x, y: m.y };
      } else if (m.k === "act") {
        if (dodgerOf(state.round) === 0) {
          emit(throwBall(state, m.a, m.dx === undefined || m.dy === undefined ? undefined : { x: m.dx, y: m.dy }));
        }
      } else if (m.k === "hit") {
        if (dodgerOf(state.round) === 1) emit(applyHit(state, m.id));
      } else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      state = m.s;
      m.ev.forEach((e) => applyEvent(fx, e));
    }
  });

  /** 새 판이 시작되면 내 위치·대시 등을 처음으로 */
  const syncRound = () => {
    const key = `${state.game}:${state.round}`;
    if (key === roundKey) return;
    roundKey = key;
    myPos = { ...state.players[me] };
    otherShown = { ...state.players[other] };
    guestPos = { ...state.players[1] };
    dashT = dashCd = localInv = 0;
    spent.clear();
    fx.clear();
  };

  const stopLoop = startLoop((dt) => {
    time += dt;
    view = fit(v.canvas);
    syncRound();

    // 내 캐릭터
    const dodging = isDodger();
    dashT = Math.max(0, dashT - dt);
    dashCd = Math.max(0, dashCd - dt);
    localInv = Math.max(0, localInv - dt);
    if (state.phase === "play") {
      const dir = input.readDir();
      if (dir.x || dir.y) {
        const d = Math.hypot(dir.x, dir.y);
        lastDir = { x: dir.x / d, y: dir.y / d };
      }
      if (dodging) moveDodger(myPos, dir, dashT > 0 ? dashDir : null, dt);
      else moveAttacker(myPos, dir, dt);
    }

    // 방장: 계산 / 손님: 공 미리 움직이기
    if (host) {
      state.players[0] = { ...myPos };
      state.players[1] = { ...guestPos };
      emit(step(state, dt));
      syncRound();
    } else if (state.phase === "play") moveBalls(state.balls, dt);

    // 피하는 쪽: 내 화면에서 맞았는지
    if (dodging && state.phase === "play" && dashT <= 0 && localInv <= 0 && state.inv <= 0) {
      const b = findHit(state.balls, myPos, spent);
      if (b) {
        if (host) emit(applyHit(state, b.id));
        else {
          spent.add(b.id);
          localInv = HURT_INV;
          gc.send({ k: "hit", id: b.id } satisfies NetMsg);
        }
      }
    }

    // 보내기
    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 1 / SEND_HZ;
      if (host) {
        gc.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      } else {
        const key = `${myPos.x.toFixed(1)},${myPos.y.toFixed(1)}`;
        if (key !== lastSent) {
          lastSent = key;
          gc.send({ k: "pos", x: myPos.x, y: myPos.y } satisfies NetMsg);
        }
      }
    }

    // 상대는 부드럽게
    const k = 1 - Math.exp(-dt * 15);
    const target = state.players[other];
    otherShown.x += (target.x - otherShown.x) * k;
    otherShown.y += (target.y - otherShown.y) * k;
    const players: [Vec, Vec] = me === 0 ? [myPos, otherShown] : [otherShown, myPos];
    const shown: State = { ...state, players };

    players.forEach((p, i) => {
      looks[i] = updateLook(looks[i], prev[i], p);
      prev[i] = { ...p };
    });

    fx.update(dt);
    const blink = Math.max(state.inv, dodging ? localInv : 0);
    draw(ctx, view, {
      s: shown,
      balls: spent.size ? state.balls.filter((b) => !spent.has(b.id)) : state.balls,
      me,
      t: time,
      fx,
      looks,
      blink,
      aim: input.aimDir(),
    });
    input.setRole(dodging ? "dodge" : "throw");
    hud.update(shown, me, dashCd);
  });

  return () => {
    stopLoop();
    input.destroy();
    offLang();
  };
}
