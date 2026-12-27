import { shutGates } from "./body";
import { letGo, stepPlanks } from "./deeds";
import { alone } from "./doll";
import { type Item, stock, tiers, worth } from "./goods";
import { type Nook, nooksOf } from "./hide";
import { stepLift } from "./lift";
import { type Listener, newListener, stepListener } from "./listener";
import { stepItem } from "./load";
import { buildShip, LOW, onBoat, type P, random, type Rnd, SHAFT, type Ship, sizeShip } from "./map";
import { newPower, type Power, stepPower } from "./power";
import { newSea, type Sea, SINK_AT, stepSea } from "./sea";
import { crew, stepThings, type Thing } from "./things";
import { foothold } from "./travel";
import { lurch, stepPlayer } from "./walk";

/** 한 판의 셈. 화면·소리·통신을 모르고, 사람마다 입력만 받는다. 파티장 기기가 돌리고 나머지는 따라 그린다 (link.ts) */
export type Input = { mx: number; my: number; jump: boolean; act: boolean; toss: boolean; /** 승강기 버튼: -1 한 층 위 · 1 한 층 아래 */ ride?: number };
export const REST: Input = { mx: 0, my: 0, jump: false, act: false, toss: false };
/** 일어난 일들: 화면과 소리가 받아 쓴다. 친구에게는 차례 번호로 보낸다 (wire.ts) */
export const EVENTS = [
  "creak",
  "wave",
  "flash",
  "thunder",
  "step",
  "land",
  "jump",
  "grab",
  "drop",
  "toss",
  "bump",
  "break",
  "load",
  "drag",
  "splash",
  "chime",
  "lever",
  "press",
  "plank",
  "lift",
  "liftstop",
  "bell",
  "noise",
  "peg",
  "hush",
  "hum",
  "heard",
  "rush",
  "caught",
  "wake",
  "gone",
  "gasp",
  "stun",
  "squash",
  "slip",
  "thud",
  "hug",
  "eel",
  "sob",
  "coo",
  "wail",
  "slap",
  "snatch",
  "snap",
  "flip",
  "pop",
  "scuttle",
  "pinch",
  "ripple",
  "zap",
  "bow",
  "click",
  "hide",
  "pry",
  "knock",
  "doll",
  "squeak",
  "wiggle",
  "cut",
  "squawk",
  "wind",
  "tick",
  "flap",
  "curse",
  "flicker",
  "power",
  "loom",
] as const;
export type EvKind = (typeof EVENTS)[number];
export type Ev = { e: EvKind; x: number; y: number; k: number; item?: Item; who?: number };
export type Player = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  ground: boolean;
  stair: number;
  input: Input;
  step: number;
  stride: number;
  stepT: number;
  still: number;
  hold: Item | null;
  /** 손을 놓은 지 */ handT: number;
  /** 물: 헤엄치나 · 머리까지 잠겼나 · 남은 숨 (초) */
  swim: boolean;
  under: boolean;
  breath: number;
  wetT: number;
  /** 헝겊 인형이 되었나 · 혼자 풀어낸 만큼(0~1) · 인형이 된 지 · 삑 소리가 남은 때 · 나를 안은 사람 · 내가 안은 인형 (-1 없음) */
  doll: boolean;
  sew: number;
  dollT: number;
  peep: number;
  by: number;
  mate: number;
  /** 혼자일 때 남은 불씨(다 꺼지면 못 돌아온다) · 잡힌 채 남은 때 · 등불이 다시 켜지기까지 · 넘어짐 */
  flames: number;
  taken: number;
  dark: number;
  down: number;
  out: boolean;
  /** 숨은 곳 번호 (-1 이면 밖) */ nook: number;
  nookT: number;
  /** 뛰어 들어가 숨었나 */ nookLoud: boolean;
  /** 방에서 나간 사람: 더는 없는 셈 친다 */ left: boolean;
  /** 통신으로 늦게 듣는 만큼 (초, 판을 돌리는 기기의 사람은 0) */ lag: number;
};
/** 승강기: y 는 바닥 높이, to 는 갈 층, 가기 전 잠깐(wait) 탈 틈을 준다 */
export type Lift = {
  x: number;
  w: number;
  y: number;
  to: number;
  wait: number;
  moving: boolean;
  noiseT: number;
  /** 멈춰 선 지 얼마나 됐나: 막 온 칸은 몬스터가 바로 불러 가지 못한다 */
  idle: number;
  /** 부른 층들, 부른 차례대로. 싣는 사람이 있으면 다 실을 때까지 기다렸다 간다 */
  calls: number[];
};
export type Sim = {
  seed: number;
  rnd: Rnd;
  t: number;
  ship: Ship;
  sea: Sea;
  items: Item[];
  players: Player[];
  nooks: Nook[];
  foe: Listener;
  things: Thing[];
  /** 따라 그리는 기기인가: 내 걸음만 먼저 셈하고, 남의 것·물건·괴물은 건드리지 않는다 */ mirror: boolean;
  /** 모두 인형이 된 지 */ lost: number;
  /** 막 물에 떨어진 것: 장어가 그리로 간다 */ lure: P | null;
  lift: Lift;
  power: Power;
  ev: Ev[];
  depart: number;
  over: "" | "left" | "sunk" | "short" | "taken";
  aboard: number[];
};
/** 두 손에 든 물건 바닥의 높이: 얼굴 앞 */
export const HOLD = 23;
export const BREATH = 10,
  LEAVE = 6,
  BODY = 50,
  FLOAT = 15;
