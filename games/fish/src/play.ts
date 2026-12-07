import { Fx, PETALS, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, getLang, onLangChange, type GameContext } from "@party/ui";
import { createBag } from "./bag";
import { createCamera } from "./camera";
import { bragCard, fishName } from "./cards";
import { createDex } from "./dexui";
import { createFisher } from "./fisher";
import { createHud } from "./hud";
import { createInput } from "./input";
import { createPanels } from "./panels";
import { draw, type Bubble, type Held } from "./render";
import { loadSave } from "./save";
import { ROD_RANGE } from "./shop";
import { createShop } from "./shopui";
import { landFish, loseFish, newState, rarityColor, step } from "./sim";
import { t } from "./texts";
import { CAST_THROW, SEND_HZ, WALK_SPEED, type Catch, type GameEvent, type NetMsg, type Player, type State, type Vec } from "./types";
import { buildView } from "./view";
import { castTarget, nearShop, SPAWN, walk } from "./world";

const BUBBLE_TIME = 2.6;
const BRAG_GAP = 4;

/**
 * 끝 없는 느긋한 낚시.
 * 방장: 물고기 그림자(헤엄·알아채기·물기)와 하루 시각을 정하고 보낸다.
 * 각자: 내 캐릭터·찌·입질·원 맞추기·가방·돈은 내 화면(이 기기)에서. 결과만 보낸다.
 */
