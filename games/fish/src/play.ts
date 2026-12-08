import { Fx, PETALS } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { bugByKey, dayTime } from "./ambient";
import { createBag } from "./bag";
import { createCamera } from "./camera";
import { bragCard, catchCard } from "./cards";
import { itemColor, itemName } from "./catalog";
import { createCrowd } from "./crowd";
import { record } from "./dex";
import { createDex } from "./dexui";
import { freshSave, ROD_RANGE, type Save } from "./economy";
import { createEmotePicker } from "./emote";
import { createFisher } from "./fisher";
import { createHud, type ActKind } from "./hud";
import { createInput } from "./input";
import { createLife } from "./life";
import { createPanels } from "./panels";
import { draw, type Bubble, type Held } from "./render";
import { dropOldSave, takeOldSave } from "./save";
import { createShop } from "./shopui";
import { t } from "./texts";
import {
  CAST_THROW, MAX_PLAYERS, SEND_HZ, SWING_TIME, WALK_SPEED,
  type Bug, type Catch, type NetMsg, type Player, type Shadow, type Vec, type WorldIn, type WorldOut,
} from "./types";
import { buildView } from "./view";
import { castTarget, nearShop, SPAWN, walk } from "./world";

const BUBBLE_TIME = 2.6;
const BRAG_GAP = 4;

/**
 * 마을 (최대 8명, 중간에 들어오고 나갈 수 있다).
 * 물고기·곤충·하루 시각은 각 기기가 마을 씨앗과 시계로 똑같이 계산한다 (ambient.ts, life.ts).
 * 방 서버(village.ts)는 위치를 넘겨 주고, "잡았다"를 확인해 가방에 넣고, 돈·상점을 셈한다 (저장도 서버).
 * 내 캐릭터·찌·입질·원 맞추기는 내 화면에서. 자랑·하트·감정 표현은 사람끼리 바로 주고받는다.
 */
