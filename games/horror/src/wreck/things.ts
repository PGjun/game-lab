import { letGo } from "./deeds";
import { type Item, KINDS, LIFT } from "./goods";
import { pry } from "./hide";
import { far } from "./listener";
import { BOW, deckOf, FORE, H, HALL, LEVER, LOW, MID, type P, PORCH, SHAFT, THICK } from "./map";
import { DARK } from "./power";
import { depthAt, FLOOD_FROM, SINK_AT, surface } from "./sea";
import { emit, noise, type Player, type Sim, take } from "./sim";
import { foothold, type Mover, pit, plunge, still, travel, upTo } from "./travel";

/**
 * 듣는 선장 말고 배에 사는 것들. 저마다 피하는 법이 다르고, 판마다 섞여 나온다.
 *  (선장과 아이는 가만히 있는 사람을 못 찾는다)
 *  child 빈손 아이: 우는 채 앉아 있다가 두 손을 내밀고 따라온다. 물건을 주면 안고 앉는다. 빈손으로 닿으면 인형으로 만든다(계단에 있는 사람은 못 안는다). 인형을 하나 만들면 한참 얌전하다. 도로 빼앗으면 운다(선장이 온다). 뛰어넘을 수 있다
 *  crab  도둑게: 보석함인 척 앉아 있다. 두고 간 물건을 뱃머리로 물고 간다. 쫓아가 빼앗거나, 던져 맞히면 뒤집힌다
 *  eel   장어: 물이 찬 곳에만 있다. 물에 오래 있으면 온다. 물 밖으로 나오거나, 물에 무언가 던지면 그리로 간다
 *  usher 안내원: 두 손으로 얼굴을 가리고 있다. 등을 보이면 손가락 사이로 보며 다가오고, 보고 있으면 멈춘다. 오래 보면 눈을 감추고 잠깐 얌전하다가 다시 움직인다. 승강기로만 다녀서 계단은 못 오른다. 숨는 것을 보았으면 그 앞에서 노크하고 연다
 *  jelly 해파리 등: 천장에 매달려 다리를 늘였다 줄인다. 닿으면 찌릿하고 큰 소리가 난다
 */
export type Kind = "child" | "crab" | "eel" | "jelly" | "usher";
export const MODES = ["sit", "come", "hug", "wail", "angry", "chest", "roam", "fetch", "flee", "flip", "lurk", "hunt", "lure", "hang", "post"] as const;
export type Mode = (typeof MODES)[number];
export type Thing = Mover & {
  id: number;
  kind: Kind;
  mode: Mode;
  t: number;
  stun: number;
  item: Item | null;
  prey: number;
  touch: number;
  next: number;
  beat: number;
  /** 도둑게가 보석함인 척할 때 손에 잡히는 것 · 해파리 다리 길이와 박자 · 사람이 보았나 */
  fake: Item | null;
  len: number;
  phase: number;
  stand: number;
  watched: boolean;
  stare: number;
  /** 숨는 것을 본 자리 */ nook: number;
  /** 안내원: 손가락이 벌어진 만큼 0~1 · 손을 활짝 펼치고 있는 남은 때 */ peek: number;
  boo: number;
};
const make = (id: number, kind: Kind, mode: Mode, x: number, y: number): Thing => ({
  id,
  kind,
  mode,
  x,
  y,
  face: 1,
  ...still,
  goal: { x, y },
  t: 0,
  stun: 0,
  item: null,
  prey: -1,
  touch: 0,
  next: 0,
  beat: 0,
  fake: null,
  len: 0,
  phase: 0,
  stand: 0,
  watched: false,
  stare: 0,
  nook: -1,
  peek: 0,
  boo: 0,
});
/** 안내원: 이만큼 마주 보면 눈을 감추고, 이만큼 얌전하다 · 붙잡고 손을 펼치는 때 (초) */
const STARE = 3.2,
  SHY = 6;
export const BOO = 1.4;
/** 천장에서 해파리 갓까지 */
export const BELL_Y = 24;

