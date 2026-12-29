import { claimLoot, LOOT_SOURCES, nearLoot } from "./personalLoot";
import { addRest, bugByKey, dayPart, BITE_KEEP, dayTime, fishByKey, heldByKey, HOLD, LEGEND_REST, noRests, restKey, resting, restingFish } from "./ambient";
import { FIND_KEEP, FINDS, findByKey } from "./finds";
import { fishShine, fishVariant, SPECIES, type Zone } from "./fishes";
import { moveOldDex, noteDex } from "./dex";
import { noteStats, noteWreck } from "./stats";
import { rankCatch, skillOf } from "./rank";
import { bagFull, buy, toggleLock, useFull, COINS_MAX, DROP_BACK, DROP_BACK_MAX, dropItem, feedPet, importSave, shiftFed, itemPrice, openBox, ownsStyle, parseGoods, sellItems, stashFull, stashPut, stashTake, STYLE_PARTS, takeFeat, takeMail, undropItem, wearTitle, type Save, type StockSlot, type StylePart } from "./economy";
import { createQuietCasts, type Cast } from "./quietbite";
import { FURN_DECO, nearStructure, TENT_DECO, type Deco } from "./decos";
import { createDecoBoard } from "./villagedeco";
import { createSnowJudge } from "./villagesnow";
import type { SnowState } from "./snowballs";
import { COLOR_COUNT, MAX_PLAYERS, NET_R, PICK_R, WALK_SPEED, isFish, type Catch, type NoWhy, type Player, type Vec, type WorldIn, type WorldOut } from "./types";
import { gachaAt, nearBoatShop, nearCollector, nearDigShop, nearGacha, nearSeat, nearShop, nearStash, nearSupply, nearWalkable, PETSHOP, SEATS, SPAWN, zoneAt } from "./world";
import { countQuest, QUEST_CANCEL_WAIT, QUEST_REROLL_PRICE, QUESTS, questItemIndex, questOpen, rollQuests, type QuestMessage } from "./quests";
import { addBond, BOND_MINUTE, BOND_ORDER, BOND_ORDER_GAP, BOND_PAT, BOND_PAT_GAP, cleanName, type Pet, type PetOrder } from "./pets";
import { cleanNick, nickKey } from "./nick";
import { liveMail, MAIL_MAX, mailsAt, type Letter } from "./mail";
import { GEAR_OWNED, pullPrize, THEMES } from "./gacha";
import { BOAT_LANDING, shipIndex, type Boat } from "./boats";
import { hasCabinStash } from "./cabin";
import { payWreck } from "./wreckpay";
import { createTableJudge } from "./villagetable";
import { inMap } from "./island";
import { createBoatJudge } from "./villageboat";
import { createDigJudge } from "./villagedig";
import { createCrateJudge } from "./villagecrate";
import { dist, gait, ME_GAP, NEAR_SLACK, num, stride, type Gait } from "./villagemove";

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
/** 문 물고기가 남는 시간(BITE_KEEP) 끝에 서버가 더 봐주는 시간 (초, 받는 게 늦으니) */
const BITE_SLACK = 5;
/** 곤충은 지금(조금 전) 이만큼 안 */
const BUG_REACH = NET_R + 150;
/** 줍기: 이만큼 안 (보낸 위치가 조금 늦어도 봐준다) */
const PICK_REACH = PICK_R + 70;
/** 같은 사람이 이보다 자주 잡을 수는 없다 (초) */
const FISH_GAP = 2;
const BUG_GAP = 0.35;
const PICK_GAP = 0.35;
/** 잡힌 것은 이만큼 기억 (생이 끝나면 이름표도 바뀐다). 자리 물고기는 남은 생 + 찌 곁에 남는 시간(HOLD) + KEEP_SLACK 초 */
const CAUGHT_KEEP = 90_000;
const KEEP_SLACK = 10;
/** 다시 들어올 때 마지막 자리가 막혔으면 이만큼 안에서 걸을 수 있는 곳을 찾는다 */
const AT_NEAR = 40;
/** 펫샵 문 앞에서 이만큼 */
const PETSHOP_R = 72;
const QUEST_GAP = 250;
/** 닉네임 정하기·바꾸기는 이보다 자주 못 한다 (ms, 겹치면 다시 고르는 사이) */
const NICK_GAP = 800;

