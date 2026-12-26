import { BOAT_KINDS, BOAT_LANDING, BOAT_WAIT, boatClash, boatClear, boatFits, canBoard, canRecall, deckLocal, deckWorld, freeBerth, hasRoom, hullOf, isLifeboat, keepSpot, kindAt, landingSpot, LAUNCH_SLACK, launchSpot, LIFEBOAT, lifeboatSpot, nearHelm, onDeck, RENT_PRICE, shipIndex, speedOf, spotOf, underBridge, type Boat } from "./boats";
import { furnLift, furnPlace, tankPut, tankTake } from "./cabin";
import type { Save } from "./economy";
import { dressShip, floorAt, shipRoom, upgradeRoom, upgradeSpeed } from "./ships";
import type { NoWhy, Player, Vec, WorldIn } from "./types";
import type { Mate, Out } from "./village";
import { dist, gait, ME_GAP, NEAR_SLACK, num, stride, type Gait } from "./villagemove";
import { BOATSHOP } from "./world";

/** 배 가게 가판대 앞에서 이만큼 */
const TALK_R = 60;
/** 구명보트에 탄 사람이 보낼 수 있는 것: 움직이기·땅에 내리기·남의 배 타기·낚시·잡기·줍기·버리기 (와 들어올 때 옛 저장 옮기기, 우편 받기). 나머지는 모두 안 받는다 */
const RAFT_OK = new Set<string>(["me", "sail", "off", "board", "lifeboat", "catch", "net", "pick", "crate", "crate-take", "crate-close", "drop", "import", "dex-import", "mail"]);

type Deps = {
  mates: Map<number, Mate>;
  no: (seat: number, why: NoWhy, key?: string) => Out[];
  changed: (seat: number, m: Mate) => Out;
};

/**
 * 마을 심판의 배 (규칙은 boats.ts). 메시지가 올 때만 일한다: 주인이 나간 배가 1분 지났는지도 다음 메시지 때 본다 (expire).
 * 배는 저장소에 쓰지 않는다: 방이 탄 사람 연결에 붙여 두었다가 서버가 잠들었다 깨면 restoreBoat 로,
 * 잠깐 나갔다 돌아온 사람은 그때 자리 번호로 backBoat 로 되살린다
 */
