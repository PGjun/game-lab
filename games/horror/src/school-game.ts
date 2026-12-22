import { walkOn } from "@party/fish/slide";
import type { Mark } from "./crayon";
import type { HorrorSound } from "./sound";
import { chairOf, createSchool, dist, type Door, FAR, type Field, type P, roomAt, type RoomId, type School, type Spot, SPOTS } from "./school-map";
import {
  canWake, type Deed, deskOf, doDeed, doorOpen, dropAll, dropSpot, loose, type News, OPEN_AFTER, type Pose, present, SEARCH_T, seatDown, seatSpot, SELF_T, settle, type Shared, startOf, tagsOf, WAKE_T,
} from "./school-run";
import { createSchoolStory, type SchoolStory } from "./school-story";
import { besideDesk, bodily, createTeacher, type Kind, lights, type Mode, MODES, type Teacher, type TeacherEvent } from "./school-teacher";
import { createVisits } from "./school-visits";
import { cleanWords, type Word } from "./school-words";

/**
 * "출석" 한 판 (1~4명, 규칙은 같다). 걷기·손전등은 저마다 제 기기에서 셈해 알리고, 선생님과 모두에게 같은 것(Shared)은 앞장 기기 하나가 맡는다.
 * 앞장이 나가거나 조용해지면 다음 사람이 이어받는다: 큰 term 이 이긴다. 혼자면 보내는 것이 없다. 화면(DOM)은 모르고 hooks 로만 알린다.
 */
/** 조작감 값: 걷기 · 달리기 · 숨찰 때 · 돌아보며 걷기 · 머리를 들었을 때 (px/초), 달릴 수 있는 초, 쉬어 다시 차는 초 */
const WALK = 100;
const RUN_SPEED = 182;
const TIRED = 122;
const BACKWARD = 64;
const HEAVY = 84;
const RUN_FOR = 4.2;
const REST_FOR = 6;
/** 손전등: 선생님을 비추면 이만큼 버틴다 · 다시 차는 초 · 나가 있는 초 · 다시 켜졌을 때 남은 몫 */
const LAMP_FOR = 5;
const LAMP_REST = 16;
const LAMP_OUT = 1.7;
const LAMP_BACK = 0.25;
/** 사라질 때 모두의 불이 깜빡 나가는 초 */
const BLINK = 0.7;
/** 돌아볼 때 저절로 겨누는 거리 */
const AIM = 340;
/** 조이스틱을 이보다 살짝 밀면 제자리에서 돌아보기만 한다 */
const TURN_ONLY = 0.42;
/** 걸은 거리당 걸음 위상 (게임 crowd.ts 의 STEP) */
const STEP = 0.18;
/** 보내는 간격 · 안 바뀌어도 살아 있다고 알리는 간격 · 이만큼 조용하면 앞장을 이어받는다 (초) */
const SEND = 0.1;
const ALIVE = 1;
const QUIET = 3;
const SAY_GAP = 0.6;
const KNOCK_GAP = 0.8;
/** 이름표를 하나도 못 찾아도 이때는 나타난다 */
const LATEST = 50;

export type SayKey = "goal" | "nothing" | "head" | "headless" | "tag" | "locked" | "seated" | "freed" | "bell" | "open" | "one" | "gone";
export type Input = { dir: P; run: boolean; look: boolean };
/** 방 연결 (@party/net 의 Room 이 이 모양이다) */
export type Wire = { readonly seat: number; send(data: unknown, to?: number | number[]): void };
export type TeacherView = P & { face: P; mode: Mode; target: number; lit: boolean; moving: boolean };
type TeacherPack = [x: number, y: number, face: number, mode: number, target: number, bits: number];
type PosePack = [x: number, y: number, ang: number, bits: number];
export type Packet =
  | { k: "m"; r: number; m: PosePack; b: string | null; term: number; c?: number; g?: TeacherPack }
  | { k: "s"; r: number; term: number; c: number; s: Shared; n?: [News, number] }
  | { k: "do"; r: number; d: Deed }
  | { k: "gh"; r: number; term: number; e: TeacherEvent; w: number }
  | { k: "say"; r: number; w: Word[] }
  | { k: "knock"; r: number };