export function crew(s: Pick<Sim, "rnd" | "ship">, people: number): Thing[] {
  const { rnd, ship } = s,
    kinds: Kind[] = ["child", "crab", "eel", "jelly", "usher"],
    out: Thing[] = [],
    clear = (x: number, d: number, gap: number) =>
      Math.abs(x - MID) > HALL + gap * 0.5 &&
      (d > 1 || x < SHAFT.x - PORCH) &&
      !ship.holes.some((h) => (h.y === d * H || h.y === (d - 1) * H) && Math.abs(h.x + 32 - x) < gap + 20) &&
      !ship.rooms.some((r) => r.deck === d && r.x > BOW[d] && Math.abs(r.x - x) < 40);
  // 혼자면 둘, 둘이면 하나가 안 나온다: 무엇이 있는지 판마다 다르다
  for (let n = people; n < 3; n++) kinds.splice(Math.floor(rnd() * kinds.length), 1);
  const spot = (d: number, gap: number): number => {
    for (let k = 0; k < 60; k++) {
      const x = FORE + 60 + rnd() * (LEVER - FORE - 190);
      if (clear(x, d, gap)) return x;
    }
    return FORE + 120;
  };
  for (const k of kinds) {
    if (k === "child") {
      const d = 3 + Math.floor(rnd() * 3),
        c = make(out.length, k, "sit", spot(d, 50), d * H);
      c.next = people < 2 ? 60 : 40;
      out.push(c);
    }
    if (k === "crab")
      for (let n = 0; n < (people > 2 ? 2 : 1); n++) {
        const d = 2 + n * 2 + Math.floor(rnd() * 2),
          c = make(out.length, k, "chest", spot(d, 50), d * H);
        c.next = 30 + rnd() * 20;
        c.fake = {
          id: -10 - n,
          kind: "jewel",
          k: KINDS.jewel,
          x: c.x,
          y: c.y,
          vx: 0,
          vy: 0,
          ground: true,
          hp: 1,
          loose: false,
          gone: false,
          held: [],
          tilt: 0,
          safeT: 0,
          loaded: false,
          chime: 0,
          thief: -1,
        };
        out.push(c);
      }
    if (k === "eel") out.push(make(out.length, k, "lurk", 900, LOW * H));
    if (k === "usher") {
      const c = make(out.length, k, "post", FORE + 60, (2 + Math.floor(rnd() * 3)) * H);
      c.next = 50;
      out.push(c);
    }
    if (k === "jelly")
      for (let n = 0; n < 5; n++) {
        const d = 1 + ((n * 2 + Math.floor(rnd() * 2)) % LOW),
          x = spot(d, 80),
          c = make(out.length, k, "hang", x, (d - 1) * H + THICK);
        if (out.some((q) => q.kind === "jelly" && q.y === c.y && Math.abs(q.x - x) < 200)) continue;
        c.phase = rnd() * 6;
        out.push(c);
      }
  }
  return out;
}
/** 아이는 이만큼 가만히 있는 사람을 놓친다: 그 앞에 앉아 훌쩍인다 */
const CALM = 1.4;
/** 덮치지 않는 사람: 꼭대기 갑판, 숨었거나 인형이 된 사람, 막 깨어난 사람 */
const safe = (p: Player): boolean => p.out || p.nook >= 0 || p.taken > 0 || p.dark > 0 || p.y < 20;
const drop = (i: Item): void => {
  i.thief = -1;
  i.loose = true;
  i.vy = 0;
  i.ground = false;
};
/** 괴물이 든 것을 사람이 빼앗았다 */
export function rob(s: Sim, i: Item, p: Player): void {
  const h = s.things.find((q) => q.id === i.thief);
  i.thief = -1;
  if (!h) return;
  h.item = null;
  h.t = 0;
  if (h.kind === "child") {
    h.mode = "wail";
    h.prey = p.id;
    emit(s, "wail", h);
  } else {
    h.mode = "flee";
    h.next = 14;
  }
}
/** 보석함인 줄 알고 잡았다 */
export function snap(s: Sim, h: Thing, p: Player): void {
  emit(s, "snap", h, 1, { who: p.id });
  noise(s, h, 190);
  p.down = 0.9;
  p.vx = Math.sign(p.x - h.x || 1) * 190;
  h.mode = "flee";
  h.t = 0;
  h.next = 12;
}
/** 날아오거나 굴러온 것에 맞았다 */
export function hitThing(s: Sim, h: Thing, i: Item): boolean {
  if (h.kind === "crab" && h.mode !== "flip") {
    if (h.item) {
      drop(h.item);
      h.item = null;
    }
    h.mode = "flip";
    h.t = 0;
    emit(s, "flip", h);
    return true;
  }
  if (h.kind === "jelly" && h.stun <= 0) {
    h.stun = 14;
    emit(s, "pop", { x: h.x, y: h.y + BELL_Y });
    return true;
  }
  if (h.kind === "usher" && h.stun <= 0) {
    h.stun = 4;
    emit(s, "squash", h);
    return true;
  }
  if (h.kind === "child" && i.k.m >= 10 && h.stun <= 0) {
    h.stun = 4;
    if (h.item) {
      drop(h.item);
      h.item = null;
      h.mode = "come";
    }
    emit(s, "squash", h);
    return true;
  }
  return false;
}
/** 던진 것이 닿는 네모 */
export const touches = (h: Thing, x: number, y: number): boolean =>
  h.kind === "jelly"
    ? Math.abs(x - h.x) < 26 && y - 14 < h.y + BELL_Y + 24 && y > h.y
    : h.kind !== "eel" && Math.abs(x - h.x) < 26 && y > h.y - 50 && y < h.y + 14;

