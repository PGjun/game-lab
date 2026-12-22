import { walkOn } from "@party/fish/slide";
import { createGhost, type Ghost, type GhostEvent, type Mode, MODES } from "./coop-ghost";
import {
  cellOf, type Deed, doDeed, FREE_T, heldIn, lockUp, loose, type News, type Pose, powered, present, RAGE_AFTER, settle, type Shared, startOf, TURN_T, WAKE_AFTER,
} from "./coop-run";
import { type CoopStory, createCoopStory } from "./coop-story";
import { cleanWords, type Word } from "./coop-words";
import { createHouse, dist, type Door, FAR, type Field, type House, type P, roomAt, type RoomId, type Spot, SPOTS } from "./house";
import type { Drawing } from "./puzzle";
import type { HorrorSound } from "./sound";

/**
 * 같이 하는 한 판. 걷기·숨기는 저마다 제 기기에서 셈해 알리고, 귀신과 모두에게 같은 것(Shared)은 앞장 기기 하나가 맡는다.
 * 앞장이 나가거나 조용해지면(폰에서 다른 앱) 다음 사람이 이어받는다: 큰 term 이 이긴다. 화면(DOM)은 모르고 hooks 로만 알린다.
 */
/** 조작감 값 (혼자 하는 것과 같다): 걷기 · 달리기 · 숨찰 때 (px/초), 달릴 수 있는 초, 쉬어 다시 차는 초 */
const WALK = 100;
const RUN_SPEED = 182;
const TIRED = 122;
const RUN_FOR = 4.2;
const REST_FOR = 6;
/** 조이스틱을 이보다 살짝 밀면 제자리에서 돌아보기만 한다 */
const TURN_ONLY = 0.42;
/** 소리가 들리는 거리 (걸어서 가는 길) */
const LOUD = { run: 330, doorRun: 380, door: 80, search: 100, locked: 150, wrong: 360, key: 460, free: 300, knock: 260, radio: 120, power: 540 };
const SEARCH_T = 1.1;
/** 걸은 거리당 걸음 위상 (게임 crowd.ts 의 STEP) */
const STEP = 0.18;
/** 보내는 간격 · 안 바뀌어도 살아 있다고 알리는 간격 · 이만큼 조용하면 앞장을 이어받는다 (초) */
const SEND = 0.1;
const ALIVE = 1;
const QUIET = 3;
/** 무전 · 두드리기를 다시 하기까지 */
const SAY_GAP = 0.6;
const KNOCK_GAP = 0.8;
/** 손잡이를 당기고 울리는 소리가 나기까지 */
const HUM_AFTER = 2.2;
/** 가둔 뒤 귀신이 사라져 있는 초 · 갇힌 사람 목소리를 흉내 내기까지 */
const REST = 7;
const MIMIC = 17;
/** 귀신이 나타날 수 있는 곳 */
const LAIRS: readonly P[] = [{ x: 430, y: 400 }, { x: 740, y: 590 }, { x: 700, y: 200 }, { x: 240, y: 600 }, { x: 60, y: 400 }];

export type SayKey = "goal" | "locked" | "nothing" | "handle" | "nohandle" | "nopower" | "front" | "caged" | "freed" | "opened" | "hidden" | "found";
export type Input = { dir: P; run: boolean };
/** 방 연결 (@party/net 의 Room 이 이 모양이다) */
export type Wire = { readonly seat: number; send(data: unknown, to?: number | number[]): void };
export type GhostView = P & { face: P; mode: Mode; sus: number; target: number; angry: boolean; moving: boolean };
type GhostPack = [x: number, y: number, face: number, mode: number, sus: number, target: number, bits: number];
type PosePack = [x: number, y: number, ang: number, bits: number, spot: number];
export type Packet =
  | { k: "m"; r: number; m: PosePack; term: number; c?: number; g?: GhostPack; turn?: number }
  | { k: "s"; r: number; term: number; c: number; s: Shared; n?: [News, number] }
  | { k: "do"; r: number; d: Deed }
  | { k: "gh"; r: number; term: number; e: GhostEvent; w: number }
  | { k: "say"; r: number; w: Word[]; as?: number }
  | { k: "knock"; r: number };

