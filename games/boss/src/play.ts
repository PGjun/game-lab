import { BLOB_R, Fx, toWorld, updateLook } from "@party/art";
import { startLoop } from "@party/core";
import { applyTexts, onLangChange, type GameContext } from "@party/ui";
import { applyEvent } from "./fx";
import { createHud, HERO_CD, isHeroAct, type Act, type HeroAct, type HeroCool } from "./hud";
import { createInput } from "./input";
import { draw, fit, type SwingMark } from "./render";
import {
  bossAct, cutSpikes, findSpike, hurtHero, keepIn, moveBoss, moveHero, moveSpikes, newState, norm, raiseShield,
  skillReady, spikesInReach, step, swing, swingHits, touchingBoss,
} from "./sim";
import { t } from "./texts";
import {
  CHARGE_GO, CHARGE_WIND, HURT_INV, KNOCKBACK, ROLL_TIME, SEND_HZ, SHIELD_TIME, SKILLS, SLAM_R, SLAM_WIND,
  SPIN_REACH, SWING_REACH, heroOf, type GameEvent, type NetMsg, type Skill, type State, type Vec,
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
  const hc: HeroCool = { swing: 0, roll: 0, spin: 0, shield: 0 };
  let shieldT = 0;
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

  /** 방패로 막음: 가시는 없애고, 몸은 밀려나기만 */
  const block = (from: Vec, spikeId?: number) => {
    fx.burst(myPos.x, myPos.y, ["#7cc8ff", "#ffffff"], 10);
    if (spikeId !== undefined) {
      spent.add(spikeId);
      if (host) cutSpikes(state, [spikeId]);
      else gc.send({ k: "cut", ids: [spikeId] } satisfies NetMsg);
      return;
    }
    const d = norm({ x: myPos.x - from.x, y: myPos.y - from.y });
    myPos.x += d.x * KNOCKBACK;
    myPos.y += d.y * KNOCKBACK;
    keepIn(myPos, BLOB_R);
  };

  const onEvent = (e: GameEvent) => {
    applyEvent(fx, e);
    if (e.e === "swing" && !isHero()) swings.push({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, life: 1 });
    else if (e.e === "spin" && !isHero()) swings.push({ x: e.x, y: e.y, dx: 0, dy: 0, life: 1, spin: true });
    else if (e.e === "bossHit" || e.e === "bossDown") bossFlash = 0.12;
    else if (e.e === "slam" && canBeHurt() && Math.hypot(myPos.x - e.x, myPos.y - e.y) < SLAM_R + BLOB_R * 0.5) {
      if (shieldT > 0) block(e);
      else hurt(e);
    }
  };
  function emit(ev: GameEvent[]) {
    pending.push(...ev);
    ev.forEach(onEvent);
  }

  /** 용사 기술 (맞혔는지·쳐낸 가시는 내 화면에서 정한다) */
  const heroAct = (a: HeroAct) => {
    hc[a] = HERO_CD[a];
    if (a === "roll") {
      rollDir = { ...lastDir };
      rollT = ROLL_TIME;
      fx.burst(myPos.x, myPos.y, ["#ffffff", "#86dbad"], 10);
      return;
    }
    if (a === "shield") {
      shieldT = SHIELD_TIME;
      if (host) raiseShield(state);
      else gc.send({ k: "shield" } satisfies NetMsg);
      return;
    }
    const spin = a === "spin";
    const dir = norm({ x: otherShown.x - myPos.x, y: otherShown.y - myPos.y });
    const reach = spin ? SPIN_REACH : SWING_REACH;
    const hit = swingHits(myPos, otherShown, reach);
    const cut = spikesInReach(state.spikes, myPos, reach + 16, spin ? undefined : dir).filter((id) => !spent.has(id));
    cut.forEach((id) => spent.add(id));
    swings.push({ x: myPos.x, y: myPos.y, dx: dir.x, dy: dir.y, life: 1, spin });
    if (host) emit(swing(state, a, hit, dir, cut));
    else gc.send({ k: "swing", kind: a, hit, dx: dir.x, dy: dir.y, cut } satisfies NetMsg);
  };

  const doAct = (a: Act, aimAt?: { clientX: number; clientY: number }) => {
    if (!playing()) return;
    if (isHeroAct(a)) {
      if (isHero() && hc[a] <= 0) heroAct(a);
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
        if (guestHero) emit(swing(state, m.kind, m.hit, { x: m.dx, y: m.dy }, m.cut));
      } else if (m.k === "shield") {
        if (guestHero) raiseShield(state);
      } else if (m.k === "cut") {
        if (guestHero) cutSpikes(state, m.ids);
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
    hc.swing = hc.roll = hc.spin = hc.shield = 0;
    rollT = localInv = lockT = chargeT = shieldT = 0;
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
    for (const a of Object.keys(hc) as HeroAct[]) hc[a] = Math.max(0, hc[a] - dt);
    shieldT = Math.max(0, shieldT - dt);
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
      const touch = !sp && touchingBoss(myPos, otherShown);
      if (sp) (shieldT > 0 ? block : hurt)(sp, sp.id);
      else if (touch) (shieldT > 0 ? block : hurt)(otherShown);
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
      shield: isHero() ? shieldT > 0 : state.shield > 0,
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