function child(s: Sim, h: Thing, dt: number, late: number): void {
  const near = (): Player | null => {
    let b: Player | null = null,
      m = 1e9;
    for (const p of s.players)
      if (!safe(p) && p.still < CALM) {
        const d = far(p, h);
        if (d < m) {
          m = d;
          b = p;
        }
      }
    return b;
  };
  const hold = (i: Item) => {
    i.thief = h.id;
    i.loose = true;
    i.held = [];
    h.item = i;
    h.mode = "hug";
    h.t = 0;
    h.touch = 0;
    emit(s, "coo", h, 1, { item: i });
  };
  h.beat -= dt;
  if (h.mode === "sit") {
    if (h.beat < 0) {
      h.beat = 1.9;
      emit(s, "sob", h);
    }
    h.stand -= dt;
    if (h.stand > 0) return;
    const p = near();
    if (h.t > h.next || (p && h.t > 4 && deckOf(p.y) === deckOf(h.y) && Math.abs(p.x - h.x) < 210)) {
      h.mode = "come";
      h.t = 0;
      h.stand = 1.3;
    }
    return;
  }
  if (h.mode === "hug") {
    if (h.beat < 0) {
      h.beat = 3.1;
      emit(s, "coo", h, 0);
    }
    if (h.item && (h.item.gone || h.t > 28)) {
      if (!h.item.gone) {
        drop(h.item);
        h.item.x = h.x;
        h.item.safeT = s.t + 1;
      }
      h.item = null;
      h.mode = "sit";
      h.t = 0;
      h.next = 6;
    }
    return;
  }
  if (h.mode === "wail") {
    if (h.beat < 0) {
      h.beat = 0.5;
      noise(s, h, 640);
    }
    if (h.t > 2.4) {
      h.mode = "angry";
      h.t = 0;
    }
    return;
  }
  // 일어서서 이쪽을 보는 동안
  h.stand -= dt;
  if (h.stand > 0) {
    const p = near();
    if (p) h.face = Math.sign(p.x - h.x) || 1;
    return;
  }
  const angry = h.mode === "angry",
    p = angry && !safe(s.players[h.prey]) && s.players[h.prey].still < CALM ? s.players[h.prey] : near();
  if (angry && h.t > 8) {
    h.mode = "come";
    h.t = 0;
  }
  // 가까이 놓인 물건이 있으면 그것부터 안는다
  let gift: Item | null = null;
  for (const i of s.items)
    if (
      !i.gone &&
      !i.loaded &&
      i.loose &&
      i.k.m <= LIFT &&
      !i.held.length &&
      i.thief < 0 &&
      deckOf(i.y) === deckOf(h.y) &&
      Math.abs(i.x - h.x) < 150 &&
      s.t > i.safeT + 0.2 &&
      (!gift || Math.abs(i.x - h.x) < Math.abs(gift.x - h.x))
    )
      gift = i;
  if (h.stair < 0 && gift) h.goal = { x: gift.x, y: h.y };
  else if (p) h.goal = { x: p.x + (deckOf(p.y) === deckOf(h.y) && Math.abs(p.x - h.x) > 70 ? p.vx * 0.8 : 0), y: Math.max(1, deckOf(p.y)) * H };
  else {
    h.mode = "sit";
    h.t = 0;
    h.next = 8;
    return;
  }
  const wet = depthAt(s.sea, h) > 24,
    r = travel(s, h, (angry ? 142 : 64 + late * 22) * (wet ? 0.75 : 1), dt, "both");
  h.touch -= r.moved;
  if (h.touch < 0) {
    h.touch = angry ? 40 : 30;
    emit(s, "slap", h, angry ? 1 : 0);
  }
  if (gift && Math.abs(gift.x - h.x) < 15 && h.stair < 0) {
    hold(gift);
    return;
  }
  for (const q of s.players)
    if (!safe(q) && q.stair < 0 && q.still < CALM && Math.abs(q.x - h.x) < 20 && Math.abs(q.y - h.y) < 36) {
      if (q.hold && q.hold.k.m <= LIFT) {
        const i = q.hold;
        q.hold = null;
        emit(s, "snatch", h, 1, { who: q.id, item: i });
        hold(i);
      } else {
        take(s, q, "hug");
        h.mode = "sit";
        h.t = 0;
        h.next = 34;
        h.stand = 26;
      }
      return;
    }
}
function crab(s: Sim, h: Thing, dt: number): void {
  const d = deckOf(h.y),
    crowd = s.players.some((p) => !p.out && far(p, h) < 300),
    run = (to: number, v: number): boolean => {
      const dx = upTo(s, h, foothold(s, h, to)) - h.x;
      if (Math.abs(dx) < 5) {
        h.moving = 0;
        return true;
      }
      h.face = Math.sign(dx);
      h.x += h.face * Math.min(Math.abs(dx), v * dt);
      h.step += v * dt * 0.12;
      h.moving = 1;
      h.beat -= dt;
      if (h.beat < 0) {
        h.beat = 0.16;
        emit(s, "scuttle", h);
      }
      return false;
    };
  // 물이 깊어지면 아무도 안 볼 때 한 층 올라온다
  if (d > 1 && depthAt(s.sea, h) > 90 && !crowd) {
    if (h.item) {
      drop(h.item);
      h.item = null;
    }
    h.y -= H;
    h.x = Math.max(BOW[d - 1] + 80, h.x);
    h.mode = "chest";
    h.t = 0;
  }
  if (h.fake) {
    h.fake.x = h.x;
    h.fake.y = h.y;
  }
  if (h.mode === "flip") {
    if (h.t > 6) {
      h.mode = "flee";
      h.t = 0;
    }
    return;
  }
  if (h.mode === "flee") {
    const home = BOW[d] + 70;
    // 빈손이면 어디로 달아날지 처음에 한 번만 정한다: 사람 반대쪽으로, 승강기 쪽이 막다르면 뱃머리로
    if (!h.item && h.t <= dt) {
      const p = s.players.reduce((a, b) => (far(a, h) < far(b, h) ? a : b));
      h.goal = { x: h.x > LEVER - 200 ? home : Math.max(home, Math.min(LEVER - 80, h.x + (h.x > p.x ? 1 : -1) * 330)), y: h.y };
    }
    if (run(h.item ? home : h.goal.x, 122)) {
      if (h.item) {
        const i = h.item;
        drop(i);
        i.x = h.x;
        i.safeT = s.t + 60;
        h.item = null;
      }
      if (!crowd || h.t > 9) {
        h.mode = "chest";
        h.t = 0;
        h.next = 12 + s.rnd() * 14;
      }
    }
    return;
  }
  if (h.mode === "chest") {
    if (h.t > h.next) {
      h.mode = "roam";
      h.t = 0;
    }
    return;
  }
  let want: Item | null = null;
  for (const i of s.items)
    if (
      !i.gone &&
      !i.loaded &&
      i.loose &&
      i.k.m <= LIFT &&
      !i.held.length &&
      i.thief < 0 &&
      Math.abs(i.y - h.y) < 6 &&
      i.safeT < s.t &&
      upTo(s, h, i.x) === i.x &&
      (!want || Math.abs(i.x - h.x) < Math.abs(want.x - h.x))
    )
      want = i;
  if (want) {
    if (run(want.x, 96)) {
      want.thief = h.id;
      h.item = want;
      h.mode = "flee";
      h.t = 1;
      emit(s, "pinch", h, 1, { item: want });
    }
  } else if (run(h.goal.x, 60)) {
    h.goal = { x: BOW[d] + 80 + s.rnd() * (SHAFT.x - BOW[d] - 180), y: h.y };
    if (h.t > 14 && !crowd) {
      h.mode = "chest";
      h.t = 0;
      h.next = 10 + s.rnd() * 14;
    }
  }
}
function eel(s: Sim, h: Thing, dt: number, late: number): void {
  if (depthAt(s.sea, { x: BOW[LOW] + 90, y: LOW * H }) < 46) return;
  const swims = (p: P) => depthAt(s.sea, { x: p.x, y: deckOf(p.y) * H }) > 16;
  if (s.lure && h.mode !== "lure" && swims(s.lure)) {
    h.mode = "lure";
    h.t = 0;
    h.goal = { x: s.lure.x, y: deckOf(s.lure.y) * H };
  }
  if (h.mode === "lure") {
    if (h.t > 5.5) {
      h.mode = "lurk";
      h.t = 0;
    } else travel(s, h, 200, dt);
    return;
  }
  if (h.mode === "lurk") {
    const p = h.t > h.next ? s.players.find((q) => !safe(q) && q.wetT > 6) : undefined;
    if (p) {
      h.mode = "hunt";
      h.t = 0;
      h.prey = p.id;
      emit(s, "ripple", h, 1, { who: p.id });
      return;
    }
    if (travel(s, h, 60, dt).there) {
      let d = deckOf(h.y);
      if (d > 1 && swims({ x: BOW[d - 1] + 120, y: (d - 1) * H }) && s.rnd() < 0.6) d--;
      h.goal = { x: BOW[d] + 90 + s.rnd() * 700, y: d * H };
      if (!swims(h.goal)) h.goal = { x: h.x, y: h.y };
    }
    return;
  }
  const p = s.players[h.prey];
  if (safe(p) || p.wetT <= 0 || h.t > 22) {
    h.mode = "lurk";
    h.t = 0;
    h.next = 2.5;
    return;
  }
  h.goal = { x: p.x, y: Math.max(1, deckOf(p.y)) * H };
  h.beat -= dt;
  if (h.beat < 0) {
    h.beat = 0.7;
    emit(s, "ripple", h, 0, { who: p.id });
  }
  if (h.stair >= 0 || depthAt(s.sea, { x: h.x + Math.sign(p.x - h.x) * 20, y: deckOf(h.y) * H }) > 12) travel(s, h, 122 + late * 26, dt);
  if (Math.abs(p.x - h.x) < 26 && Math.abs(deckOf(p.y) - deckOf(h.y)) < 1 && depthAt(s.sea, p) > 12 && h.t > 1) {
    take(s, p, "eel");
    h.mode = "lurk";
    h.t = 0;
    h.next = 26;
  }
}
/** 장어가 그려지고 무는 높이: 그 층 바닥과 물낯 사이 */
export const eelY = (s: Sim, h: Thing): number => (h.stair >= 0 ? h.y - 20 : Math.max(surface(s.sea, h.x) + 16, h.y - 26));
/** 해파리 다리 길이: 때만 알면 기기마다 같다 */
export const tentacle = (h: Thing, t: number): number => (h.stun > 0 ? 14 : 22 + 76 * (0.5 - 0.5 * Math.cos(t * 1.35 + h.phase)));
function jelly(s: Sim, h: Thing): void {
  h.len = tentacle(h, s.t);
  const x = h.x + Math.sin(s.sea.tilt) * (h.len + BELL_Y) * 0.8,
    tip = h.y + BELL_Y + 10 + h.len;
  if (h.stun > 0) return;
  for (const p of s.players)
    if (!safe(p) && p.down <= 0 && p.stair < 0 && Math.abs(p.x - x) < 17 && tip > p.y - 48 && p.y > h.y + 40 && p.y - h.y < 175) {
      p.down = 1.15;
      letGo(s, p, "slip");
      h.stun = 5;
      emit(s, "zap", p, 1, { who: p.id });
      noise(s, p, 430);
    }
}
/** 안내원을 보고 있나: 같은 층에서 그쪽으로 얼굴을 두고 있다 */
const eyes = (s: Sim, h: Thing): boolean =>
  s.players.some((p) => !safe(p) && p.down <= 0 && Math.abs(p.y - h.y) < 80 && Math.abs(p.x - h.x) < 460 && Math.sign(h.x - p.x) === p.face);
