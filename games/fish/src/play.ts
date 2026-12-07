import { Fx, PETALS } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, getLang, onLangChange, type GameContext } from "@party/ui";
import { createBag } from "./bag";
import { bugNear } from "./bugsim";
import { createCamera } from "./camera";
import { bragCard, catchCard } from "./cards";
import { itemColor, itemName } from "./catalog";
import { createCrowd } from "./crowd";
import { record } from "./dex";
import { createDex } from "./dexui";
import { createEmotePicker } from "./emote";
import { createFisher } from "./fisher";
import { createHud, type ActKind } from "./hud";
import { createInput } from "./input";
import { createPanels } from "./panels";
import { draw, type Bubble, type Held } from "./render";
import { loadSave, writeSave } from "./save";
import { ROD_RANGE } from "./shop";
import { createShop } from "./shopui";
import { newPlayer } from "./sim";
import { t } from "./texts";
import {
  CAST_THROW, MAX_PLAYERS, SEND_HZ, SWING_TIME, WALK_SPEED,
  type Catch, type GameEvent, type NetMsg, type Player, type State, type Vec, type WorldIn, type WorldOut,
} from "./types";
import { buildView } from "./view";
import { castTarget, nearShop, walk } from "./world";

const BUBBLE_TIME = 2.6;
const BRAG_GAP = 4;

/**
 * 끝 없는 느긋한 낚시 · 곤충 잡기 (최대 8명, 중간에 들어오고 나갈 수 있다).
 * 방 서버(village.ts): 하루 시각, 물고기 그림자·곤충 움직임, 물었나·잡았나를 정하고 내 근처 것만 보내 준다.
 * 각자: 내 캐릭터·찌·입질·원 맞추기·가방·돈은 내 화면(이 기기)에서. 결과만 서버에 보낸다.
 * 자랑·하트·감정 표현은 사람끼리 바로 주고받는다.
 */
