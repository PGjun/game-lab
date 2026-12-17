import { claimLoot, LOOT_SOURCES, nearLoot } from "./personalLoot";
import { bugByKey, dayPart, dayTime, fishByKey, heldByKey } from "./ambient";
import { FIND_KEEP, FINDS, findByKey } from "./finds";
import { isNightOnly } from "./fishes";
import { moveOldDex, noteDex } from "./dex";
import { bagFull, buy, COINS_MAX, DROP_BACK, DROP_BACK_MAX, dropItem, importSave, itemPrice, parseGoods, payStyle, sellItems, STASH_MAX, stashPut, stashTake, stashUsed, undropItem, type Save, type StockSlot } from "./economy";
import { createQuietCasts, type Cast } from "./quietbite";
import { FURN_DECO, nearStructure, TENT_DECO, type Deco } from "./decos";
import { createDecoBoard } from "./villagedeco";
import { BLUSH_COUNT, COLOR_COUNT, EYE_COUNT, H, HAIR_COUNT, MAX_PLAYERS, SHAPE_COUNT, NET_R, PICK_R, WALK_SPEED, type Catch, type NoWhy, type Player, type Vec, type WorldIn, type WorldOut } from "./types";
import { BOATSHOP, nearBoatShop, nearCollector, nearShop, nearStash, nearSupply, nearWalkable, PETSHOP, SPAWN, zoneAt } from "./world";
import { countQuest, QUEST_CANCEL_WAIT, QUEST_REROLL_PRICE, QUESTS, questItemIndex, questOpen, rollQuests, type QuestMessage } from "./quests";
import { cleanName, type Pet } from "./pets";
import { cleanNick, nickKey } from "./nick";
import { BOAT_KINDS, boatFits, boatsTouch, canBoard, deckWorld, freeBerth, landingSpot, LAUNCH_SLACK, launchSpot, nearHelm, onDeck, BOAT_LANDING, canRecall, RENT_PRICE, shipIndex, speedOf, spotOf, type Boat } from "./boats";
import { furnLift, furnPlace, hasCabinStash, tankPut, tankTake } from "./cabin";
import { dressShip, SHIP_ROOM, upgradeSpeed } from "./ships";
import { MAP } from "./island";

declare const LOCAL_DEV_GRANT: boolean;

/**
 * 방 서버에서 도는 마을 심판. 매 순간 계산하지 않고, 메시지가 올 때만 일한다 (그래서 서버가 쉴 수 있다).
 *  - 물고기·곤충·떨어진 것(사과·조개)은 각 기기가 씨앗과 시계로 똑같이 계산한다 (ambient.ts). 서버는 "잡았다"가 말이 되는지만 본다:
 *    그 이름표가 지금 살아 있나, 이미 잡혔나, 내 곁에 있었나, 너무 잦지 않나. 종류·크기는 서버가 정한다.
 *  - 돈·가방·상점은 서버가 셈한다 (기기에서 고쳐도 소용없음). 바뀐 저장은 방(room.ts)이 모아서 쓴다.
 *  - 위치는 받은 대로 다른 사람에게 넘기되, 너무 빨리 움직였으면(순간이동) 받지 않는다.
 * 화면(DOM) 없이 돈다.
 */

/** 마을 씨앗과 태어난 때 (마을 주인 저장에 남는다) */
export type VillageData = { seed: number; born: number };
export type { Cast };
/** 보낼 것: 한 사람 · 모두 · 보낸 사람 빼고 모두 (마을에 있는 사람만) */
export type Out = { to: number | "all" | "others"; m: WorldOut };

/** 낚았다고 할 때 그 물고기가 지난 FISH_LOOK 초 동안 이만큼 안에 왔어야 한다 */
const FISH_REACH = 330;
const FISH_LOOK = 25;
/** 곤충은 지금(조금 전) 이만큼 안 */
const BUG_REACH = NET_R + 150;
/** 줍기: 이만큼 안 (보낸 위치가 조금 늦어도 봐준다) */
const PICK_REACH = PICK_R + 70;
/** 같은 사람이 이보다 자주 잡을 수는 없다 (초) */
const FISH_GAP = 2;
const BUG_GAP = 0.35;
const PICK_GAP = 0.35;
/** 잡힌 것은 이만큼 기억 (생이 끝나면 이름표도 바뀐다) */
const CAUGHT_KEEP = 90_000;
/** 위치: 이보다 자주 오면 버린다 (초당 14번) */
const ME_GAP = 1000 / 14;
/**
 * 걷기·배 몰기 판정: 갈 수 있는 거리가 시간 따라 (빠르기 × 넉넉함) 쌓이고 (최대 MOVE_BANK초 치), 움직인 만큼 준다.
 * 통신이 잠깐 막혔다가 위치가 몰려 와도 막힌 동안 쌓인 거리로 받아 준다 (받은 때 간격으로만 재면 뒤로 되돌린다)
 */
const SPEED_SLACK = 1.6;
const MOVE_BANK = 1.5;
type Gait = { at: number; room: number };
const gait = (now: number, speed: number): Gait => ({ at: now, room: speed * SPEED_SLACK * MOVE_BANK });
/** d 만큼 움직여도 되는지 (되면 그만큼 쓴다). 말이 안 되는 자리는 d = Infinity */
function stride(g: Gait, d: number, speed: number, now: number): boolean {
  const per = speed * SPEED_SLACK;
  const room = Math.min(per * MOVE_BANK, g.room + (per * Math.max(0, now - g.at)) / 1000);
  g.at = now;
  g.room = d <= room ? room - d : room;
  return d <= room;
}
/** 다시 들어올 때 마지막 자리가 막혔으면 이만큼 안에서 걸을 수 있는 곳을 찾는다 */
const AT_NEAR = 40;
/** 배 가게·배 곁인지 볼 때 보낸 위치가 조금 늦어도 봐준다, 배 가게 가판대 앞에서 이만큼 */
const NEAR_SLACK = 40;
const TALK_R = 60;
/** 펫샵 문 앞에서 이만큼 */
const PETSHOP_R = 72;
const QUEST_GAP = 250;
/** 닉네임 정하기·바꾸기는 이보다 자주 못 한다 (ms, 겹치면 다시 고르는 사이) */
const NICK_GAP = 800;

