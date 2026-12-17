import { RARITY, SPECIES, sizeRatio } from "./fishes";

/** 내 찌를 문 물고기 (이름표, 종류, 크기) */
export type Hooked = { key: string; sp: number; size: number };

/** 원 맞추기 하나 */
export type Ring = {
  /** 바늘 각도 (도, 0 = 위, 시계 방향) */
  needle: number;
  /** 도는 빠르기 (도/초), 방향 (1 / -1) */
  speed: number;
  dir: 1 | -1;
  /** 칸 시작 각도와 크기 */
  from: number;
  size: number;
  /** 바늘이 돈 거리 (두 바퀴 돌면 놓침) */
  run: number;
  /** 도중에 한 번 반대로 돈다 (아주 귀한 것) */
  flipAt: number | null;
  /** 칸이 움직인다 (전설) */
  drift: number;
};

/** 내 낚시 상태 (내 화면에서만) */
export type Fishing =
  | { k: "idle" }
  | { k: "wait" }
  /** 툭툭 건드림 (남은 횟수) — 이때 누르면 도망 */
  | { k: "nibble"; fish: Hooked; left: number; t: number }
  /** 쑥! — 이때 누르면 걸림 */
  | { k: "bite"; fish: Hooked; t: number }
  /** 원 맞추기: 남은 횟수, 빗나간 횟수, 낚싯대 */
  | { k: "ring"; fish: Hooked; left: number; misses: number; rod: number; ring: Ring }
  /** 결과 잠깐 보여주기 */
  | { k: "done"; t: number };

export const BITE_WINDOW = 1.1;
/** 찌가 날아가는 시간 · 낚은 뒤 다시 던지기까지 쉬는 시간 (초) */
export const CAST_TIME = 0.35;
export const REEL_PAUSE = 1.2;
/** 가장 멀리 던질 때 찌가 솟는 높이 (가까이 던지면 낮게) */
export const CAST_ARC = 50;

/** 던지기 버튼: 이보다 짧게 누르면 톡 (지금처럼 가장 멀리), 길게 누르면 게이지가 뜬다 (초) */
export const TAP_HOLD = 0.25;
/** 게이지가 한쪽 끝에서 다른 끝까지 가는 시간 (초, 왔다 갔다) · 꾹 눌러 조절할 때 가장 가까이 던지는 거리 */
export const GAUGE_TIME = 0.7;
export const CAST_MIN = 40;

/** 누른 지 held초일 때 게이지 (0~1, 왔다 갔다). 톡이면 null */
export function castPower(held: number): number | null {
  if (held < TAP_HOLD) return null;
  const u = ((held - TAP_HOLD) / GAUGE_TIME) % 2;
  return u <= 1 ? u : 2 - u;
}

/** 던질 거리: 톡이면 가장 멀리 (reach), 꾹 눌렀으면 게이지만큼 (CAST_MIN ~ reach) */
export function castThrow(held: number, reach: number): number {
  const p = castPower(held);
  return p === null ? reach : CAST_MIN + (reach - CAST_MIN) * p;
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));

export const nibbleGap = () => rand(0.5, 0.9);

/** 물었다: 0~2번 툭툭 뒤에 쑥 */
export function startNibble(fish: Hooked): Fishing {
  return { k: "nibble", fish, left: randInt(0, 2), t: nibbleGap() };
}

/** 낚싯대 단계마다: 칸 넓게, 바늘 느리게, 원 없이 잡힐 확률 조금 더 */
export const ROD_ZONE = 0.12;
export const ROD_SLOW = 0.07;
const ROD_LUCK = 0.05;

/** 원 하나 만들기 (등급 + 크기로 어려움, 낚싯대가 좋으면 쉬움) */
export function makeRing(fish: Hooked, rod = 0): Ring {
  const sp = SPECIES[fish.sp];
  const r = RARITY[sp.rarity];
  const size = r.zone * (1 + ROD_ZONE * rod) * rand(0.9, 1.1);
  return {
    needle: 0,
    speed: r.speed * (1 - ROD_SLOW * rod) * (1 + 0.2 * sizeRatio(fish.sp, fish.size)) * rand(0.92, 1.08),
    dir: 1,
    from: rand(100, 300 - size),
    size,
    run: 0,
    flipAt: sp.rarity >= 3 && Math.random() < 0.4 ? rand(60, 160) : null,
    drift: sp.rarity >= 4 ? rand(25, 45) * (Math.random() < 0.5 ? -1 : 1) : 0,
  };
}

/** 걸었을 때: 운이 좋으면 원 없이 바로, 아니면 원 몇 번 (랜덤) */
export function hook(fish: Hooked, rod = 0): Fishing | "caught" {
  const r = RARITY[SPECIES[fish.sp].rarity];
  if (Math.random() < r.noRing + (r.noRing > 0 ? ROD_LUCK * rod : 0)) return "caught";
  return { k: "ring", fish, left: randInt(r.rings[0], r.rings[1]), misses: 0, rod, ring: makeRing(fish, rod) };
}

const norm = (a: number) => ((a % 360) + 360) % 360;

/** 바늘이 칸 안인가: "great"(가운데 금색) / "good" / "miss" */
export function judge(ring: Ring): "great" | "good" | "miss" {
  const off = norm(ring.needle - ring.from);
  if (off > ring.size) return "miss";
  const mid = Math.abs(off - ring.size / 2);
  return mid < ring.size * 0.15 ? "great" : "good";
}

/** 원 돌리기. 두 바퀴 돌도록 안 누르면 true (놓침) */
export function spinRing(ring: Ring, dt: number): boolean {
  const d = ring.speed * dt;
  ring.run += d;
  ring.needle = norm(ring.needle + d * ring.dir);
  ring.from = norm(ring.from + ring.drift * dt);
  if (ring.flipAt !== null && ring.run >= ring.flipAt) {
    ring.dir = -ring.dir as 1 | -1;
    ring.flipAt = null;
  }
  return ring.run > 720;
}

/** 원에서 눌렀을 때 결과: 다음 상태 또는 낚음/놓침 */
export function pressRing(f: Extract<Fishing, { k: "ring" }>, miss = false): { next: Fishing | "caught" | "lost"; hit: "great" | "good" | "miss" } {
  const hit = miss ? "miss" : judge(f.ring);
  if (hit === "miss") {
    const misses = f.misses + 1;
    if (misses > RARITY[SPECIES[f.fish.sp].rarity].misses) return { next: "lost", hit };
    return { next: { ...f, misses, ring: makeRing(f.fish, f.rod) }, hit };
  }
  const left = f.left - (hit === "great" ? 2 : 1);
  if (left <= 0) return { next: "caught", hit };
  return { next: { ...f, left, ring: makeRing(f.fish, f.rod) }, hit };
}
