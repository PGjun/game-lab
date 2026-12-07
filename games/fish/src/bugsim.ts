import { BUGS, rollBug, rollBugSize, type BugKind, type Habitat } from "./bugs";
import { dayPart } from "./sim";
import { NET_R, NET_SLACK, type Bug, type GameEvent, type State, type Vec } from "./types";
import { bugSpot } from "./world";

/** 하루 때(아침·낮·저녁·밤)마다 사는 곳별 곤충 수 */
const COUNT: Record<Habitat, number[]> = { field: [5, 6, 3, 0], water: [3, 4, 5, 4], light: [0, 0, 0, 4] };
const HOMES: Habitat[] = ["field", "water", "light"];
/** 날아가는 빠르기, 놀라 달아나는 빠르기 */
const SPEED: Record<BugKind, number> = { butterfly: 34, dragonfly: 150, firefly: 14, moth: 28 };
const FLEE_SPEED = 230;
const FLEE_TIME = 1.6;
/** 사람이 빨리 다가오면 이 거리 안에서 놀란다 (등급이 높을수록 멀리서). 흔한 건 안 놀란다 */
const ALERT_R = [0, 46, 56, 66, 76];
const ALERT_RATE = 1.4;
/** 이보다 빨리 걸으면 (최고 빠르기의 60%) 놀랄 수 있다 */
const SNEAK = 110;
/** 헛손질하면 이 안의 곤충이 달아난다 */
const SCARE_R = 110;

const homeOf = (sp: number) => BUGS[sp].home;

function spawn(s: State, home: Habitat): void {
  const sp = rollBug(home, dayPart(s.time));
  if (sp < 0) return;
  const p = bugSpot(home);
  const t = bugSpot(home, p);
  s.bugs.push({ id: s.nextId++, sp, size: rollBugSize(sp), x: p.x, y: p.y, tx: t.x, ty: t.y, rest: 0, flee: 0, life: 40 + Math.random() * 40, age: 0 });
}

function flee(b: Bug, from: Vec): void {
  if (b.flee > 0) return;
  const a = Math.atan2(b.y - from.y, b.x - from.x) + (Math.random() - 0.5) * 0.8;
  b.tx = b.x + Math.cos(a) * 600;
  b.ty = b.y + Math.sin(a) * 600;
  b.flee = FLEE_TIME;
  b.rest = 0;
  b.life = Math.min(b.life, FLEE_TIME);
}

/** 방장만: 곤충 움직임 (사람 빠르기는 지난 위치와 비교해서 잰다) */
export function createBugSim() {
  const last = new Map<number, Vec>();

  return function stepBugs(s: State, dt: number): void {
    // 사람마다 빠르기
    const runners: Vec[] = [];
    s.players.forEach((p, i) => {
      if (!p) return last.delete(i);
      const prev = last.get(i);
      if (prev && dt > 0 && Math.hypot(p.x - prev.x, p.y - prev.y) / dt > SNEAK) runners.push(p);
      last.set(i, { x: p.x, y: p.y });
    });

    for (const b of s.bugs) {
      b.age += dt;
      b.life -= dt;
      const kind = BUGS[b.sp].kind;
      if (b.flee > 0) {
        b.flee -= dt;
        move(b, FLEE_SPEED, dt);
        continue;
      }
      const r = ALERT_R[BUGS[b.sp].rarity];
      const near = runners.find((p) => Math.hypot(p.x - b.x, p.y - b.y) < r);
      if (near && Math.random() < ALERT_RATE * dt) {
        flee(b, near);
        continue;
      }
      if (b.rest > 0) {
        b.rest -= dt;
        continue;
      }
      if (move(b, SPEED[kind], dt)) {
        // 잠자리는 멈칫 쉬었다 휙, 나비는 가끔 꽃에 앉는다
        if (kind === "dragonfly") b.rest = 1.2 + Math.random() * 3;
        else if (kind !== "firefly" && Math.random() < 0.3) b.rest = 2 + Math.random() * 3;
        const t = bugSpot(homeOf(b.sp), b);
        b.tx = t.x;
        b.ty = t.y;
      }
    }

    // 시간이 다 되면 날아가 버리고, 모자라면 새로 (때가 바뀌면 곤충도 바뀐다)
    s.bugs = s.bugs.filter((b) => b.life > 0);
    const part = dayPart(s.time);
    for (const h of HOMES) {
      const n = s.bugs.filter((b) => homeOf(b.sp) === h).length;
      if (n < COUNT[h][part] && Math.random() < dt * 0.4) spawn(s, h);
    }
  };
}

function move(b: Bug, speed: number, dt: number): boolean {
  const dx = b.tx - b.x;
  const dy = b.ty - b.y;
  const d = Math.hypot(dx, dy);
  if (d < speed * dt + 0.5) {
    b.x = b.tx;
    b.y = b.ty;
    return true;
  }
  b.x += (dx / d) * speed * dt;
  b.y += (dy / d) * speed * dt;
  return false;
}

/** 잠자리채 휘두름 (방장이 정함): 노린 곤충이 가까우면 잡고, 아니면 둘레가 달아난다 */
export function swingNet(s: State, who: number, id: number, dx: number, dy: number): GameEvent[] {
  const p = s.players[who];
  if (!p) return [];
  const ev: GameEvent[] = [{ e: "swing", who, dx, dy }];
  const b = s.bugs.find((x) => x.id === id);
  if (b && b.flee <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < NET_R + NET_SLACK) {
    s.bugs = s.bugs.filter((x) => x !== b);
    ev.push({ e: "bugged", who, sp: b.sp, size: b.size });
  } else {
    for (const o of s.bugs) if (Math.hypot(o.x - p.x, o.y - p.y) < SCARE_R) flee(o, p);
  }
  return ev;
}

/** 내 둘레에서 잡을 수 있는 가장 가까운 곤충 (없으면 null) */
export function bugNear(s: State, p: Vec): Bug | null {
  let best: Bug | null = null;
  let bd = NET_R;
  for (const b of s.bugs) {
    if (b.flee > 0 || b.age < 0.5) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < bd) {
      bd = d;
      best = b;
    }
  }
  return best;
}