export type Hooks = {
  sound: HorrorSound;
  say(k: SayKey): void;
  radio(from: number, words: Word[]): void;
  showScore(score: Mark[]): void;
  showStopped(time: [number, number]): void;
  showPiano(): void;
  showClock(): void;
  closePanel(): void;
  /** 판이 바뀌었다 (열린 창·지닌 것·친구 표시를 다시) */
  changed(news: News | null, who: number): void;
  caught(first: boolean): void;
  end(): void;
};
export type Me = P & {
  ang: number; step: number; stride: number; crouch: number;
  running: boolean; moving: boolean; energy: number; tired: boolean;
  /** 돌아보는 중 */
  look: boolean;
  /** 손전등: 남은 몫 0~1 · 나가 있는 초 */
  charge: number; out: number;
  busy: { spot: Spot; t: number; len: number } | null;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export type SchoolGame = ReturnType<typeof createSchoolGame>;
export function createSchoolGame(wire: Wire, hooks: Hooks, round: number, first: Shared, firstLead: number) {
  const { sound } = hooks;
  const seat = wire.seat;
  const house: School = createSchool();
  const me: Me = {
    ...startOf(first.seats.indexOf(seat)), ang: Math.PI / 2, step: 0, stride: 0, crouch: 0, running: false, moving: false, energy: 1, tired: false,
    look: false, charge: 1, out: 0, busy: null,
  };
  const friends = new Map<number, Pose>();
  first.seats.forEach((w, i) => { if (w !== seat) friends.set(w, { ...startOf(i), ang: Math.PI / 2, lamp: true, running: false, moving: false, look: false, busy: null }); });
  const gv: TeacherView = { x: 1100, y: 400, face: { x: 1, y: 0 }, mode: "away", target: -1, lit: false, moving: false };

  let map: Field = house.field(me);
  let mapAge = 0;
  let lastRoom: RoomId = roomAt(me) ?? "class";
  let heel = 0;
  const walked = new Map<number, { x: number; y: number; d: number }>();
  let sayWait = 0, knockWait = 0;
  let timesCaught = 0, saidOpen = false;
  /** 하다 만 일은 이어서 한다 */
  const work = new Map<string, number>();
  /** 돌아보기 시작할 때 정한 쪽 */
  let backAng: number | null = null;

  // ---------- 앞장 ----------
  let term = 1, lead = firstLead;
  const silent = new Map<number, number>();
  const gone = new Set<number>();
  let teacher: Teacher | null = null;
  let belled = false;
  /** 다음에 올 방식 · 남은 조용한 초 (없으면 아직 안 정했다) */
  const visits = createVisits();
  let plan: { kind: Kind; rest: number } | null = null;
  const leading = () => lead === seat;

  function takeLead(): void {
    teacher = createTeacher(house, onTeacher);
    teacher.resume({ ...gv, face: { ...gv.face } });
    belled = game.s.bell >= 0 && gv.mode !== "away";
    plan = null;
  }
  function onTeacher(e: TeacherEvent, who: number): void {
    if (e === "catch") {
      seatDown(game.s, who, poses().get(who)!);
      teacher!.vanish();
      return publish("caught", who);
    }
    wire.send({ k: "gh", r: round, term, e, w: who } satisfies Packet);
    felt(e);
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
    const n = doDeed(game.s, who, d, game.clock, pose);
    if (!n) return;
    if (n === "bell") teacher?.vanish();
    publish(n, who);
  }
  function command(dt: number): void {
    const { s } = game;
    const t = teacher!;
    const all = poses();
    // 친구가 끊기면 남은 사람 수에 맞춘다
    const players = present(s).length;
    const preys = loose(s).map((w) => ({ ...all.get(w)!, seat: w }));
    if (t.g.mode === "away" && preys.length) {
      if (s.bell >= 0 && !belled) { if (game.clock > s.bell + OPEN_AFTER - 0.6) { belled = true; t.podium(); } }
      else if (s.first < 0 && game.clock < LATEST) { /* 아직 아무 일도 없다 */ }
      else if (timesSeen === 0) { timesSeen++; const far = preys.some((p) => p.x > 640); t.stand({ x: far ? 60 : 1236, y: 404 }, { x: far ? -1 : 1, y: 0 }); }
      else {
        plan ??= { kind: visits.next(), rest: visits.quiet(s.kids.length / s.need, players) };
        const came = (plan.rest -= dt) <= 0 ? t.appear(plan.kind, preys, players, -plan.rest) : null;
        if (came) { visits.came(came); plan = null; }
      }
    }
    t.update(dt, preys, { players, bell: s.bell >= 0 });
    const n = settle(s, game.clock);
    if (n) publish(n, -1);
  }
  let timesSeen = 0;

  // ---------- 듣기 ----------
  const near = (p: P) => clamp(1 - dist(me, p) / 620, 0, 1);
  const pan = (p: P) => clamp((p.x - me.x) / 330, -0.9, 0.9);
  function felt(e: TeacherEvent): void {
    if (e !== "vanish") return;
    // 불이 한꺼번에 나갔다 들어오면 없다
    if (deskOf(game.s, seat) < 0) { me.out = Math.max(me.out, BLINK); sound.lampOut(0); }
    if (house.sees(me, gv) && dist(me, gv) < 420) hooks.say("gone");
  }
  function heard(n: News | null, who: number): void {
    const { s } = game;
    const at = who === seat ? me : friends.get(who) ?? me;
    const mine = who === seat, close = near(at) > 0.4;
    if (n === "tag") { if (close) sound.pick(); if (mine) hooks.say("tag"); }
    else if (n === "head") { if (close) sound.pick(); if (mine) hooks.say("head"); }
    else if (n === "nothing") { if (mine) hooks.say("nothing"); }
    else if (n === "pick") { if (close) sound.pick(); }
    else if (n === "piano" || n === "clock" || n === "model") { if (near(at) > 0.2) { if (n === "clock") sound.strike(near(at), pan(at)); else sound.safe(); sound.pick(); } if (mine) hooks.say("tag"); }
    else if (n === "wrong") { if (near(at) > 0.2) sound.slam(pan(at)); }
    else if (n === "hung") { sound.sit(near({ x: 192, y: 200 }), pan({ x: 192, y: 200 })); if (s.need - s.kids.length === 1) hooks.say("one"); }
    else if (n === "bell") { sound.chime(); hooks.closePanel(); hooks.say("bell"); me.out = Math.max(me.out, 1.4); }
    else if (n === "caught") {
      if (mine) { hooks.closePanel(); timesCaught++; hooks.caught(timesCaught === 1); }
      else sound.friendCaught(pan(at), near(at));
    } else if (n === "freed" && close && !mine) sound.hide();
    const desk = deskOf(s, seat);
    if (desk >= 0 && seated < 0) {
      Object.assign(me, chairOf(desk), { busy: null, look: false, stride: 0, ang: -Math.PI / 2, moving: false, running: false });
    } else if (desk < 0 && seated >= 0) {
      Object.assign(me, besideDesk(house, seated), { busy: null, charge: 1, out: 0 });
      sound.hide();
      hooks.say("freed");
    }
    seated = desk;
    hooks.changed(n, who);
    if (s.over && !game.over) { game.over = true; hooks.closePanel(); hooks.end(); }
  }
  let seated = -1;

  // ---------- 내 손 ----------
  function usable(q: Spot): boolean {
    const { s } = game;
    if (s.bell >= 0) return q.kind === "exit" || q.kind === "seat";
    switch (q.kind) {
      case "search": return s.places.includes(q.id) && !s.done.includes(q.id);
      case "piano": case "clock": case "model": return !s.done.includes(q.id);
      case "desk": return tagsOf(s, seat) > 0 && !s.kids.includes(deskNo(q)) && !s.cells.some(([, i]) => i === deskNo(q));
      default: return true;
    }
  }
  const deskNo = (q: Spot) => Number(q.id.slice(5));
  function pickTarget(): Spot | null {
    let best: Spot | null = null, bd = FAR;
    const { s } = game;
    const extra = [...s.drops.map(dropSpot), ...s.cells.filter(([w]) => w !== seat).map(([w, i]) => seatSpot(w, i))];
    for (const q of [...SPOTS, ...extra]) {
      const d = dist(me, q) - (q.kind === "drop" || q.kind === "seat" ? 40 : 0);
      if (dist(me, q) > q.r || d >= bd || !usable(q)) continue;
      bd = d; best = q;
    }
    return best;
  }
  const begin = (spot: Spot, len: number): void => { me.busy = { spot, t: work.get(spot.id) ?? 0, len }; };
  function act(): void {
    const { s } = game;
    if (game.over || game.isOut) return;
    if (seated >= 0) {
      if (me.busy) return;
      if (canWake(s, seat)) { begin(seatSpot(seat, seated), SELF_T); return; }
      if (knockWait > 0) return;
      knockWait = KNOCK_GAP;
      wire.send({ k: "knock", r: round } satisfies Packet);
      return onKnock(seat);
    }
    if (me.busy) { me.busy = null; return; }
    const q = game.target;
    if (!q) return;
    me.look = false;
    backAng = null;
    if (q.kind !== "drop" && q.kind !== "seat") me.ang = -Math.PI / 2;
    switch (q.kind) {
      case "search": begin(q, SEARCH_T); sound.drawer(); break;
      case "score": sound.paper(); hooks.showScore(s.score); break;
      case "stopped": sound.click(); hooks.showStopped(s.time); break;
      case "piano": sound.click(); hooks.showPiano(); break;
      case "clock": sound.click(); hooks.showClock(); break;
      case "model": if (s.head === seat) deed({ a: "model" }); else { sound.click(); hooks.say("headless"); } break;
      case "desk": deed({ a: "desk", i: deskNo(q) }); break;
      case "drop": deed({ a: "pick", id: Number(q.id.slice(5)) }); break;
      case "seat": begin(q, WAKE_T); break;
      case "exit": if (doorOpen(s, game.clock)) deed({ a: "leave" }); else { sound.locked(); hooks.say("locked"); } break;
    }
  }
  function onKnock(who: number): void {
    const i = deskOf(game.s, who);
    if (i >= 0) sound.knock(who === seat ? 1 : clamp(1.05 - far(chairOf(i)) / 900, 0.05, 1), who === seat ? 0 : pan(chairOf(i)));
  }
  const far = (p: P) => house.at(map, p);
  const lampOn = () => me.out <= 0 && seated < 0;

  function move(dt: number, input: Input): void {
    const m = Math.hypot(input.dir.x, input.dir.y);
    me.moving = false;
    if (me.busy && seated < 0 && (m > 0.5 || input.look)) me.busy = null;
    me.look = input.look && seated < 0;
    if (seated >= 0 || me.busy) { me.stride = 0; me.running = false; return; }
    const turn = (want: number, rate: number) => { const off = Math.atan2(Math.sin(want - me.ang), Math.cos(want - me.ang)); me.ang += off * (1 - Math.exp(-dt * rate)); };
    if (me.look) {
      // 보이는 데 있으면 겨누고, 아니면 뒤를 본다
      backAng ??= me.ang + Math.PI;
      const there = bodily(gv.mode) && dist(me, gv) < AIM && house.sees(me, gv);
      if (there) backAng = Math.atan2(gv.y - me.y, gv.x - me.x);
      turn(backAng, 16);
    } else {
      backAng = null;
      if (m > 0.1) turn(Math.atan2(input.dir.y, input.dir.x), 11);
    }
    me.moving = m > TURN_ONLY;
    const heavy = game.s.head === seat;
    me.running = me.moving && input.run && !me.tired && !me.look && !heavy;
    const speed = me.look ? BACKWARD : me.running ? RUN_SPEED : heavy ? HEAVY : (me.tired && input.run ? TIRED : WALK) * Math.min(1, m / 0.85);
    const x = me.x, y = me.y;
    if (me.moving) walkOn(me, { x: input.dir.x / m, y: input.dir.y / m }, speed, dt, (q) => house.free(q), house.thread);
    const d = Math.hypot(me.x - x, me.y - y);
    if (d < 0.3 * speed * dt) me.running = false;
    me.stride += ((d > 0.2 ? 1 : 0) - me.stride) * (1 - Math.exp(-dt * 10));
    const before = Math.floor((me.step - Math.PI / 2) / Math.PI);
    me.step += d * STEP;
    if (Math.floor((me.step - Math.PI / 2) / Math.PI) > before) sound.step(me.running);
  }
  /** 비추고 있으면 손전등이 닳는다. 다 닳으면 잠깐 나간다 */
  function wear(dt: number): void {
    if (me.out > 0) { me.out -= dt; if (me.out <= 0) sound.click(); return; }
    game.onHer = bodily(gv.mode) && lampOn() && lights(house, poseMe(), gv);
    me.charge = clamp(me.charge + (game.onHer ? -dt / LAMP_FOR : dt / LAMP_REST), 0, 1);
    if (me.charge > 0) return;
    me.charge = LAMP_BACK;
    me.out = LAMP_OUT;
    game.onHer = false;
    sound.lampOut(0);
  }
  function onDoor(d: Door, what: "open" | "close", by: { who: "me" | "ghost"; loud: boolean } | null): void {
    const p = { x: d.gap.x + d.gap.w / 2, y: d.gap.y + d.gap.h / 2 };
    if (what === "close") sound.doorClose(near(p), pan(p));
    else sound.doorOpen(near(p), pan(p), !!by?.loud);
  }

  // ---------- 주고받기 ----------
  const poseMe = (): Pose => ({ x: me.x, y: me.y, ang: me.ang, lamp: lampOn(), running: me.running, moving: me.moving, look: me.look, busy: me.busy?.spot.id ?? null });
  function poses(): Map<number, Pose> {
    const out = new Map<number, Pose>();
    for (const w of present(game.s)) { const p = w === seat ? poseMe() : friends.get(w); if (p) out.set(w, p); }
    return out;
  }
  let sendWait = 0, sentAge = 0, sent = "";
  function post(dt: number): void {
    sentAge += dt;
    if ((sendWait -= dt) > 0 || first.seats.length < 2) return;
    const p = poseMe();
    const m: PosePack = [r1(me.x), r1(me.y), Math.round(Math.atan2(Math.sin(me.ang), Math.cos(me.ang)) * 100) / 100, (p.lamp ? 1 : 0) | (p.running ? 2 : 0) | (p.moving ? 4 : 0) | (p.look ? 8 : 0)];
    const g: TeacherPack | undefined = leading()
      ? [r1(gv.x), r1(gv.y), Math.round(Math.atan2(gv.face.y, gv.face.x) * 100) / 100, MODES.indexOf(gv.mode), gv.target, (gv.lit ? 1 : 0) | (gv.moving ? 2 : 0)]
      : undefined;
    const now = JSON.stringify([m, p.busy, g]);
    if (now === sent && sentAge < ALIVE) return;
    sent = now;
    sentAge = 0;
    sendWait = SEND;
    wire.send({ k: "m", r: round, term, m, b: p.busy, ...(g && { g, c: r1(game.clock) }) } satisfies Packet);
  }
  /** 이 기기의 말을 앞장 말로 받을까 (큰 term, 같으면 작은 자리). 내가 앞장이었으면 물러난다 */
  function follows(t: number, from: number): boolean {
    if (t < term || (t === term && from > lead)) return false;
    if (from !== lead || t !== term) { term = t; lead = from; teacher = null; }
    return true;
  }
  function receive(raw: unknown, from: number): void {
    const d = raw as Packet;
    if (!d || typeof d !== "object" || d.r !== round || !present(game.s).includes(from)) return;
    silent.set(from, 0);
    if (d.k === "m") {
      if (Array.isArray(d.m) && d.m.length === 4 && d.m.every(num)) {
        const [x, y, ang, bits] = d.m;
        friends.set(from, { x, y, ang, lamp: !!(bits & 1), running: !!(bits & 2), moving: !!(bits & 4), look: !!(bits & 8), busy: typeof d.b === "string" ? d.b : null });
      }
      if (d.g && num(d.c) && d.g.every(num) && follows(d.term, from)) {
        const [x, y, a, mode, target, bits] = d.g;
        Object.assign(gv, { x, y, face: { x: Math.cos(a), y: Math.sin(a) }, mode: MODES[mode] ?? "away", target, lit: !!(bits & 1), moving: !!(bits & 2) });
        const off = d.c - game.clock;
        game.clock += Math.abs(off) > 0.6 ? off : off * 0.1;
      }
    } else if (d.k === "s") {
      if (!follows(d.term, from)) return;
      game.s = d.s;
      game.clock = d.c;
      heard(d.n?.[0] ?? null, d.n?.[1] ?? -1);
    } else if (d.k === "do") { if (leading()) judge(from, d.d); }
    else if (d.k === "gh") { if (follows(d.term, from)) felt(d.e); }
    else if (d.k === "say") { const w = cleanWords(d.w); if (w) hooks.radio(from, w); }
    else if (d.k === "knock") onKnock(from);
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
    timesSeen = game.s.first >= 0 || gv.mode !== "away" ? 1 : 0;
    takeLead();
    for (const w of gone) depart(w);
    publish(null, -1);
  }
  /** 끊긴 사람이 지닌 것은 그 자리에 남는다 */
  function depart(w: number): void {
    if (game.s.left.includes(w)) return;
    dropAll(game.s, w, friends.get(w) ?? { x: 192, y: 264 });
    game.s.left.push(w);
    game.s.cells = game.s.cells.filter(([q]) => q !== w);
  }

  const game = {
    me, house, friends, teacher: gv, seat, story: undefined as unknown as SchoolStory,
    s: first, clock: 0, over: false,
    /** 선생님이 나한테 걸어오는 거리 · 내 손전등이 선생님에게 닿아 있나 */
    far: FAR, onHer: false,
    target: null as Spot | null,
    get lead() { return lead; },
    get seated() { return seated; },
    get isOut() { return game.s.out.includes(seat); },
    get lamp() { return lampOn(); },
    /** 선생님이 내 눈에 보일 수 있나: 뒤지는 동안에는 등 뒤에 선 것을 모른다 */
    get shown() { return bodily(gv.mode) && !(gv.mode === "behind" && gv.target === seat && !!me.busy); },
    room: () => lastRoom,
    act, receive, deed,
    say(w: Word[]): boolean {
      if (sayWait > 0 || game.over || game.isOut) return false;
      sayWait = SAY_GAP;
      wire.send({ k: "say", r: round, w } satisfies Packet);
      hooks.radio(seat, w);
      return true;
    },
    /** 누가 방에서 나갔다 */
    left(w: number): void {
      if (!first.seats.includes(w)) return;
      gone.add(w);
      if (!leading() || game.s.left.includes(w)) return;
      depart(w);
      publish(null, w);
    },
    update(dt: number, input: Input, panel: boolean): void {
      if (game.over) return;
      game.clock += dt;
      sayWait -= dt; knockWait -= dt;
      watchLead(dt);
      const out = game.isOut;
      if (!out) move(dt, panel ? { dir: { x: 0, y: 0 }, run: false, look: false } : input);
      me.energy = clamp(me.energy + (me.running ? -dt / RUN_FOR : dt / REST_FOR), 0, 1);
      if (me.energy <= 0) me.tired = true;
      else if (me.energy > 0.5) me.tired = false;
      wear(dt);
      if (me.busy) {
        me.busy.t += dt;
        const { spot, t, len } = me.busy;
        work.set(spot.id, t);
        if (t >= len) {
          me.busy = null;
          work.delete(spot.id);
          deed(spot.kind === "search" ? { a: "search", id: spot.id } : seated >= 0 ? { a: "self" } : { a: "wake", w: Number(spot.id.slice(5)) });
        } else if (spot.kind === "search" && Math.floor(t / 1.2) > Math.floor((t - dt) / 1.2)) sound.drawer();
      }
      const low = me.busy?.spot.kind === "search" ? 0.55 : seated >= 0 ? 1 : 0;
      me.crouch += (low - me.crouch) * (1 - Math.exp(-dt * 12));
      lastRoom = roomAt(me) ?? lastRoom;
      if ((mapAge -= dt) <= 0) { mapAge = 0.2; map = house.field(me, map); }
      if (!saidOpen && doorOpen(game.s, game.clock)) { saidOpen = true; sound.exit(); hooks.say("open"); hooks.changed(null, -1); }

      const movers = [...poses()].filter(([w]) => loose(game.s).includes(w)).map(([, p]) => {
        const way = p.look ? -1 : 1;
        return { x: p.x, y: p.y, dir: p.moving ? { x: Math.cos(p.ang) * way, y: Math.sin(p.ang) * way } : { x: 0, y: 0 }, loud: p.running, who: "me" as "me" | "ghost" };
      });
      const gx = gv.x, gy = gv.y;
      if (leading()) {
        command(dt);
        if (teacher) { const { g } = teacher; Object.assign(gv, { x: g.x, y: g.y, face: { ...g.face }, mode: g.mode, target: g.target, lit: g.lit, moving: g.moving }); }
      }
      if (game.over) return;
      // 발소리뿐이어도 문은 열린다
      if (gv.mode === "walk" || gv.mode === "heard") movers.push({ x: gv.x, y: gv.y, dir: gv.moving ? gv.face : { x: 0, y: 0 }, loud: false, who: "ghost" });
      house.moveDoors(dt, movers, onDoor);
      game.far = gv.mode === "away" ? FAR : far(gv);
      // 구두 소리: 움직이는 동안만 난다. 멈추면 누군가 보고 있거나, 다 왔다
      const went = Math.hypot(gv.x - gx, gv.y - gy);
      if (went < 60) heel += went;
      if (heel > 27) { heel = 0; sound.heel(clamp(1 - game.far / 640, 0, 1), pan(gv), game.s.bell >= 0); }
      for (const [w, p] of friends) {
        const f = walked.get(w) ?? { x: p.x, y: p.y, d: 0 };
        f.d += Math.min(60, dist(f, p));
        f.x = p.x; f.y = p.y;
        if (f.d > Math.PI / STEP) { f.d = 0; sound.friendStep(clamp(1 - far(p) / (p.running ? 620 : 300), 0, 1), pan(p), p.running); }
        walked.set(w, f);
      }
      if (!out) story.update(dt, lastRoom);
      game.target = me.busy || out || seated >= 0 ? null : pickTarget();
      post(dt);
    },
    walkTo: far,
  };
  const story = createSchoolStory(game, hooks);
  game.story = story;
  if (leading()) takeLead();
  return game;
}
