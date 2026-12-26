import { boatClear, boatFits, canBoard, clampDeck, deckLocal, deckWorld, hullBox, hullOf, landingSpot, isLifeboat, nearHelm, shipIndex, speedOf, spotOf, underBridge, type Boat } from "./boats";
import { underArch } from "./decks";
import { createTrail, type Trail } from "./follow";
import { slideStep } from "./slide";
import { SEND_HZ, type Vec, type WorldIn } from "./types";

/** 남이 모는 배가 이만큼 넘게 옮겨지면 미끄러지지 않고 바로 (되돌리기·다른 물가에서 띄우기) */
const JUMP = 300;
/** 내가 모는 배: 빨라지고 느려지는 정도 */
const ACCEL = 2.2;
/** 벽을 따라 미끄러질 때 벽과 나란한 만큼보다 조금 더 빠르게 (걸리는 느낌이 덜하다) */
const GLIDE = 1.3;
/** 서버가 거절한 내 배 자리가 서버 자리와 이만큼 넘게 다르면 서버 자리로 되돌아간다 (px, 서 있을 때는 조금만 달라도) · 미끄러져 돌아가는 시간 (초) */
const SNAP = 30;
const PULL = 0.2;

/** 보이는 배 하나: 그릴 자리 · 빠르기 · 돛을 접은 정도 (0~1, 다리에 가까워지면 저절로 접힌다) · 서버 자리로 되돌아가는 중 (몬 것이 아니다) */
export type ShownBoat = Boat & { vx: number; vy: number; moving: boolean; fold?: number; pulled?: boolean };
/** 다리에 이만큼 가까워지면 돛을 접기 시작한다 (px) · 1초에 접히는 정도 */
const FOLD_AT = 110;
const FOLD_SPEED = 2.5;
const nearArch = (b: Boat) => shipIndex(b.kind) >= 0 && underArch(hullBox(b.kind, b), FOLD_AT);

/**
 * 마을 배들 (내 화면에서만): 서버 목록 + 보이는 자리.
 * 키를 내가 잡았으면 여기서 몰고 (초당 SEND_HZ 번까지, 움직일 때만) 자리를 보낸다.
 * 탄 사람은 갑판 위를 걷는다: 갑판 자리(배 기준)를 보내고, 마을 자리는 배 자리로 셈한다
 */