export function startFish(gc: GameContext): () => void {
  const v = buildView(gc.root);
  const ctx = v.canvas.getContext("2d")!;
  const fx = new Fx();
  const me = gc.me;
  const toWorld = (m: WorldIn) => gc.world.send(m);

  /** 서버가 보내 준 내 저장 (첫 소식 전에는 빈 것) */
  const save: Save = freshSave();
  let ready = false;
  /** 예전 기기 저장을 옮기는 중 (서버 답이 오면 지운다) */
  let importing = false;
  const life = createLife();
  const players: (Player | null)[] = Array(MAX_PLAYERS).fill(null);
  const myPos: Vec = { ...SPAWN[me] };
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
  let seen: { fish: Shadow[]; bugs: Bug[] } = { fish: [], bugs: [] };
  const camera = createCamera(myPos);

  const posOf = (seat: number) => crowd.pos(seat) ?? myPos;
  const bubble = (who: number, text: string, color: string, time = BUBBLE_TIME) => {
    bubbles = bubbles.filter((b) => b.who !== who);
    bubbles.push({ who, text, color, t: time });
  };
  const label = (c: Catch, mark = "") => `${itemName(c)} ${c.size}cm${mark}`;

  const hud = createHud(v);
  const panels = createPanels([v.bagPanel, v.shopPanel, v.dexPanel]);

  const fisher = createFisher({
    save,
    fx,
    caught: (key) => {
      life.caught(key);
      toWorld({ k: "catch", key });
    },
    lost: (key) => life.lost(key, life.clock()),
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
  const bag = createBag(v, save, panels, { brag, release: (i) => toWorld({ k: "release", i }) });
  const shop = createShop(v, save, me, panels, {
    sell: (picks) => toWorld({ k: "sell", picks }),
    buy: (g) => toWorld({ k: "buy", g }),
    wear: (hat) => toWorld({ k: "wear", hat }),
    thanks: () => (thanksT = 1.6),
  });
  const dex = createDex(v, panels);
  const emotes = createEmotePicker(v.emoteBtn, v.emotePop, (e) => {
    crowd.emote(me, e);
    gc.send({ k: "emote", e } satisfies NetMsg);
  });

  /** 서버가 준 저장으로 바꾸고 화면을 다시 */
  const setSave = (s: Save) => {
    Object.assign(save, s);
    hud.update(dayTime(life.clock()), save);
    bag.refresh();
    shop.refresh();
  };

  /** 잠자리채: 가장 가까운 곤충 쪽으로 휘두른다 (잡혔는지는 서버가) */
  const swing = () => {
    const b = life.bugNear(seen.bugs, myPos);
    if (!b) return;
    const d = Math.hypot(b.x - myPos.x, b.y - myPos.y) || 1;
    const dir = { x: (b.x - myPos.x) / d, y: (b.y - myPos.y) / d };
    lastDir = dir;
    netWait = SWING_TIME;
    crowd.swing(me, dir);
    toWorld({ k: "net", key: b.key });
  };

  const act = () => {
    if (panels.current() || !ready) return;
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

  /** 누가 잡음: 머리 위 말풍선·꽃잎, 나면 카드와 도감 */
  function caughtBy(who: number, c: Catch, from: Vec | null) {
    bubble(who, label(c), itemColor(c));
    const p = posOf(who);
    fx.burst(p.x, p.y - 30, [...PETALS, itemColor(c)], 14);
    if (who === me) {
      const { isNew, isBest } = record(c);
      catchCard(v.toasts, c, isNew, isBest);
      if (c.bug) myHeld = { ...c, from: { ...p }, k: 1, t: 1.8 };
    } else crowd.hold(who, { ...c, from: { ...(from ?? p) }, k: from ? 0 : 1, t: 2 });
  }

  function onWorld(m: WorldOut) {
    if (m.k === "hello") {
      life.sync(m);
      players.fill(null);
      for (const o of m.players) players[o.s] = o.p;
      ready = true;
      lastSent = "";
      setSave(m.save);
      const old = m.fresh ? takeOldSave() : null;
      if (old) {
        importing = true;
        toWorld({ k: "import", save: old });
      }
    } else if (m.k === "rejoin") toWorld({ k: "join" });
    else if (m.k === "me") players[m.s] = m.p;
    else if (m.k === "out") players[m.s] = null;
    else if (m.k === "pos") {
      myPos.x = m.p.x;
      myPos.y = m.p.y;
    } else if (m.k === "save") {
      if (importing) {
        importing = false;
        dropOldSave();
      }
      setSave(m.save);
    } else if (m.k === "caught") {
      life.caught(m.key);
      caughtBy(m.who, { sp: m.sp, size: m.size }, players[m.who]?.bob ?? null);
    } else if (m.k === "bugged") {
      life.caught(m.key);
      if (m.who !== me) {
        // 잡은 사람이 그 곤충 쪽으로 휘두른 모습
        const b = bugByKey(life.seedOf(), m.key, life.clock());
        const p = posOf(m.who);
        if (b) {
          const d = Math.hypot(b.x - p.x, b.y - p.y) || 1;
          crowd.swing(m.who, { x: (b.x - p.x) / d, y: (b.y - p.y) / d });
        }
      }
      caughtBy(m.who, { sp: m.sp, size: m.size, bug: true }, null);
    } else if (m.k === "no") {
      const b = m.key ? seen.bugs.find((x) => x.key === m.key) : null;
      if (b) life.flee(b, myPos, life.clock());
      fx.float(myPos.x, myPos.y - 40, m.why === "full" ? t().act_full : t().fled, "#ffd1e3");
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
  gc.world.onMessage((data) => onWorld(data as WorldOut));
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

    // 마을: 같이 보는 물고기·곤충 + 내 화면에서만 생기는 일 (내 찌를 문 물고기)
    const clock = life.clock();
    const bob = fisher.bob();
    const f = life.frame(clock, dt, me, players, myPos, bob, fisher.waiting(), save.bait > 0);
    seen = f;
    if (f.bite) fisher.bite(f.bite);

    // 행동 버튼: 곤충이 곁에 있으면 잡기, 물가면 던지기 (보는 쪽 물)
    const shopNear = nearShop(myPos);
    const free = ready && !fisher.busy() && !shopNear;
    aim = free ? castTarget(myPos, lastDir, CAST_THROW + ROD_RANGE * save.rod) : null;
    kind = netWait > 0 || !ready ? "busy" : fisher.act(aim, shopNear, free && !!life.bugNear(f.bugs, myPos));
    hud.setAct(kind);

    // 내 캐릭터: 바뀌었을 때만, 초당 SEND_HZ 번까지
    const mine: Player = { x: Math.round(myPos.x), y: Math.round(myPos.y), bob, hat: save.hat, fk: life.target() };
    sendIn -= dt;
    if (ready && sendIn <= 0) {
      const key = JSON.stringify(mine);
      if (key !== lastSent) {
        sendIn = 1 / SEND_HZ;
        lastSent = key;
        toWorld({ k: "me", p: mine });
      }
    }

    if (myHeld) {
      myHeld.k += dt / 0.45;
      if ((myHeld.t -= dt) <= 0) myHeld = null;
    }
    const chars = crowd.update(players, me, mine, fisher.shownBob(), fisher.held() ?? myHeld, dt);
    for (const b of bubbles) b.t -= dt;
    bubbles = bubbles.filter((b) => b.t > 0);

    fx.update(dt);
    const focus = bob ? { x: (myPos.x * 2 + bob.x) / 3, y: (myPos.y * 2 + bob.y) / 3 } : myPos;
    const cam = camera(v.canvas, focus, dt);
    const day = dayTime(clock);
    draw(ctx, {
      time: day,
      fish: f.fish,
      bugs: f.bugs,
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
    hud.update(day, save);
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