export function createBoatJudge({ mates, no, changed }: Deps) {
  const boats = new Map<number, Boat>();
  const sailAt = new Map<number, Gait>();
  /** 마지막으로 준 배 번호: 서버 시계(ms)보다 작지 않게 (서버가 다시 떠도 예전 번호와 안 겹쳐서, 돌아온 사람이 남의 배를 제 배로 알지 않는다) */
  let lastId = 0;
  const newId = (now: number) => (lastId = Math.max(lastId + 1, Math.floor(now)));

  const list = () => [...boats.values()];
  const boatOf = (seat: number) => list().find((b) => b.riders.includes(seat)) ?? null;
  /** 내가 띄운 배 (구명보트 말고: 내가 탔든 안 탔든, 손님이 탔든) */
  const ownBoat = (seat: number) => list().find((b) => b.owner === seat && !isLifeboat(b)) ?? null;
  const boatList = (): Out => ({ to: "all", m: { k: "boats", boats: list() } });
  const meOut = (seat: number, m: Mate): Out => ({ to: "others", m: { k: "me", s: seat, p: m.p } });
  /** 남이 보낸 메시지로 옮겨진 사람의 모습: 그 사람만 빼고 모두에게 ("others" 는 보낸 사람만 빼서 안 된다) */
  const meAll = (seat: number, m: Mate): Out[] =>
    [...mates.keys()].filter((r) => r !== seat).map((r): Out => ({ to: r, m: { k: "me", s: seat, p: m.p } }));
  /** 같은 배 선실에 들어와 있는 사람들 (나 말고) */
  const cabinMates = (b: Boat, except: number) => b.riders.filter((r) => r !== except && mates.get(r)?.p.cabin);
  /** 이 배 주인의 선실 가구 (주인이 없으면 빈 것) */
  const cabinShip = (b: Boat) => mates.get(b.owner)?.save.ships[shipIndex(b.kind)];
  /** 손님이 보는 주인의 선실 (가구 · 층마다 넓이) */
  const cabinView = (b: Boat): Out["m"] => ({ k: "cabin-view", furn: cabinShip(b)?.furn ?? [], rooms: cabinShip(b)?.rooms ?? [0] });
  /** 탄 사람들 위치를 배 위 갑판 자리에 맞춘다 (잡기 거리 셈에 쓴다). 갑판 자리가 없으면 처음 서는 자리 */
  const seatRiders = (b: Boat) =>
    b.riders.forEach((s, i) => {
      const r = mates.get(s);
      if (!r) return;
      if (!r.p.on || !onDeck(b, r.p.on)) r.p.on = spotOf(b, i);
      Object.assign(r.p, deckWorld(b, r.p.on));
    });
  /** 다시 태우는 사람을 서 있던 갑판 자리에: 방은 마을 자리(at)만 기억하니 그때 배(snap)로 갑판 자리를 되찾는다 (안 하면 처음 서는 자리로 옮겨져, 던져 둔 찌에서 멀어진다) */
  const standBack = (seat: number, snap: Boat, at: Vec | null | undefined) => {
    const m = mates.get(seat);
    if (m && at) m.p.on = deckLocal(snap, at);
  };
  /** 배에서 빼기 (조종간도 놓는다). 배는 그대로 둔다 */
  const unseat = (b: Boat, seat: number) => {
    b.riders = b.riders.filter((s) => s !== seat);
    const m = mates.get(seat);
    if (m) m.p.on = null;
    if (b.helm === seat) b.helm = -1;
    seatRiders(b);
  };
  const remove = (b: Boat) => {
    boats.delete(b.id);
    sailAt.delete(b.id);
  };
  /** 손님이 스스로 떠나 (구명보트·내리기) 주인을 기다리던 배가 비었으면 1분을 안 기다리고 바로 없앤다 (주인이 1분 안에 오면 backBoat 가 다시 띄운다) */
  const dropEmpty = (b: Boat) => {
    if (b.owner === -1 && !b.riders.length) remove(b);
  };
  /** 선실에서 나온다 (배가 없어지거나 주인이 나갈 때) */
  const leaveCabin = (m: Mate) => {
    m.p = { ...m.p, cabin: undefined };
    m.cabinAt = undefined;
  };

  /** 땅에 내린다: 갑판에 선 자리 곁 땅, 없으면 배 가게 앞. 본인에게 pos, 남에게 me (남이 보낸 메시지로도 불린다) */
  function ashore(seat: number, m: Mate, now: number): Out[] {
    const spot = landingSpot(m.p, NEAR_SLACK) ?? BOAT_LANDING;
    m.p = { ...m.p, x: spot.x, y: spot.y, on: null, bob: null, cabin: undefined };
    m.cabinAt = undefined;
    m.at = now;
    return [{ to: seat, m: { k: "pos", p: { x: spot.x, y: spot.y } } }, ...meAll(seat, m)];
  }

  /** 그 자리 곁 바다에 구명보트를 띄워 태운다 (바다가 없으면 땅에). f: 보는 쪽, from: 타고 있던 배 (남아 있으면 선 쪽 뱃전 곁에 나온다). 배 목록은 부른 곳이 보낸다 */
  function toLifeboat(seat: number, f: 1 | -1, now: number, from?: Boat): Out[] {
    const m = mates.get(seat);
    if (!m) return [];
    const at = lifeboatSpot(m.p, boats.values(), from);
    if (!at) return ashore(seat, m, now);
    m.p = { ...m.p, on: null, bob: null, fk: null, cabin: undefined };
    m.cabinAt = undefined;
    m.at = now;
    const b: Boat = { id: newId(now), kind: LIFEBOAT, owner: seat, x: at.x, y: at.y, f, helm: seat, riders: [seat] };
    boats.set(b.id, b);
    seatRiders(b);
    return meAll(seat, m);
  }

  /** 주인이 회수·옮기기·바꾸기로 배를 없앤다: 탄 손님은 곁에 땅이 있으면 땅, 없으면 구명보트로 (배 목록은 부른 곳이 보낸다) */
  function dropBoat(b: Boat, now: number): Out[] {
    remove(b);
    return b.riders.flatMap((s) => {
      const m = mates.get(s);
      if (!m) return [];
      return landingSpot(m.p, NEAR_SLACK) ? ashore(s, m, now) : toLifeboat(s, b.f, now);
    });
  }

  /** 주인이 나갔다: 배는 그 자리에 멈춰 기다린다. 선실은 주인 것이라 손님은 갑판으로 나온다 */
  function wait(b: Boat, now: number): Out[] {
    b.was = b.owner;
    b.owner = -1;
    b.away = now;
    b.helm = -1;
    sailAt.delete(b.id);
    const out: Out[] = [];
    for (const r of b.riders) {
      const m = mates.get(r);
      if (!m?.p.cabin) continue;
      leaveCabin(m);
      out.push(...meAll(r, m));
    }
    return out;
  }

  /** 기다리던 배에 주인이 돌아왔다 */
  function claim(b: Boat, seat: number) {
    b.owner = seat;
    delete b.was;
    delete b.away;
  }

  /** 주인이 나간 지 BOAT_WAIT 가 지난 배: 없애고 남은 손님은 그 자리에서 구명보트로 */
  function expire(now: number): Out[] {
    const late = list().filter((b) => b.away !== undefined && now - b.away >= BOAT_WAIT);
    if (!late.length) return [];
    for (const b of late) remove(b);
    const out = late.flatMap((b) => b.riders.flatMap((s) => toLifeboat(s, b.f, now)));
    return [boatList(), ...out];
  }

  /**
   * 잠들기 전 배를 되살린다 (탄 사람·배 주인이 다시 들어올 때마다, 그 사람 연결에 붙어 있던 배 그대로).
   * 먼저 온 사람이 배를 만들고, 뒤에 온 사람은 그 배에 다시 탄다. 안 돌아온 사람의 자리·키는 비운다 (키 잡았던 사람이 뒤에 오면 다시 잡는다)
   */
  function restoreBoat(seat: number, snap: Boat, at: Vec | null | undefined): Boat | null {
    const k = kindAt(snap.kind);
    if (!k || !Array.isArray(snap.riders)) return null;
    const rider = snap.riders.includes(seat);
    if ((!rider && snap.owner !== seat) || snap.riders.length > k.seats) return null;
    const spot = keepSpot(snap);
    if (!spot) return null;
    let b = boats.get(snap.id);
    if (b && b.kind !== snap.kind) return null;
    if (!b) {
      if (boatClash(snap, spot, boats.values())) return null;
      b = { ...snap, ...spot, riders: [] };
      boats.set(b.id, b);
      lastId = Math.max(lastId, b.id);
    }
    if (rider) {
      const back = new Set([...b.riders, seat]);
      b.riders = snap.riders.filter((s) => back.has(s));
      standBack(seat, snap, at);
      if (snap.helm === seat && b.helm < 0) b.helm = seat;
    }
    if (!b.riders.includes(b.helm)) b.helm = -1;
    seatRiders(b);
    return b;
  }

  /**
   * 잠깐 나갔다 돌아온 사람의 배 (자리 쪽지·방이 적어 둔 것, from: 나갈 때 자리 번호).
   * 같은 배가 아직 떠 있으면 다시 태우고 (주인을 기다리던 배면 다시 내 배로), 없어졌으면 되살린다:
   * 내 배면 내 배로, 남의 배면 주인이 나간 배로 (주인이 곧 돌아오면 다시 그 사람 배가 된다. 배포 때 손님이 먼저 들어와도 같이 탄다)
   */
  function backBoat(seat: number, snap: Boat, from: number, now: number, at: Vec | null | undefined): Boat | null {
    const k = kindAt(snap.kind);
    if (!k || !Array.isArray(snap.riders)) return null;
    const mine = snap.owner === from || (snap.owner === -1 && snap.was === from);
    const rider = snap.riders.includes(from);
    let b = boats.get(snap.id);
    if (b && b.kind !== snap.kind) return null;
    if (!b) {
      const spot = keepSpot(snap);
      if ((!mine && !rider) || !spot || boatClash(snap, spot, boats.values())) return null;
      if (mine && !isLifeboat(snap) && ownBoat(seat)) return null;
      b = mine
        ? { ...snap, ...spot, owner: seat, helm: -1, riders: [] }
        : { ...snap, ...spot, owner: -1, was: snap.owner >= 0 ? snap.owner : snap.was, away: snap.away ?? now, helm: -1, riders: [] };
      if (mine) claim(b, seat);
      boats.set(b.id, b);
      lastId = Math.max(lastId, b.id);
    } else if (mine && b.owner === -1 && b.was === from) claim(b, seat);
    if (rider && !b.riders.includes(seat) && hasRoom(b, seat)) {
      b.riders.push(seat);
      standBack(seat, snap, at);
    }
    if (b.owner === seat && b.riders.includes(seat) && (isLifeboat(b) || (snap.helm === from && b.helm < 0))) b.helm = seat;
    seatRiders(b);
    return b.riders.includes(seat) || b.owner === seat ? b : null;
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
        // 배 가게 앞에서 가진 배 적용·해제 (-1 = 해제). 띄워 둔 배가 해제·바뀐 배면 같이 회수 (탄 손님은 땅이나 구명보트로)
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far", "boat-use");
        if (msg.kind !== -1 && !m.save.boats.includes(msg.kind)) return no(seat, "bad", "boat-use");
        const old = m.save.boat;
        m.save.boat = msg.kind;
        const out = ownBoat(seat);
        if (out && old !== msg.kind && out.kind === old) {
          const off = dropBoat(out, now);
          return [changed(seat, m), boatList(), ...off];
        }
        return [changed(seat, m)];
      }
      case "rent": {
        // 빌리기 (통통배, 한 번 값): 배 가게 앞바다에 배만 나온다 (다가가서 탄다). 한 사람이 한 척만
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far");
        if (ownBoat(seat)) return no(seat, "own");
        const at = freeBerth(0, boats.values());
        if (!at) return no(seat, "full");
        if (m.save.coins < RENT_PRICE) return no(seat, "bad");
        m.save.coins -= RENT_PRICE;
        const b: Boat = { id: newId(now), kind: 0, owner: seat, x: at.x, y: at.y, f: 1, helm: -1, riders: [] };
        boats.set(b.id, b);
        return [changed(seat, m), boatList()];
      }
      case "ship-dress":
      case "ship-speed":
      case "ship-room": {
        // 배 가게 앞에서만, 내 배가 나와 있지 않을 때 (나온 배의 모양이 어긋나지 않게)
        const i = shipIndex(msg.kind);
        if (mine || dist(m.p, BOATSHOP.front) > TALK_R + NEAR_SLACK) return no(seat, "far", "ship");
        if (i < 0 || !m.save.boats.includes(msg.kind)) return no(seat, "bad", "ship");
        if (ownBoat(seat)) return no(seat, "own", "ship");
        const ok = msg.k === "ship-dress" ? dressShip(m.save, i, msg.look) : msg.k === "ship-room" ? upgradeRoom(m.save, i, msg.floor) : upgradeSpeed(m.save, i);
        return ok ? [changed(seat, m)] : no(seat, "bad", "ship");
      }
      case "cabin-in":
      case "cabin-out": {
        // 선실은 탄 중형·대형 배에서만, 주인이 있을 때 (주인이 아닌 손님은 구경만: 가구 목록을 받는다). 나갈 때는 어디서든
        const out: Out[] = [];
        if (msg.k === "cabin-out") {
          if (!m.p.cabin) return [];
          leaveCabin(m);
          if (mine) for (const r of cabinMates(mine, seat)) out.push({ to: r, m: { k: "cabin-at", s: seat, p: null } });
        } else {
          if (!mine || shipIndex(mine.kind) < 0 || mine.owner < 0) return no(seat, "far", "cabin-in");
          m.p = { ...m.p, cabin: true, bob: null, fk: null };
          if (mine.owner !== seat) out.push({ to: seat, m: cabinView(mine) });
          // 이미 선실에 있는 사람들의 자리를 알려 준다
          for (const r of cabinMates(mine, seat)) {
            const at = mates.get(r)?.cabinAt;
            if (at) out.push({ to: seat, m: { k: "cabin-at", s: r, p: at } });
          }
        }
        out.push(meOut(seat, m));
        return out;
      }
      case "cabin-at": {
        // 선실 안 걸음: 방 안인지만 보고 같은 선실 사람에게 전한다 (저장·계산 없음)
        const i = mine ? shipIndex(mine.kind) : -1;
        const p = msg.p;
        if (i < 0 || !m.p.cabin || !p || !num(p.x) || !num(p.y)) return [];
        if (now - (m.cabinTick ?? 0) < ME_GAP) return [];
        m.cabinTick = now;
        // 그 자리가 있는 층의 바닥 안으로 (2층은 같은 좌표에서 아래)
        const rooms = cabinShip(mine!)?.rooms ?? [0];
        const r = shipRoom(i, rooms, Math.min(rooms.length - 1, floorAt(i, p.y)))!;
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
        return [changed(seat, m), ...guests.map((r): Out => ({ to: r, m: cabinView(mine!) }))];
      }
      case "launch": {
        // 적용한 배를 내 곁 물가에 띄운다 (공짜). 한 사람이 한 척만: 이미 띄운 배가 있으면 그 배를 여기로 옮긴다 (탄 손님은 땅이나 구명보트로)
        if (mine) return no(seat, "bad");
        const old = ownBoat(seat);
        const kind = old ? old.kind : m.save.boat;
        if (!old && (!BOAT_KINDS[kind] || !m.save.boats.includes(kind))) return no(seat, "bad");
        const at = launchSpot(kind, m.p, list().filter((o) => o !== old), LAUNCH_SLACK, old ? hullOf(old) : hullOf({ ship: shipOf(m.save, kind) }));
        if (!at) return no(seat, "far");
        const off = old ? dropBoat(old, now) : [];
        // 옮긴 배는 새 번호로 (기기가 옛 자리에서 미끄러져 오게 그리지 않는다)
        const b: Boat = old
          ? { ...old, id: newId(now), x: at.x, y: at.y, f: 1, helm: -1, riders: [] }
          : { id: newId(now), kind, owner: seat, x: at.x, y: at.y, f: 1, helm: -1, riders: [], ship: shipOf(m.save, kind) };
        boats.set(b.id, b);
        return [boatList(), ...off];
      }
      case "recall": {
        // 내 배 회수 (내가 안 탄 채로, 곁에서만). 탄 손님은 땅이나 구명보트로
        const w = ownBoat(seat);
        if (mine || !w) return no(seat, "gone");
        if (!canRecall(w, m.p, LAUNCH_SLACK)) return no(seat, "far");
        const off = dropBoat(w, now);
        return [boatList(), ...off];
      }
      case "board": {
        // 땅에서, 또는 구명보트에서 남의 배로 옮겨 탄다 (구명보트는 없어진다)
        const b = boats.get(msg.id);
        if (!b || b === mine || (mine && !isLifeboat(mine))) return no(seat, "gone");
        if (!hasRoom(b, seat)) return no(seat, "full");
        if (!canBoard(b, seat, m.p, NEAR_SLACK)) return no(seat, "far");
        if (mine) {
          unseat(mine, seat);
          remove(mine);
        }
        b.riders.push(seat);
        m.p.on = null;
        seatRiders(b);
        return [boatList()];
      }
      case "off": {
        // 갑판에 선 자리 곁의 땅 (보낸 자리가 조금 늦어도 봐준다). 구명보트는 내리면 없어진다
        const spot = mine ? landingSpot(m.p, NEAR_SLACK) : null;
        if (!mine || !spot || m.p.cabin || (mine.helm === seat && !isLifeboat(mine) && underBridge(mine.kind, mine))) return no(seat, "far");
        unseat(mine, seat);
        if (isLifeboat(mine)) remove(mine);
        else dropEmpty(mine);
        m.p.x = spot.x;
        m.p.y = spot.y;
        m.p.bob = null;
        m.at = now;
        return [boatList(), { to: seat, m: { k: "pos", p: spot } }, meOut(seat, m)];
      }
      case "lifeboat": {
        // 탄 배에서 구명보트로 (배 곁 바다에 나온다). 이미 구명보트면 그대로. 주인이 타도 내 배는 그 자리에 남는다 (내렸을 때처럼)
        if (!mine || isLifeboat(mine)) return [];
        if (m.p.cabin) return no(seat, "bad");
        unseat(mine, seat);
        // 구명보트를 먼저 (배와 안 겹치는 곳에): 빈 배를 없애도 주인이 돌아오면 그 자리에 다시 띄울 수 있게
        const out = toLifeboat(seat, mine.f, now, mine);
        dropEmpty(mine);
        return [boatList(), ...out];
      }
      case "helm": {
        // 키는 주인만 (구명보트는 늘 잡은 채). 아치 다리 밑에서는 못 놓는다
        if (!mine || isLifeboat(mine)) return no(seat, "bad");
        if (mine.helm === seat) {
          if (underBridge(mine.kind, mine)) return no(seat, "bad");
          mine.helm = -1;
        } else if (mine.helm === -1 && mine.owner === seat && m.p.on && nearHelm(mine, m.p.on, 12)) mine.helm = seat;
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
        const fits = num(p.x) && num(p.y) && boatFits(b.kind, p, hullOf(b)) && list().every((o) => o === b || boatClear(b, b, p, o));
        const ok = stride(g, fits ? dist(p, b) : Infinity, speedOf(b), now);
        // 말이 안 되면 서버가 아는 자리로 되돌린다
        if (!ok) return [{ to: seat, m: { k: "boats", boats: list(), no: true } }];
        b.x = Math.round(p.x);
        b.y = Math.round(p.y);
        b.f = f;
        seatRiders(b);
        return [{ to: "others", m: { k: "sail", id: b.id, x: b.x, y: b.y, f } }];
      }
    }
    return [];
  }

  return {
    boatOf,
    msg: boatMsg,
    expire,
    list,
    /** 배에 탄 사람이 보낸 모습: 갑판 자리만 받고 (갑판 밖이면 있던 자리), 마을 자리는 서버가 아는 배 자리로 셈한다 (안 탔으면 false) */
    aboard(seat: number, m: Mate, p: Player): boolean {
      const b = boatOf(seat);
      if (!b) return false;
      if (!p.on || !onDeck(b, p.on, 4)) p.on = m.p.on;
      m.p = p;
      seatRiders(b);
      return true;
    },
    /** 이 사람이 이 메시지를 보낼 수 있나 (구명보트에 탔으면 정해진 것만) */
    allows(seat: number, k: string): boolean {
      const b = boatOf(seat);
      return !b || !isLifeboat(b) || RAFT_OK.has(k);
    },
    /** 들어올 때 배 되살리기. ride: 방이 기억한 탄 배·띄운 배, from: 잠깐 나갔다 돌아왔으면 그때 자리 번호 (없으면 서버가 잠들었다 깸), at: 그때 마을 자리 */
    join(seat: number, ride: Boat | null | undefined, from: number | undefined, now: number, at?: Vec | null): Boat | null {
      if (!ride || typeof ride !== "object") return null;
      if (from === undefined) return restoreBoat(seat, ride, at);
      const b = backBoat(seat, ride, from, now, at);
      // 내 배에서 구명보트로 옮겨 탄 채 나갔으면 방은 구명보트만 기억한다: 기다리던 내 배도 다시 내 배로
      const left = list().find((o) => o.owner === -1 && o.was === from && !isLifeboat(o));
      if (b && isLifeboat(b) && left && !ownBoat(seat)) claim(left, seat);
      return b;
    },
    /** 서버가 잠들었다 깸: 두고 다른 배(구명보트·남의 배)에 탄 내 배를 그 자리에 되살린다 */
    joinLeft(seat: number, left: Boat): Boat | null {
      return left.owner === seat && !ownBoat(seat) ? restoreBoat(seat, left, null) : null;
    },
    /** 나감: 탄 배에서 내리고, 내 배(구명보트 포함)는 주인 없이 기다린다 */
    leave(seat: number, now: number): Out[] {
      const b = boatOf(seat);
      if (b) unseat(b, seat);
      const own = list().filter((o) => o.owner === seat);
      const out = own.flatMap((o) => wait(o, now));
      return b || own.length ? [boatList(), ...out] : out;
    },
    /** 이 사람이 탄 배 · 안 타고 띄워 둔 내 배 (방이 연결에 붙여 둔다) */
    rideOf(seat: number): Boat | null {
      const b = boatOf(seat) ?? ownBoat(seat);
      return b ? { ...b, riders: [...b.riders] } : null;
    },
    /** 두고 다른 배(구명보트·남의 배)에 탄 동안의 내 배 (rideOf 는 탄 배만 준다, 방이 연결에 같이 붙여 둔다) */
    leftOf(seat: number): Boat | null {
      const b = boatOf(seat) && ownBoat(seat);
      return b && !b.riders.includes(seat) ? { ...b, riders: [...b.riders] } : null;
    },
  };
}
export type BoatJudge = ReturnType<typeof createBoatJudge>;
