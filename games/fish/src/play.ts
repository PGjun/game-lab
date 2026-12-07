import { Fx, PETALS, toWorld, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, getLang, onLangChange, type GameContext } from "@party/ui";
import { record } from "./dex";
import { RARITY, SPECIES } from "./fishes";
import {
  BITE_WINDOW, hook, nibbleGap, pressRing, spinRing, startNibble, type Fishing, type Hooked,
} from "./fishing";
import { createHud } from "./hud";
import { createInput } from "./input";
import { draw, fit, type Bubble } from "./render";
import { landFish, loseFish, newState, step } from "./sim";
import { t } from "./texts";
import { CAST_RANGE, SEND_HZ, WALK_SPEED, type GameEvent, type NetMsg, type Player, type State, type Vec } from "./types";
import { buildView } from "./view";
import { castForward, walk, zoneAt } from "./world";

const BUBBLE_TIME = 2.6;

/**
 * 방장: 물고기 그림자(헤엄·알아채기·물기)와 바구니를 정하고 보낸다.
 * 각자: 내 캐릭터·찌는 내 화면에서 바로. 물면 입질·챔질·원 맞추기도 내 화면에서 하고 결과만 보낸다.
 */
export function startFish(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const host = gc.isHost;
  const me: 0 | 1 = host ? 0 : 1;
  const other = (1 - me) as 0 | 1;

  let state: State = newState();
  let view = fit(v.canvas);
  let myPos: Vec = { x: state.players[me].x, y: state.players[me].y };
  let myBob: Vec | null = null;
  let otherShown: Vec = { x: state.players[other].x, y: state.players[other].y };
  let guest: Player = { ...state.players[1] }; // 방장: 손님이 보낸 위치·찌
  let fishing: Fishing = { k: "idle" };
  let lastDir: Vec = { x: 0, y: -1 };
  let bubbles: Bubble[] = [];
  let flash: { kind: string; t: number } | null = null;
  let nibbleDip = 0;
  let gameKey = -1;
  let pending: GameEvent[] = [];
  let sendIn = 0;
  let lastSent = "";
  let time = 0;
  const prev: [Vec, Vec] = [{ ...myPos }, { ...otherShown }];
  const looks: [Vec, Vec] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

  const posOf = (i: 0 | 1) => (i === me ? myPos : otherShown);
  const say = (text: string, color = "#ffffff") => fx.float(myPos.x, myPos.y - 40, text, color);

  const emit = (ev: GameEvent[]) => {
    pending.push(...ev);
    ev.forEach(onEvent);
  };
  function onEvent(e: GameEvent) {
    if (e.e === "bite") {
      if (e.who !== me) return;
      if (fishing.k === "wait") fishing = startNibble({ id: e.id, sp: e.sp, size: e.size });
      else reportLost(e.id); // 그새 찌를 걷었음
    } else if (e.e === "caught") {
      const s = SPECIES[e.sp];
      bubbles.push({ who: e.who, text: `${s.name[getLang()]} ${e.size}cm`, color: RARITY[s.rarity].color, t: BUBBLE_TIME });
      const p = posOf(e.who);
      fx.burst(p.x, p.y - 20, [...PETALS, RARITY[s.rarity].color], 14);
    }
  }

  const reportCatch = (id: number) => (host ? emit(landFish(state, 0, id)) : gc.send({ k: "catch", id } satisfies NetMsg));
  function reportLost(id: number) {
    if (host) emit(loseFish(state, 0, id));
    else gc.send({ k: "lost", id } satisfies NetMsg);
  }

  const reelIn = () => {
    myBob = null;
    fishing = { k: "idle" };
  };
  const success = (fish: Hooked) => {
    const { isNew, isBest } = record(fish.sp, fish.size);
    hud.showCard({ sp: fish.sp, size: fish.size }, isNew, isBest);
    reportCatch(fish.id);
    myBob = null;
    fishing = { k: "done", t: 0.6 };
  };
  const fled = (fish: Hooked, text: string) => {
    say(text, "#ffd1e3");
    reportLost(fish.id);
    myBob = null;
    fishing = { k: "done", t: 0.8 };
  };

  /** 누르기 하나: 지금 상태에 따라 던지기 · 걷기 · 챔질 · 원 멈추기 */
  const action = (target?: Vec) => {
    if (state.phase !== "play") return;
    const f = fishing;
    if (f.k === "idle") {
      const to = target ?? castForward(myPos, lastDir, CAST_RANGE);
      if (!to || !zoneAt(to) || Math.hypot(to.x - myPos.x, to.y - myPos.y) > CAST_RANGE) return;
      myBob = { ...to };
      fishing = { k: "wait" };
      fx.burst(to.x, to.y, ["#ffffff", "#bfe6ff"], 8);
    } else if (f.k === "wait") reelIn();
    else if (f.k === "nibble") fled(f.fish, t().early);
    else if (f.k === "bite") {
      const r = hook(f.fish);
      if (r === "caught") success(f.fish);
      else fishing = r;
    } else if (f.k === "ring") {
      const { next, hit } = pressRing(f);
      flash = { kind: hit, t: 0.4 };
      if (hit === "great") say(t().perfect, "#f2b53a");
      if (next === "caught") success(f.fish);
      else if (next === "lost") fled(f.fish, t().fled);
      else {
        if (hit === "miss") say(t().close, "#ffd1e3");
        fishing = next;
      }
    }
  };

  const hud = createHud(v);
  const input = createInput(v.canvas, {
    // 가만히 있을 때 톡: 물이면 그쪽으로 던지기. 나머지는 어디를 눌러도 같다
    tap: (cx, cy) => {
      if (fishing.k !== "idle") return action();
      const w = toWorld(v.canvas, view, cx, cy);
      if (zoneAt(w)) action(w);
    },
    key: () => action(),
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
      if (m.k === "me") guest = { x: m.x, y: m.y, bob: m.bob };
      else if (m.k === "catch") emit(landFish(state, 1, m.id));
      else if (m.k === "lost") emit(loseFish(state, 1, m.id));
      else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      state = m.s;
      m.ev.forEach(onEvent);
    }
  });

  /** 새 판이면 처음 자리로 */
  const syncGame = () => {
    if (state.game === gameKey) return;
    gameKey = state.game;
    myPos = { x: state.players[me].x, y: state.players[me].y };
    otherShown = { x: state.players[other].x, y: state.players[other].y };
    guest = { ...state.players[1] };
    myBob = null;
    fishing = { k: "idle" };
    bubbles = [];
    fx.clear();
  };

  const stopLoop = startLoop((dt) => {
    time += dt;
    view = fit(v.canvas);
    syncGame();

    // 내 낚시 진행
    const f = fishing;
    if (state.phase !== "play") {
      myBob = null;
      fishing = { k: "idle" };
    } else if (f.k === "nibble") {
      f.t -= dt;
      if (f.t <= 0) {
        if (f.left > 0) {
          f.left--;
          f.t = nibbleGap();
          nibbleDip = 0.25;
        } else fishing = { k: "bite", fish: f.fish, t: BITE_WINDOW };
      }
    } else if (f.k === "bite") {
      f.t -= dt;
      if (f.t <= 0) fled(f.fish, t().fled);
    } else if (f.k === "ring") {
      if (spinRing(f.ring, dt)) {
        // 두 바퀴 동안 안 누르면 빗나간 것
        const { next } = pressRing(f, true);
        flash = { kind: "miss", t: 0.4 };
        if (next === "lost") fled(f.fish, t().fled);
        else if (next !== "caught") fishing = next;
      }
    } else if (f.k === "done") {
      f.t -= dt;
      if (f.t <= 0) fishing = { k: "idle" };
    }
    nibbleDip = Math.max(0, nibbleDip - dt);
    if (flash) flash.t -= dt;

    // 걷기 (낚시 중에 움직이면 찌를 걷는다)
    const dir = input.readDir();
    const moving = Math.hypot(dir.x, dir.y) > 0.2;
    if (moving) lastDir = { x: dir.x / Math.hypot(dir.x, dir.y), y: dir.y / Math.hypot(dir.x, dir.y) };
    if (state.phase === "play") {
      if (fishing.k === "idle") walk(myPos, dir, WALK_SPEED, dt);
      else if (moving && fishing.k === "wait") reelIn();
      else if (moving && fishing.k === "nibble") fled(fishing.fish, t().fled);
    }

    if (host) {
      state.players[0] = { x: myPos.x, y: myPos.y, bob: myBob };
      state.players[1] = guest;
      emit(step(state, dt));
      syncGame();
    }

    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 1 / SEND_HZ;
      if (host) {
        gc.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      } else {
        const key = `${myPos.x.toFixed(1)},${myPos.y.toFixed(1)},${myBob ? `${myBob.x},${myBob.y}` : "-"}`;
        if (key !== lastSent) {
          lastSent = key;
          gc.send({ k: "me", x: myPos.x, y: myPos.y, bob: myBob } satisfies NetMsg);
        }
      }
    }

    const k = 1 - Math.exp(-dt * 12);
    const op = state.players[other];
    otherShown.x += (op.x - otherShown.x) * k;
    otherShown.y += (op.y - otherShown.y) * k;
    const pos: [Vec, Vec] = me === 0 ? [myPos, otherShown] : [otherShown, myPos];
    pos.forEach((p, i) => {
      looks[i] = updateLook(looks[i], prev[i], p);
      prev[i] = { ...p };
    });
    for (const b of bubbles) b.t -= dt;
    bubbles = bubbles.filter((b) => b.t > 0);

    fx.update(dt);
    const fk = fishing.k;
    draw(ctx, view, {
      s: state,
      pos,
      bobs: me === 0 ? [myBob, op.bob] : [op.bob, myBob],
      me,
      looks,
      t: time,
      fx,
      dip: fk === "bite" || fk === "ring" ? 1 : nibbleDip > 0 ? 0.5 : 0,
      alert: fk === "bite",
      bubbles,
      ring: fishing.k === "ring" ? { ring: fishing.ring, left: fishing.left, flash } : null,
    });
    hud.update(state, me, dt);
  });

  return () => {
    stopLoop();
    input.destroy();
    offLang();
  };
}