/** 모두 갑판 승강기 옆에 서서 시작한다 */
export function newSim(seed: number, people: number): Sim {
  sizeShip(people);
  const rnd = random(seed),
    ship = buildShip(rnd),
    tier = tiers(rnd),
    items = stock(rnd, ship, people, tier);
  const players = Array.from(
    { length: people },
    (_, id): Player => ({
      id,
      x: SHAFT.x - 62 - id * 22,
      y: 0,
      vx: 0,
      vy: 0,
      face: 1,
      ground: true,
      stair: -1,
      input: REST,
      step: 0,
      stride: 0,
      stepT: 0,
      still: 9,
      hold: null,
      handT: 9,
      swim: false,
      under: false,
      breath: BREATH,
      wetT: 0,
      flames: 4,
      taken: 0,
      dark: 0,
      down: 0,
      out: false,
      nook: -1,
      nookT: 0,
      nookLoud: false,
      doll: false,
      sew: 0,
      dollT: 0,
      peep: 0,
      by: -1,
      mate: -1,
      left: false,
      lag: 0,
    }),
  );
  const foe = newListener(rnd, tier.indexOf(LOW));
  return {
    seed,
    rnd,
    t: 0,
    ship,
    sea: newSea(),
    items,
    players,
    nooks: nooksOf(ship),
    foe: { ...foe, x: foothold({ ship }, foe, foe.x) },
    things: crew({ rnd, ship }, people),
    power: newPower(rnd),
    mirror: false,
    lost: 0,
    lure: null,
    lift: { x: SHAFT.x, w: SHAFT.w, y: 0, to: 0, wait: 0, moving: false, noiseT: 0, idle: 9, calls: [] },
    ev: [],
    depart: 0,
    over: "",
    aboard: [],
  };
}
export const emit = (s: Sim, e: EvKind, p: P, k = 1, more: { item?: Item; who?: number } = {}): void => {
  if (s.ev.length < 160) s.ev.push({ e, x: p.x, y: p.y, k, ...more });
};
/** 소리를 낸다: k 는 노래를 부르는 중에도 들리는 거리. 듣는 것이 판단은 한다 */
export function noise(s: Sim, p: P, k: number): void {
  if (s.mirror) return;
  s.foe.ears.push({ x: p.x, y: p.y, k });
  if (k > 40) emit(s, "noise", p, k);
}
export const cargo = (s: Sim): number => s.items.reduce((a, i) => a + (i.loaded && !i.gone ? worth(i) : 0), 0);
/** 살아 나온 한 사람의 몫: 못 구한 친구의 몫은 나누지 않고 사라지고, 한 명마다 내 몫에서 UNSAVED 만큼 깎인다. 방을 나간 사람은 crew 에 안 넣는다 */
export const UNSAVED = 0.2;
export const shareOf = (sum: number, crew: number, missing: number): number => Math.floor(((sum / Math.max(1, crew)) * (1 - missing * UNSAVED)) / 10 + 1e-6) * 10;
/** 이만큼 실어야 떠날 수 있다 (사람 수마다). 못 채운 채 가라앉으면 빈손이다 */
export const goal = (people: number): number => 2000 + people * 1000;
/** 나가지 않은 사람 수 */
export const here = (s: Sim): number => s.players.reduce((n, p) => n + (p.left ? 0 : 1), 0);
export const met = (s: Sim): boolean => cargo(s) >= goal(here(s));
export const onDeck = (p: Player): boolean => !p.out && p.taken <= 0 && onBoat(p);
/** 잡혔거나 숨이 다했다: 물건을 놓치고, 잠시 뒤 인형이 된다 */
export function take(s: Sim, p: Player, why: "caught" | "gasp" | "hug" | "eel" | "bow"): void {
  if (s.mirror || p.taken > 0 || p.out) return;
  letGo(s, p, "slip");
  if (alone(s)) p.flames--;
  p.taken = why === "gasp" ? 1.1 : 1.7;
  p.nook = -1;
  p.vx = p.vy = 0;
  p.stair = -1;
  emit(s, why, p, p.flames, { who: p.id });
}
/** 방을 나갔다: 든 것과 안은 인형은 그 자리에 놓인다 */
export function quit(s: Sim, p: Player): void {
  if (p.left) return;
  letGo(s, p);
  if (p.by >= 0) s.players[p.by].mate = -1;
  p.by = p.nook = -1;
  p.doll = false;
  p.taken = 0;
  p.out = p.left = true;
}
/** feed: 이번에 그 사람이 할 입력들 (통신이 밀린 친구는 두 번을 한꺼번에 따라잡기도 한다) */
export function stepSim(s: Sim, dt: number, feed: (p: Player) => readonly Input[] = (p) => [p.input]): void {
  if (s.over) return;
  s.t += dt;
  stepSea(s.sea, s.t, dt, s.rnd, (e) => {
    emit(s, e, { x: 0, y: 0 });
    if (e === "wave") for (const p of s.players) lurch(s, p);
  });
  stepPower(s, dt);
  stepLift(s, s.lift, dt);
  shutGates(s);
  stepPlanks(s, dt);
  for (const n of s.nooks) n.open = Math.max(0, n.open - dt);
  for (const p of s.players) {
    p.handT += dt;
    for (const q of feed(p)) {
      p.input = q;
      stepPlayer(s, p, dt);
    }
  }
  for (const i of s.items) stepItem(s, i, dt);
  stepListener(s, dt);
  stepThings(s, dt);
  const end = s.t >= SINK_AT;
  if (s.depart > 0) s.depart -= dt;
  if (end || (s.depart <= 0 && s.depart > -1 && s.depart !== 0)) {
    s.aboard = s.players.filter((p) => !p.out && p.taken <= 0 && onBoat(p)).map((p) => p.id);
    s.over = !s.aboard.length ? "sunk" : met(s) ? "left" : "short";
  }
  s.lost = s.players.every((p) => p.doll || p.out) && !alone(s) ? s.lost + dt : 0;
  if (!s.over && (s.lost > 2.5 || (alone(s) && s.players.every((p) => p.out)))) s.over = "taken";
}