export function createBoats(me: number) {
  let shown = new Map<number, ShownBoat>();
  /** 서버가 아는 배 자리 (가장 최근에 받은 것) */
  const goal = new Map<number, Vec>();
  /** 남이 모는 배·안 모는 배가 보일 자리 (받은 자리 사이를 고르게 잇는다) */
  const trails = new Map<number, Trail>();
  let sendIn = 0;
  let lastSent = "";
  /** 거절당한 내 배가 되돌아갈 서버 자리 · 남은 시간 (초) */
  let pull: (Vec & { id: number; left: number }) | null = null;
  /** 내 갑판 자리 (안 탔으면 null) */
  let myOn: Vec | null = null;

  const mine = () => [...shown.values()].find((b) => b.riders.includes(me)) ?? null;
  const driving = (b: ShownBoat | null): b is ShownBoat => !!b && b.helm === me;
  const bridged = () => {
    const b = mine();
    return driving(b) && !isLifeboat(b) && underBridge(b.kind, b);
  };

  return {
    /** 서버가 보낸 배 목록으로 바꾼다. refused: 내가 몬 자리가 거절됐다 */
    set(list: Boat[], refused = false) {
      const next = new Map<number, ShownBoat>();
      for (const b of list) {
        const old = shown.get(b.id);
        const s: ShownBoat = { ...b, vx: 0, vy: 0, moving: false, fold: old?.fold ?? +nearArch(b) };
        if (old) {
          // 보이는 자리는 이어서. 내가 모는 배는 목록에 든 자리가 통신만큼 늦은 것이 당연하니 거절당했을 때만 서버 자리로 (너무 멀면 바로)
          const keep = old.helm === me && b.helm === me, off = Math.hypot(old.x - b.x, old.y - b.y);
          const back = keep && refused && off > (old.moving ? SNAP : 1);
          if (back) pull = { id: b.id, x: b.x, y: b.y, left: PULL };
          // 서버가 내 자리를 모르는 채 남지 않게 다시 보낸다: 거절됐는데 안 되돌아갔거나, 섰는데 서버가 아는 자리와 다를 때 (보낸 것이 버려졌다)
          else if (keep && off > 1 && (refused || !old.moving)) lastSent = "";
          if ((keep && (!refused || off < JUMP)) || b.helm !== me) Object.assign(s, { x: old.x, y: old.y, f: keep ? old.f : b.f, vx: keep ? old.vx : 0, vy: keep ? old.vy : 0, moving: keep && old.moving });
        }
        next.set(b.id, s);
        goal.set(b.id, { x: b.x, y: b.y });
        if (b.helm === me) trails.delete(b.id);
        else {
          let tr = trails.get(b.id);
          if (!tr) trails.set(b.id, (tr = createTrail(s, JUMP)));
          tr.hear(b.x, b.y);
        }
      }
      for (const id of goal.keys()) if (!next.has(id)) goal.delete(id);
      for (const id of trails.keys()) if (!next.has(id)) trails.delete(id);
      const was = mine()?.id;
      shown = next;
      // 내린 배·옮겨 탄 배(구명보트 등)면 갑판 자리를 새로 잡는다
      if (mine()?.id !== was) myOn = null;
      if (pull && !driving(shown.get(pull.id) ?? null)) pull = null;
    },
    /** 다른 사람이 몬 배 자리 */
    sail(id: number, x: number, y: number, f: 1 | -1) {
      const b = shown.get(id);
      if (!b || b.helm === me) return;
      goal.set(id, { x, y });
      trails.get(id)?.hear(x, y);
      b.f = f;
    },
    clear() {
      shown = new Map();
      goal.clear();
      trails.clear();
      pull = null;
      lastSent = "";
      myOn = null;
    },
    /** 내가 탄 배 */
    mine,
    /** 내 갑판 자리 */
    myOn: () => myOn,
    /** 탔으면 내 마을 자리 (막 탔으면 서 있던 곳에서 가장 가까운 갑판) */
    stand(p: Vec): Vec | null {
      const b = mine();
      if (!b) return (myOn = null);
      myOn ??= deckLocal(b, p);
      return deckWorld(b, myOn);
    },
    /** 갑판 위 걷기 (갑판 밖으로는 못 나간다) */
    walk(dir: Vec, speed: number, dt: number) {
      const b = mine();
      if (b && myOn) myOn = clampDeck(b, { x: myOn.x + dir.x * b.f * speed * dt, y: myOn.y + dir.y * speed * dt });
    },
    /** 키 곁에 서 있나 */
    atHelm(): boolean {
      const b = mine();
      return !!b && !!myOn && nearHelm(b, myOn);
    },
    /** 탄 사람의 마을 자리와 갑판 자리 (마을 쪽 방향으로). on: 그 사람 갑판 자리 (모르면 처음 서는 자리) */
    rider(seat: number, on: Vec | null): { pos: Vec; deck: Vec } | null {
      for (const b of shown.values()) {
        const i = b.riders.indexOf(seat);
        if (i < 0) continue;
        const at = on ?? spotOf(b, i);
        return { pos: deckWorld(b, at), deck: { x: at.x * b.f, y: at.y } };
      }
      return null;
    },
    /** 보낼 내 자리: 서버가 아는 배 자리 + 갑판 자리 (배가 움직여도 갑판에서 안 걸으면 다시 보내지 않게) */
    sentPos(): Vec | null {
      const b = mine();
      const g = b && goal.get(b.id);
      if (!b || !g || !myOn) return null;
      const p = deckWorld({ ...b, x: g.x, y: g.y }, myOn);
      return { x: Math.round(p.x), y: Math.round(p.y) };
    },
    /** 내가 곁에서 탈 수 있는 배 (가장 가까운 것) */
    boardable(p: Vec): ShownBoat | null {
      let best: ShownBoat | null = null;
      for (const b of shown.values()) {
        if (!b.moving && canBoard(b, me, p) && (!best || Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y))) best = b;
      }
      return best;
    },
    /** 내가 모는 배가 아치 다리 밑인가 (거기서는 키를 못 놓고 못 내린다) */
    bridged,
    /** 내 배에서 내릴 땅 (배가 섰고 내가 선 곳 곁에 땅이 있을 때) */
    landing(): Vec | null {
      const b = mine();
      return b && !b.moving && myOn && !bridged() ? landingSpot(deckWorld(b, myOn)) : null;
    },
    /** 그릴 배들 */
    all: () => [...shown.values()],
    /**
     * 한 프레임: dir 은 조이스틱 (내가 키를 잡았을 때만 배가 간다).
     * 보낼 것이 있으면 돌려준다
     */
    update(dt: number, dir: Vec): WorldIn | null {
      const my = mine();
      for (const b of shown.values()) {
        if (b === my && driving(b)) continue;
        const tr = trails.get(b.id);
        if (!tr) continue;
        const p = tr.pos();
        b.x = p.x;
        b.y = p.y;
        b.moving = tr.moving();
      }
      for (const b of shown.values()) {
        const to = +nearArch(b), at = b.fold ?? 0;
        b.fold = at + Math.max(-dt * FOLD_SPEED, Math.min(dt * FOLD_SPEED, to - at));
      }
      if (!driving(my)) return null;
      // 되돌아가는 동안은 몰지 않고 보내지도 않는다 (가는 길의 자리를 보내면 또 거절당한다)
      my.pulled = !!pull;
      if (pull) {
        const k = Math.min(1, dt / pull.left);
        my.x += (pull.x - my.x) * k;
        my.y += (pull.y - my.y) * k;
        my.vx = my.vy = 0;
        my.moving = true;
        pull.left -= dt;
        if (pull.left <= 0) pull = null;
        return null;
      }
      const speed = speedOf(my);
      const a = 1 - Math.exp(-dt * ACCEL);
      my.vx += (dir.x * speed - my.vx) * a;
      my.vy += (dir.y * speed - my.vy) * a;
      // 막히면 벽을 따라 미끄러지고, 그것도 안 되면 그 쪽으로는 멈춘다 (땅·선착장·다른 배)
      // 남의 배는 보이는 자리와 가장 최근에 받은 자리 둘 다 본다: 보이는 자리는 조금 늦어서, 그것만 보면 서버가 거절할 곳으로 간다
      const others = [...shown.values()].filter((o) => o !== my).flatMap((o) => {
        const g = goal.get(o.id);
        return g && (g.x !== o.x || g.y !== o.y) ? [o, { ...o, ...g }] : [o];
      });
      const free = (p: Vec) => boatFits(my.kind, p, hullOf(my)) && others.every((o) => boatClear(my, my, p, o));
      const sx = my.vx * dt;
      const sy = my.vy * dt;
      const next = { x: my.x + sx, y: my.y + sy };
      // 갈 수 있으면 그대로 (가로·세로를 따로 재면 비스듬한 벽 곁에서 한쪽이 막힌 것으로 보여 멈칫거린다)
      const open = !(sx || sy) || free(next);
      const slid = open ? null : slideStep(my, sx, sy, free, Math.hypot(sx, sy) + 6);
      if (open) {
        my.x = next.x;
        my.y = next.y;
      } else if (slid) {
        // 물가·선착장을 따라 미끄러진다: 이번에 조금밖에 못 갔어도 빠르기는 잃지 않는다 (울퉁불퉁한 벽에서 멈칫거리지 않게).
        // 벽과 나란히 밀수록 제 빠르기에 가깝고, 곧장 밀수록 느리다
        const d = Math.hypot(slid.x - my.x, slid.y - my.y) || 1, ux = (slid.x - my.x) / d, uy = (slid.y - my.y) / d;
        const now = Math.max(0, my.vx * ux + my.vy * uy), want = speed * Math.max(0, dir.x * ux + dir.y * uy) * GLIDE;
        const v = Math.min(speed, want > now ? now + (want - now) * a : now);
        my.vx = ux * v;
        my.vy = uy * v;
        my.x = slid.x;
        my.y = slid.y;
      } else {
        const nx = { x: my.x + sx, y: my.y };
        if (free(nx)) my.x = nx.x;
        else my.vx = 0;
        const ny = { x: my.x, y: my.y + sy };
        if (free(ny)) my.y = ny.y;
        else my.vy = 0;
      }
      if (Math.abs(my.vx) > 12) my.f = my.vx > 0 ? 1 : -1;
      // 손을 놓고 거의 멈췄으면 딱 선다 (그래야 낚시·내리기가 된다)
      if (!dir.x && !dir.y && Math.hypot(my.vx, my.vy) < 8) my.vx = my.vy = 0;
      my.moving = my.vx !== 0 || my.vy !== 0;

      sendIn -= dt;
      if (sendIn > 0) return null;
      const m = { k: "sail" as const, x: Math.round(my.x), y: Math.round(my.y), f: my.f };
      const key = `${m.x},${m.y},${m.f}`;
      if (key === lastSent) return null;
      sendIn = 1 / SEND_HZ;
      lastSent = key;
      return m;
    },
  };
}
export type Boats = ReturnType<typeof createBoats>;
