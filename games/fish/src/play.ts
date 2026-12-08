import { Fx, PETALS } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { bugByKey, dayTime } from "./ambient";
import { createBag } from "./bag";
import { createCamera } from "./camera";
import { bragCard, catchCard } from "./cards";
import { itemColor, itemName } from "./catalog";
import { createCostume } from "./costumeui";
import { createCrowd } from "./crowd";
import { record } from "./dex";
import { createDex } from "./dexui";
import { freshSave, ROD_RANGE, type Save } from "./economy";
import { createEmotePicker } from "./emote";
import type { Find } from "./finds";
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
import { castTarget, nearCostume, nearHall, nearShop, SPAWN, walk } from "./world";

const BUBBLE_TIME = 2.6;
const BRAG_GAP = 4;
/** 이만큼 곁에 있는 사람에게 파티 요청 */
const PARTY_R = 70;

/**
 * 마을 (최대 8명, 중간에 들어오고 나갈 수 있다).
 * 물고기·곤충·떨어진 것·하루 시각은 각 기기가 마을 씨앗과 시계로 똑같이 계산한다 (ambient.ts, life.ts).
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
  /** 내 색 (서버가 정한다: 들어올 때 · 옷가게에서 바꿀 때) */
  let myColor = me;
  let lastColors = "";
  const myPos: Vec = { ...SPAWN[me] };
  const crowd = createCrowd();
  let lastDir: Vec = { x: 0, y: 1 };
  let aim: Vec | null = null;
  let kind: ActKind = "none";
  /** 파티 요청할 곁의 사람 (없으면 -1) */
  let mate = -1;
  let bubbles: Bubble[] = [];
  /** 내가 머리 위로 든 것 (자랑 · 잡은 곤충) */
  let myHeld: Held | null = null;
  let sendIn = 0;
  let lastSent = "";
  let bragWait = 0;
  let netWait = 0;
  let pickWait = 0;
  let thanksT = 0;
  let time = 0;
  let seen: { fish: Shadow[]; bugs: Bug[]; finds: Find[] } = { fish: [], bugs: [], finds: [] };
  let camera = createCamera(myPos);

  const posOf = (seat: number) => crowd.pos(seat) ?? myPos;
  const colorOf = (seat: number) => (seat === me ? myColor : (players[seat]?.color ?? seat));
  /** 자리마다 색이 바뀌었으면 메인 화면(파티 줄)과 옷가게에 알린다 */
  const tellColors = () => {
    const c = Array.from({ length: MAX_PLAYERS }, (_, s) => colorOf(s));
    const key = c.join();
    if (key === lastColors) return;
    lastColors = key;
    gc.town?.colors(c);
    costume.refresh();
  };
  const bubble = (who: number, text: string, color: string, time = BUBBLE_TIME) => {
    bubbles = bubbles.filter((b) => b.who !== who);
    bubbles.push({ who, text, color, t: time });
  };
  const label = (c: Catch, mark = "") => `${itemName(c)} ${c.size}cm${mark}`;

  const hud = createHud(v);
  const panels = createPanels([v.bagPanel, v.shopPanel, v.costumePanel, v.dexPanel]);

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
  const shop = createShop(v, save, panels, {
    sell: (picks) => toWorld({ k: "sell", picks }),
    buy: (g) => toWorld({ k: "buy", g }),
    thanks: () => (thanksT = 1.6),
  });
  const costume = createCostume(v, save, panels, {
    mine: () => myColor,
    taken: () => players.flatMap((p, s) => (p && s !== me ? [p.color] : [])),
  }, {
    buy: (g) => toWorld({ k: "buy", g }),
    color: (color) => toWorld({ k: "color", color }),
    hair: (hair) => toWorld({ k: "hair", hair }),
    dress: (outfit) => toWorld({ k: "dress", outfit }),
    wear: (hat) => toWorld({ k: "wear", hat }),
  });
  const dex = createDex(v, panels);
  const emotes = createEmotePicker(v.emoteBtn, v.emotePop, (e) => {
    crowd.emote(me, e);
    gc.send({ k: "emote", e } satisfies NetMsg);
  });

  /** 서버가 준 저장으로 바꾸고 화면을 다시 */
  const setSave = (s: Save) => {
    // 고른 색이 바뀜 = 옷가게에서 바꾼 게 받아들여짐
    if (s.color >= 0 && s.color !== save.color) myColor = s.color;
    Object.assign(save, s);
    hud.update(dayTime(life.clock()), save);
    bag.refresh();
    shop.refresh();
    costume.refresh();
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

  /** 발밑의 것 줍기 (주웠는지는 서버가) */
  const pick = () => {
    const f = life.findNear(seen.finds, myPos);
    if (!f) return;
    pickWait = 0.4;
    toWorld({ k: "pick", key: f.key });
  };

  /** 곁에서 파티 요청할 수 있는 가장 가까운 사람 (파티가 없거나 내가 파티장일 때) */
  const mateNear = (): number => {
    const party = gc.town?.party();
    if (!party || (party.length && party[0] !== me)) return -1;
    let best = -1;
    let bd = PARTY_R;
    players.forEach((p, s) => {
      const at = crowd.pos(s);
      if (!p || !at || s === me || party.includes(s)) return;
      const d = Math.hypot(at.x - myPos.x, at.y - myPos.y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    });
    return best;
  };

  const act = () => {
    if (panels.current() || !ready) return;
    if (kind === "pick") return pick();
    if (kind === "net") return swing();
    if (kind === "party") return gc.town?.invite(mate);
    if (kind === "hall") return gc.town?.openHall();
    if (fisher.press(myPos, aim)) return;
    if (kind === "shop") shop.open();
    else if (kind === "costume") costume.open();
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
      if (c.bug || c.find) myHeld = { ...c, from: { ...(from ?? p) }, k: from ? 0 : 1, t: 1.8 };
    } else crowd.hold(who, { ...c, from: { ...(from ?? p) }, k: from ? 0 : 1, t: 2 });
  }

  function onWorld(m: WorldOut) {
    if (m.k === "hello") {
      life.sync(m);
      players.fill(null);
      for (const o of m.players) players[o.s] = o.p;
      ready = true;
      lastSent = "";
      // 서버가 정한 내 자리 (다시 들어오면 있던 곳)
      myPos.x = m.p.x;
      myPos.y = m.p.y;
      camera = createCamera(myPos);
      setSave(m.save);
      myColor = m.color;
      tellColors();
      const old = m.fresh ? takeOldSave() : null;
      if (old) {
        importing = true;
        toWorld({ k: "import", save: old });
      }
    } else if (m.k === "rejoin") toWorld({ k: "join" });
    else if (m.k === "me") {
      players[m.s] = m.p;
      tellColors();
    } else if (m.k === "out") {
      players[m.s] = null;
      tellColors();
    }
    else if (m.k === "pos") {
      myPos.x = m.p.x;
      myPos.y = m.p.y;
    } else if (m.k === "save") {
      if (importing) {
        importing = false;
        dropOldSave();
      }
      setSave(m.save);
      tellColors();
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
    } else if (m.k === "found") {
      // 땅에서 머리 위로 (주운 자리에서 날아오른다)
      const f = seen.finds.find((x) => x.key === m.key);
      life.caught(m.key);
      caughtBy(m.who, { sp: m.sp, size: m.size, find: true }, f ? { x: f.x, y: f.y } : null);
    } else if (m.k === "no") {
      // 옷가게·상점에서 안 됨 (색을 누가 먼저 가져감 등): 창만 다시
      if (m.why === "bad" && !m.key) return costume.refresh();
      // 떨어진 것: 이미 없으면 내 화면에서도 치운다 (도망간 게 아니라 글자는 가방 꽉일 때만)
      if (m.key?.startsWith("p:")) {
        if (m.why === "gone") life.caught(m.key);
        if (m.why === "full") fx.float(myPos.x, myPos.y - 40, t().act_full, "#ffd1e3");
        return;
      }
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
      bragCard(v.toasts, colorOf(from), m.c, () => gc.send({ k: "cheer" } satisfies NetMsg, from));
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
    pickWait = Math.max(0, pickWait - dt);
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

    // 행동 버튼: 가게·게임장·옷가게 앞, 발밑에 떨어진 게 있으면 줍기, 곤충이 곁에 있으면 잡기, 사람 곁이면 파티 요청, 물가면 던지기 (보는 쪽 물)
    const shopNear = nearShop(myPos);
    const hallNear = !!gc.town && nearHall(myPos);
    const costumeNear = nearCostume(myPos);
    const free = ready && !fisher.busy() && !shopNear && !hallNear && !costumeNear;
    aim = free ? castTarget(myPos, lastDir, CAST_THROW + ROD_RANGE * save.rod) : null;
    mate = free ? mateNear() : -1;
    const spot = shopNear ? "shop" : hallNear ? "hall" : costumeNear ? "costume" : null;
    const findHere = free && !!life.findNear(f.finds, myPos);
    kind = netWait > 0 || pickWait > 0 || !ready ? "busy" : fisher.act(aim, spot, findHere, free && !!life.bugNear(f.bugs, myPos), mate >= 0);
    hud.setAct(kind);

    // 내 캐릭터: 바뀌었을 때만, 초당 SEND_HZ 번까지
    const mine: Player = { x: Math.round(myPos.x), y: Math.round(myPos.y), bob, hat: save.hat, hair: save.hair, outfit: save.outfit, color: myColor, fk: life.target() };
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
    // 그리는 건 실제 위치 (보낸 값은 반올림이라 그대로 그리면 눈이 떨린다)
    const chars = crowd.update(players, me, { ...mine, x: myPos.x, y: myPos.y }, fisher.shownBob(), fisher.held() ?? myHeld, dt);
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
      finds: f.finds,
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
      pick: kind === "party" ? mate : null,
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
