import { BLOB_R, Fx, toWorld, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { applyEvent } from "./fx";
import { createHud, type Act } from "./hud";
import { createInput } from "./input";
import { draw, fit, type SwingMark } from "./render";
import {
  bossAct, findSpike, hurtHero, keepIn, moveBoss, moveHero, moveSpikes, newState, norm, skillReady, step, swing,
  swingHits, touchingBoss,
} from "./sim";
import { t } from "./texts";
import {
  CHARGE_GO, CHARGE_WIND, HURT_INV, KNOCKBACK, ROLL_CD, ROLL_TIME, SEND_HZ, SKILLS, SLAM_R, SLAM_WIND, SWING_CD,
  SWING_REACH, heroOf, type GameEvent, type NetMsg, type Skill, type State, type Vec,
} from "./types";
import { buildView } from "./view";

/**
 * 방장: 게임을 계산하고 상태를 보낸다.
 * 손님: 내 캐릭터는 바로 움직이고 위치만 보낸다.
 * 맞았는지(용사가 맞음, 용사가 보스를 벰)는 용사 화면에서 정한다 (보이는 대로).
 */
export function startBoss(gc: GameContext): () => void {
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
  let lastDir: Vec = { x: 0, y: -1 };
  // 용사 (내 화면에서만)
  const hc = { swing: 0, roll: 0 };
  let rollT = 0;
  let rollDir: Vec = { x: 0, y: -1 };
  let localInv = 0;
  const spent = new Set<number>();
  // 보스 (내 화면에서만): 내려찍기 동안 멈춤, 돌진
  let lockT = 0;
  let chargeT = 0;
  let chargeDir: Vec = { x: 0, y: 1 };
  const guard: Record<Skill, number> = { shot: 0, slam: 0, charge: 0, burst: 0 };
  // 화면 효과
  let swings: SwingMark[] = [];
  let bossFlash = 0;
  let look: Vec = { x: 0, y: 0 };
  let prevHero: Vec = { ...myPos };

  const isHero = () => heroOf(state.round) === me;
  const playing = () => state.phase === "play";
  const canBeHurt = () => isHero() && playing() && rollT <= 0 && localInv <= 0 && state.heroInv <= 0;

  /** 용사가 맞음: 밀려나고, 방장에게 알림 */
  const hurt = (from: Vec, spikeId?: number) => {
    if (host) {
      const ev = hurtHero(state, spikeId);
      if (!ev.length) return;
      emit(ev);
    } else {
      if (spikeId !== undefined) spent.add(spikeId);
      localInv = HURT_INV;
      gc.send({ k: "hurt", id: spikeId } satisfies NetMsg);
    }
    const d = norm({ x: myPos.x - from.x, y: myPos.y - from.y });
    myPos.x += d.x * KNOCKBACK;
    myPos.y += d.y * KNOCKBACK;
    keepIn(myPos, BLOB_R);
  };

  const onEvent = (e: GameEvent) => {
    applyEvent(fx, e);
    if (e.e === "swing" && !isHero()) swings.push({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, life: 1 });
    else if (e.e === "bossHit" || e.e === "bossDown") bossFlash = 0.12;
    else if (e.e === "slam" && canBeHurt() && Math.hypot(myPos.x - e.x, myPos.y - e.y) < SLAM_R + BLOB_R * 0.5) {
      hurt(e);
    }
  };
  function emit(ev: GameEvent[]) {
    pending.push(...ev);
    ev.forEach(onEvent);
  }

  const doAct = (a: Act, aimAt?: { clientX: number; clientY: number }) => {
    if (!playing()) return;
    if (a === "swing" || a === "roll") {
      if (!isHero() || hc[a] > 0) return;
      if (a === "roll") {
        rollDir = { ...lastDir };
        rollT = ROLL_TIME;
        hc.roll = ROLL_CD;
        fx.burst(myPos.x, myPos.y, ["#ffffff", "#86dbad"], 10);
        return;
      }
      hc.swing = SWING_CD;
      const dir = norm({ x: otherShown.x - myPos.x, y: otherShown.y - myPos.y });
      const hit = swingHits(myPos, otherShown, SWING_REACH);
      swings.push({ x: myPos.x, y: myPos.y, dx: dir.x, dy: dir.y, life: 1 });
      if (host) emit(swing(state, hit, dir));
      else gc.send({ k: "swing", hit, dx: dir.x, dy: dir.y } satisfies NetMsg);
      return;
    }
    // 보스 기술
    if (isHero() || lockT > 0 || chargeT > 0 || guard[a] > 0 || !skillReady(state, a)) return;
    const target = aimAt ? toWorld(v.canvas, view, aimAt.clientX, aimAt.clientY) : otherShown;
    const aim = norm({ x: target.x - myPos.x, y: target.y - myPos.y });
    guard[a] = 0.4;
    if (a === "slam") lockT = SLAM_WIND;
    if (a === "charge") {
      chargeT = CHARGE_WIND + CHARGE_GO;
      chargeDir = aim;
    }
    if (host) emit(bossAct(state, a, aim));
    else gc.send({ k: "act", a, dx: aim.x, dy: aim.y } satisfies NetMsg);
  };

  const hud = createHud(v, (a) => doAct(a));
  const input = createInput(v.canvas, () => (isHero() ? "hero" : "boss"), doAct);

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
      const guestHero = heroOf(state.round) === 1;
      if (m.k === "pos") {
        if (playing()) guestPos = { x: m.x, y: m.y };
      } else if (m.k === "act") {
        if (!guestHero) emit(bossAct(state, m.a, { x: m.dx, y: m.dy }));
      } else if (m.k === "swing") {
        if (guestHero) emit(swing(state, m.hit, { x: m.dx, y: m.dy }));
      } else if (m.k === "hurt") {
        if (guestHero) emit(hurtHero(state, m.id));
      } else if (m.k === "restart") restart();
    } else if (m.k === "st") {
      state = m.s;
      m.ev.forEach(onEvent);
    }
  });

  /** 새 판이 시작되면 내 위치·타이머 등을 처음으로 */
  const syncRound = () => {
    const key = `${state.game}:${state.round}`;
    if (key === roundKey) return;
    roundKey = key;
    myPos = { ...state.players[me] };
    otherShown = { ...state.players[other] };
    guestPos = { ...state.players[1] };
    hc.swing = hc.roll = rollT = localInv = lockT = chargeT = 0;
    for (const a of SKILLS) guard[a] = 0;
    spent.clear();
    swings = [];
    fx.clear();
  };

  const stopLoop = startLoop((dt) => {
    time += dt;
    view = fit(v.canvas);
    syncRound();

    // 타이머
    hc.swing = Math.max(0, hc.swing - dt);
    hc.roll = Math.max(0, hc.roll - dt);
    rollT = Math.max(0, rollT - dt);
    localInv = Math.max(0, localInv - dt);
    lockT = Math.max(0, lockT - dt);
    chargeT = Math.max(0, chargeT - dt);
    for (const a of SKILLS) guard[a] = Math.max(0, guard[a] - dt);
    bossFlash = Math.max(0, bossFlash - dt);
    for (const w of swings) w.life -= dt * 6;
    swings = swings.filter((w) => w.life > 0);

    // 내 캐릭터
    if (playing()) {
      const dir = input.readDir();
      if (dir.x || dir.y) lastDir = norm(dir);
      if (isHero()) moveHero(myPos, dir, rollT > 0 ? rollDir : null, dt);
      else if (lockT <= 0 && chargeT <= CHARGE_GO) moveBoss(myPos, dir, chargeT > 0 ? chargeDir : null, dt);
    }

    // 방장: 계산 / 손님: 가시·예고 미리 움직이기
    if (host) {
      state.players[0] = { ...myPos };
      state.players[1] = { ...guestPos };
      emit(step(state, dt));
      syncRound();
    } else if (playing()) {
      moveSpikes(state.spikes, dt);
      if (state.slam) state.slam.t -= dt;
      if (state.charge) state.charge.t -= dt;
    }

    // 상대는 부드럽게
    const k = 1 - Math.exp(-dt * 15);
    const target = state.players[other];
    otherShown.x += (target.x - otherShown.x) * k;
    otherShown.y += (target.y - otherShown.y) * k;

    // 용사: 내 화면에서 맞았는지
    if (canBeHurt()) {
      const sp = findSpike(state.spikes, myPos, spent);
      if (sp) hurt(sp, sp.id);
      else if (touchingBoss(myPos, otherShown)) hurt(otherShown);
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

    const players: [Vec, Vec] = me === 0 ? [myPos, otherShown] : [otherShown, myPos];
    const shown: State = { ...state, players };
    const h = heroOf(state.round);
    const hero = players[h];
    const boss = players[1 - h];
    look = updateLook(look, prevHero, hero);
    prevHero = { ...hero };

    fx.update(dt);
    draw(ctx, view, {
      s: shown,
      spikes: spent.size ? state.spikes.filter((s) => !spent.has(s.id)) : state.spikes,
      me,
      t: time,
      fx,
      look,
      face: norm({ x: boss.x - hero.x, y: boss.y - hero.y }),
      blink: Math.max(state.heroInv, isHero() ? localInv : 0),
      bossFlash: bossFlash > 0,
      swings,
    });
    hud.update(shown, me, hc);
  });

  return () => {
    stopLoop();
    input.destroy();
    offLang();
  };
}
