import { bugByKey, fishByKey } from "./ambient";
import { FIND_KEEP, findByKey } from "./finds";
import { buy, importSave, parseGoods, sell, type Save } from "./economy";
import { COLOR_COUNT, H, HAIR_COUNT, MAX_PLAYERS, NET_R, PICK_R, W, WALK_SPEED, type NoWhy, type Player, type Vec, type WorldIn, type WorldOut } from "./types";
import { nearWalkable, SPAWN } from "./world";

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
/** 위치: 이보다 자주 오면 버린다 (초당 14번), 걷는 빠르기 × 넉넉함 + 여유 */
const ME_GAP = 1000 / 14;
const SPEED_SLACK = 1.6;
const JUMP_SLACK = 60;
/** 다시 들어올 때 마지막 자리가 막혔으면 이만큼 안에서 걸을 수 있는 곳을 찾는다 */
const AT_NEAR = 40;

type Mate = { p: Player; at: number; save: Save; fresh: boolean; fishAt: number; bugAt: number; pickAt: number };

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const inMap = (p: Vec) => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;

/**
 * caught: 잡혀서 없는 이름표 → 잊을 때 (방이 저장해 두었다가 넘긴다)
 */
export function createVillage(data: VillageData, caught: Map<string, number>) {
  const mates = new Map<number, Mate>();
  const dirty = new Set<number>();
  let caughtChanged = false;
  /** 마을 시계 (초) */
  const clock = (now: number) => (now - data.born) / 1000;

  const no = (seat: number, why: NoWhy, key?: string): Out[] => [{ to: seat, m: { k: "no", why, key } }];
  const changed = (seat: number, m: Mate): Out => {
    m.fresh = false;
    dirty.add(seat);
    return { to: seat, m: { k: "save", save: m.save } };
  };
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
    const hair = Number.isInteger(p.hair) && p.hair >= 0 && p.hair < HAIR_COUNT ? p.hair : 0;
    const outfit = p.outfit === -1 || m.save.outfits.includes(p.outfit) ? p.outfit : -1;
    const fk = typeof p.fk === "string" && p.fk.length <= 24 ? p.fk : null;
    // 색은 서버가 정한 것 그대로 (기기가 보낸 값은 안 믿는다)
    return { x: p.x, y: p.y, bob, hat, hair, outfit, color: m.p.color, fk };
  }

  function claimFish(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.fishAt < FISH_GAP * 1000) return no(seat, "fast", key);
    if (m.save.bag.length >= m.save.bagMax) return no(seat, "full", key);
    const t = clock(now);
    // 싸우는 사이 생이 막 끝났어도 봐준다
    const f = fishByKey(data.seed, key, t) ?? fishByKey(data.seed, key, t - 6);
    if (!f || caught.has(key)) return no(seat, "gone", key);
    let near = Infinity;
    for (let k = 0; k <= FISH_LOOK; k++) {
      const g = fishByKey(data.seed, key, t - k);
      if (g) near = Math.min(near, dist(g, m.p));
    }
    if (near > FISH_REACH) return no(seat, "far", key);
    m.fishAt = now;
    remember(key, now);
    m.save.bag.push({ sp: f.sp, size: f.size });
    if (m.save.bait > 0) m.save.bait--;
    return [{ to: "all", m: { k: "caught", who: seat, key, sp: f.sp, size: f.size } }, changed(seat, m)];
  }

  function claimBug(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.bugAt < BUG_GAP * 1000) return no(seat, "fast", key);
    if (m.save.bag.length >= m.save.bagMax) return no(seat, "full", key);
    const t = clock(now);
    const b = bugByKey(data.seed, key, t) ?? bugByKey(data.seed, key, t - 1);
    if (!b || caught.has(key)) return no(seat, "gone", key);
    const back = bugByKey(data.seed, key, t - 0.5);
    if (Math.min(dist(b, m.p), back ? dist(back, m.p) : Infinity) > BUG_REACH) return no(seat, "far", key);
    m.bugAt = now;
    remember(key, now);
    m.save.bag.push({ sp: b.sp, size: b.size, bug: true });
    return [{ to: "all", m: { k: "bugged", who: seat, key, sp: b.sp, size: b.size } }, changed(seat, m)];
  }

  /** 주움: 지금 놓여 있고, 아무도 안 주웠고, 내 곁인가 */
  function claimFind(seat: number, m: Mate, key: unknown, now: number): Out[] {
    if (typeof key !== "string") return no(seat, "bad");
    if (now - m.pickAt < PICK_GAP * 1000) return no(seat, "fast", key);
    if (m.save.bag.length >= m.save.bagMax) return no(seat, "full", key);
    const t = clock(now);
    const f = findByKey(data.seed, key, t) ?? findByKey(data.seed, key, t - 1);
    if (!f || caught.has(key)) return no(seat, "gone", key);
    if (dist(f, m.p) > PICK_REACH) return no(seat, "far", key);
    m.pickAt = now;
    remember(key, now, FIND_KEEP);
    m.save.bag.push({ sp: f.sp, size: f.size, find: true });
    return [{ to: "all", m: { k: "found", who: seat, key, sp: f.sp, size: f.size } }, changed(seat, m)];
  }

  /** 다른 사람이 쓰는 색인가 */
  const colorTaken = (c: number, seat: number) => [...mates].some(([s, o]) => s !== seat && o.p.color === c);
  /** 들어올 때 색: 고른 색 → 자리 색 → 남는 색 (사람 수 ≤ 색 수라 늘 남는다) */
  const pickColor = (want: number, seat: number) => {
    for (const c of [want, seat % COLOR_COUNT, ...Array.from({ length: COLOR_COUNT }, (_, i) => i)]) {
      if (c >= 0 && !colorTaken(c, seat)) return c;
    }
    return seat % COLOR_COUNT;
  };

  return {
    has: (seat: number) => mates.has(seat),
    /**
     * 마을에 들어옴 (저장은 방이 불러 와서 넘긴다). fresh: 서버에 아직 저장이 없음
     * at: 서버가 잠들기 전 마지막 위치 (있으면 거기서, 없으면 시작 자리)
     */
    join(seat: number, save: Save, fresh: boolean, now: number, at?: Vec | null): Out[] {
      if (seat < 0 || seat >= MAX_PLAYERS) return [];
      // 마지막 자리가 막혔으면(물가에 딱 붙어 있던 것) 바로 곁으로, 그래도 없으면 시작 자리
      const near = at && inMap(at) ? nearWalkable(at, AT_NEAR) : null;
      const start = near ?? SPAWN[seat];
      const p: Player = { ...start, bob: null, hat: save.hats.includes(save.hat) ? save.hat : -1, hair: save.hair, outfit: save.outfits.includes(save.outfit) ? save.outfit : -1, color: pickColor(save.color, seat), fk: null };
      mates.set(seat, { p, at: now, save, fresh, fishAt: 0, bugAt: 0, pickAt: 0 });
      const players = [...mates].filter(([s]) => s !== seat).map(([s, o]) => ({ s, p: o.p }));
      return [
        { to: seat, m: { k: "hello", seed: data.seed, born: data.born, now, save, fresh, p: { x: p.x, y: p.y }, color: p.color, players, caught: [...caught.keys()] } },
        { to: "others", m: { k: "me", s: seat, p } },
      ];
    },
    leave(seat: number): Out[] {
      if (!mates.delete(seat)) return [];
      return [{ to: "others", m: { k: "out", s: seat } }];
    },
    /** 들어와 있는 사람이 보낸 것 */
    take(seat: number, msg: WorldIn, now: number): Out[] {
      const m = mates.get(seat);
      if (!m || !msg || typeof msg !== "object") return [];
      switch (msg.k) {
        case "me": {
          if (now - m.at < ME_GAP) return [];
          const p = parsePlayer(msg.p, m);
          if (!p) return [];
          const ok = dist(p, m.p) <= WALK_SPEED * SPEED_SLACK * ((now - m.at) / 1000) + JUMP_SLACK;
          m.at = now;
          if (!ok) return [{ to: seat, m: { k: "pos", p: { x: m.p.x, y: m.p.y } } }];
          m.p = p;
          return [{ to: "others", m: { k: "me", s: seat, p } }];
        }
        case "catch":
          return claimFish(seat, m, msg.key, now);
        case "net":
          return claimBug(seat, m, msg.key, now);
        case "pick":
          return claimFind(seat, m, msg.key, now);
        case "sell": {
          const picks = msg.picks;
          if (!Array.isArray(picks) || picks.length > 200) return no(seat, "bad");
          const ok = picks.every((i) => Number.isInteger(i) && i >= 0 && i < m.save.bag.length);
          if (!ok || !picks.length) return no(seat, "bad");
          sell(m.save, picks);
          return [changed(seat, m)];
        }
        case "buy": {
          const g = parseGoods(msg.g);
          if (!g || !buy(m.save, g)) return no(seat, "bad");
          return [changed(seat, m)];
        }
        case "release": {
          if (!Number.isInteger(msg.i) || msg.i < 0 || msg.i >= m.save.bag.length) return no(seat, "bad");
          m.save.bag.splice(msg.i, 1);
          return [changed(seat, m)];
        }
        case "wear": {
          if (msg.hat !== -1 && !m.save.hats.includes(msg.hat)) return no(seat, "bad");
          m.save.hat = msg.hat;
          return [changed(seat, m)];
        }
        case "hair": {
          if (!Number.isInteger(msg.hair) || msg.hair < 0 || msg.hair >= HAIR_COUNT) return no(seat, "bad");
          m.save.hair = msg.hair;
          return [changed(seat, m)];
        }
        case "dress": {
          if (msg.outfit !== -1 && !m.save.outfits.includes(msg.outfit)) return no(seat, "bad");
          m.save.outfit = msg.outfit;
          return [changed(seat, m)];
        }
        case "color": {
          if (!Number.isInteger(msg.color) || msg.color < 0 || msg.color >= COLOR_COUNT || colorTaken(msg.color, seat)) return no(seat, "bad");
          m.save.color = m.p.color = msg.color;
          return [changed(seat, m), { to: "others", m: { k: "me", s: seat, p: m.p } }];
        }
        case "import": {
          if (!m.fresh) return no(seat, "bad");
          m.save = importSave(msg.save);
          return [changed(seat, m)];
        }
      }
      return [];
    },
    /** 이 사람 지금 저장 */
    saveOf: (seat: number) => mates.get(seat)?.save ?? null,
    /** 받아 준 마지막 위치 */
    posOf: (seat: number): Vec | null => {
      const p = mates.get(seat)?.p;
      return p ? { x: p.x, y: p.y } : null;
    },
    /** 바뀐 저장이 있는 자리들 (가져가면 비움) */
    takeDirty(): number[] {
      const out = [...dirty].filter((s) => mates.has(s));
      dirty.clear();
      return out;
    },
    /** 잡힌 목록이 바뀌었나 (가져가면 비움) */
    takeCaught(): [string, number][] | null {
      if (!caughtChanged) return null;
      caughtChanged = false;
      return [...caught];
    },
  };
}
export type Village = ReturnType<typeof createVillage>;