export type Hooks = {
  sound: HorrorSound;
  say(k: SayKey, eerie?: boolean): void;
  /** 무전이 왔다 (내가 보낸 것도). fake: 귀신이 흉내 낸 것 */
  radio(from: number, words: Word[], fake: boolean): void;
  showPlan(candles: boolean[]): void;
  showDrawing(d: Drawing, gone: boolean): void;
  showFuses(): void;
  showSafe(): void;
  closePanel(): void;
  /** 판이 바뀌었다 (열린 창·지닌 것·친구 표시를 다시) */
  changed(news: News | null, who: number): void;
  caught(first: boolean): void;
  end(): void;
};
export type Me = P & {
  ang: number; step: number; stride: number; crouch: number;
  light: boolean; running: boolean; moving: boolean; energy: number; tired: boolean;
  hidden: Spot | null;
  /** 하는 중: 뒤지기·구하기는 len 초, 손잡이·현관 열쇠는 놓을 때까지(Infinity) */
  busy: { spot: Spot; t: number; len: number } | null;
  /** 갇혀서 귀신의 눈으로 보는 중 */
  eyes: boolean;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export type Coop = ReturnType<typeof createCoop>;
export function createCoop(wire: Wire, hooks: Hooks, round: number, first: Shared, firstLead: number) {
  const { sound } = hooks;
  const seat = wire.seat;
  const house: House = createHouse();
  const me: Me = {
    ...startOf(first.seats.indexOf(seat)), ang: Math.PI / 2, step: 0, stride: 0, crouch: 0, light: true, running: false, moving: false, energy: 1, tired: false,
    hidden: null, busy: null, eyes: false,
  };
  /** 남들의 받은 모습 (이음새 없이 보이게 잇는 것은 그리기 쪽) */
  const friends = new Map<number, Pose>();
  first.seats.forEach((w, i) => { if (w !== seat) friends.set(w, { ...startOf(i), ang: Math.PI / 2, light: true, running: false, moving: false, hidden: null, busy: null }); });
  const gv: GhostView = { x: 700, y: 590, face: { x: 0, y: 1 }, mode: "away", sus: 0, target: -1, angry: false, moving: false };

  let map: Field = house.field(me);
  let mapAge = 0;
  let lastRoom: RoomId = roomAt(me) ?? "corr";
  let ghostWalk = 0;
  const walked = new Map<number, { x: number; y: number; d: number }>();
  let sayWait = 0, knockWait = 0, clickWait = 0;
  let timesCaught = 0;

  // ---------- 앞장 ----------
  let term = 1, lead = firstLead;
  const silent = new Map<number, number>();
  const gone = new Set<number>();
  let ghost: Ghost | null = null;
  /** 앞장이 혼자 기억하는 것: 귀신이 다시 나타날 때까지 · 화냈나 · 흉내 낼 때 · 소리 박자 */
  let rest = 0, raged = false, mimic = null as { at: number; as: number } | null, hum = 0;
  const noisy = new Map<number, { x: number; y: number; run: number; busy: string }>();
  const leading = () => lead === seat;

  function takeLead(): void {
    ghost = createGhost(house, first.seats.length, onGhost);
    ghost.resume({ ...gv, face: { ...gv.face } });
    raged = gv.angry;
    rest = 4;
    noisy.clear();
    mimic = null;
  }
  function onGhost(e: GhostEvent, who: number): void {
    if (e === "catch") return grab(who);
    wire.send({ k: "gh", r: round, term, e, w: who } satisfies Packet);
    heardGhost(e, who);
  }
  function grab(who: number): void {
    const maps = new Map<number, Field>();
    const all = poses();
    lockUp(game.s, who, all, (a, b) => {
      const id = [...all].find(([, p]) => p === a)?.[0] ?? -1;
      if (!maps.has(id)) maps.set(id, house.field(a));
      return Math.min(900, house.at(maps.get(id)!, b));
    });
    ghost!.vanish();
    rest = REST;
    mimic = { at: game.clock + MIMIC, as: who };
    publish("caught", who);
  }
  /** 바뀐 판을 모두에게 (앞장만) */
  function publish(n: News | null, who: number): void {
    wire.send({ k: "s", r: round, term, c: r1(game.clock), s: game.s, ...(n && { n: [n, who] as [News, number] }) } satisfies Packet);
    heard(n, who);
  }
  function deed(d: Deed): void {
    if (leading()) judge(seat, d);
    else wire.send({ k: "do", r: round, d } satisfies Packet, lead);
  }
  function judge(who: number, d: Deed): void {
    const pose = poses().get(who);
    if (!pose) return;
    const n = doDeed(game.s, who, d, game.clock, pose, game.power);
    if (!n) return;
    if (n === "wrong") ghost?.hear(pose, LOUD.wrong);
    // 불이 꺼지는 동안 사라졌다가 화난 채로 온다
    if (n === "safe" && ghost?.g.mode !== "chase") ghost?.vanish();
    publish(n === "ok" ? null : n, who);
  }
  /** 앞장이 매 프레임 하는 일: 소리 모으기 · 귀신 · 때가 된 것 */
  function command(dt: number): void {
    const { s } = game;
    const all = poses();
    const free = loose(s);
    const g = ghost!;
    const holders = free.filter((w) => all.get(w)?.busy?.id === "fuse");
    const turners = s.key >= 0 && s.door < 0 ? free.filter((w) => all.get(w)?.busy?.id === "exit") : [];
    for (const w of free) {
      const p = all.get(w)!;
      let n = noisy.get(w);
      if (!n) noisy.set(w, (n = { x: p.x, y: p.y, run: 0, busy: "" }));
      if (p.running) n.run += Math.min(60, dist(n, p));
      n.x = p.x; n.y = p.y;
      if (n.run > 60) { n.run = 0; g.hear(p, LOUD.run); }
      const busy = p.busy?.id ?? "";
      if (busy !== n.busy) {
        n.busy = busy;
        if (busy.startsWith("search")) g.hear(p, LOUD.search);
        else if (busy.startsWith("hide")) g.hear(p, LOUD.free);
      }
    }
    if (!holders.length && !turners.length) hum = HUM_AFTER;
    if ((hum -= dt) <= 0) {
      hum = 1.4;
      if (game.power && holders.length) g.hear(all.get(holders[0])!, LOUD.power);
      if (turners.length) g.hear(all.get(turners[0])!, LOUD.key);
    }
    if (turners.length) {
      // 다 끊기고 혼자 남았으면 둘이 돌리는 만큼 빨리
      const hands = present(s).length === 1 ? 2 : turners.length;
      game.turn = Math.min(1, game.turn + (dt * hands) / TURN_T);
      if (game.turn >= 1) { s.door = game.clock; g.rage(all.get(turners[0])!); publish("door", turners[0]); }
    }
    if (s.key >= 0 && !raged && game.clock > s.key + RAGE_AFTER) {
      raged = true;
      if (g.g.mode === "away") g.wake(lair(all, free), 0);
      const near = free.map((w) => all.get(w)!).sort((a, b) => dist(a, g.g) - dist(b, g.g))[0];
      if (near) g.rage(near);
    } else if (g.g.mode === "away" && (s.key < 0 || raged) && s.open >= 0 && game.clock > s.open + WAKE_AFTER && (rest -= dt) <= 0) g.wake(lair(all, free), 7);
    g.update(dt, free.map((w) => ({ ...all.get(w)!, seat: w })));
    if (mimic && game.clock > mimic.at) {
      const at = roomAt(g.g);
      if (cellOf(s, mimic.as) && g.g.mode === "roam" && at && s.door < 0) { talk(mimic.as, ["here", at], true); mimic = null; }
      else if (!cellOf(s, mimic.as)) mimic = null;
    }
    const n = settle(s, game.clock, game.power, holders.length > 0);
    if (n) publish(n === "ok" ? null : n, -1);
  }
  /** 아무도 못 보고 가깝지도 않은 자리 */
  function lair(all: Map<number, Pose>, free: number[]): P {
    const ps = free.map((w) => all.get(w)!);
    const gap = (p: P) => Math.min(...ps.map((q) => dist(p, q) - (house.sees(p, q) ? 600 : 0)));
    return [...LAIRS].sort((a, b) => gap(b) - gap(a))[0];
  }
  function talk(as: number, w: Word[], fake: boolean): void {
    wire.send({ k: "say", r: round, w, ...(fake && { as }) } satisfies Packet);
    onSay(as, w, fake);
  }
  function onSay(from: number, w: Word[], fake: boolean): void {
    if (leading()) for (const [q, p] of poses()) if (!cellOf(game.s, q)) ghost?.hear(p, LOUD.radio);
    hooks.radio(from, w, fake);
  }

  // ---------- 듣기 ----------
  const near = (p: P) => clamp(1 - dist(me, p) / 620, 0, 1);
  const pan = (p: P) => clamp((p.x - me.x) / 330, -0.9, 0.9);
  function heardGhost(e: GhostEvent, who: number): void {
    if (e === "suspect") { if (who === seat) sound.suspect(); return; }
    sound.shriek(pan(gv), who === seat ? Math.max(0.7, near(gv)) : near(gv) * 0.8);
    if (who === seat) { hooks.closePanel(); if (me.busy) me.busy = null; }
  }
  /** 판에 일어난 일의 소리와 내 몸의 변화 (모두) */
  function heard(n: News | null, who: number): void {
    const { s } = game;
    const at = who === seat ? me : friends.get(who) ?? me;
    if (n === "open") {
      sound.power();
      for (const id of ["child", "store"]) if (house.door(id).locked) { house.unlock(id); Object.assign(house.door(id), { pull: true, hold: 3.4 }); }
      hooks.closePanel();
      hooks.say("opened");
    } else if (n === "wrong") { if (near(at) > 0.3) sound.wrong(); }
    else if (n === "nothing" && who === seat) hooks.say("nothing");
    else if (n === "handle") { if (near(at) > 0.4) sound.pick(); hooks.say("handle"); }
    else if (n === "power") sound.power();
    else if (n === "safe") { if (near(at) > 0.3) sound.safe(); sound.pick(); hooks.say("front"); if (me.busy?.spot.id === "fuse") me.busy = null; story.tookKey(); }
    else if (n === "door") { sound.exit(); if (me.busy?.spot.id === "exit") me.busy = null; }
    else if (n === "caught") {
      if (who === seat) { hooks.closePanel(); timesCaught++; hooks.caught(timesCaught === 1); }
      else sound.friendCaught(pan(at), near(at));
    }
    const cell = cellOf(s, seat);
    if (cell && !caged) {
      caged = cell;
      me.busy = null;
      me.hidden = cell;
      me.stride = 0;
      Object.assign(me, stand(cell));
    } else if (!cell && caged) {
      caged = null;
      me.hidden = null;
      me.eyes = false;
      sound.hide();
      hooks.say("freed");
    }
    hooks.changed(n, who);
    if (s.over && !game.over) { game.over = true; hooks.closePanel(); hooks.end(); }
  }
  let caged: Spot | null = null;
  /** 그 자리에 가장 가까운 설 수 있는 곳 */
  function stand(s: Spot): P {
    let best: P = { x: s.x, y: s.y }, bd = FAR;
    for (let y = s.y - 40; y <= s.y + 40; y += 4) for (let x = s.x - 40; x <= s.x + 40; x += 4) {
      const p = { x, y }, d = dist(p, s);
      if (d < bd && roomAt(p) === s.room && house.free(p)) { bd = d; best = p; }
    }
    return best;
  }

  // ---------- 내 손 ----------
  const friendIn = (id: string) => [...friends].some(([w, p]) => p.hidden?.id === id && !cellOf(game.s, w));
  function usable(s: Spot): boolean {
    const { s: q } = game;
    switch (s.kind) {
      case "search": return !q.opened.includes(s.id);
      case "lock": return q.open < 0;
      case "fuse": return q.open < 0 || q.key < 0;
      case "safe": return q.key < 0;
      case "hide": return heldIn(q, s.id) >= 0 || !friendIn(s.id);
      default: return true;
    }
  }
  function pickTarget(): Spot | null {
    if (me.hidden) return me.hidden;
    let best: Spot | null = null, bd = FAR;
    for (const s of SPOTS) {
      const d = dist(me, s);
      if (d > s.r || !usable(s)) continue;
      // 쫓길 때는 숨는 곳이, 평소에는 갇힌 친구가 먼저 잡힌다
      const w = d - (s.kind === "hide" ? (heldIn(game.s, s.id) >= 0 ? 40 : gv.mode === "chase" && gv.target === seat ? 60 : 0) : 0);
      if (w < bd) { bd = w; best = s; }
    }
    return best;
  }
  function act(): void {
    if (game.over || game.s.out.includes(seat)) return;
    if (caged) {
      if (knockWait > 0) return;
      knockWait = KNOCK_GAP;
      wire.send({ k: "knock", r: round } satisfies Packet);
      onKnock(seat);
      return;
    }
    if (me.busy) { if (me.busy.len === Infinity) { me.busy = null; sound.click(); } return; }
    const s = game.target;
    if (!s) return;
    if (me.hidden) { me.hidden = null; sound.hide(); return; }
    me.ang = s.id === "lock-store" ? 0 : s.id === "hide-bath" ? Math.PI / 2 : -Math.PI / 2;
    const q = game.s;
    switch (s.kind) {
      case "torch": sound.paper(); hooks.showPlan(q.candles); break;
      case "draw": sound.paper(); hooks.showDrawing(q.drawings[s.id], q.tv); break;
      case "hide":
        if (heldIn(q, s.id) >= 0) { me.busy = { spot: s, t: 0, len: FREE_T }; sound.pry(); break; }
        me.hidden = s;
        me.stride = 0;
        sound.hide();
        break;
      case "search": me.busy = { spot: s, t: 0, len: SEARCH_T }; sound.drawer(); break;
      case "lock": refuse("locked"); break;
      case "fuse":
        if (q.open < 0) hooks.showFuses();
        else if (!q.handle) refuse("nohandle");
        else { me.busy = { spot: s, t: 0, len: Infinity }; sound.click(); }
        break;
      case "safe": if (game.power) hooks.showSafe(); else refuse("nopower"); break;
      case "exit":
        if (q.door >= 0) deed({ a: "leave" });
        else if (q.key >= 0) me.busy = { spot: s, t: 0, len: Infinity };
        else refuse("locked");
        break;
    }
  }
  function refuse(k: SayKey): void {
    if (k === "locked") sound.locked(); else sound.click();
    hooks.say(k);
  }
  function onKnock(who: number): void {
    const p = cellOf(game.s, who);
    if (!p) return;
    sound.knock(who === seat ? 1 : clamp(1.05 - far(p) / 900, 0.05, 1), who === seat ? 0 : pan(p));
    if (leading()) ghost?.hear(stand(p), LOUD.knock);
  }
  /** 나한테서 걸어서 거리 */
  const far = (p: P) => house.at(map, p);

  function move(dt: number, input: Input): void {
    const m = Math.hypot(input.dir.x, input.dir.y);
    me.moving = false;
    if (me.busy && m > 0.5) me.busy = null;
    if (me.hidden || me.busy) { me.stride = 0; me.running = false; return; }
    if (m > 0.1) {
      const want = Math.atan2(input.dir.y, input.dir.x);
      const off = Math.atan2(Math.sin(want - me.ang), Math.cos(want - me.ang));
      me.ang += off * (1 - Math.exp(-dt * 11));
    }
    me.moving = m > TURN_ONLY;
    me.running = me.moving && input.run && !me.tired;
    const speed = me.running ? RUN_SPEED : (me.tired && input.run ? TIRED : WALK) * Math.min(1, m / 0.85);
    const x = me.x, y = me.y;
    if (me.moving) walkOn(me, { x: input.dir.x / m, y: input.dir.y / m }, speed, dt, (q) => house.free(q), house.thread);
    const d = Math.hypot(me.x - x, me.y - y);
    if (d < 0.3 * speed * dt) me.running = false;
    me.stride += ((d > 0.2 ? 1 : 0) - me.stride) * (1 - Math.exp(-dt * 10));
    const before = Math.floor((me.step - Math.PI / 2) / Math.PI);
    me.step += d * STEP;
    if (Math.floor((me.step - Math.PI / 2) / Math.PI) > before) sound.step(me.running);
  }
  function onDoor(d: Door, what: "open" | "close", by: { who: "me" | "ghost"; loud: boolean } | null): void {
    const p = { x: d.gap.x + d.gap.w / 2, y: d.gap.y + d.gap.h / 2 };
    if (what === "close") return sound.doorClose(near(p), pan(p));
    sound.doorOpen(near(p), pan(p), !!by?.loud);
    if (by?.who === "me" && leading()) ghost?.hear(p, by.loud ? LOUD.doorRun : LOUD.door);
  }

  // ---------- 주고받기 ----------
  const poseMe = (): Pose => ({ x: me.x, y: me.y, ang: me.ang, light: me.light, running: me.running, moving: me.moving, hidden: me.hidden, busy: me.busy?.spot ?? null });
  function poses(): Map<number, Pose> {
    const out = new Map<number, Pose>();
    for (const w of present(game.s)) { const p = w === seat ? poseMe() : friends.get(w); if (p) out.set(w, p); }
    return out;
  }
  let sendWait = 0, sentAge = 0, sent = "";
  function post(dt: number): void {
    sentAge += dt;
    if ((sendWait -= dt) > 0) return;
    const spot = me.hidden ?? me.busy?.spot;
    const m: PosePack = [
      r1(me.x), r1(me.y), Math.round(me.ang * 100) / 100,
      (me.light ? 1 : 0) | (me.running ? 2 : 0) | (me.moving ? 4 : 0) | (me.hidden ? 8 : 0), spot ? SPOTS.indexOf(spot) : -1,
    ];
    const g: GhostPack | undefined = leading()
      ? [r1(gv.x), r1(gv.y), Math.round(Math.atan2(gv.face.y, gv.face.x) * 100) / 100, MODES.indexOf(gv.mode), Math.round(gv.sus * 20) / 20, gv.target, (gv.angry ? 1 : 0) | (gv.moving ? 2 : 0)]
      : undefined;
    const now = JSON.stringify([m, g, leading() && game.turn]);
    if (now === sent && sentAge < ALIVE) return;
    sent = now;
    sentAge = 0;
    sendWait = SEND;
    wire.send({ k: "m", r: round, term, m, ...(g && { g, c: r1(game.clock), turn: Math.round(game.turn * 100) / 100 }) } satisfies Packet);
  }
  /** 이 기기의 말을 앞장 말로 받을까 (큰 term, 같으면 작은 자리). 내가 앞장이었으면 물러난다 */
  function follows(t: number, from: number): boolean {
    if (t < term || (t === term && from > lead)) return false;
    if (from !== lead || t !== term) { term = t; lead = from; ghost = null; }
    return true;
  }
  function receive(raw: unknown, from: number): void {
    const d = raw as Packet;
    if (!d || typeof d !== "object" || d.r !== round || !present(game.s).includes(from)) return;
    silent.set(from, 0);
    if (d.k === "m") {
      if (Array.isArray(d.m) && d.m.length === 5 && d.m.every(num)) {
        const [x, y, ang, bits, i] = d.m;
        const spot = SPOTS[i] ?? null;
        const hidden = !!(bits & 8);
        friends.set(from, { x, y, ang, light: !!(bits & 1), running: !!(bits & 2), moving: !!(bits & 4), hidden: hidden ? spot : null, busy: hidden ? null : spot });
      }
      if (d.g && num(d.c) && d.g.every(num) && follows(d.term, from)) {
        const [x, y, a, mode, sus, target, bits] = d.g;
        Object.assign(gv, { x, y, face: { x: Math.cos(a), y: Math.sin(a) }, mode: MODES[mode] ?? "away", sus, target, angry: !!(bits & 1), moving: !!(bits & 2) });
        game.turn = d.turn ?? 0;
        const off = d.c - game.clock;
        game.clock += Math.abs(off) > 0.6 ? off : off * 0.1;
      }
    } else if (d.k === "s") {
      if (!follows(d.term, from)) return;
      game.s = d.s;
      game.clock = d.c;
      heard(d.n?.[0] ?? null, d.n?.[1] ?? -1);
    } else if (d.k === "do") { if (leading()) judge(from, d.d); }
    else if (d.k === "gh") { if (follows(d.term, from)) heardGhost(d.e, d.w); }
    else if (d.k === "say") {
      const w = cleanWords(d.w);
      if (w) onSay(d.as ?? from, w, d.as !== undefined);
    } else if (d.k === "knock") onKnock(from);
  }
  /** 앞장이 사라졌거나 조용하면 순서대로 이어받는다 */
  function watchLead(dt: number): void {
    for (const w of present(game.s)) if (w !== seat) silent.set(w, (silent.get(w) ?? 0) + dt);
    if (leading()) return;
    const quiet = gone.has(lead) ? QUIET + 1 : silent.get(lead) ?? 0;
    if (quiet < QUIET) return;
    const line = present(game.s).filter((w) => w !== lead && !gone.has(w) && (w === seat || (silent.get(w) ?? 0) < QUIET));
    if (quiet < QUIET + line.indexOf(seat) * 1.2) return;
    if (gone.has(lead) && line[0] !== seat) return;
    term++;
    lead = seat;
    takeLead();
    for (const w of gone) if (!game.s.left.includes(w)) game.s.left.push(w);
    publish(null, -1);
  }

  const game = {
    me, house, friends, ghost: gv, seat, story: undefined as unknown as CoopStory,
    s: first,
    /** 이 판의 시계 · 현관 열쇠를 돌린 정도 · 전기 */
    clock: 0, turn: 0, power: false,
    over: false,
    /** 귀신이 나한테 걸어오는 거리 */
    far: FAR, target: null as Spot | null,
    get lead() { return lead; },
    get caged() { return caged; },
    get isOut() { return game.s.out.includes(seat); },
    room: () => lastRoom,
    act, receive, deed,
    toggleLight(): void {
      if (game.over || game.isOut) return;
      if (caged) { me.eyes = !me.eyes; sound.whisper(0, 0.05); return; }
      me.light = !me.light;
      sound.click();
    },
    say(w: Word[]): boolean {
      if (sayWait > 0 || game.over || game.isOut) return false;
      sayWait = SAY_GAP;
      talk(seat, w, false);
      return true;
    },
    /** 누가 방에서 나갔다 */
    left(w: number): void {
      if (!first.seats.includes(w)) return;
      gone.add(w);
      if (!leading() || game.s.left.includes(w)) return;
      game.s.left.push(w);
      publish(null, w);
    },
    update(dt: number, input: Input, panel: boolean): void {
      if (game.over) return;
      game.clock += dt;
      sayWait -= dt; knockWait -= dt;
      watchLead(dt);
      const out = game.isOut;
      if (!out) move(dt, panel ? { dir: { x: 0, y: 0 }, run: false } : input);
      // 숨: 달리면 줄고, 다 쓰면 다시 반쯤 찰 때까지 못 달린다
      me.energy = clamp(me.energy + (me.running ? -dt / RUN_FOR : dt / REST_FOR), 0, 1);
      if (me.energy <= 0) me.tired = true;
      else if (me.energy > 0.5) me.tired = false;
      const all = poses();
      game.power = powered(game.s, game.clock, loose(game.s).map((w) => all.get(w)!).filter(Boolean));
      if (me.busy) {
        me.busy.t += dt;
        const { spot, t, len } = me.busy;
        if (t >= len) {
          me.busy = null;
          deed(spot.kind === "hide" ? { a: "free", id: spot.id } : { a: "search", id: spot.id });
        }
      }
      if (game.s.key >= 0 && game.s.door < 0 && (clickWait -= dt) <= 0) {
        clickWait = 0.24;
        const by = [...all].find(([, p]) => p.busy?.id === "exit")?.[1];
        if (by && near(by) > 0.2) sound.keyTurn();
      }
      const low = me.busy && me.busy.spot.kind === "search" ? 0.55 : 0;
      me.crouch += (low - me.crouch) * (1 - Math.exp(-dt * 12));
      lastRoom = roomAt(me) ?? lastRoom;
      mapAge -= dt;
      if (mapAge <= 0) { mapAge = 0.2; map = house.field(me, map); }

      const movers = [...all].filter(([w, p]) => !p.hidden && !game.s.out.includes(w)).map(([, p]) => ({
        x: p.x, y: p.y, dir: p.moving ? { x: Math.cos(p.ang), y: Math.sin(p.ang) } : { x: 0, y: 0 }, loud: p.running, who: "me" as "me" | "ghost",
      }));
      const gx = gv.x, gy = gv.y;
      if (leading()) {
        command(dt);
        if (ghost) {
          const { g } = ghost;
          Object.assign(gv, { x: g.x, y: g.y, face: { ...g.face }, mode: g.mode, sus: g.sus, target: g.target, angry: g.angry, moving: g.speed > 0 });
        }
      }
      if (game.over) return;
      if (gv.mode !== "away") movers.push({ x: gv.x, y: gv.y, dir: gv.moving ? gv.face : { x: 0, y: 0 }, loud: gv.mode === "chase", who: "ghost" });
      house.moveDoors(dt, movers, onDoor);
      game.far = gv.mode === "away" ? FAR : far(gv);
      ghostWalk += Math.min(60, Math.hypot(gv.x - gx, gv.y - gy));
      if (ghostWalk > (gv.mode === "chase" ? 34 : 24)) {
        ghostWalk = 0;
        if (gv.mode !== "away") sound.ghostStep(clamp(1 - game.far / 560, 0, 1), pan(gv), gv.mode === "chase");
      }
      // 친구 발소리
      for (const [w, p] of friends) {
        const f = walked.get(w) ?? { x: p.x, y: p.y, d: 0 };
        f.d += Math.min(60, dist(f, p));
        f.x = p.x; f.y = p.y;
        if (f.d > 1 / STEP * Math.PI) { f.d = 0; sound.friendStep(clamp(1 - far(p) / (p.running ? 620 : 300), 0, 1), pan(p), p.running); }
        walked.set(w, f);
      }
      if (!out) story.update(dt, lastRoom);
      game.target = me.busy || out ? null : pickTarget();
      post(dt);
    },
    /** 나한테서 걸어서 거리 (두드리는 소리·친구) */
    walkTo: far,
  };
  const story = createCoopStory(game, hooks);
  game.story = story;
  if (leading()) takeLead();
  return game;
}