export function startFish(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const me = gc.me;
  const save = loadSave();
  const toWorld = (m: WorldIn) => gc.world.send(m);

  /** 서버가 보내 준 마을 (첫 소식 전에는 빈 마을) */
  let state: State = { time: 0, fish: [], bugs: [], players: Array(MAX_PLAYERS).fill(null), nextId: 0 };
  const myPos: Vec = newPlayer(me);
  const crowd = createCrowd();
  let lastDir: Vec = { x: 0, y: 1 };
  let aim: Vec | null = null;
  let kind: ActKind = "none";
  let bubbles: Bubble[] = [];
  /** 내가 머리 위로 든 것 (자랑 · 잡은 곤충) */
  let myHeld: Held | null = null;
  let sendIn = 0;
  let lastSent = "";
  let bragWait = 0;
  let netWait = 0;
  let thanksT = 0;
  let time = 0;
  const camera = createCamera(myPos);

  const posOf = (seat: number) => crowd.pos(seat) ?? myPos;
  const bubble = (who: number, text: string, color: string, time = BUBBLE_TIME) => {
    bubbles = bubbles.filter((b) => b.who !== who);
    bubbles.push({ who, text, color, t: time });
  };
  const label = (c: Catch, mark = "") => `${itemName(c)} ${c.size}cm${mark}`;

  const hud = createHud(v);
  const panels = createPanels([v.bagPanel, v.shopPanel, v.dexPanel]);
  const refreshAll = () => hud.update(state.time, save);

  /** 가방에 넣기 + 카드 (처음·최고 기록) */
  const gain = (c: Catch) => {
    save.bag.push(c);
    writeSave(save);
    const { isNew, isBest } = record(c);
    catchCard(v.toasts, c, isNew, isBest);
  };

  const fisher = createFisher({
    save,
    fx,
    gain,
    caught: (id) => toWorld({ k: "catch", id }),
    lost: (id) => toWorld({ k: "lost", id }),
    say: (text, color) => fx.float(myPos.x, myPos.y - 40, text, color),
  });

  // 자랑: 내 머리 위 말풍선 + 모두의 화면에 카드
  const brag = (c: Catch) => {
    if (bragWait > 0) return;
    bragWait = BRAG_GAP;
    gc.send({ k: "brag", c } satisfies NetMsg);
    bubble(me, label(c, "!"), itemColor(c), 4);
    myHeld = { ...c, from: { ...myPos }, k: 1, t: 2.5 };
  };
  const bag = createBag(v, save, panels, { brag, change: refreshAll });
  const shop = createShop(v, save, me, panels, {
    change: refreshAll,
    thanks: () => (thanksT = 1.6),
  });
  const dex = createDex(v, panels);
  const emotes = createEmotePicker(v.emoteBtn, v.emotePop, (e) => {
    crowd.emote(me, e);
    gc.send({ k: "emote", e } satisfies NetMsg);
  });

  /** 잠자리채: 가장 가까운 곤충 쪽으로 휘두른다 (잡혔는지는 서버가) */
  const swing = () => {
    const b = bugNear(state, myPos);
    if (!b) return;
    const d = Math.hypot(b.x - myPos.x, b.y - myPos.y) || 1;
    const dir = { x: (b.x - myPos.x) / d, y: (b.y - myPos.y) / d };
    lastDir = dir;
    netWait = SWING_TIME;
    crowd.swing(me, dir);
    toWorld({ k: "net", id: b.id, dx: dir.x, dy: dir.y });
  };

  const act = () => {
    if (panels.current()) return;
    if (kind === "net") return swing();
    if (fisher.press(myPos, aim)) return;
    if (kind === "shop") shop.open();
    else if (kind === "full") bag.open();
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

  function onEvent(e: GameEvent) {
    if (e.e === "bite") {
      if (e.who === me) fisher.bite({ id: e.id, sp: e.sp, size: e.size });
    } else if (e.e === "caught" || e.e === "bugged") {
      const c: Catch = e.e === "bugged" ? { sp: e.sp, size: e.size, bug: true } : { sp: e.sp, size: e.size };
      bubble(e.who, label(c), itemColor(c));
      const p = posOf(e.who);
      fx.burst(p.x, p.y - 30, [...PETALS, itemColor(c)], 14);
      if (e.e === "bugged" && e.who === me) {
        if (save.bag.length < save.bagMax) gain(c);
        myHeld = { ...c, from: { ...p }, k: 1, t: 1.8 };
      } else if (e.who !== me) {
        const from = (e.e === "caught" && state.players[e.who]?.bob) || p;
        crowd.hold(e.who, { ...c, from: { ...from }, k: e.e === "caught" ? 0 : 1, t: 2 });
      }
    } else if (e.e === "swing") {
      if (e.who !== me) crowd.swing(e.who, { x: e.dx, y: e.dy });
    }
  }

  gc.onMessage((data, from) => {
    const m = data as NetMsg;
    if (m.k === "brag") {
      bubble(from, label(m.c, "!"), itemColor(m.c), 4);
      const p = posOf(from);
      crowd.hold(from, { ...m.c, from: { ...p }, k: 1, t: 2.5 });
      bragCard(v.toasts, from, m.c, () => gc.send({ k: "cheer" } satisfies NetMsg, from));
      return;
    }
    if (m.k === "cheer") {
      fx.burst(myPos.x, myPos.y - 20, ["#ff6b8a", "#ffd1e3", "#ffffff"], 22);
      bubble(from, `♥ ${t().nice}!`, "#ff6b8a");
      return;
    }
    if (m.k === "emote") crowd.emote(from, m.e);
  });
  gc.world.onMessage((data) => {
    const w = data as WorldOut;
    state = w.s;
    w.ev.forEach(onEvent);
  });
  toWorld({ k: "join" });

  const stopLoop = startLoop((dt) => {
    time += dt;
    bragWait = Math.max(0, bragWait - dt);
    netWait = Math.max(0, netWait - dt);
    thanksT = Math.max(0, thanksT - dt);

    // 걷기 (창이 열려 있으면 멈춤)
    const open = !!panels.current();
    if (open) {
      input.release();
      emotes.close();
    }
    const dir = open ? { x: 0, y: 0 } : input.readDir();
    const moving = Math.hypot(dir.x, dir.y) > 0.2;
    if (moving) {
      const d = Math.hypot(dir.x, dir.y);
      lastDir = { x: dir.x / d, y: dir.y / d };
    }
    if (fisher.canWalk(moving)) walk(myPos, dir, WALK_SPEED, dt);
    fisher.update(dt);

    // 행동 버튼: 곤충이 곁에 있으면 잡기, 물가면 던지기 (보는 쪽 물)
    const shopNear = nearShop(myPos);
    const free = !fisher.busy() && !shopNear;
    aim = free ? castTarget(myPos, lastDir, CAST_THROW + ROD_RANGE * save.rod) : null;
    kind = netWait > 0 ? "busy" : fisher.act(aim, shopNear, free && !!bugNear(state, myPos));
    hud.setAct(kind);

    const mine: Player = { x: myPos.x, y: myPos.y, bob: fisher.bob(), hat: save.hat, bait: save.bait > 0 };
    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 1 / SEND_HZ;
      const key = JSON.stringify(mine);
      if (key !== lastSent) {
        lastSent = key;
        toWorld({ k: "me", p: mine });
      }
    }

    if (myHeld) {
      myHeld.k += dt / 0.45;
      if ((myHeld.t -= dt) <= 0) myHeld = null;
    }
    const chars = crowd.update(state.players, me, mine, fisher.shownBob(), fisher.held() ?? myHeld, dt);
    for (const b of bubbles) b.t -= dt;
    bubbles = bubbles.filter((b) => b.t > 0);

    fx.update(dt);
    const bob = fisher.bob();
    const focus = bob ? { x: (myPos.x * 2 + bob.x) / 3, y: (myPos.y * 2 + bob.y) / 3 } : myPos;
    const cam = camera(v.canvas, focus, dt);
    draw(ctx, {
      s: state,
      cam,
      chars,
      me,
      t: time,
      fx,
      dip: fisher.dip(),
      alert: fisher.alert(),
      bubbles,
      greet: thanksT > 0 ? t().thanks : shopNear ? t().welcome : null,
      ring: fisher.ring(),
    });
    hud.update(state.time, save);
  });

  return () => {
    fisher.reset();
    toWorld({ k: "leave" });
    stopLoop();
    input.destroy();
    emotes.destroy();
    panels.destroy();
    offLang();
  };
}