export type Mate = Gait & { p: Player; cabinAt?: Vec; cabinTick?: number; save: Save; fresh: boolean; fishAt: number; bugAt: number; pickAt: number; questAt: number; nickAt: number; drops?: Kept[];
  /** 친밀도: 아직 점수로 안 센 데리고 다닌 시간의 시작 · 마지막으로 점수를 준 쓰다듬기 · 지시 (서버 시각 ms, 방 메모리만) */
  bondAt?: number; patAt?: number; orderAt?: number;
  /** 이 사람에게만 온 우편 (방이 Player 에서 받아 넣는다, 방 메모리만) */
  mail?: Letter[];
  /** 금속탐지기: 마지막으로 다 팠다고 한 때 (서버 시각 ms, 방 메모리만) */
  digAt?: number;
  /** 빙고 슬롯: 마지막으로 돌린 때 (서버 시각 ms, 방 메모리만) */
  slotAt?: number;
  /** 블랙잭: 마지막으로 새 판을 시작한 때 (서버 시각 ms, 방 메모리만) */
  bjAt?: number;
  /** 눈덩이: 마지막으로 주운 · 굴린 때, 굴린 거리 셈 (방 메모리만) */
  snowAt?: number; rollAt?: number; roll?: Gait };
/** 방금 버린 것: 버린 사람만 DROP_BACK 초 안에 다시 주울 수 있다 (방 메모리만, 저장 안 함) */
type Kept = { id: number; at: number; x: number; y: number; item: Catch | StockSlot };
/** 다시 줍기: 늦게 온 메시지를 봐주는 시간 (ms), 버린 자리에서 닿는 거리 (화면은 발 앞에 놓는다) */
const DROP_LATE = 1000;
const DROP_REACH = PICK_REACH + 40;

/** 낚싯대 모습·효과: 가진 것이면 그 번호, 아니면 없음 */
const gearOn = (owned: readonly number[], id: unknown): number | undefined => (owned.includes(id as number) ? (id as number) : undefined);
/** 데리고 다니는 펫 (다른 사람 화면에 보낼 것) */
const petOf = (s: Save): Pet | null => {
  const p = s.pets.find((o) => o.kind === s.pet);
  return p ? { ...p } : null;
};

/**
 * caught: 잡혀서 없는 이름표 → 잊을 때, decos: 놓인 장식품, snow: 굴린 눈덩이·눈사람 (모두 방이 저장해 두었다가 넘긴다)
 */
