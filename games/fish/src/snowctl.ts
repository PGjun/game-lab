import { BLOB_R } from "@party/art";
import { liftAt } from "./decks";
import type { Char } from "./chardraw";
import { HIT_TIME } from "./bonkart";
import type { Sweep } from "./bonk";
import { createTrail, type Trail } from "./follow";
import { drawFlake, drawSnowball, drawSnowman, freshDents, turnDents, type Dents } from "./snowart";
import { ballFits, ballSinks, PICK_MAX, rolled, SMALL, SNOW_REACH, snowSpawns, TOP, type SnowBall, type Snowman, type SnowState } from "./snowballs";
import { SEND_HZ, type Vec, type WorldIn, type WorldOut } from "./types";

/**
 * 눈덩이 놀이 내 화면: 줍기 · 던지기 · 맞기 · 몸으로 밀어 굴리기 · 눈사람.
 * 줍기와 굴린 자리는 서버가 확인하고 (villagesnow.ts), 던지기는 뿅망치처럼 방 사람에게 바로 알려 저마다 그린다.
 */

/** 던지는 거리 · 보는 쪽에서 이 각도(라디안) 안에 있는 사람에게 날아간다 */
const THROW = 240;
const AIM = 0.5;
/** 날아가는 시간 (초): 바로 앞 ~ 끝 */
const FLY: readonly [number, number] = [0.22, 0.5];
/** 다음 던지기까지 (ms). 받는 쪽은 통신이 몰려 올 수 있어 짧게 본다 */
const HEAR_GAP = 200;
/** 몸이 눈덩이에 닿는 두께 (발에서) */
const BODY = 11;
/** 비껴 닿은 눈덩이가 걷는 쪽 앞가운데로 오는 빠르기 (px/초) */
const STEER = 90;
/** 가장 큰 눈덩이를 밀 때 줄어드는 걸음 */
const HEAVY = 0.35;
/** 그만 민 뒤 서버 자리에 맞추기까지 (초) */
const SETTLE = 0.7;
const FLAKES = ["#ffffff", "#e3f0f9", "#cfe1ef"];

type Shown = { ball: SnowBall; dents: Dents; trail: Trail | null };
type Flight = { from: Vec; to: Vec; s: number; e: number; time: number };

