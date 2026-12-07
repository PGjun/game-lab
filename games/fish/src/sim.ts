import { RARITY, SPECIES, rollSize, rollSpecies, type DayPart, type Zone } from "./fishes";
import { DAY_LEN, FISH_COUNT, NOTICE_R, PART_TIME, type GameEvent, type Player, type Shadow, type State } from "./types";
import { insideZone, randomIn, SPAWN, zoneAt } from "./world";

const ZONES: Zone[] = ["river", "pond", "sea", "deep"];
/** 물고기가 찌를 알아채는 정도 (초당 확률, 미끼면 더), 다가가는 빠르기, 그냥 헤엄 빠르기 */
const NOTICE_RATE = 0.4;
const BAIT_NOTICE = 2;
const APPROACH = 42;
const SWIM = 22;
/** 물고 나서 결과가 이만큼 안 오면 풀어 준다 */
const BITE_TIMEOUT = 25;

export const dayPart = (time: number): DayPart => (Math.floor(time / PART_TIME) % 4) as DayPart;

const player = (i: 0 | 1): Player => ({ ...SPAWN[i], bob: null, hat: -1, bait: false });

export function newState(): State {
  const s: State = { time: PART_TIME * 0.15, fish: [], nextId: 1, players: [player(0), player(1)] };
  for (const z of ZONES) for (let i = 0; i < FISH_COUNT[z]; i++) spawn(s, z);
  return s;
}

function spawn(s: State, zone: Zone): void {
  const sp = rollSpecies(zone, dayPart(s.time));
  const p = randomIn(zone);
  const t = randomIn(zone, p);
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

/** 방장만: 한 프레임 진행 (하루는 끝없이 돈다) */
export function step(s: State, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  s.time = (s.time + dt) % DAY_LEN;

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
      const t = randomIn(f.zone, f);
      f.tx = t.x;
      f.ty = t.y;
    }
  }

  // 찌 근처 물고기가 가끔 알아챈다 (찌 하나에 한 마리). 미끼면 자주, 귀한 것이 먼저
  s.players.forEach((p, i) => {
    const bob = p.bob;
    if (!bob || s.fish.some((f) => f.target === i)) return;
    if (Math.random() > NOTICE_RATE * (p.bait ? BAIT_NOTICE : 1) * dt) return;
    const z = zoneAt(bob);
    const near = s.fish.filter(
      (f) => f.target < 0 && f.scared <= 0 && f.life > 3 && f.zone === z && Math.hypot(f.x - bob.x, f.y - bob.y) < NOTICE_R,
    );
    if (!near.length) return;
    const w = near.map((f) => (p.bait ? 1 + SPECIES[f.sp].rarity : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    const pick = near.find((_, k) => (r -= w[k]) <= 0) ?? near[0];
    pick.target = i as 0 | 1;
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
  const away = { x: f.x + Math.cos(a) * 160, y: f.y + Math.sin(a) * 160 };
  const t = insideZone(f.zone, away) ? away : randomIn(f.zone, f);
  f.tx = t.x;
  f.ty = t.y;
}

/** 낚았다 (그 사람 화면이 정함) */
export function landFish(s: State, who: 0 | 1, id: number): GameEvent[] {
  const f = s.fish.find((x) => x.id === id && x.target === who);
  if (!f) return [];
  s.fish = s.fish.filter((x) => x !== f);
  return [{ e: "caught", who, sp: f.sp, size: f.size }];
}

/** 놓쳤다 */
export function loseFish(s: State, who: 0 | 1, id: number): GameEvent[] {
  const f = s.fish.find((x) => x.id === id && x.target === who);
  if (!f) return [];
  release(f);
  return [{ e: "lost", who }];
}

/** 등급 색 (말풍선·카드) */
export const rarityColor = (sp: number) => RARITY[SPECIES[sp].rarity].color;