export function createVillage(data: VillageData, caught: Map<string, number>, decos: Deco[] = [], snowState: SnowState = { balls: [], men: [] }) {
  const mates = new Map<number, Mate>();
  /** 버린 것 번호 (방 메모리, 다시 줍기에 쓴다) */
  let dropSeq = 0;
  const board = createDecoBoard(decos);
  const decoList = (): Out => ({ to: "all", m: { k: "decos", decos: board.list() } });
  const quiet = createQuietCasts(data.seed);
  const dirty = new Set<number>();
  let caughtChanged = false;
  /** 모두에게 온 우편 (방이 우편국에서 받아 넣는다, 방 메모리만) */
  let mailAll: Letter[] = [];
  const mailsOf = (m: Mate, now: number): Letter[] => liveMail([...mailAll, ...(m.mail ?? [])], now);
  const sendMails = (seat: number, m: Mate, now: number): Out => ({ to: seat, m: { k: "mails", mails: mailsOf(m, now) } });
  /** 마을 시계 (초) */
  const clock = (now: number) => (now - data.born) / 1000;

  const no = (seat: number, why: NoWhy, key?: string): Out[] => [{ to: seat, m: { k: "no", why, key } }];
  const changed = (seat: number, m: Mate): Out => {
    m.fresh = false;
    dirty.add(seat);
    return { to: seat, m: { k: "save", save: m.save } };
  };
  /** 배 (villageboat.ts) */
  const boats = createBoatJudge({ mates, no, changed });
  const boatOf = boats.boatOf;
  /** 슬롯·블랙잭 (villagetable.ts): 하나에 한 명, 나머지는 구경 */
  const tables = createTableJudge({ mates, no, changed, boatOf });
  /** 창고를 쓸 수 있나: 마을 창고 곁이거나, 내 배 선실에 개인 창고가 놓여 있을 때 (배 창고는 마을 창고와 같은 보관함) */
  const atStash = (seat: number, m: Mate): boolean => {
    const ride = boatOf(seat);
    if (m.p.cabin && ride && ride.owner === seat && shipIndex(ride.kind) >= 0 && hasCabinStash(m.save, shipIndex(ride.kind))) return true;
    return !ride && nearStash(m.p, NEAR_SLACK);
  };
  /** 금속탐지기 (villagedig.ts) */
  const digs = createDigJudge({ no, changed, boatOf });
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
    m.save.stats.quests++;
    state.offers = rollQuests([state.active]);
    state.active = null;
    return [...saveChange(), { to: seat, m: { k: "quest-paid", amount } }];
  }
  const remember = (key: string, now: number, keep = CAUGHT_KEEP) => {
    for (const [k, until] of caught) if (until < now) caught.delete(k);
    caught.set(key, now + keep);
    caughtChanged = true;
  };
  const crates = createCrateJudge({ seed: data.seed, clock, caught, remember, mates, no, changed, boatOf });
  const snow = createSnowJudge({ seed: data.seed, clock, caught, remember, start: snowState });
  /** 곳마다 전설 쉼이 끝나는 때 (잡힌 것 목록의 쉼 이름표, ambient.ts) */
  const restsNow = () => {
    const r = noRests();
    for (const k of caught.keys()) addRest(r, k);
    return r;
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
    const style = (part: StylePart) => (ownsStyle(m.save, part, p[part]) ? p[part] : 0);
    const outfit = p.outfit === -1 || m.save.outfits.includes(p.outfit) ? p.outfit : -1;
    const fk = typeof p.fk === "string" && p.fk.length <= 24 ? p.fk : null;
    const on = p.on && num(p.on.x) && num(p.on.y) ? { x: p.on.x, y: p.on.y } : null;
    const pet = petOf(m.save);
    // 펫 지시 (기다려 · 산책해): 펫이 있을 때만, 마을 안 자리 (돈·물건과 상관없는 모습이라 배고픔은 기기가 본다)
    const o = p.po as PetOrder | undefined;
    const po: PetOrder | undefined = pet && o && typeof o === "object" && (o.m === 1 || o.m === 2) && num(o.x) && num(o.y) && num(o.t) && inMap(o)
      ? { m: o.m, x: Math.round(o.x), y: Math.round(o.y), t: Math.round(o.t * 10) / 10 } : undefined;
    // 색·닉네임·칭호는 서버가 정한 것 그대로 (기기가 보낸 값은 안 믿는다)
    // 금속탐지기를 든 모습 · 파는 모습 (가진 사람만)
    const dg = m.save.detector === 1 && (p.dg === 1 || p.dg === 2) ? p.dg : undefined;
    // 모닥불 의자: 곁에서, 땅에 있을 때, 한 의자에 한 명
    const sit = Number.isInteger(p.sit) && p.sit! >= 0 && p.sit! < SEATS.length && !on && !bob && !dg && nearSeat(p, p.sit!, 4)
      && ![...mates.values()].some((o) => o !== m && o.p.sit === p.sit) ? p.sit : undefined;
    return { x: p.x, y: p.y, on, sit, bob, hat, hair: style("hair"), eye: style("eye"), blush: style("blush"), shape: style("shape"), outfit, color: m.p.color, fk, pet, po, nick: m.p.nick, title: m.p.title, cabin: m.p.cabin, dg, rs: gearOn(m.save.rodSkins, p.rs), fx: gearOn(m.save.fxs, p.fx) };
  }

  function claimFish(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.fishAt < FISH_GAP * 1000) return no(seat, "fast", key);
    if (bagFull(m.save)) return no(seat, "full", key);
    const t = clock(now);
    if (key.startsWith("q:")) {
      const f = quiet.claim(seat, key, t);
      if (!f || caught.has(key) || resting(restsNow(), f.zone, f.sp, f.at)) return no(seat, "gone", key);
      return awardFish(seat, m, f, now);
    }
    // 찌로 오기 시작한 물고기는 낚는 사이 생이 끝나도 남는다 (BITE_KEEP): 생이 끝난 지 그 안이면 받는다.
    // 생이 끝났어도 이 사람 찌 곁이라 남은 물고기면 받는다
    const bob = quiet.bob(seat);
    let at = t;
    let f = fishByKey(data.seed, key, at);
    for (let k = 1; !f && k <= BITE_KEEP + BITE_SLACK; k++) f = fishByKey(data.seed, key, (at = t - k));
    if (!f && bob) f = heldByKey(data.seed, key, (at = t), bob) ?? heldByKey(data.seed, key, (at = t - 6), bob);
    if (!f || caught.has(key)) return no(seat, "gone", key);
    if (restingFish(data.seed, restsNow(), f)) return no(seat, "gone", key);
    // 살아 있던 마지막 때까지 FISH_LOOK 초 안에 곁에 왔어야 한다
    let near = dist(f, m.p);
    for (let k = 0; k <= FISH_LOOK; k++) {
      const g = fishByKey(data.seed, key, at - k);
      if (g) near = Math.min(near, dist(g, m.p));
    }
    if (near > FISH_REACH) return no(seat, "far", key);
    return awardFish(seat, m, f, now);
  }

  function awardFish(seat: number, m: Mate, f: { key: string; sp: number; size: number; zone: Zone; left?: number }, now: number): Out[] {
    m.fishAt = now;
    // 자리 물고기는 생이 다 끝날 때까지 기억한다 (늦게 들어온 사람에게 다시 보이지 않게)
    remember(f.key, now, f.key.startsWith("q:") || f.left === undefined ? CAUGHT_KEEP : (f.left + HOLD + KEEP_SLACK) * 1000);
    if (f.key.startsWith("q:")) quiet.watch(seat, null, clock(now));
    const v = fishVariant(data.seed, f.key);
    // 숙련 효과: 내 랭크로 한 등급 위 물고기 · 한 크기 구간 위 (rank.ts)
    const r = rankCatch(data.seed, f.key, dayPart(dayTime(clock(now))), skillOf(m.save.stats), f.sp, f.size);
    const c: Catch = { sp: r.sp, size: r.size };
    if (v) c.v = v;
    if (fishShine(data.seed, f.key, v)) c.shine = true;
    m.save.bag.push(c);
    if (m.save.bait > 0) m.save.bait--;
    const rec = noteDex(m.save.dex, c);
    noteStats(m.save.stats, c);
    // 전설을 잡으면 그 곳은 한동안 전설이 안 나온다
    let rest: string | undefined;
    if (SPECIES[c.sp].rarity === 4) {
      rest = restKey(f.zone, clock(now) + LEGEND_REST);
      remember(rest, now, LEGEND_REST * 1000);
    }
    return [{ to: "all", m: { k: "caught", who: seat, key: f.key, sp: c.sp, size: c.size, v: c.v, shine: c.shine, rec, up: r.up || undefined, rest } }, changed(seat, m)];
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
    noteStats(m.save.stats, c);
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
    noteStats(m.save.stats, c);
    return [{ to: "all", m: { k: "found", who: seat, key, sp: f.sp, size: f.size, find: true, rec } }, changed(seat, m)];
  }

  /** 펫샵: 데리고 다니기 · 이름 짓기 (문 앞에서, 가진 펫만). 바뀐 펫은 다른 사람에게도 */
  function petMsg(seat: number, m: Mate, msg: WorldIn, now: number): Out[] {
    if (msg.k !== "pet" && msg.k !== "petname") return [];
    if (dist(m.p, PETSHOP.front) > PETSHOP_R + NEAR_SLACK) return no(seat, "far");
    const pet = m.save.pets.find((p) => p.kind === msg.kind);
    if (!pet) return no(seat, "bad");
    settleBond(seat, m, now);
    if (msg.k === "pet") {
      // 데리고 다니는 펫을 바꾸면 지시는 없던 일로 (새 펫은 따라온다)
      if (m.save.pet !== pet.kind) m.p.po = undefined;
      m.save.pet = pet.kind;
    }
    else {
      const name = cleanName(msg.name);
      if (name === null) return no(seat, "bad");
      pet.name = name;
    }
    return petChanged(seat, m);
  }
  /**
   * 친밀도: 지시 없이 데리고 다닌 시간을 1분마다 점수로 (서버에 타이머 없이, 메시지가 올 때 그동안을 센다).
   * 데리고 다니는 펫 · 지시가 바뀌기 전에 부른다. 단계가 올랐으면 true (점수만 바뀌면 저장만)
   */
  const settleBond = (seat: number, m: Mate, now: number): boolean => {
    const pet = m.save.pets.find((p) => p.kind === m.save.pet);
    const since = m.bondAt ?? now;
    if (!pet || m.p.po) {
      m.bondAt = now;
      return false;
    }
    const min = Math.floor((now - since) / 60_000);
    if (min <= 0) {
      m.bondAt = since;
      return false;
    }
    m.bondAt = since + min * 60_000;
    dirty.add(seat);
    return addBond(pet, BOND_MINUTE * min);
  };
  /** 친밀도: 쓰다듬기 · 따른 지시 (간격마다 한 번). 단계가 올랐으면 true */
  const bondFor = (seat: number, m: Mate, what: "patAt" | "orderAt", now: number): boolean => {
    const pet = m.save.pets.find((p) => p.kind === m.save.pet);
    if (!pet || now - (m[what] ?? -Infinity) < (what === "patAt" ? BOND_PAT_GAP : BOND_ORDER_GAP)) return false;
    m[what] = now;
    dirty.add(seat);
    return addBond(pet, what === "patAt" ? BOND_PAT : BOND_ORDER);
  };
  const petChanged = (seat: number, m: Mate): Out[] => {
    m.p.pet = petOf(m.save);
    return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
  };

  /** 들어와 있는 사람이 보낸 것 (배가 1분 지났는지는 take 가 먼저 본다) */
  function act(seat: number, msg: WorldIn, now: number): Out[] {
    const m = mates.get(seat);
    if (!m || !msg || typeof msg !== "object") return [];
    if (m.p.tent !== undefined && msg.k !== "tent-exit") return [];
    // 구명보트에 탔으면 움직이기·내리기·남의 배 타기·낚시만 (villageboat.ts RAFT_OK)
    if (!boats.allows(seat, msg.k)) return [];
    if (typeof LOCAL_DEV_GRANT !== "undefined" && LOCAL_DEV_GRANT && (msg as { k: string }).k === "dev-grant-coins") {
      const coins = Math.min(COINS_MAX, m.save.coins + 1_000_000);
      if (coins === m.save.coins) return [];
      m.save.coins = coins;
      return [changed(seat, m)];
    }
    const played = tables.act(seat, m, msg, now);
    if (played) return played;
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
        // 친밀도: 그동안 데리고 다닌 시간, 새로 따른 지시 (기다려 · 산책해). 단계가 오르면 내 저장과 모두의 펫 정보도
        const was = m.p.po;
        let up = settleBond(seat, m, now);
        if (p.po && (!was || was.m !== p.po.m || was.t !== p.po.t)) up = bondFor(seat, m, "orderAt", now) || up;
        if (up) p.pet = petOf(m.save);
        // 탐지기를 든 채 날이 바뀌었으면 하루치를 새로 묻는다 (든 사람만, 숫자 하나 견주기)
        const dayNew = !!p.dg && digs.fill(m.save, m.p, now);
        const mine: Out[] = up || dayNew ? [changed(seat, m)] : [];
        if (boats.aboard(seat, m, p)) {
          m.at = now;
          quiet.watch(seat, m.p.bob, clock(now));
          return [...mine, { to: "others", m: { k: "me", s: seat, p } }];
        }
        p.on = null;
        if (!stride(m, dist(p, m.p), WALK_SPEED, now)) return [{ to: seat, m: { k: "pos", p: { x: m.p.x, y: m.p.y } } }];
        m.p = p;
        quiet.watch(seat, m.p.bob, clock(now));
        return [...mine, { to: "others", m: { k: "me", s: seat, p } }];
      }
      case "catch":
        return claimFish(seat, m, msg.key, now);
      case "net":
        return claimBug(seat, m, msg.key, now);
      case "pick":
        return claimFind(seat, m, msg.key, now);
      case "crate":
        return crates.open(seat, m, msg.key, now);
      case "crate-take":
        return crates.take(seat, m, msg.key, msg.i, now);
      case "crate-close":
        return crates.close(seat, msg.key, now);
      case "snow-pick":
        return snow.pick(seat, m, msg.id, now);
      case "snow-roll":
        return snow.roll(seat, m, msg, now);
      case "dig":
        return digs.dig(seat, m, msg, now);
      case "appraise":
        return digs.appraise(seat, m, msg);
      case "sell":
        if (boatOf(seat) || !(nearShop(m.p) || nearSupply(m.p) || nearBoatShop(m.p) || nearDigShop(m.p))) return no(seat, "far", "sell");
        return sellItems(m.save, msg) ? [changed(seat, m)] : no(seat, "bad", "sell");
      case "buy": {
        const g = parseGoods(msg.g);
        if (!g) return no(seat, "bad");
        if (g.kind === "pet") settleBond(seat, m, now);
        // 씨앗·장식품은 잡화점, 선실 가구(어항·창고·채집통)는 배 가게 아저씨
        const furn = g.kind === "deco" && g.deco >= FURN_DECO;
        const supply = g.kind === "seed" || (g.kind === "deco" && !furn);
        if (supply && (boatOf(seat) || !nearSupply(m.p))) return no(seat, "far", "supply");
        if (furn && (boatOf(seat) || !nearBoatShop(m.p))) return no(seat, "far", "furn");
        // 금속탐지기는 유물가게에서만. 사면 내 땅에 묻힌 것을 채운다
        if (g.kind === "detector" && (boatOf(seat) || !nearDigShop(m.p))) return no(seat, "far", "dig");
        // 뽑기권은 그 뽑기권을 쓰는 기계 곁에서만
        if (g.kind === "ticket" && (boatOf(seat) || THEMES[gachaAt(m.p, NEAR_SLACK)]?.ticket !== g.ticket)) return no(seat, "far", "gacha");
        // 창고 늘리기는 창고 곁에서 (창고 창)
        if (g.kind === "stash" && !atStash(seat, m)) return no(seat, "far", "stash");
        if (!buy(m.save, g, now)) return no(seat, "bad", supply ? "supply" : furn ? "furn" : g.kind === "detector" ? "dig" : g.kind === "stash" ? "stash" : g.kind === "ticket" ? "gacha" : undefined);
        if (g.kind === "detector") digs.fill(m.save, m.p, now);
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
        if (!atStash(seat, m)) return no(seat, "far", "stash");
        const ok = msg.k === "stash" ? stashPut(m.save, msg.i) : stashTake(m.save, msg.i);
        if (ok) return [changed(seat, m)];
        const full = msg.k === "stash" ? stashFull(m.save) : bagFull(m.save) || useFull(m.save);
        return no(seat, full ? "full" : "bad", "stash");
      }
      case "lock":
        return toggleLock(m.save, msg.i) ? [changed(seat, m)] : no(seat, "bad");
      case "drop": {
        const c = dropItem(m.save, msg.i);
        if (!c) return no(seat, "bad");
        const x = Math.round(m.p.x);
        const y = Math.round(m.p.y);
        const fish = !("key" in c) && isFish(c);
        const out: Out[] = [];
        // 뭍에서 버린 것만 남겨 둔다 (배·선실에서는 바로 없어진다)
        if (!boatOf(seat) && !m.p.cabin) {
          const kept: Kept = { id: ++dropSeq, at: now, x, y, item: c };
          m.drops = [...(m.drops ?? []).filter((d) => now - d.at < DROP_BACK * 1000), kept].slice(-DROP_BACK_MAX);
          out.push({ to: seat, m: { k: "kept", id: kept.id, x, y, item: c } });
        }
        // 물고기는 발밑에 버린다: 다른 사람에게도 바닥 물고기로 보인다
        if (fish) out.push({ to: "all", m: { k: "dropped", who: seat, sp: c.sp, size: c.size, v: c.v, shine: c.shine, x, y } });
        return [...out, changed(seat, m)];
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
        return [{ to: "all", m: { k: "found", who: seat, key, sp: c.sp, size: c.size, v: c.v, shine: c.shine, bug: c.bug, find: c.find, at: { x: d.x, y: d.y }, rec: null } }, changed(seat, m)];
      }
      case "det-use":
        if (!m.save.detector || typeof msg.on !== "boolean") return no(seat, "bad");
        m.save.detector = msg.on ? 1 : 2;
        return [changed(seat, m)];
      case "wear": {
        if (msg.hat !== -1 && !m.save.hats.includes(msg.hat)) return no(seat, "bad");
        m.save.hat = msg.hat;
        return [changed(seat, m)];
      }
      case "feat":
        if (!takeFeat(m.save, msg.id)) return no(seat, "bad", "feat");
        return [changed(seat, m)];
      case "mail": {
        if (!Array.isArray(msg.ids) || msg.ids.length > MAIL_MAX) return no(seat, "bad", "mail");
        const got = mailsAt(mailsOf(m, now), now).filter((l) => msg.ids.includes(l.id)).map((l) => takeMail(m.save, l));
        const full = got.includes("full");
        return [...(got.includes("ok") ? [changed(seat, m)] : full ? [] : no(seat, "gone", "mail")), ...(full ? no(seat, "full", "mail") : [])];
      }
      case "box": {
        const coins = openBox(m.save, msg.kind);
        return coins === null ? no(seat, "bad", "box") : [{ to: seat, m: { k: "box", coins } }, changed(seat, m)];
      }
      case "wreck": {
        const coins = payWreck(m.save, msg.coins, now, COINS_MAX);
        if (!coins) return no(seat, "bad", "wreck");
        noteWreck(m.save.stats, coins);
        return [{ to: seat, m: { k: "wreck", coins } }, changed(seat, m)];
      }
      case "title":
        if (!Number.isInteger(msg.id) || !wearTitle(m.save, msg.id)) return no(seat, "bad");
        m.p = { ...m.p, title: msg.id >= 0 ? msg.id : undefined };
        return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
      case "style": {
        const { part, id } = msg;
        if (!STYLE_PARTS.includes(part) || !ownsStyle(m.save, part, id) || id === m.save[part]) return no(seat, "bad");
        m.save[part] = id;
        return [changed(seat, m)];
      }
      case "dress": {
        if (msg.outfit !== -1 && !m.save.outfits.includes(msg.outfit)) return no(seat, "bad");
        m.save.outfit = msg.outfit;
        return [changed(seat, m)];
      }
      case "gear": {
        if ((msg.slot !== "rodSkin" && msg.slot !== "fx") || (msg.id !== -1 && !m.save[GEAR_OWNED[msg.slot]].includes(msg.id))) return no(seat, "bad");
        m.save[msg.slot] = msg.id;
        return [changed(seat, m)];
      }
      case "gacha": {
        // 테마마다 기계가 따로: 고른 테마의 기계 곁이어야 한다
        if (boatOf(seat) || !nearGacha(m.p, msg.theme, NEAR_SLACK)) return no(seat, "far", "gacha");
        const prize = pullPrize(m.save, msg.theme);
        if (prize === null) return no(seat, "bad", "gacha");
        return [{ to: seat, m: { k: "gacha", theme: msg.theme, prize } }, changed(seat, m)];
      }
      case "color": {
        if (!Number.isInteger(msg.color) || msg.color < 0 || msg.color >= COLOR_COUNT) return no(seat, "bad");
        m.save.color = m.p.color = msg.color;
        return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
      }
      case "pet":
      case "petname":
        return petMsg(seat, m, msg, now);
      case "pet-feed":
        // 사료 한 번 (먹은 때가 바뀐 펫은 다른 사람에게도: 먹는 모습)
        settleBond(seat, m, now);
        return feedPet(m.save, now) ? petChanged(seat, m) : no(seat, "bad", "pet-feed");
      case "pet-pat":
        // 내 펫 쓰다듬기: 친밀도 (간격마다), 단계가 오를 때만 알린다
        return bondFor(seat, m, "patAt", now) ? petChanged(seat, m) : [];
      case "pet-leave":
        if (boatOf(seat) || dist(m.p, PETSHOP.front) > PETSHOP_R + NEAR_SLACK) return no(seat, "far", "pet-leave");
        if (m.save.pet !== msg.kind || !m.save.pets.some((p) => p.kind === msg.kind)) return no(seat, "bad", "pet-leave");
        settleBond(seat, m, now);
        m.save.pet = -1;
        m.p.po = undefined;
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
      case "ship-room":
      case "boat-use":
      case "launch":
      case "recall":
      case "board":
      case "off":
      case "helm":
      case "sail":
      case "lifeboat":
        return boats.msg(seat, m, msg, now);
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
  }

  /** 들어올 때 색: 고른 색 (남과 겹쳐도 된다), 아직 안 골랐으면 자리 색 */
  const pickColor = (want: number, seat: number) => (want >= 0 && want < COLOR_COUNT ? want : seat % COLOR_COUNT);

  return {
    has: (seat: number) => mates.has(seat),
    /**
     * 마을에 들어옴 (저장은 방이 불러 와서 넘긴다). fresh: 서버에 아직 저장이 없음
     * at: 방이 기억한 마지막 위치 (있으면 거기서, 없으면 시작 자리), ride: 그때 탄 배·띄운 배 (있으면 다시 태운다),
     * cast: 그때 물에 있던 찌와 놓은 때 (잠든 사이에도 낚시는 이어진다), from: 잠깐 나갔다 돌아왔으면 그때 자리 번호 (배를 그 번호로 기억한다),
     * left: 두고 다른 배에 탄 내 배 (서버가 잠들었다 깼을 때만)
     */
    join(seat: number, save: Save, fresh: boolean, now: number, at?: Vec | null, ride?: Boat | null, cast?: Cast | null, from?: number, left?: Boat | null): Out[] {
      if (seat < 0 || seat >= MAX_PLAYERS) return [];
      const late = boats.expire(now);
      // 꺼져 있던 동안은 펫이 배고파지지 않는다 (나간 때를 지웠으니 바로 저장)
      const shifted = shiftFed(save, now);
      // 없어진 우편의 받은 번호는 잊는다 (따로 저장하지 않고 다음 저장 때 같이)
      for (const [id, until] of Object.entries(save.mail)) if (until <= now) delete save.mail[id];
      // 마지막 자리가 막혔으면(물가에 딱 붙어 있던 것) 바로 곁으로, 그래도 없으면 시작 자리
      const near = at && inMap(at) ? nearWalkable(at, AT_NEAR) : null;
      // 배 위에서 끊겼으면 (배는 없어졌으니) 선착장 끝에서
      const start = near ?? (at && zoneAt(at) ? BOAT_LANDING : SPAWN[seat]);
      const p: Player = { ...start, on: null, bob: null, hat: save.hats.includes(save.hat) ? save.hat : -1, hair: save.hair, eye: save.eye, blush: save.blush, shape: save.shape, outfit: save.outfits.includes(save.outfit) ? save.outfit : -1, color: pickColor(save.color, seat), rs: gearOn(save.rodSkins, save.rodSkin), fx: gearOn(save.fxs, save.fx), fk: null, pet: petOf(save), nick: save.nick || undefined, title: save.title >= 0 ? save.title : undefined };
      mates.set(seat, { p, ...gait(now, WALK_SPEED), save, fresh, fishAt: 0, bugAt: 0, pickAt: 0, questAt: -Infinity, nickAt: -Infinity, bondAt: now });
      // 탐지기가 있고 날이 바뀌었으면 하루치를 새로 묻는다
      const filled = digs.fill(save, p, now);
      if (shifted || filled) dirty.add(seat);
      const mine = left ? boats.joinLeft(seat, left) : null;
      const boat = boats.join(seat, ride, from, now, at) ?? mine;
      if (cast) quiet.restore(seat, cast);
      const players = [...mates].filter(([s]) => s !== seat).map(([s, o]) => ({ s, p: o.p }));
      const bob = cast ? { x: cast.x, y: cast.y } : null;
      return [
        ...late,
        { to: seat, m: { k: "hello", seed: data.seed, born: data.born, now, save, fresh, p: { x: p.x, y: p.y }, color: p.color, players, caught: [...caught.keys()], crates: crates.list(now), boats: boats.list(), decos: board.list(), snow: snow.list(), bob } },
        { to: "others", m: { k: "me", s: seat, p } },
        ...(boat ? [{ to: "others" as const, m: { k: "boats" as const, boats: boats.list() } }] : []),
        ...tables.join(seat, now),
      ];
    },
    /** 나가기 직전 (방이 마지막 저장을 쓰기 전에): 나간 때를 적는다 (꺼져 있는 동안 펫이 배고파지지 않게) */
    goingOut(seat: number, now: number) {
      const m = mates.get(seat);
      if (!m) return;
      settleBond(seat, m, now);
      m.save.away = now;
    },
    /** 나감: 탄 배에서 내리고, 내 배는 주인 없이 1분 기다린다 (villageboat.ts) */
    leave(seat: number, now: number): Out[] {
      if (!mates.has(seat)) return [];
      const late = boats.expire(now);
      const off = boats.leave(seat, now);
      mates.delete(seat);
      quiet.watch(seat, null, 0);
      board.leave(seat);
      return [...late, { to: "others", m: { k: "out", s: seat } }, ...off, ...tables.leave(seat, now)];
    },
    /** 들어와 있는 사람이 보낸 것 */
    take(seat: number, msg: WorldIn, now: number): Out[] {
      const late = boats.expire(now);
      const out = act(seat, msg, now);
      return late.length ? [...late, ...out] : out;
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
    /** 이 사람에게만 온 우편이 바뀜 (들어올 때 · 접속 중에 새로 옴) */
    mailMine(seat: number, list: Letter[], now: number): Out[] {
      const m = mates.get(seat);
      if (!m) return [];
      m.mail = list;
      return [sendMails(seat, m, now)];
    },
    /** 모두에게 온 우편을 다시 받음: 바뀌었으면 들어와 있는 사람마다 */
    mailAll(list: Letter[], now: number): Out[] {
      if (JSON.stringify(list) === JSON.stringify(mailAll)) return [];
      mailAll = list;
      return [...mates].map(([seat, m]) => sendMails(seat, m, now));
    },
    /** 이 사람 지금 저장 */
    saveOf: (seat: number) => mates.get(seat)?.save ?? null,
    /** 이 사람이 탄 배 · 안 타고 띄워 둔 내 배 (방이 연결에 붙여 둔다) */
    rideOf: (seat: number): Boat | null => boats.rideOf(seat),
    /** 두고 다른 배에 탄 동안의 내 배 (방이 연결에 붙여 둔다) */
    leftOf: (seat: number): Boat | null => boats.leftOf(seat),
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
    /** 굴린 눈덩이·눈사람이 바뀌었으면 저장할 것 (가져가면 비움) */
    takeSnow: () => snow.take(),
    /** 잡힌 목록이 바뀌었나 (가져가면 비움) */
    takeCaught(): [string, number][] | null {
      if (!caughtChanged) return null;
      caughtChanged = false;
      return [...caught];
    },
  };
}
export type Village = ReturnType<typeof createVillage>;
