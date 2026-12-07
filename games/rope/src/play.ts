import { Fx, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { applyEvent, type Hurt } from "./fx";
import { createHud } from "./hud";
import { createInput } from "./input";
import { draw, fit } from "./render";
import { moveEnemies, moveSelf, newState, ropeMax, step } from "./sim";
import { t } from "./texts";
import { SEND_HZ, type GameEvent, type ItemKind, type NetMsg, type State, type Vec } from "./types";
import { buildView } from "./view";

const BEST_KEY = "rope.best";

/**
 * 방장: 게임을 계산하고 상태를 보낸다.
 * 손님: 내 캐릭터는 바로 움직이고(지연 없음) 위치만 보낸다. 나머지는 받은 상태를 그린다.
 */
export function startRope(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const hud = createHud(v);
  const input = createInput(v.canvas);
  const fx = new Fx();
  const hurt: Hurt = [0, 0];
  const itemLabel = (k: ItemKind) => t()[`item_${k}`];
  const apply = (e: GameEvent) => applyEvent(fx, hurt, e, itemLabel);

  const host = gc.isHost;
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

  const texts = () => {
    applyTexts(gc.root, t());
    fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");
  };
  texts();
  const offLang = onLangChange(texts);

  const clearFx = () => {
    fx.clear();
    hurt[0] = hurt[1] = 0;
  };

  const restart = () => {
    if (!host) return gc.send({ k: "restart" } satisfies NetMsg);
    state = newState(state.round + 1);
    guestPos = { ...state.players[1] };
    clearFx();
  };
  v.again.onclick = restart;

  gc.onMessage((data) => {
    const m = data as NetMsg;
    if (host) {
      if (m.k === "pos") guestPos = { x: m.x, y: m.y };
      else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      if (m.s.round !== state.round) {
        myPos = { ...m.s.players[1] };
        hostShown = { ...m.s.players[0] };
        clearFx();
      }
      state = m.s;
      m.ev.forEach(apply);
    }
  });

  const stopLoop = startLoop((dt) => {
    time += dt;
    const view = fit(v.canvas);
    sendIn -= dt;
    let shown: State;

    if (host) {
      const ev = step(state, input.readDir(), guestPos, dt);
      ev.forEach(apply);
      pending.push(...ev);
      if (sendIn <= 0) {
        sendIn = 1 / SEND_HZ;
        gc.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      }
      shown = state;
    } else {
      if (!state.over) moveSelf(myPos, input.readDir(), hostShown, ropeMax(state), dt);
      if (sendIn <= 0) {
        sendIn = 1 / SEND_HZ;
        const key = `${myPos.x.toFixed(1)},${myPos.y.toFixed(1)}`;
        if (key !== lastSent) {
          lastSent = key;
          gc.send({ k: "pos", x: myPos.x, y: myPos.y } satisfies NetMsg);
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

    shown.players.forEach((p, i) => {
      looks[i] = updateLook(looks[i], prev[i], p);
      prev[i] = { ...p };
    });

    fx.update(dt);
    hurt[0] = Math.max(0, hurt[0] - dt);
    hurt[1] = Math.max(0, hurt[1] - dt);
    draw(ctx, view, { s: shown, me, t: time, fx, hurt, looks });
    hud.update(shown);

    if (shown.over !== wasOver) {
      wasOver = shown.over;
      if (shown.over) showResult(shown.score);
      v.over.hidden = !shown.over;
    }
  });

  function showResult(score: number) {
    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    const isNew = score > best;
    if (isNew) localStorage.setItem(BEST_KEY, String(score));
    v.final.textContent = String(score);
    v.best.textContent = String(Math.max(best, score));
    v.newBest.hidden = !isNew;
  }

  return () => {
    stopLoop();
    input.destroy();
    offLang();
  };
}
