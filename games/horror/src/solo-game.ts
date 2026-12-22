import { walkOn } from "@party/fish/slide";
import { createGhost, type Ghost, type GhostEvent } from "./solo-ghost";
import { createHouse, dist, type Door, FAR, type Field, type House, type P, roomAt, type RoomId, type Spot, SPOTS } from "./house";
import { DRAWN, type Drawing, newRun, type Run } from "./puzzle";
import type { HorrorSound } from "./sound";
import { createStory, type Story } from "./solo-story";

/**
 * 공포 방탈출 한 판: 나의 움직임·소리 내기·숨기·뒤지기와 이기고 지는 것. 화면(DOM)은 모르고 hooks 로만 알린다.
 */
/** 조작감 값: 걷기 · 달리기 · 숨찰 때 (px/초), 달릴 수 있는 초, 쉬어 다시 차는 초 */
const WALK = 100;
const RUN_SPEED = 182;
const TIRED = 122;
const RUN_FOR = 4.2;
const REST_FOR = 6;
/** 조이스틱을 이보다 살짝 밀면 제자리에서 돌아보기만 한다 */
const TURN_ONLY = 0.42;
/** 소리가 들리는 거리 (걸어서 가는 길) */
const LOUD = { run: 330, doorRun: 380, door: 80, search: 100, locked: 150, wrong: 330, key: 420 };
const SEARCH_T = 1.1;
const EXIT_T = 3.2;
/** 걸은 거리당 걸음 위상 (게임 crowd.ts 의 STEP) */
const STEP = 0.18;

export type SayKey = "goal" | "locked" | "nothing" | "rusty" | "nopower" | "front" | "hidden" | "found";
export type Input = { dir: P; run: boolean };
export type Hooks = {
  sound: HorrorSound;
  say(k: SayKey, eerie?: boolean): void;
  showDrawing(d: Drawing, gone: boolean): void;
  showFuses(r: Run): void;
  showSafe(r: Run): void;
  closePanel(): void;
  items(): void;
  end(how: "caught" | "out"): void;
};
export type Me = P & {
  /** 보는 각도 · 걸음 */
  ang: number; step: number; stride: number; crouch: number;
  light: boolean; running: boolean; energy: number; tired: boolean;
  hidden: Spot | null;
  /** 뒤지는 중 · 열쇠 돌리는 중 */
  busy: { spot: Spot; t: number; len: number } | null;
};