export function startFish(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const host = gc.isHost;
  const me: 0 | 1 = host ? 0 : 1;
  const other = (1 - me) as 0 | 1;
  const save = loadSave();

  let state: State = newState();
  const myPos: Vec = { x: state.players[me].x, y: state.players[me].y };
  const otherShown: Vec = { x: state.players[other].x, y: state.players[other].y };
  let guest: Player = { ...state.players[1] }; // 방장: 손님이 보낸 캐릭터
  let lastDir: Vec = { x: 0, y: 1 };
  let aim: Vec | null = null;
  let bubbles: Bubble[] = [];
  /** 머리 위로 든 물고기: 내 자랑, 상대 (낚음·자랑) */
  let myBrag: Held | null = null;
  let otherHeld: Held | null = null;
  let pending: GameEvent[] = [];
  let sendIn = 0;
  let lastSent = "";
  let bragWait = 0;
  let thanksT = 0;
  let time = 0;
  const camera = createCamera(myPos);
  const prev: [Vec, Vec] = [{ ...myPos }, { ...otherShown }];
  const looks: [Vec, Vec] = [{ x: 0, y: 1 }, { x: 0, y: 1 }];

  const posOf = (i: 0 | 1) => (i === me ? myPos : otherShown);
  const bubble = (who: 0 | 1, text: string, color: string, time = BUBBLE_TIME) => {
    bubbles = bubbles.filter((b) => b.who !== who);
    bubbles.push({ who, text, color, t: time });
  };

  const hud = createHud(v);
  const panels = createPanels([v.bagPanel, v.shopPanel, v.dexPanel]);
  const refreshAll = () => hud.update(state.time, save);

  const fisher = createFisher({
    save,
    fx,
    toasts: v.toasts,
    caught: (id) => (host ? emit(landFish(state, 0, id)) : gc.send({ k: "catch", id } satisfies NetMsg)),
    lost: (id) => (host ? emit(loseFish(state, 0, id)) : gc.send({ k: "lost", id } satisfies NetMsg)),
    say: (text, color) => fx.float(myPos.x, myPos.y - 40, text, color),
  });

  // 자랑: 내 머리 위 말풍선 + 상대 화면에 카드
  const brag = (c: Catch) => {
    if (bragWait > 0) return;
    bragWait = BRAG_GAP;
    gc.send({ k: "brag", sp: c.sp, size: c.size } satisfies NetMsg);
    bubble(me, `${fishName(c.sp)} ${c.size}cm!`, rarityColor(c.sp), 4);
    myBrag = { ...c, from: { ...myPos }, k: 1, t: 2.5 };
  };
  const bag = createBag(v, save, panels, { brag, change: refreshAll });
  const shop = createShop(v, save, me, panels, {
    change: refreshAll,
    thanks: () => (thanksT = 1.6),
  });
  const dex = createDex(v, panels);

  const act = () => {
    if (panels.current()) return;
    if (fisher.press(myPos, aim)) return;
    if (nearShop(myPos)) shop.open();
    else if (save.bag.length >= save.bagMax) bag.open();
  };
  v.act.onclick = act;
  v.bagBtn.onclick = () => bag.open();
  v.dexBtn.onclick = () => dex.open();
  const input = createInput(v.canvas, {
    tap: () => !panels.current() && fisher.tap(myPos),
    act,
    bag: () => (panels.current() === v.bagPanel ? panels.close() : bag.open()),
  });

  const texts = () => {
    applyTexts(gc.root, t());
    fx.font = getComputedStyle(document.documentElement).getPropertyValue("--font");
    hud.refreshLang();
    bag.refresh();
    shop.refresh();
    dex.refresh();
  };
  texts();
  const offLang = onLangChange(texts);

  function emit(ev: GameEvent[]) {
    pending.push(...ev);
    ev.forEach(onEvent);
  }
  function onEvent(e: GameEvent) {
    if (e.e === "bite") {
      if (e.who === me) fisher.bite({ id: e.id, sp: e.sp, size: e.size });
    } else if (e.e === "caught") {
      bubble(e.who, `${fishName(e.sp)} ${e.size}cm`, rarityColor(e.sp));
      const p = posOf(e.who);
      fx.burst(p.x, p.y - 30, [...PETALS, rarityColor(e.sp)], 14);
      const ob = e.who === other ? state.players[other].bob : null;
      if (e.who === other) otherHeld = { sp: e.sp, size: e.size, from: ob ?? { ...p }, k: 0, t: 2 };
    }
  }

  gc.onMessage((data) => {
    const m = data as NetMsg;
    if (m.k === "brag") {
      bubble(other, `${fishName(m.sp)} ${m.size}cm!`, rarityColor(m.sp), 4);
      otherHeld = { sp: m.sp, size: m.size, from: { ...otherShown }, k: 1, t: 2.5 };
      bragCard(v.toasts, other, { sp: m.sp, size: m.size }, () => gc.send({ k: "cheer" } satisfies NetMsg));
      return;
    }
    if (m.k === "cheer") {
      fx.burst(myPos.x, myPos.y - 20, ["#ff6b8a", "#ffd1e3", "#ffffff"], 22);
      bubble(other, `♥ ${t().nice}!`, "#ff6b8a");
      return;
    }
    if (host) {
      if (m.k === "me") guest = m.p;
      else if (m.k === "catch") emit(landFish(state, 1, m.id));
      else if (m.k === "lost") emit(loseFish(state, 1, m.id));
    } else if (m.k === "st") {
      state = m.s;
      m.ev.forEach(onEvent);
    }
  });

  const stopLoop = startLoop((dt) => {
    time += dt;
    bragWait = Math.max(0, bragWait - dt);
    thanksT = Math.max(0, thanksT - dt);

    // 걷기 (창이 열려 있으면 멈춤)
    const open = !!panels.current();
    if (open) input.release();
    const dir = open ? { x: 0, y: 0 } : input.readDir();
    const moving = Math.hypot(dir.x, dir.y) > 0.2;
    if (moving) {
      const d = Math.hypot(dir.x, dir.y);
      lastDir = { x: dir.x / d, y: dir.y / d };
    }
    if (fisher.canWalk(moving)) walk(myPos, dir, WALK_SPEED, dt);
    fisher.update(dt);

    // 던질 자리 (가만히 있거나 걷는 중에도 보는 쪽 물)
    const shopNear = nearShop(myPos);
    aim = !fisher.busy() && !shopNear ? castTarget(myPos, lastDir, CAST_THROW + ROD_RANGE * save.rod) : null;
    hud.setAct(fisher.act(aim, shopNear));

    const mine: Player = { x: myPos.x, y: myPos.y, bob: fisher.bob(), hat: save.hat, bait: save.bait > 0 };
    if (host) {
      // 손님이 없으면 그 자리는 비워 둔다 (찌 없음)
      if (!gc.peerHere()) guest = { ...SPAWN[1], bob: null, hat: -1, bait: false };
      state.players[0] = mine;
      state.players[1] = guest;
      emit(step(state, dt));
    }

    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 1 / SEND_HZ;
      if (host) {
        gc.send({ k: "st", s: state, ev: pending } satisfies NetMsg);
        pending = [];
      } else {
        const key = JSON.stringify(mine);
        if (key !== lastSent) {
          lastSent = key;
          gc.send({ k: "me", p: mine } satisfies NetMsg);
        }
      }
    }

    const k = 1 - Math.exp(-dt * 12);
    const op = state.players[other];
    otherShown.x += (op.x - otherShown.x) * k;
    otherShown.y += (op.y - otherShown.y) * k;
    const pos: [Vec, Vec] = me === 0 ? [myPos, otherShown] : [otherShown, myPos];
    const bobs: [Vec | null, Vec | null] = me === 0 ? [fisher.shownBob(), op.bob] : [op.bob, fisher.shownBob()];
    pos.forEach((p, i) => {
      // 낚는 중에는 찌를 본다
      const b = bobs[i];
      looks[i] = b ? updateLook(looks[i], p, b) : updateLook(looks[i], prev[i], p);
      prev[i] = { ...p };
    });
    const tick = (h: Held | null) => {
      if (!h) return null;
      h.k += dt / 0.45;
      h.t -= dt;
      return h.t > 0 ? h : null;
    };
    myBrag = tick(myBrag);
    otherHeld = tick(otherHeld);
    const mineHeld = fisher.held() ?? myBrag;
    const held: [Held | null, Held | null] = me === 0 ? [mineHeld, otherHeld] : [otherHeld, mineHeld];
    for (const b of bubbles) b.t -= dt;
    bubbles = bubbles.filter((b) => b.t > 0);

    fx.update(dt);
    const focus = fisher.bob() ? { x: (myPos.x * 2 + fisher.bob()!.x) / 3, y: (myPos.y * 2 + fisher.bob()!.y) / 3 } : myPos;
    const cam = camera(v.canvas, focus, dt);
    draw(ctx, {
      s: state,
      cam,
      pos,
      bobs,
      hats: me === 0 ? [save.hat, op.hat] : [op.hat, save.hat],
      me,
      alone: !gc.peerHere(),
      looks,
      t: time,
      fx,
      dip: fisher.dip(),
      alert: fisher.alert(),
      aim,
      held,
      bubbles,
      greet: thanksT > 0 ? t().thanks : shopNear ? t().welcome : null,
      ring: fisher.ring(),
    });
    hud.update(state.time, save);
  });

  return () => {
    fisher.reset();
    stopLoop();
    input.destroy();
    panels.destroy();
    offLang();
  };
}