export function createSnow(o: {
  me: number;
  send: (m: WorldIn) => void;
  /** 던졌다고 방 사람에게 */
  tell: (m: { k: "snow"; s: number; x: number; y: number }) => void;
  burst: (x: number, y: number, colors: string[], n: number) => void;
  sweep: Sweep;
}) {
  /** 굴린 것 (서버가 쥔 것) · 아무도 안 건드린 것 · 없어진 이름표 */
  const balls = new Map<string, Shown>();
  let spawns: SnowBall[] = [];
  const spawnDents = freshDents();
  const gone = new Set<string>();
  let men: (Snowman & { born: number })[] = [];
  /** 내가 미는 것: 서버가 받아 준 마지막 모습, 마지막으로 민 뒤 지난 초 */
  let mine: { id: string; sure: SnowBall; idle: number; sent: string; wait: number; again: boolean } | null = null;
  const holders = new Set<number>();
  const hits = new Map<number, number>();
  const last = new Map<number, number>();
  let flights: Flight[] = [];
  let people: readonly Char[] = [];
  let time = 0;
  let pushing = 0;
  let askWait = 0;

  const posOf = (seat: number) => people.find((c) => c.seat === seat)?.pos ?? null;
  /** 눈이 흩어진다: 살짝 낮은 "퍽" */
  const puff = (at: Vec, n: number, own: boolean) => {
    o.burst(at.x, at.y, FLAKES, n);
    o.sweep(420, 90, 0, 0.09, 0.13, "triangle", own ? undefined : at);
  };
  const forget = (id: string) => {
    gone.add(id);
    spawns = spawns.filter((b) => b.id !== id);
    balls.delete(id);
    if (mine?.id === id) mine = null;
  };
  const show = (b: SnowBall): Shown => {
    let s = balls.get(b.id);
    if (!s) balls.set(b.id, (s = { ball: { ...b }, dents: freshDents(), trail: null }));
    gone.add(b.id);
    spawns = spawns.filter((q) => q.id !== b.id);
    return s;
  };
  const setState = (m: SnowState, fresh: boolean) => {
    for (const id of [...balls.keys()]) if (!m.balls.some((b) => b.id === id)) forget(id);
    for (const b of m.balls) hear(b, -1);
    const old = men;
    men = m.men.map((q) => {
      const same = old.find((x) => x.x === q.x && x.y === q.y);
      if (!same && !fresh) puff({ x: q.x, y: q.y - 30 }, 26, false);
      return { ...q, born: same?.born ?? (fresh ? -9 : time) };
    });
  };
  /** 서버가 알린 자리. 내가 지금 미는 것은 내 화면 자리를 그대로 두고 크기만 맞춘다 */
  function hear(b: SnowBall, who: number): void {
    const known = balls.has(b.id);
    const s = show(b);
    if (mine?.id === b.id) {
      mine.sure = b;
      if (who === o.me || mine.idle < 0.3) {
        s.ball.r = Math.max(b.r, rolled(b.r, b, s.ball));
        return;
      }
      mine = null;
    }
    s.ball.r = b.r;
    if (who < 0 || !known) {
      s.ball.x = b.x;
      s.ball.y = b.y;
      s.trail = null;
    } else (s.trail ??= createTrail(s.ball, 90)).hear(b.x, b.y);
  }
  const start = (from: number, s: number, to: Vec) => {
    const at = posOf(from);
    if (!at) return;
    const a = { x: at.x + (to.x < at.x ? -12 : 12), y: at.y + BLOB_R };
    const far = Math.min(1, Math.hypot(to.x - a.x, to.y - a.y) / THROW);
    flights.push({ from: a, to, s, e: 0, time: FLY[0] + (FLY[1] - FLY[0]) * far });
    holders.delete(from);
    o.sweep(300, 620, 0, 0.1, 0.05, "sine", from === o.me ? undefined : at);
  };
  /** 주울 수 있는 가장 가까운 것 */
  const near = (p: Vec): SnowBall | null => {
    let best: SnowBall | null = null, bd = SNOW_REACH;
    for (const b of [...spawns, ...[...balls.values()].map((s) => s.ball)]) {
      const d = Math.hypot(b.x - p.x, b.y - p.y - BLOB_R);
      if (b.r <= PICK_MAX && d < bd) {
        bd = d;
        best = b;
      }
    }
    return best;
  };

  return {
    /** 들어왔을 때 (다시 들어왔을 때도) 통째로 */
    sync(caught: readonly string[], state: SnowState) {
      gone.clear();
      for (const k of caught) if (k.startsWith("s:")) gone.add(k);
      balls.clear();
      holders.clear();
      mine = null;
      setState(state, true);
    },
    onWorld(m: Extract<WorldOut, { k: "snow" | "snow-ball" | "snow-gone" }>) {
      if (m.k === "snow") setState(m, false);
      else if (m.k === "snow-ball") hear(m.b, m.who);
      else {
        const at = balls.get(m.id)?.ball ?? spawns.find((b) => b.id === m.id);
        forget(m.id);
        if (m.who === o.me) askWait = 0;
        if (m.who >= 0) {
          holders.add(m.who);
          if (at) o.sweep(200, 340, 0, 0.07, 0.07, "sine", m.who === o.me ? undefined : at);
        } else if (m.x !== undefined && m.y !== undefined) {
          // 물에 빠짐
          o.burst(m.x, m.y, ["#ffffff", "#bfe6ff", "#8fd0f0"], 14);
          o.sweep(500, 140, 0, 0.16, 0.08, "sine", { x: m.x, y: m.y });
        }
      }
    },
    out: (seat: number) => void holders.delete(seat),
    /** 버튼에 뜰 것 (ok: 손이 비었고 땅에 있을 때) */
    button: (p: Vec, ok: boolean): "throw" | "pick" | null => (!ok ? null : holders.has(o.me) ? "throw" : near(p) ? "pick" : null),
    /** 버튼: 들었으면 던지고, 아니면 줍는다 */
    act(p: Vec, dir: Vec) {
      if (!holders.has(o.me)) {
        const b = near(p);
        if (!b || askWait > 0) return;
        askWait = 0.5;
        o.send({ k: "snow-pick", id: b.id });
        return;
      }
      // 보는 쪽 가까운 사람에게, 없으면 보는 쪽 바닥으로
      let s = -1, bd = THROW + 20;
      for (const c of people) {
        const dx = c.pos.x - p.x, dy = c.pos.y - p.y, d = Math.hypot(dx, dy);
        if (c.seat === o.me || d >= bd || (d > 24 && (dx * dir.x + dy * dir.y) / d < Math.cos(AIM))) continue;
        bd = d;
        s = c.seat;
      }
      const t = posOf(s);
      const to = t ? { x: Math.round(t.x), y: Math.round(t.y + BLOB_R) } : { x: Math.round(p.x + dir.x * THROW), y: Math.round(p.y + BLOB_R + dir.y * THROW) };
      start(o.me, s, to);
      o.tell({ k: "snow", s, ...to });
    },
    /** 남이 던졌다고 왔다 */
    hear(from: number, m: { s?: unknown; x?: unknown; y?: unknown }) {
      const at = posOf(from), now = performance.now();
      if (from === o.me || !at || !Number.isFinite(m.x) || !Number.isFinite(m.y) || !Number.isInteger(m.s) || m.s === from) return;
      const to = { x: m.x as number, y: m.y as number };
      if (Math.hypot(to.x - at.x, to.y - at.y) > THROW + 140 || now - (last.get(from) ?? -Infinity) < HEAR_GAP) return;
      last.set(from, now);
      start(from, m.s as number, to);
    },
    /** 밀 때 걸음 빠르기 배율 */
    drag: () => (pushing > 0 && mine ? 1 - HEAVY * (((balls.get(mine.id)?.ball.r ?? SMALL) - SMALL) / (TOP - SMALL)) : 1),
    /** 걸은 뒤 매 프레임: 몸에 닿은 눈덩이를 밀고, 움직인 것만 초당 SEND_HZ 번까지 보낸다 (dir null: 못 미는 때) */
    push(dt: number, p: Vec, dir: Vec | null, seed: number, clock: number) {
      time += dt;
      askWait = Math.max(0, askWait - dt);
      pushing = Math.max(0, pushing - dt);
      spawns = snowSpawns(seed, clock).filter((b) => !gone.has(b.id));
      const foot = { x: p.x, y: p.y + BLOB_R };
      if (dir) {
        for (const b of [...spawns, ...[...balls.values()].map((s) => s.ball)]) {
          const dx = b.x - foot.x, dy = b.y - foot.y, d = Math.hypot(dx, dy) || 1, touch = BODY + b.r * 0.8;
          if (d >= touch || dx * dir.x + dy * dir.y <= 0) continue;
          // 비껴 닿아도 옆으로 새지 않고 걷는 쪽 앞에 붙어 구른다: 몸에서 떨어질 만큼 앞으로, 앞가운데로 조금씩
          const ahead = dx * dir.x + dy * dir.y, side = dy * dir.x - dx * dir.y, l = Math.hypot(dir.x, dir.y) || 1;
          const go = Math.min(8, Math.sqrt(Math.max(0, touch * touch - (side / l) ** 2)) - ahead / l), slip = Math.sign(side) * Math.min(Math.abs(side) / l, STEER * dt);
          const ux = dir.x / l, uy = dir.y / l;
          const mx = ux * go + uy * slip, my = uy * go - ux * slip;
          const s = show(b), cur = s.ball;
          const to = [{ x: cur.x + mx, y: cur.y + my }, { x: cur.x + mx, y: cur.y }, { x: cur.x, y: cur.y + my }].find(ballFits);
          if (mine?.id !== b.id) mine = { id: b.id, sure: { ...cur }, idle: 0, sent: "", wait: 0, again: false };
          mine.idle = 0;
          mine.again = false;
          s.trail = null;
          pushing = 0.15;
          if (to) {
            turnDents(s.dents, to.x - cur.x, to.y - cur.y, cur.r);
            cur.x = to.x;
            cur.y = to.y;
            cur.r = Math.max(cur.r, rolled(mine.sure.r, mine.sure, cur));
          } else {
            // 물가: 조금 앞이 물이면 빠진다
            const wet = { x: cur.x + ux * 22, y: cur.y + uy * 22 };
            if (ballSinks(wet) && mine.wait <= 0) {
              mine.wait = 0.4;
              o.send({ k: "snow-roll", id: b.id, x: Math.round(wet.x), y: Math.round(wet.y) });
            }
          }
          break; // 한 번에 하나만
        }
      }
      if (mine) {
        const cur = balls.get(mine.id)?.ball;
        mine.wait -= dt;
        mine.idle += dt;
        const at = cur && `${Math.round(cur.x)},${Math.round(cur.y)}`;
        if (cur && at !== mine.sent && mine.wait <= 0) {
          mine.sent = at!;
          mine.wait = 1 / SEND_HZ;
          o.send({ k: "snow-roll", id: mine.id, x: Math.round(cur.x), y: Math.round(cur.y) });
        } else if (cur && !mine.again && mine.idle > SETTLE / 2 && (mine.sure.x !== Math.round(cur.x) || mine.sure.y !== Math.round(cur.y))) {
          // 마지막 자리를 서버가 못 받았으면 한 번 더
          mine.again = true;
          mine.sent = "";
        } else if (cur && mine.idle > SETTLE) {
          // 다 밀었다: 서버가 받아 준 자리로 맞춘다
          Object.assign(cur, mine.sure);
          mine = null;
        }
      }
      for (const s of balls.values()) {
        if (!s.trail) continue;
        const q = s.trail.pos();
        turnDents(s.dents, q.x - s.ball.x, q.y - s.ball.y, s.ball.r);
        s.ball.x = q.x;
        s.ball.y = q.y;
      }
    },
    /** 한 프레임: 날아가는 눈과 맞은 사람 (보이는 사람들에게 든 눈 · 움찔을 얹는다) */
    update(dt: number, chars: readonly Char[]) {
      people = chars;
      for (const [seat, age] of hits) {
        if (age + dt >= HIT_TIME || !posOf(seat)) hits.delete(seat);
        else hits.set(seat, age + dt);
      }
      flights = flights.filter((f) => {
        const t = posOf(f.s);
        if (t) f.to = { x: t.x, y: t.y + BLOB_R };
        if ((f.e += dt) < f.time) return true;
        if (t) hits.set(f.s, 0);
        puff({ x: f.to.x, y: f.to.y - (t ? 26 : 0) - liftAt(f.to) }, t ? 18 : 10, f.s === o.me);
        return false;
      });
      for (const c of chars) {
        c.snow = holders.has(c.seat) || undefined;
        c.hitSnow = hits.get(c.seat);
      }
    },
    /** 앞뒤 (y) 로 줄 세울 것들 */
    items(ctx: CanvasRenderingContext2D, seen: (p: Vec) => boolean): { y: number; draw: () => void }[] {
      const out: { y: number; draw: () => void }[] = [];
      const add = (b: SnowBall, d: Dents) => {
        if (seen(b)) out.push({ y: b.y, draw: () => drawSnowball(ctx, { x: b.x, y: b.y - liftAt(b) }, b.r, d) });
      };
      for (const b of spawns) add(b, spawnDents);
      for (const s of balls.values()) add(s.ball, s.dents);
      for (const m of men) if (seen(m)) out.push({ y: m.y, draw: () => drawSnowman(ctx, { x: m.x, y: m.y - liftAt(m) }, m.r, time - m.born) });
      for (const f of flights) {
        const k = f.e / f.time, x = f.from.x + (f.to.x - f.from.x) * k, y = f.from.y + (f.to.y - f.from.y) * k;
        const land = f.s >= 0 ? 26 : 0;
        out.push({ y: y + 6, draw: () => drawFlake(ctx, x, y - liftAt({ x, y }) - 24 * (1 - k) - land * k - Math.sin(k * Math.PI) * 34) });
      }
      return out;
    },
  };
}
