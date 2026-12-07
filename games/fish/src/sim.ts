import { SPECIES, rollSize, rollSpecies, type DayPart, type Zone } from "./fishes";
import { DAY_TIME, FISH_COUNT, NOTICE_R, PART_TIME, W, type Catch, type GameEvent, type Shadow, type State } from "./types";
import { insideZone, randomIn, zoneAt } from "./world";

const ZONES: Zone[] = ["river", "pond", "sea"];
/** 물고기가 찌를 알아채는 정도 (초당 확률), 다가가는 빠르기, 그냥 헤엄 빠르기 */
const NOTICE_RATE = 0.45;
const APPROACH = 42;
const SWIM = 22;
/** 물고 나서 결과가 이만큼 안 오면 풀어 준다 */
const BITE_TIMEOUT = 25;

export const dayPart = (time: number): DayPart => Math.min(3, Math.floor(time / PART_TIME)) as DayPart;

export function newState(game = 0): State {
  const s: State = {
    game, phase: "play", time: 0, fish: [], nextId: 1, baskets: [[], []],
    players: [{ x: W / 2 - 30, y: 380, bob: null }, { x: W / 2 + 30, y: 380, bob: null }],
  };
  for (const z of ZONES) for (let i = 0; i < FISH_COUNT[z]; i++) spawn(s, z);
  return s;
}

function spawn(s: State, zone: Zone): void {
  const sp = rollSpecies(zone, dayPart(s.time));
  const p = randomIn(zone);
  const t = randomIn(zone);
  s.fish.push({
    id: s.nextId++, sp, size: rollSize(sp), zone, x: p.x, y: p.y, tx: t.x, ty: t.y,
    target: -1, biting: false, scared: 0, life: 40 + Math.random() * 40,
  });
}

function moveTo(f: Shadow, x: number, y: number, speed: number, dt: number): boolean {
  const dx = x - f.x;
  const dy = y - f.y;
  const d = Math.hypot(dx, dy);
  if (d < speed * dt + 0.5) {
    f.x = x;
    f.y = y;
    return true;
  }
  f.x += (dx / d) * speed * dt;
  f.y += (dy / d) * speed * dt;
  return false;
}

/** 방장만: 한 프레임 진행 */
export function step(s: State, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.phase !== "play") return ev;
  s.time += dt;
  if (s.time >= DAY_TIME) {
    s.phase = "end";
    for (const p of s.players) p.bob = null;
    return ev;
  }

  for (const f of s.fish) {
    f.scared = Math.max(0, f.scared - dt);
    const who = f.target;
    if (who !== -1) {
      const bob = s.players[who].bob;
      // 찌를 걷었으면 놓아준다
      if (!bob) {
        f.target = -1;
        f.biting = false;
        continue;
      }
      if (f.biting) {
        f.life -= dt;
        if (f.life < -BITE_TIMEOUT) release(f);
        continue;
      }
      if (moveTo(f, bob.x, bob.y, APPROACH, dt)) {
        f.biting = true;
        f.life = 0;
        ev.push({ e: "bite", who, id: f.id, sp: f.sp, size: f.size });
      }
      continue;
    }
    f.life -= dt;
    if (moveTo(f, f.tx, f.ty, f.scared > 0 ? SWIM * 3 : SWIM, dt)) {
      const t = randomIn(f.zone);
      f.tx = t.x;
      f.ty = t.y;
    }
  }

  // 찌 근처 물고기가 가끔 알아챈다 (찌 하나에 한 마리)
  s.players.forEach((p, i) => {
    const bob = p.bob;
    if (!bob || s.fish.some((f) => f.target === i)) return;
    if (Math.random() > NOTICE_RATE * dt) return;
    const near = s.fish.filter(
      (f) => f.target < 0 && f.scared <= 0 && f.life > 3 && zoneAt(bob) === f.zone && Math.hypot(f.x - bob.x, f.y - bob.y) < NOTICE_R,
    );
    if (near.length) near[Math.floor(Math.random() * near.length)].target = i as 0 | 1;
  });

  // 시간이 다 된 그림자는 사라지고, 모자라면 새로
  s.fish = s.fish.filter((f) => f.target >= 0 || f.life > 0);
  for (const z of ZONES) {
    const n = s.fish.filter((f) => f.zone === z).length;
    if (n < FISH_COUNT[z] && Math.random() < dt * 0.5) spawn(s, z);
  }
  return ev;
}

/** 놓친 물고기는 놀라서 도망 */
function release(f: Shadow): void {
  f.target = -1;
  f.biting = false;
  f.scared = 4;
  f.life = Math.max(f.life, 10);
  const a = Math.random() * Math.PI * 2;
  f.tx = f.x + Math.cos(a) * 200;
  f.ty = f.y + Math.sin(a) * 200;
  if (!insideZone(f.zone, { x: f.tx, y: f.ty })) {
    const t = randomIn(f.zone);
    f.tx = t.x;
    f.ty = t.y;
  }
}

/** 낚았다 (그 사람 화면이 정함) */
export function landFish(s: State, who: 0 | 1, id: number): GameEvent[] {
  const f = s.fish.find((x) => x.id === id && x.target === who);
  if (!f || s.phase !== "play") return [];
  s.fish = s.fish.filter((x) => x !== f);
  s.baskets[who].push({ sp: f.sp, size: f.size });
  return [{ e: "caught", who, sp: f.sp, size: f.size }];
}

/** 놓쳤다 */
export function loseFish(s: State, who: 0 | 1, id: number): GameEvent[] {
  const f = s.fish.find((x) => x.id === id && x.target === who);
  if (!f) return [];
  release(f);
  return [{ e: "lost", who }];
}

// ---------- 해 질 녘 시상 ----------
export type Award = "count" | "big" | "rare" | "kinds";
export const AWARDS: Award[] = ["count", "big", "rare", "kinds"];

/** 바구니 하나의 점수 (상마다) */
export function awardValue(basket: Catch[], a: Award): number {
  if (!basket.length) return 0;
  if (a === "count") return basket.length;
  if (a === "big") return Math.max(...basket.map((c) => c.size));
  if (a === "kinds") return new Set(basket.map((c) => c.sp)).size;
  // 귀함: 가장 귀한 등급, 같으면 큰 쪽 (등급 × 1000 + 크기)
  return Math.max(...basket.map((c) => SPECIES[c.sp].rarity * 1000 + c.size));
}

/** 상 받는 사람: 0/1, 같으면 -1, 둘 다 없으면 null */
export function awardWinner(s: State, a: Award): -1 | 0 | 1 | null {
  const [x, y] = [awardValue(s.baskets[0], a), awardValue(s.baskets[1], a)];
  if (!x && !y) return null;
  if (x === y) return -1;
  return x > y ? 0 : 1;
}