type Mate = Gait & { p: Player; cabinAt?: Vec; cabinTick?: number; save: Save; fresh: boolean; fishAt: number; bugAt: number; pickAt: number; questAt: number; nickAt: number; drops?: Kept[] };
/** 방금 버린 것: 버린 사람만 DROP_BACK 초 안에 다시 주울 수 있다 (방 메모리만, 저장 안 함) */
type Kept = { id: number; at: number; x: number; y: number; item: Catch | StockSlot };
/** 다시 줍기: 늦게 온 메시지를 봐주는 시간 (ms), 버린 자리에서 닿는 거리 (화면은 발 앞에 놓는다) */
const DROP_LATE = 1000;
const DROP_REACH = PICK_REACH + 40;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
/** 0 ~ count-1 정수 (머리·눈 같은 번호) */
const inRange = (v: unknown, count: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < count;
const inMap = (p: Vec) => p.x >= MAP.x0 && p.x <= MAP.x1 && p.y >= MAP.y0 && p.y <= H;
/** 데리고 다니는 펫 (다른 사람 화면에 보낼 것) */
const petOf = (s: Save): Pet | null => {
  const p = s.pets.find((o) => o.kind === s.pet);
  return p ? { ...p } : null;
};

/**
 * caught: 잡혀서 없는 이름표 → 잊을 때, decos: 놓인 장식품 (둘 다 방이 저장해 두었다가 넘긴다)
 */
export function createVillage(data: VillageData, caught: Map<string, number>, decos: Deco[] = []) {
  const mates = new Map<number, Mate>();
  /** 버린 것 번호 (방 메모리, 다시 줍기에 쓴다) */
  let dropSeq = 0;
  const board = createDecoBoard(decos);
  const decoList = (): Out => ({ to: "all", m: { k: "decos", decos: board.list() } });
  const quiet = createQuietCasts(data.seed);
  const dirty = new Set<number>();
  let caughtChanged = false;
  /** 배 (저장소에 쓰지 않는다: 방이 탄 사람 연결에 붙여 두었다가, 서버가 잠들었다 깨면 restoreBoat 로 되살린다) */
  const boats = new Map<number, Boat>();
  const sailAt = new Map<number, Gait>();
  let nextBoat = 1;
  /** 마을 시계 (초) */
  const clock = (now: number) => (now - data.born) / 1000;

  const no = (seat: number, why: NoWhy, key?: string): Out[] => [{ to: seat, m: { k: "no", why, key } }];
  const changed = (seat: number, m: Mate): Out => {
    m.fresh = false;
    dirty.add(seat);
    return { to: seat, m: { k: "save", save: m.save } };
  };
  function questMsg(seat: number, m: Mate, msg: QuestMessage, now: number): Out[] {
    if (m.p.on || !nearCollector(m.p, NEAR_SLACK)) return no(seat, "far", "quest");
    if (now - m.questAt < QUEST_GAP) return no(seat, "fast", "quest");
    m.questAt = now;
    const state = m.save.quests;
    const saveChange = () => {
      state.rev = (state.rev + 1) % Number.MAX_SAFE_INTEGER;
      return [changed(seat, m)];
    };
    if (msg.k === "quest-open") {
      if (state.active !== null || state.until > now || state.offers.length) return [];
      state.until = 0;
      state.offers = rollQuests([]);
      return saveChange();
    }
    if (msg.rev !== state.rev || state.until > now) return no(seat, "bad", "quest");
    if (msg.k === "quest-accept" || msg.k === "quest-reroll") {
      if (state.active !== null || !state.offers.length) return no(seat, "bad", "quest");
      if (msg.k === "quest-accept") {
        if (!state.offers.includes(msg.id) || !questOpen(state, msg.id, now)) return no(seat, "bad", "quest");
        state.active = msg.id;
        state.offers = [];
      } else {
        if (m.save.coins < QUEST_REROLL_PRICE) return no(seat, "bad", "quest");
        m.save.coins -= QUEST_REROLL_PRICE;
        state.offers = rollQuests(state.offers);
      }
      return saveChange();
    }
    if (state.active === null) return no(seat, "bad", "quest");
    if (msg.k === "quest-cancel") {
      state.active = null;
      state.until = now + QUEST_CANCEL_WAIT;
      return saveChange();
    }
    const quest = QUESTS[state.active];
    const pick = questItemIndex(m.save.bag, quest);
    if (pick < 0) return no(seat, "bad", "quest");
    const amount = itemPrice(m.save.bag[pick]) + quest.bonus;
    if (m.save.coins + amount > COINS_MAX) return no(seat, "bad", "quest");
    m.save.bag.splice(pick, 1);
    m.save.coins += amount;
    countQuest(state, state.active, now);
    state.offers = rollQuests([state.active]);
    state.active = null;
    return [...saveChange(), { to: seat, m: { k: "quest-paid", amount } }];
  }
  const remember = (key: string, now: number, keep = CAUGHT_KEEP) => {
    for (const [k, until] of caught) if (until < now) caught.delete(k);
    caught.set(key, now + keep);
    caughtChanged = true;
  };

  /** 받은 캐릭터가 말이 되면 깨끗한 모양으로 */
  function parsePlayer(v: unknown, m: Mate): Player | null {
    const p = v as Player | null;
    if (!p || typeof p !== "object" || !num(p.x) || !num(p.y) || !inMap(p)) return null;
    let bob: Vec | null = null;
    if (p.bob) {
      if (!num(p.bob.x) || !num(p.bob.y) || dist(p.bob, p) > 260) return null;
      bob = { x: p.bob.x, y: p.bob.y };
    }
    const hat = p.hat === -1 || m.save.hats.includes(p.hat) ? p.hat : -1;
    const hair = inRange(p.hair, HAIR_COUNT) ? p.hair : 0;
    const eye = inRange(p.eye, EYE_COUNT) ? p.eye : 0;
    const blush = inRange(p.blush, BLUSH_COUNT) ? p.blush : 0;
    const shape = inRange(p.shape, SHAPE_COUNT) ? p.shape : 0;
    const outfit = p.outfit === -1 || m.save.outfits.includes(p.outfit) ? p.outfit : -1;
    const fk = typeof p.fk === "string" && p.fk.length <= 24 ? p.fk : null;
    const on = p.on && num(p.on.x) && num(p.on.y) ? { x: p.on.x, y: p.on.y } : null;
    // 색·닉네임은 서버가 정한 것 그대로 (기기가 보낸 값은 안 믿는다)
    return { x: p.x, y: p.y, on, bob, hat, hair, eye, blush, shape, outfit, color: m.p.color, fk, pet: petOf(m.save), nick: m.p.nick, cabin: m.p.cabin };
  }

  function claimFish(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.fishAt < FISH_GAP * 1000) return no(seat, "fast", key);
    if (bagFull(m.save)) return no(seat, "full", key);
    const t = clock(now);
    if (key.startsWith("q:")) {
      const f = quiet.claim(seat, key, t);
      if (!f || caught.has(key)) return no(seat, "gone", key);
      return awardFish(seat, m, f, now);
    }
    // 싸우는 사이 생이 막 끝났어도 봐준다. 생이 끝났어도 이 사람 찌 곁이라 남은 물고기면 받는다
    const bob = quiet.bob(seat);
    const f = fishByKey(data.seed, key, t) ?? fishByKey(data.seed, key, t - 6)
      ?? (bob && (heldByKey(data.seed, key, t, bob) ?? heldByKey(data.seed, key, t - 6, bob)));
    if (!f || caught.has(key)) return no(seat, "gone", key);
    if (isNightOnly(f.sp) && dayPart(dayTime(t)) !== 3) return no(seat, "gone", key);
    let near = dist(f, m.p);
    for (let k = 0; k <= FISH_LOOK; k++) {
      const g = fishByKey(data.seed, key, t - k);
      if (g) near = Math.min(near, dist(g, m.p));
    }
    if (near > FISH_REACH) return no(seat, "far", key);
    return awardFish(seat, m, f, now);
  }

  function awardFish(seat: number, m: Mate, f: { key: string; sp: number; size: number }, now: number): Out[] {
    m.fishAt = now;
    remember(f.key, now);
    if (f.key.startsWith("q:")) quiet.watch(seat, null, clock(now));
    const c = { sp: f.sp, size: f.size };
    m.save.bag.push(c);
    if (m.save.bait > 0) m.save.bait--;
    const rec = noteDex(m.save.dex, c);
    return [{ to: "all", m: { k: "caught", who: seat, key: f.key, sp: f.sp, size: f.size, rec } }, changed(seat, m)];
  }

  function claimBug(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.bugAt < BUG_GAP * 1000) return no(seat, "fast", key);
    if (bagFull(m.save)) return no(seat, "full", key);
    const t = clock(now);
    const b = bugByKey(data.seed, key, t) ?? bugByKey(data.seed, key, t - 1);
    if (!b || caught.has(key)) return no(seat, "gone", key);
    const back = bugByKey(data.seed, key, t - 0.5);
    if (Math.min(dist(b, m.p), back ? dist(back, m.p) : Infinity) > BUG_REACH) return no(seat, "far", key);
    m.bugAt = now;
    remember(key, now);
    const c = { sp: b.sp, size: b.size, bug: true };
    m.save.bag.push(c);
    const rec = noteDex(m.save.dex, c);
    return [{ to: "all", m: { k: "bugged", who: seat, key, sp: b.sp, size: b.size, rec } }, changed(seat, m)];
  }

  /** 주움: 지금 놓여 있고, 아무도 안 주웠고, 내 곁인가 */
  function claimFind(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.pickAt < PICK_GAP * 1000) return no(seat, "fast", key);
    if (bagFull(m.save)) return no(seat, "full", key);
    const t = clock(now);
    const f = findByKey(data.seed, key, t) ?? findByKey(data.seed, key, t - 1);
    if (!f || caught.has(key)) return no(seat, "gone", key);
    if (FINDS[f.sp].home === "shore" && dayPart(dayTime(t)) !== 3) return no(seat, "gone", key);
    if (dist(f, m.p) > PICK_REACH) return no(seat, "far", key);
    m.pickAt = now;
    remember(key, now, FIND_KEEP);
    const c = { sp: f.sp, size: f.size, find: true };
    m.save.bag.push(c);
    const rec = noteDex(m.save.dex, c);
    return [{ to: "all", m: { k: "found", who: seat, key, sp: f.sp, size: f.size, find: true, rec } }, changed(seat, m)];
  }

  // ---------- 배 ----------
  const boatOf = (seat: number) => [...boats.values()].find((b) => b.riders.includes(seat)) ?? null;
  /** 빌려 놓고 아직 아무도 안 탄 내 배 */
  /** 이 배 주인의 선실 가구 (주인이 없으면 빈 것) */
  /** 같은 배 선실에 들어와 있는 사람들 (나 말고) */
  const cabinMates = (b: Boat, except: number) => b.riders.filter((r) => r !== except && mates.get(r)?.p.cabin);
  const cabinFurn = (b: Boat) => mates.get(b.owner)?.save.ships[shipIndex(b.kind)]?.furn ?? [];
  const waitingOf = (seat: number) => [...boats.values()].find((b) => b.owner === seat && !b.riders.length) ?? null;
  const boatList = (): Out => ({ to: "all", m: { k: "boats", boats: [...boats.values()] } });
  /** 탄 사람들 위치를 배 위 갑판 자리에 맞춘다 (잡기 거리 셈에 쓴다). 갑판 자리가 없으면 처음 서는 자리 */
  const seatRiders = (b: Boat) =>
    b.riders.forEach((s, i) => {
      const r = mates.get(s);
      if (!r) return;
      if (!r.p.on || !onDeck(b, r.p.on)) r.p.on = spotOf(b, i);
      Object.assign(r.p, deckWorld(b, r.p.on));
    });
  /** 배에서 빼기 (조종간 놓고, 아무도 없으면 배도 없앤다) */
  const unseat = (b: Boat, seat: number) => {
    b.riders = b.riders.filter((s) => s !== seat);
    const m = mates.get(seat);
    if (m) m.p.on = null;
    if (b.helm === seat) b.helm = -1;
    if (!b.riders.length) {
      boats.delete(b.id);
      sailAt.delete(b.id);
    } else seatRiders(b);
  };

  /**
   * 잠들기 전 배를 되살린다 (탄 사람·아직 안 탄 빌린 사람이 다시 들어올 때마다, 그 사람 연결에 붙어 있던 배 그대로).
   * 먼저 온 사람이 배를 만들고, 뒤에 온 사람은 그 배에 다시 탄다. 안 돌아온 사람의 자리·키는 비운다
   */
  function restoreBoat(seat: number, snap: Boat): Boat | null {
    const k = BOAT_KINDS[snap.kind];
    const rider = snap.riders.includes(seat);
    const waiting = snap.owner === seat && !snap.riders.length;
    if (!k || (!rider && !waiting) || snap.riders.length > k.seats || !boatFits(snap.kind, snap)) return null;
    let b = boats.get(snap.id);
    if (!b) {
      if ([...boats.values()].some((o) => boatsTouch(snap, snap, o))) return null;
      b = { ...snap, riders: [] };
      boats.set(b.id, b);
      nextBoat = Math.max(nextBoat, b.id + 1);
    }
    if (rider) {
      const back = new Set([...b.riders, seat]);
      b.riders = snap.riders.filter((s) => back.has(s));
    }
    if (!b.riders.includes(b.helm)) b.helm = -1;
    seatRiders(b);
    return b;
  }

  /**
   * 잠깐 나갔다 돌아온 사람의 배 (방이 저장에 적어 둔 것, from: 나갈 때 자리 번호).
   * 같은 배가 아직 떠 있으면 다시 태우고(내 배였으면 주인을 지금 자리로), 없어졌으면 내 배만 그 자리에 다시 띄운다
   */
  function backBoat(seat: number, snap: Boat, from: number): Boat | null {
    const k = BOAT_KINDS[snap.kind];
    if (!k || !Array.isArray(snap.riders)) return null;
    const mine = snap.owner === from;
    const rider = snap.riders.includes(from);
    let b = boats.get(snap.id);
    if (b && (b.kind !== snap.kind || b.owner !== snap.owner || (rider && b.riders.length >= k.seats))) return null;
    if (!b) {
      if (!mine || !boatFits(snap.kind, snap) || [...boats.values()].some((o) => o.owner === seat || boatsTouch(snap, snap, o))) return null;
      b = { ...snap, owner: seat, helm: -1, riders: [] };
      boats.set(b.id, b);
      nextBoat = Math.max(nextBoat, b.id + 1);
    }
    if (mine) b.owner = seat;
    if (rider) b.riders.push(seat);
    if (rider && snap.helm === from && b.helm < 0) b.helm = seat;
    seatRiders(b);
    return b;
  }

  /** 꾸밀 수 있는 배면 주인 저장의 모양과 속도 단계 (띄울 때 한 번 가져온다) */
  const shipOf = (save: Save, kind: number): Boat["ship"] => {
    const s = save.ships[shipIndex(kind)];
    return s ? { look: { ...s.look }, lv: s.speed } : undefined;
  };

  function boatMsg(seat: number, m: Mate, msg: WorldIn, now: number): Out[] {
    const mine = boatOf(seat);
    switch (msg.k) {
      case "boat-use": {
        // 배 가게 앞에서 가진 배 적용·해제 (-1 = 해제). 띄워 둔 배가 해제·바뀐 배면 같이 회수
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far", "boat-use");
        if (msg.kind !== -1 && !m.save.boats.includes(msg.kind)) return no(seat, "bad", "boat-use");
        // 쓰던 배를 해제하거나 바꾸면 띄워 둔 그 배(안 탄 것)는 거두어 간다
        const old = m.save.boat;
        m.save.boat = msg.kind;
        const out = waitingOf(seat);
        if (out && old !== msg.kind && out.kind === old) {
          boats.delete(out.id);
          sailAt.delete(out.id);
          return [changed(seat, m), boatList()];
        }
        return [changed(seat, m)];
      }
      case "rent": {
        // 빌리기 (통통배, 한 번 값): 배 가게 앞바다에 배만 나온다 (다가가서 탄다). 한 사람이 한 척만
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far");
        if ([...boats.values()].some((o) => o.owner === seat)) return no(seat, "own");
        const at = freeBerth(0, boats.values());
        if (!at) return no(seat, "full");
        if (m.save.coins < RENT_PRICE) return no(seat, "bad");
        m.save.coins -= RENT_PRICE;
        const b: Boat = { id: nextBoat++, kind: 0, owner: seat, x: at.x, y: at.y, f: 1, helm: -1, riders: [] };
        boats.set(b.id, b);
        return [changed(seat, m), boatList()];
      }
      case "ship-dress":
      case "ship-speed": {
        // 배 가게 앞에서만, 내 배가 나와 있지 않을 때 (나온 배의 모양이 어긋나지 않게)
        const i = shipIndex(msg.kind);
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far", "ship");
        if (i < 0 || !m.save.boats.includes(msg.kind)) return no(seat, "bad", "ship");
        if ([...boats.values()].some((o) => o.owner === seat)) return no(seat, "own", "ship");
        const ok = msg.k === "ship-dress" ? dressShip(m.save, i, msg.look) : upgradeSpeed(m.save, i);
        return ok ? [changed(seat, m)] : no(seat, "bad", "ship");
      }
      case "cabin-in":
      case "cabin-out": {
        // 선실은 탄 중형·대형 배에서만 (주인이 아닌 손님은 구경만: 가구 목록을 받는다). 나갈 때는 어디서든
        const out: Out[] = [];
        if (msg.k === "cabin-out") {
          if (!m.p.cabin) return [];
          m.p = { ...m.p, cabin: undefined };
          m.cabinAt = undefined;
          if (mine) for (const r of cabinMates(mine, seat)) out.push({ to: r, m: { k: "cabin-at", s: seat, p: null } });
        } else {
          if (!mine || shipIndex(mine.kind) < 0) return no(seat, "far", "cabin-in");
          m.p = { ...m.p, cabin: true, bob: null, fk: null };
          if (mine.owner !== seat) out.push({ to: seat, m: { k: "cabin-view", furn: cabinFurn(mine) } });
          // 이미 선실에 있는 사람들의 자리를 알려 준다
          for (const r of cabinMates(mine, seat)) {
            const at = mates.get(r)?.cabinAt;
            if (at) out.push({ to: seat, m: { k: "cabin-at", s: r, p: at } });
          }
        }
        out.push({ to: "others", m: { k: "me", s: seat, p: m.p } });
        return out;
      }
      case "cabin-at": {
        // 선실 안 걸음: 방 안인지만 보고 같은 선실 사람에게 전한다 (저장·계산 없음)
        const i = mine ? shipIndex(mine.kind) : -1;
        const p = msg.p;
        if (i < 0 || !m.p.cabin || !p || !num(p.x) || !num(p.y)) return [];
        if (now - (m.cabinTick ?? 0) < ME_GAP) return [];
        m.cabinTick = now;
        const r = SHIP_ROOM[i];
        m.cabinAt = { x: Math.min(r.right, Math.max(r.left, p.x)), y: Math.min(r.bottom, Math.max(r.top, p.y)) };
        return cabinMates(mine!, seat).map((o): Out => ({ to: o, m: { k: "cabin-at", s: seat, p: m.cabinAt! } }));
      }
      case "cabin-place":
      case "cabin-lift":
      case "tank-put":
      case "tank-take": {
        // 내 중형·대형 배에 탄 채로만 (선실은 내 것)
        const i = mine && mine.owner === seat ? shipIndex(mine.kind) : -1;
        if (i < 0 || !m.p.cabin) return no(seat, "far", "cabin");
        const ok = msg.k === "cabin-place" ? furnPlace(m.save, i, msg.f, msg.cx, msg.cy)
          : msg.k === "cabin-lift" ? furnLift(m.save, i, msg.cx, msg.cy)
          : msg.k === "tank-put" ? tankPut(m.save, i, msg.cx, msg.cy, msg.i)
          : tankTake(m.save, i, msg.cx, msg.cy, msg.i);
        if (!ok) return no(seat, "bad", "cabin");
        // 선실 안에 있는 손님에게 바뀐 가구를 다시 보낸다
        const guests = mine!.riders.filter((r) => r !== seat && mates.get(r)?.p.cabin);
        return [changed(seat, m), ...guests.map((r): Out => ({ to: r, m: { k: "cabin-view", furn: cabinFurn(mine!) } }))];
      }
      case "launch": {
        // 적용한 배를 내 곁 물가에 띄운다 (공짜). 한 사람이 한 척만
        const kind = m.save.boat;
        if (mine || !BOAT_KINDS[kind] || !m.save.boats.includes(kind)) return no(seat, "bad");
        if ([...boats.values()].some((o) => o.owner === seat)) return no(seat, "own");
        const at = launchSpot(kind, m.p, boats.values(), LAUNCH_SLACK);
        if (!at) return no(seat, "far");
        const b: Boat = { id: nextBoat++, kind, owner: seat, x: at.x, y: at.y, f: 1, helm: -1, riders: [], ship: shipOf(m.save, kind) };
        boats.set(b.id, b);
        return [boatList()];
      }
      case "recall": {
        // 안 탄 내 배 회수 (곁에서만)
        const w = waitingOf(seat);
        if (mine || !w) return no(seat, "gone");
        if (!canRecall(w, m.p, LAUNCH_SLACK)) return no(seat, "far");
        boats.delete(w.id);
        sailAt.delete(w.id);
        return [boatList()];
      }
      case "board": {
        const b = boats.get(msg.id);
        if (mine || !b) return no(seat, "gone");
        if (b.riders.length >= (BOAT_KINDS[b.kind] ?? BOAT_KINDS[0]).seats) return no(seat, "full");
        if (!canBoard(b, m.p, NEAR_SLACK)) return no(seat, "far");
        b.riders.push(seat);
        m.p.on = null;
        seatRiders(b);
        return [boatList()];
      }
      case "off": {
        // 갑판에 선 자리 곁의 땅 (보낸 자리가 조금 늦어도 봐준다)
        const spot = mine ? landingSpot(m.p, NEAR_SLACK) : null;
        if (!mine || !spot || m.p.cabin) return no(seat, "far");
        unseat(mine, seat);
        m.p.x = spot.x;
        m.p.y = spot.y;
        m.p.bob = null;
        m.at = now;
        return [boatList(), { to: seat, m: { k: "pos", p: spot } }, { to: "others", m: { k: "me", s: seat, p: m.p } }];
      }
      case "helm": {
        if (!mine) return no(seat, "bad");
        if (mine.helm === seat) mine.helm = -1;
        else if (mine.helm === -1 && m.p.on && nearHelm(mine, m.p.on, 12)) mine.helm = seat;
        else return no(seat, "bad");
        return [boatList()];
      }
      case "sail": {
        const b = mine;
        if (!b || b.helm !== seat) return [];
        const last = sailAt.get(b.id);
        if (last && now - last.at < ME_GAP) return [];
        const g = last ?? gait(now, speedOf(b));
        sailAt.set(b.id, g);
        const p = { x: msg.x, y: msg.y };
        const f = msg.f === -1 ? -1 : 1;
        const fits = num(p.x) && num(p.y) && boatFits(b.kind, p) && [...boats.values()].every((o) => o === b || !boatsTouch(b, p, o));
        const ok = stride(g, fits ? dist(p, b) : Infinity, speedOf(b), now);
        // 말이 안 되면 서버가 아는 자리로 되돌린다
        if (!ok) return [{ to: seat, m: { k: "boats", boats: [...boats.values()] } }];
        b.x = Math.round(p.x);
        b.y = Math.round(p.y);
        b.f = f;
        seatRiders(b);
        return [{ to: "others", m: { k: "sail", id: b.id, x: b.x, y: b.y, f } }];
      }
    }
    return [];
  }

  /** 펫샵: 데리고 다니기 · 이름 짓기 (문 앞에서, 가진 펫만). 바뀐 펫은 다른 사람에게도 */
  function petMsg(seat: number, m: Mate, msg: WorldIn): Out[] {
    if (msg.k !== "pet" && msg.k !== "petname") return [];
    if (dist(m.p, PETSHOP.front) > PETSHOP_R + NEAR_SLACK) return no(seat, "far");
    const pet = m.save.pets.find((p) => p.kind === msg.kind);
    if (!pet) return no(seat, "bad");
    if (msg.k === "pet") m.save.pet = pet.kind;
    else {
      const name = cleanName(msg.name);
      if (name === null) return no(seat, "bad");
      pet.name = name;
    }
    return petChanged(seat, m);
  }
  const petChanged = (seat: number, m: Mate): Out[] => {
    m.p.pet = petOf(m.save);
    return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
  };

  /** 들어올 때 색: 고른 색 (남과 겹쳐도 된다), 아직 안 골랐으면 자리 색 */
  const pickColor = (want: number, seat: number) => (want >= 0 && want < COLOR_COUNT ? want : seat % COLOR_COUNT);

  return {
    has: (seat: number) => mates.has(seat),
    /**
     * 마을에 들어옴 (저장은 방이 불러 와서 넘긴다). fresh: 서버에 아직 저장이 없음
     * at: 서버가 잠들기 전 마지막 위치 (있으면 거기서, 없으면 시작 자리), ride: 그때 타고 있던 배 (있으면 다시 태운다),
     * cast: 그때 물에 있던 찌와 놓은 때 (잠든 사이에도 낚시는 이어진다)
     */
    /** at·ride·cast: 방이 기억한 마지막 자리 · 탄 배 · 물에 있는 찌. from: 잠깐 나갔다 돌아왔으면 그때 자리 번호 (배를 그 번호로 기억한다) */
    join(seat: number, save: Save, fresh: boolean, now: number, at?: Vec | null, ride?: Boat | null, cast?: Cast | null, from?: number): Out[] {
      if (seat < 0 || seat >= MAX_PLAYERS) return [];
      // 마지막 자리가 막혔으면(물가에 딱 붙어 있던 것) 바로 곁으로, 그래도 없으면 시작 자리
      const near = at && inMap(at) ? nearWalkable(at, AT_NEAR) : null;
      // 배 위에서 끊겼으면 (배는 없어졌으니) 선착장 끝에서
      const start = near ?? (at && zoneAt(at) ? BOAT_LANDING : SPAWN[seat]);
      const p: Player = { ...start, on: null, bob: null, hat: save.hats.includes(save.hat) ? save.hat : -1, hair: save.hair, eye: save.eye, blush: save.blush, shape: save.shape, outfit: save.outfits.includes(save.outfit) ? save.outfit : -1, color: pickColor(save.color, seat), fk: null, pet: petOf(save), nick: save.nick || undefined };
      mates.set(seat, { p, ...gait(now, WALK_SPEED), save, fresh, fishAt: 0, bugAt: 0, pickAt: 0, questAt: -Infinity, nickAt: -Infinity });
      const boat = ride ? (from === undefined ? restoreBoat(seat, ride) : backBoat(seat, ride, from)) : null;
      if (cast) quiet.restore(seat, cast);
      const players = [...mates].filter(([s]) => s !== seat).map(([s, o]) => ({ s, p: o.p }));
      const bob = cast ? { x: cast.x, y: cast.y } : null;
      return [
        { to: seat, m: { k: "hello", seed: data.seed, born: data.born, now, save, fresh, p: { x: p.x, y: p.y }, color: p.color, players, caught: [...caught.keys()], boats: [...boats.values()], decos: board.list(), bob } },
        { to: "others", m: { k: "me", s: seat, p } },
        ...(boat ? [{ to: "others" as const, m: { k: "boats" as const, boats: [...boats.values()] } }] : []),
      ];
    },
    leave(seat: number): Out[] {
      if (!mates.has(seat)) return [];
      const b = boatOf(seat);
      if (b) unseat(b, seat);
      // 빌려 놓고 안 탄 배는 같이 없어진다
      const w = waitingOf(seat);
      if (w) boats.delete(w.id);
      mates.delete(seat);
      quiet.watch(seat, null, 0);
      board.leave(seat);
      const out: Out[] = [{ to: "others", m: { k: "out", s: seat } }];
      if (b || w) out.push({ to: "others", m: { k: "boats", boats: [...boats.values()] } });
      return out;
    },
    /** 들어와 있는 사람이 보낸 것 */
    take(seat: number, msg: WorldIn, now: number): Out[] {
      const m = mates.get(seat);
      if (!m || !msg || typeof msg !== "object") return [];
      if (m.p.tent !== undefined && msg.k !== "tent-exit") return [];
      if (typeof LOCAL_DEV_GRANT !== "undefined" && LOCAL_DEV_GRANT && (msg as { k: string }).k === "dev-grant-coins") {
        const coins = Math.min(COINS_MAX, m.save.coins + 1_000_000);
        if (coins === m.save.coins) return [];
        m.save.coins = coins;
        return [changed(seat, m)];
      }
      switch (msg.k) {
        case "loot": {
          if (typeof msg.id !== "string" || msg.id.length > 48) return [];
          const source = LOOT_SOURCES.find(s => s.id === msg.id);
          if (!source?.enabled || m.p.cabin || boatOf(seat) || m.p.on || m.p.bob) return [];
          if (now - m.pickAt < PICK_GAP * 1000) return no(seat, "fast", "loot");
          m.pickAt = now;
          if (!nearLoot(source, m.p)) return no(seat, "far", "loot");
          const reward = claimLoot(source, m.save, data.born, now);
          if (reward === undefined) return [];
          const result: Out = { to: seat, m: { k: "loot-result", id: source.id, reward } };
          return reward === null ? [result] : [changed(seat, m), result];
        }
        case "quest-open":
        case "quest-accept":
        case "quest-reroll":
        case "quest-deliver":
        case "quest-cancel":
          return questMsg(seat, m, msg, now);
        case "me": {
          if (now - m.at < ME_GAP) return [];
          const p = parsePlayer(msg.p, m);
          if (!p) return [];
          const b = boatOf(seat);
          if (b) {
            // 배에 탄 사람: 갑판 자리만 받고 (갑판 밖이면 있던 자리), 마을 자리는 서버가 아는 배 자리로 셈한다
            if (!p.on || !onDeck(b, p.on, 4)) p.on = m.p.on;
            m.at = now;
            m.p = p;
            seatRiders(b);
            quiet.watch(seat, m.p.bob, clock(now));
            return [{ to: "others", m: { k: "me", s: seat, p } }];
          }
          p.on = null;
          if (!stride(m, dist(p, m.p), WALK_SPEED, now)) return [{ to: seat, m: { k: "pos", p: { x: m.p.x, y: m.p.y } } }];
          m.p = p;
          quiet.watch(seat, m.p.bob, clock(now));
          return [{ to: "others", m: { k: "me", s: seat, p } }];
        }
        case "catch":
          return claimFish(seat, m, msg.key, now);
        case "net":
          return claimBug(seat, m, msg.key, now);
        case "pick":
          return claimFind(seat, m, msg.key, now);
        case "sell":
          if (boatOf(seat) || !(nearShop(m.p) || nearSupply(m.p) || nearBoatShop(m.p))) return no(seat, "far", "sell");
          return sellItems(m.save, msg) ? [changed(seat, m)] : no(seat, "bad", "sell");
        case "buy": {
          const g = parseGoods(msg.g);
          if (!g) return no(seat, "bad");
          // 씨앗·장식품은 잡화점, 선실 가구(어항·창고)는 배 가게 아저씨
          const furn = g.kind === "deco" && g.deco >= FURN_DECO;
          const supply = g.kind === "seed" || (g.kind === "deco" && !furn);
          if (supply && (boatOf(seat) || !nearSupply(m.p))) return no(seat, "far", "supply");
          if (furn && (boatOf(seat) || !nearBoatShop(m.p))) return no(seat, "far", "furn");
          if (!buy(m.save, g, now)) return no(seat, "bad", supply ? "supply" : furn ? "furn" : undefined);
          return g.kind === "pet" ? petChanged(seat, m) : [changed(seat, m)];
        }
        case "plant":
        case "water":
        case "harvest": {
          if (boatOf(seat)) return no(seat, "far", "garden");
          const result = board.tend(seat, m.save, m.p, msg, now);
          if (typeof result === "string") return no(seat, result, "garden");
          const water = msg.k === "water" ? { who: seat, slot: msg.slot } : undefined;
          const update: Out = { to: "all", m: { k: "garden", deco: result, water } };
          return msg.k === "water" ? [update] : [changed(seat, m), update];
        }
        case "tent": {
          const d = board.get(msg.id);
          if (boatOf(seat) || d?.kind !== TENT_DECO || !nearStructure(d, m.p)) return no(seat, "far", "tent");
          m.p = { ...m.p, tent: d.id, bob: null, fk: null };
          quiet.watch(seat, null, clock(now));
          return [{ to: seat, m: { k: "tent", id: d.id } }, { to: "others", m: { k: "me", s: seat, p: m.p } }];
        }
        case "tent-exit":
          if (m.p.tent === undefined) return [];
          m.p = { ...m.p, tent: undefined };
          m.at = now;
          return [{ to: seat, m: { k: "tent", id: null } }, { to: "others", m: { k: "me", s: seat, p: m.p } }];
        case "stash":
        case "unstash": {
          // 마을 창고 곁이거나, 내 배 선실에 개인 창고가 놓여 있을 때 (배 창고는 마을 창고와 같은 보관함)
          const ride = boatOf(seat);
          const wormhole = !!m.p.cabin && !!ride && ride.owner === seat && shipIndex(ride.kind) >= 0 && hasCabinStash(m.save, shipIndex(ride.kind));
          if (!wormhole && (ride || !nearStash(m.p, NEAR_SLACK))) return no(seat, "far", "stash");
          const ok = msg.k === "stash" ? stashPut(m.save, msg.i) : stashTake(m.save, msg.i);
          if (ok) return [changed(seat, m)];
          const full = msg.k === "stash" ? stashUsed(m.save) >= STASH_MAX : bagFull(m.save);
          return no(seat, full ? "full" : "bad", "stash");
        }
        case "drop": {
          const c = dropItem(m.save, msg.i);
          if (!c) return no(seat, "bad");
          const x = Math.round(m.p.x);
          const y = Math.round(m.p.y);
          const fish = !("key" in c) && !c.bug && !c.find;
          // 물고기는 발밑에 버린다: 데리고 다니는 펫이 먹는다 (먹은 것은 다시 못 줍는다)
          const pet = fish ? m.save.pets.find((p) => p.kind === m.save.pet) : undefined;
          if (pet) pet.fed = now;
          const out: Out[] = [];
          // 뭍에서 버린 것만 남겨 둔다 (배·선실에서는 바로 없어진다)
          if (!pet && !boatOf(seat) && !m.p.cabin) {
            const kept: Kept = { id: ++dropSeq, at: now, x, y, item: c };
            m.drops = [...(m.drops ?? []).filter((d) => now - d.at < DROP_BACK * 1000), kept].slice(-DROP_BACK_MAX);
            out.push({ to: seat, m: { k: "kept", id: kept.id, x, y, item: c } });
          }
          if (fish) out.push({ to: "all", m: { k: "dropped", who: seat, sp: c.sp, size: c.size, x, y, ate: !!pet } });
          return [...out, ...(pet ? petChanged(seat, m) : [changed(seat, m)])];
        }
        case "undrop": {
          if (!Number.isInteger(msg.id)) return no(seat, "bad");
          const key = `d:${msg.id}`;
          if (now - m.pickAt < PICK_GAP * 1000) return no(seat, "fast", key);
          const d = m.drops?.find((k) => k.id === msg.id);
          if (!d || now - d.at > DROP_BACK * 1000 + DROP_LATE) return no(seat, "gone", key);
          if (boatOf(seat) || m.p.cabin || dist(d, m.p) > DROP_REACH) return no(seat, "far", key);
          if (!undropItem(m.save, d.item)) return no(seat, "full", key);
          m.pickAt = now;
          m.drops = m.drops!.filter((k) => k !== d);
          if ("key" in d.item) return [changed(seat, m)];
          // 평소 줍기와 같게: 모두에게 주운 모습 (손에 들어 보인다, 바닥 물고기는 치운다)
          const c = d.item;
          return [{ to: "all", m: { k: "found", who: seat, key, sp: c.sp, size: c.size, bug: c.bug, find: c.find, at: { x: d.x, y: d.y }, rec: null } }, changed(seat, m)];
        }
        case "wear": {
          if (msg.hat !== -1 && !m.save.hats.includes(msg.hat)) return no(seat, "bad");
          m.save.hat = msg.hat;
          return [changed(seat, m)];
        }
        case "hair": {
          // 바꿀 때마다 돈을 낸다 (같은 것은 안 받음)
          if (!inRange(msg.hair, HAIR_COUNT) || msg.hair === m.save.hair || !payStyle(m.save)) return no(seat, "bad");
          m.save.hair = msg.hair;
          return [changed(seat, m)];
        }
        case "face": {
          if (!inRange(msg.eye, EYE_COUNT) || !inRange(msg.blush, BLUSH_COUNT) || !inRange(msg.shape, SHAPE_COUNT)) return no(seat, "bad");
          const same = msg.eye === m.save.eye && msg.blush === m.save.blush && msg.shape === m.save.shape;
          if (same || !payStyle(m.save)) return no(seat, "bad");
          m.save.eye = msg.eye;
          m.save.blush = msg.blush;
          m.save.shape = msg.shape;
          return [changed(seat, m)];
        }
        case "dress": {
          if (msg.outfit !== -1 && !m.save.outfits.includes(msg.outfit)) return no(seat, "bad");
          m.save.outfit = msg.outfit;
          return [changed(seat, m)];
        }
        case "color": {
          if (!Number.isInteger(msg.color) || msg.color < 0 || msg.color >= COLOR_COUNT) return no(seat, "bad");
          m.save.color = m.p.color = msg.color;
          return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
        }
        case "pet":
        case "petname":
          return petMsg(seat, m, msg);
        case "pet-leave":
          if (boatOf(seat) || dist(m.p, PETSHOP.front) > PETSHOP_R + NEAR_SLACK) return no(seat, "far", "pet-leave");
          if (m.save.pet !== msg.kind || !m.save.pets.some((p) => p.kind === msg.kind)) return no(seat, "bad", "pet-leave");
          m.save.pet = -1;
          return petChanged(seat, m);
        case "rent":
        case "cabin-in":
        case "cabin-out":
        case "cabin-at":
        case "cabin-place":
        case "cabin-lift":
        case "tank-put":
        case "tank-take":
        case "ship-dress":
        case "ship-speed":
        case "boat-use":
        case "launch":
        case "recall":
        case "board":
        case "off":
        case "helm":
        case "sail":
          return boatMsg(seat, m, msg, now);
        case "place":
        case "lift": {
          // 땅 위에서만 (배 위 X)
          if (boatOf(seat)) return no(seat, "far", "deco");
          if (msg.k === "lift" && [...mates.values()].some((other) => other.p.tent === msg.id)) return no(seat, "bad", "deco");
          const why = msg.k === "place" ? board.place(seat, m.save, m.p, msg.kind, msg.cx, msg.cy, now, m.p.color) : board.lift(seat, m.save, m.p, msg.id, now);
          if (why) return no(seat, why, "deco");
          return [changed(seat, m), decoList()];
        }
        case "import": {
          if (!m.fresh) return no(seat, "bad");
          m.save = importSave(msg.save);
          return [changed(seat, m)];
        }
        case "dex-import": {
          if (!moveOldDex(m.save.dex, msg.dex)) return no(seat, "bad", "dex");
          return [changed(seat, m)];
        }
      }
      return [];
    },
    /**
     * 닉네임 정하기·바꾸기 1: 되면 새 이름·겹침 열쇠와 지금 이름의 열쇠 (old, 없으면 null) (아직 안 바꾼다), 안 되면 보낼 거절.
     * 방이 이름 목록(shared/server/src/nick.ts)에 새 열쇠를 물어 비었으면 nickSet, 그다음 예전 이름을 놓아 준다
     */
    nickWant(seat: number, raw: unknown, now: number): { name: string; key: string; old: string | null } | Out[] {
      const m = mates.get(seat);
      if (!m) return [];
      if (now - m.nickAt < NICK_GAP) return no(seat, "fast", "nick");
      m.nickAt = now;
      const name = cleanNick(raw);
      if (!name) return no(seat, "bad", "nick");
      if (name === m.save.nick) return [];
      return { name, key: nickKey(name), old: m.save.nick ? nickKey(m.save.nick) : null };
    },
    /** 닉네임 정하기·바꾸기 2: 이름 목록이 받아 줬다 → 저장하고 모두에게 */
    nickSet(seat: number, name: string): Out[] {
      const m = mates.get(seat);
      if (!m) return [];
      m.save.nick = name;
      m.p = { ...m.p, nick: name };
      return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
    },
    /** 이 사람 지금 저장 */
    saveOf: (seat: number) => mates.get(seat)?.save ?? null,
    /** 이 사람이 탄 배 · 빌려 놓고 아직 안 탄 배 (방이 연결에 붙여 둔다) */
    rideOf: (seat: number): Boat | null => {
      const b = boatOf(seat) ?? waitingOf(seat);
      return b ? { ...b, riders: [...b.riders] } : null;
    },
    /** 받아 준 마지막 위치 */
    posOf: (seat: number): Vec | null => {
      const p = mates.get(seat)?.p;
      return p ? { x: p.x, y: p.y } : null;
    },
    /** 물에 있는 찌와 놓은 때 (방이 연결에 붙여 둔다) */
    castOf: (seat: number): Cast | null => quiet.get(seat),
    /** 바뀐 저장이 있는 자리들 (가져가면 비움) */
    takeDirty(): number[] {
      const out = [...dirty].filter((s) => mates.has(s));
      dirty.clear();
      return out;
    },
    /** 저장을 못 쓴 자리를 다시 '바뀜'으로 (다음 저장 때 또 쓴다) */
    markDirty: (seat: number) => void dirty.add(seat),
    /** 놓인 장식품이 바뀌었으면 저장할 목록 (가져가면 비움) */
    takeDecos: () => board.take(),
    /** 잡힌 목록이 바뀌었나 (가져가면 비움) */
    takeCaught(): [string, number][] | null {
      if (!caughtChanged) return null;
      caughtChanged = false;
      return [...caught];
    },
  };
}
export type Village = ReturnType<typeof createVillage>;