export type Game = {
  me: Me; run: Run; house: House; ghost: Ghost; story: Story;
  /** 지난 초 · 끝났나 · 귀신까지 걸어서 거리 */
  t: number; over: "caught" | "out" | null; far: number;
  target: Spot | null;
  update(dt: number, input: Input, panel: boolean): void;
  act(): void;
  toggleLight(): void;
  noise(p: P, r: number): void;
  room(): RoomId | null;
  /** 두꺼비집이 붙었다 · 금고가 열렸다 (푸는 창에서) */
  powered(): void; unsafed(): void; buzzed(): void;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function createGame(hooks: Hooks): Game {
  const { sound } = hooks;
  const run = newRun();
  const house = createHouse();
  const me: Me = { x: 112, y: 196, ang: -0.9, step: 0, stride: 0, crouch: 0, light: false, running: false, energy: 1, tired: false, hidden: null, busy: null };
  let map: Field = house.field(me);
  let mapAge = 0;
  let walked = 0;
  let turnClick = 0;
  /** 현관 열쇠를 돌린 만큼 (도망쳤다 와도 이어서 돌린다) */
  let turned = 0;
  let ghostWalk = 0;
  let lastRoom: RoomId = "child";

  const near = (p: P) => clamp(1 - dist(me, p) / 620, 0, 1);
  const pan = (p: P) => clamp((p.x - me.x) / 330, -0.9, 0.9);
  const ghost = createGhost(house, { x: 700, y: 590 }, (e: GhostEvent) => {
    if (e === "suspect") sound.suspect();
    else if (e === "chase") {
      sound.shriek(pan(ghost.g), near(ghost.g));
      hooks.closePanel();
      if (!me.hidden) me.busy = null;
    } else if (e === "catch") finish("caught");
  });

  function finish(how: "caught" | "out"): void {
    if (game.over) return;
    game.over = how;
    hooks.closePanel();
    if (how === "caught") sound.caught();
    else sound.exit();
    hooks.end(how);
  }

  function pickTarget(): Spot | null {
    if (me.hidden) return me.hidden;
    let best: Spot | null = null, bd = FAR;
    for (const s of SPOTS) {
      const d = dist(me, s);
      if (d > s.r || !usable(s)) continue;
      // 쫓길 때는 숨는 곳이 먼저 잡힌다
      const w = d - (s.kind === "hide" && ghost.g.mode === "chase" ? 60 : 0);
      if (w < bd) { bd = w; best = s; }
    }
    return best;
  }
  function usable(s: Spot): boolean {
    switch (s.kind) {
      case "torch": return !run.torch;
      case "search": return !run.opened.has(s.id);
      case "lock": return !run.storeOpen;
      case "fuse": return !run.power;
      case "safe": return !run.safeOpen;
      default: return true;
    }
  }
  function act(): void {
    if (game.over || me.busy) return;
    const s = game.target;
    if (!s) return;
    if (me.hidden) {
      me.hidden = null;
      sound.hide();
      return;
    }
    me.ang = s.id === "lock-store" ? 0 : s.id === "hide-bath" ? Math.PI / 2 : -Math.PI / 2;
    switch (s.kind) {
      case "torch":
        run.torch = true;
        me.light = true;
        sound.pick();
        sound.click();
        story.tookTorch();
        break;
      case "draw":
        sound.paper();
        hooks.showDrawing(run.drawings[s.id], story.gone);
        break;
      case "hide":
        me.hidden = s;
        me.stride = 0;
        sound.hide();
        break;
      case "search":
        me.busy = { spot: s, t: 0, len: SEARCH_T };
        sound.drawer();
        game.noise(me, LOUD.search);
        break;
      case "lock":
        if (run.storeKey) {
          run.storeOpen = true;
          house.unlock("store");
          sound.click();
          sound.pick();
          hooks.items();
        } else refuse("locked");
        break;
      case "fuse": hooks.showFuses(run); break;
      case "safe":
        if (run.power) hooks.showSafe(run);
        else refuse("nopower");
        break;
      case "exit":
        if (run.frontKey) me.busy = { spot: s, t: turned, len: EXIT_T };
        else refuse("locked");
        break;
    }
  }
  function refuse(k: SayKey): void {
    if (k === "locked") { sound.locked(); game.noise(me, LOUD.locked); } else sound.click();
    hooks.say(k);
  }
  function doneBusy(s: Spot): void {
    if (s.kind === "exit") return finish("out");
    run.opened.add(s.id);
    if (run.keyAt !== s.id) return hooks.say("nothing");
    run.storeKey = true;
    sound.pick();
    hooks.items();
    hooks.say("rusty");
  }

  function move(dt: number, input: Input): void {
    const m = Math.hypot(input.dir.x, input.dir.y);
    if (me.busy && m > 0.5) me.busy = null;
    if (me.hidden || me.busy) { me.stride = 0; me.running = false; return; }
    if (m > 0.1) {
      const want = Math.atan2(input.dir.y, input.dir.x);
      const off = Math.atan2(Math.sin(want - me.ang), Math.cos(want - me.ang));
      me.ang += off * (1 - Math.exp(-dt * 11));
    }
    const going = m > TURN_ONLY;
    me.running = going && input.run && !me.tired;
    const speed = me.running ? RUN_SPEED : (me.tired && input.run ? TIRED : WALK) * Math.min(1, m / 0.85);
    const x = me.x, y = me.y;
    if (going) walk(me, { x: input.dir.x / m, y: input.dir.y / m }, speed, dt);
    const d = Math.hypot(me.x - x, me.y - y);
    if (d < 0.3 * speed * dt) me.running = false;
    me.stride += ((d > 0.2 ? 1 : 0) - me.stride) * (1 - Math.exp(-dt * 10));
    const before = Math.floor((me.step - Math.PI / 2) / Math.PI);
    me.step += d * STEP;
    if (Math.floor((me.step - Math.PI / 2) / Math.PI) > before) sound.step(me.running);
    walked += me.running ? d : 0;
    if (walked > 60) { walked = 0; game.noise(me, LOUD.run); }
  }
  function walk(p: P, dir: P, speed: number, dt: number): void {
    walkOn(p, dir, speed, dt, (q) => house.free(q), house.thread);
  }

  const game: Game = {
    me, run, house, ghost, story: undefined as unknown as Story,
    t: 0, over: null, far: FAR, target: null, act,
    room: () => roomAt(me),
    toggleLight(): void {
      if (!run.torch || game.over) return;
      me.light = !me.light;
      sound.click();
    },
    noise(p, r): void { ghost.hear(p, game.far, r); },
    powered(): void { sound.power(); hooks.items(); story.powered(); },
    unsafed(): void { run.frontKey = true; sound.safe(); sound.pick(); hooks.items(); hooks.say("front"); story.tookKey(); },
    buzzed(): void { sound.wrong(); game.noise(me, LOUD.wrong); },
    update(dt, input, panel): void {
      if (game.over) return;
      game.t += dt;
      move(dt, panel ? { dir: { x: 0, y: 0 }, run: false } : input);
      // 숨: 달리면 줄고, 다 쓰면 다시 반쯤 찰 때까지 못 달린다
      me.energy = clamp(me.energy + (me.running ? -dt / RUN_FOR : dt / REST_FOR), 0, 1);
      if (me.energy <= 0) me.tired = true;
      else if (me.energy > 0.5) me.tired = false;
      if (me.busy) {
        me.busy.t += dt;
        if (me.busy.spot.kind === "exit") turned = me.busy.t;
        if (me.busy.spot.kind === "exit" && (turnClick -= dt) <= 0) {
          turnClick = 0.24;
          sound.keyTurn();
          game.noise(me, LOUD.key);
        }
        if (me.busy.t >= me.busy.len) { const { spot } = me.busy; me.busy = null; doneBusy(spot); }
        if (game.over) return;
      }
      const low = me.busy && me.busy.spot.kind === "search" ? 0.55 : 0;
      me.crouch += (low - me.crouch) * (1 - Math.exp(-dt * 12));
      lastRoom = roomAt(me) ?? lastRoom;

      mapAge -= dt;
      if (mapAge <= 0) { mapAge = 0.2; map = house.field(me, map); }
      game.far = house.at(map, ghost.g);

      const look = { x: Math.cos(me.ang), y: Math.sin(me.ang) };
      const moving = Math.hypot(input.dir.x, input.dir.y) > TURN_ONLY && !me.hidden && !panel;
      const g = ghost.g;
      house.moveDoors(dt, [
        { x: me.x, y: me.y, dir: moving ? look : { x: 0, y: 0 }, loud: me.running, who: "me" },
        { x: g.x, y: g.y, dir: g.speed ? g.dir : { x: 0, y: 0 }, loud: g.mode === "chase", who: "ghost" },
      ], onDoor);

      const lit = me.light && !me.hidden;
      const gx = g.x, gy = g.y;
      ghost.update(dt, { x: me.x, y: me.y, dir: look, light: lit, running: me.running, hidden: me.hidden });
      if (game.over) return;
      ghostWalk += Math.hypot(g.x - gx, g.y - gy);
      if (ghostWalk > (g.mode === "chase" ? 34 : 24)) {
        ghostWalk = 0;
        sound.ghostStep(clamp(1 - game.far / 560, 0, 1), pan(g), g.mode === "chase");
      }
      story.update(dt, lastRoom);
      game.target = me.busy ? null : pickTarget();
    },
  };
  function onDoor(d: Door, what: "open" | "close", by: { who: "me" | "ghost"; loud: boolean } | null): void {
    const p = { x: d.gap.x + d.gap.w / 2, y: d.gap.y + d.gap.h / 2 };
    if (what === "close") return sound.doorClose(near(p), pan(p));
    sound.doorOpen(near(p), pan(p), !!by?.loud);
    if (by?.who === "me") game.noise(p, by.loud ? LOUD.doorRun : LOUD.door);
  }
  const story = createStory(game, hooks);
  game.story = story;
  hooks.items();
  return game;
}
/** 그림이 걸린 곳 (그리기용) */
export const HUNG_AT = DRAWN;