/** 안내원이 서 있을 자리: 승강기와 문 앞을 비우고 방 쪽으로. 바닥이 뚫린 데는 피한다 */
function aside(s: Sim, x: number, y: number): number {
  let to = Math.min(SHAFT.x - 190, x);
  for (const o of s.ship.holes) if (o.y === y && to > o.x - 30 && to < o.x + o.w + 30) to = o.x - 40;
  return to;
}
/** 불이 나간 동안: 고른 사람 쪽으로 조용히 다가온다. 잡지는 않고 등불이 안 닿는 데서 기다린다. 다른 층이면 아무도 없는 어둠 속으로 옮겨 온다 */
const LURK = 104;
function prowl(s: Sim, h: Thing, dt: number): void {
  h.peek = Math.max(0, h.peek - dt * 3);
  h.boo = 0;
  h.nook = -1;
  h.stare = 0;
  h.stand = 0;
  h.watched = false;
  h.mode = "post";
  const p = s.players[s.power.who];
  if (!p || safe(p)) return;
  const y = Math.max(1, deckOf(p.y)) * H,
    lone = (x: number, at: number) => s.players.every((q) => q.out || Math.abs(q.y - at) > 100 || Math.abs(q.x - x) > 280),
    clear = (x: number) => x > FORE + 30 && x < SHAFT.x - 40 && !s.ship.holes.some((o) => !o.laid && o.y === y && x > o.x - 14 && x < o.x + o.w + 14);
  if (Math.abs(h.y - y) > 4 || Math.abs(h.x - p.x) > 520) {
    if (s.power.left > DARK * 0.6 || !lone(h.x, h.y)) return;
    const x = [1, -1].map((k) => p.x + p.face * k * 340).find((q) => clear(q) && lone(q, y));
    if (x === undefined) return;
    h.x = x;
    h.y = y;
    h.inside = false;
    h.plan = -1;
  }
  const dx = p.x - h.x,
    d = Math.min(Math.max(0, Math.abs(dx) - LURK), 90 * dt);
  h.face = Math.sign(dx) || 1;
  if (d > 0 && clear(h.x + h.face * d)) {
    h.x += h.face * d;
    h.step += d * 0.05;
    h.moving = 1;
    h.touch -= d;
    if (h.touch < 0) {
      h.touch = 30;
      emit(s, "click", h);
    }
  }
}
/** 불이 켜졌다: 다가와 있었으면 바로 앞에 서 있다. 잠깐은 얼굴을 가린 채 가만히 있다 */
export function loom(s: Sim): void {
  const h = s.things.find((q) => q.kind === "usher"),
    p = s.players[s.power.who];
  if (!h || !p || safe(p) || p.stair >= 0 || Math.abs(h.y - p.y) > 20 || Math.abs(h.x - p.x) > LURK + 40) return;
  const side =
    [p.face, -p.face].find((k) => {
      const x = p.x + k * 44;
      return x > FORE + 20 && x < SHAFT.x - 20 && !s.ship.holes.some((o) => !o.laid && o.y === h.y && x > o.x && x < o.x + o.w);
    }) ?? 0;
  if (side) h.x = p.x + side * 44;
  h.face = Math.sign(p.x - h.x) || 1;
  h.stand = 1.6;
  h.t = 0;
  emit(s, "loom", h, 1, { who: p.id });
}
/** 안내원이 쫓는 빠르기: 사람 뛰기의 1.5배. 등을 보이면 못 따돌리고, 마주 보면 선다 */
const CHASE = 225;
function usher(s: Sim, h: Thing, dt: number): void {
  if (s.power.left > 0) {
    prowl(s, h, dt);
    return;
  }
  // 칸에 있으면 칸과 같이 오르내린다
  const car = s.lift,
    shaft = h.x > car.x - 4 && h.x < car.x + car.w + 4;
  if (shaft && (car.moving || car.wait > 0) && Math.abs(h.y - car.y) < 40) h.inside = true;
  if (h.inside) h.y = car.y;
  const look = h.stand > 0 ? 0 : h.watched ? 1 - h.stare / STARE : h.mode === "come" ? 1 : 0;
  h.peek += (look - h.peek) * Math.min(1, dt * 9);
  h.boo = Math.max(0, h.boo - dt);
  // 얌전하던 것이 끝나면 곧바로 사람을 찾아 나선다
  const calm = h.stand > 0;
  h.stand -= dt;
  // 얌전할 때도 승강기나 문 앞은 비켜 준다 (놀래킨 다음에)
  if (h.stand > 0) {
    if (h.boo <= 0 && (h.inside || h.x > SHAFT.x - 180)) {
      const y = Math.max(1, deckOf(h.y)) * H;
      if (!h.inside || !car.moving) h.goal = { x: aside(s, h.x, y), y };
      const q = travel(s, h, 120, dt, "lift");
      if (q.moved && (h.touch -= q.moved) < 0) {
        h.touch = 30;
        emit(s, "click", h);
      }
    }
    return;
  }
  if (calm) {
    h.t = 0;
    h.next = 1;
  }
  // 구멍을 건너뛰는 중에는 멈추지 않는다
  const seen = eyes(s, h) && !pit(s, h);
  h.watched = seen;
  // 한참 마주 보고 있으면 손가락을 닫아 눈을 감추고 잠깐 얌전하다
  if (seen) {
    h.stare += dt;
    if (h.stare > STARE) {
      h.stare = 0;
      h.stand = SHY;
      h.mode = "post";
    }
    return;
  }
  h.stare = Math.max(0, h.stare - dt * 0.4);
  const who = s.players[h.prey];
  if (h.nook < 0 && h.mode === "come" && who && who.nook >= 0 && !h.inside && Math.abs(who.y - h.y) < 60 && Math.abs(who.x - h.x) < 430) {
    h.nook = who.nook;
    h.beat = 0;
  }
  const tap = (d: number) => {
    h.touch -= d;
    if (h.touch < 0) {
      h.touch = 30;
      emit(s, "click", h);
    }
  };
  if (h.nook >= 0) {
    const n = s.nooks[h.nook];
    if (!who || who.nook !== h.nook) h.nook = -1;
    else {
      const dx = n.x - h.x,
        d = Math.min(Math.max(0, Math.abs(dx) - 24), 120 * dt);
      h.mode = "come";
      h.t = 0;
      h.face = Math.sign(dx) || 1;
      if (d > 0) {
        h.x += h.face * d;
        h.step += d * 0.05;
        h.moving = 1;
        tap(d);
        return;
      }
      const was = h.beat;
      h.beat += dt;
      if (was < 0.7 && h.beat >= 0.7) emit(s, "knock", n, 1);
      if (h.beat > 3) {
        pry(s, n);
        take(s, who, "bow");
        h.boo = BOO;
        h.nook = -1;
        h.mode = "post";
        h.stand = 24;
      }
      return;
    }
  }
  const l = h.inside ? s.lift : null;
  let prey: Player | null = null;
  for (const p of s.players)
    if (!safe(p) && p.stair < 0 && Math.abs(p.y - h.y) < 60 && Math.abs(p.x - h.x) < 430 && (!prey || Math.abs(p.x - h.x) < Math.abs(prey.x - h.x))) prey = p;
  if (prey) {
    h.prey = prey.id;
    h.mode = "come";
    h.t = 0;
    const v = CHASE * dt,
      dx = (h.inside ? prey.x : upTo(s, h, prey.x)) - h.x;
    let x = h.x + Math.sign(dx) * Math.min(Math.abs(dx), v);
    if (l && (l.moving || l.wait > 0)) x = Math.max(l.x + 12, Math.min(l.x + l.w - 12, x));
    else if (l) {
      h.inside = false;
      h.plan = -1;
    }
    const d = Math.abs(x - h.x);
    if (d > 0.01) {
      h.face = Math.sign(dx);
      h.x = x;
      h.step += d * 0.05;
      h.moving = 1;
      tap(d);
    }
    if (Math.abs(prey.x - h.x) < 22 && Math.abs(prey.y - h.y) < 40) {
      take(s, prey, "bow");
      h.boo = BOO;
      h.mode = "post";
      h.t = 0;
      h.stand = 24;
    }
    return;
  }
  // 아무도 없으면 같은 층에 있는 사람 쪽으로 걷는다. 이 층에 아무도 없으면 서성이다가 가끔만 승강기로 다른 층에 간다
  if (h.mode === "come") {
    h.mode = "post";
    h.t = 0;
    const y = Math.max(1, deckOf(h.y)) * H;
    h.goal = { x: aside(s, h.x, y), y };
  }
  if (h.t > h.next && !h.inside) {
    h.t = 0;
    h.next = 18 + s.rnd() * 14;
    const live = s.players.filter((p) => !safe(p)),
      here = live.filter((p) => deckOf(p.y) === deckOf(h.y)),
      pool = here.length ? here : s.rnd() < 0.4 ? live : [],
      p = pool[Math.floor(s.rnd() * pool.length)],
      y = Math.max(1, deckOf((p ?? h).y)) * H;
    h.goal = { x: aside(s, p ? p.x + 220 : FORE + 80 + s.rnd() * (SHAFT.x - FORE - 280), y), y };
    h.plan = -1;
  }
  const r = travel(s, h, 120, dt, "lift");
  if (r.moved) tap(r.moved);
  else if (r.there) h.face = h.x < MID ? 1 : -1;
}
/** 구멍으로 떨어져 바닥에 부딪혔다: 한동안 못 움직이고, 쿵 소리가 선장에게도 들린다 */
function tumble(s: Sim, h: Thing): void {
  noise(s, h, 300);
  h.nook = -1;
  if (h.kind === "crab") {
    if (h.item) {
      drop(h.item);
      h.item = null;
    }
    h.mode = "flip";
    h.t = 0;
    return;
  }
  h.stun = 2.4;
  if (h.kind === "usher") {
    h.mode = "post";
    h.t = 0;
    h.goal = { x: h.x, y: h.y };
  }
}
export function stepThings(s: Sim, dt: number): void {
  const late = Math.max(0, (s.t - FLOOD_FROM) / (SINK_AT - FLOOD_FROM));
  for (const p of s.players) p.wetT = depthAt(s.sea, p) > 10 && p.taken <= 0 ? Math.min(6, p.wetT + dt) : Math.max(0, p.wetT - dt * 3);
  for (const h of s.things) {
    h.t += dt;
    const fell = h.kind === "eel" || h.kind === "jelly" ? "" : plunge(s, h, dt);
    h.moving = 0;
    if (fell) {
      if (fell === "land") tumble(s, h);
      continue;
    }
    const stunned = h.stun > 0;
    h.stun = Math.max(0, h.stun - dt);
    if (stunned && h.kind !== "jelly") continue;
    if (h.kind === "child") child(s, h, dt, late);
    else if (h.kind === "crab") crab(s, h, dt);
    else if (h.kind === "eel") eel(s, h, dt, late);
    else if (h.kind === "usher") usher(s, h, dt);
    else jelly(s, h);
  }
  s.lure = null;
}
