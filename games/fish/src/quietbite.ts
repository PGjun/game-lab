import { BITE_KEEP, dayPart, dayTime, FISH_FADE, hasFishNear } from "./ambient";
import { rollSize, rollSpecies, SPECIES, type Zone } from "./fishes";
import { shadowLen, type Vec } from "./types";
import { seeded, zoneAt } from "./world";

/**
 * 조용한 입질: 물고기 없는 데서 찌를 오래 두면, 수면 아래 있던 물고기가 찌 곁에서 스르륵 떠올라 문다.
 * 서버에 묻지 않는다: 시간을 QUIET_GAP 초 칸으로 나누고, 칸마다 (마을 씨앗 · 찌 자리 · 칸 번호)로 나올지·무슨 물고기인지
 * 모든 기기와 서버가 똑같이 셈한다. 서버는 "잡았다"가 올 때만 같은 셈으로 맞는지, 찌를 그 자리에 오래 두었는지 본다.
 */

/** 찌를 놓고 이만큼 기다린 뒤부터 · 칸 길이 · 나온 물고기가 있는 시간 (초) · 칸마다 나올 확률 */
export const QUIET_WAIT = 8;
export const QUIET_GAP = 6;
export const QUIET_LIFE = 28;
const QUIET_RATE = 0.38;
/** 서버가 찌를 받는 게 조금 늦으니 봐주는 시간 (초) */
const CAST_SLACK = 1.5;

/** 나온 물고기: 이름표, 종류·크기, 곳, 찌, 나온 때 (마을 시계), 몸 가운데 (입 끝이 찌에 닿는 자리) */
export type QuietFish = { key: string; sp: number; size: number; zone: Zone; bob: Vec; at: number; x: number; y: number };

export const sameBob = (a: Vec | null, b: Vec | null) => a?.x === b?.x && a?.y === b?.y;
export const quietSlot = (t: number) => Math.floor(t / QUIET_GAP);
/** 이름표에서 칸 번호 (아니면 null) */
export const slotOfKey = (key: string): number | null => {
  const m = /^q:(-?\d+):/.exec(key);
  return m ? Number(m[1]) : null;
};

/** 이 찌 · 이 칸에 물고기가 나오나 (나오면 그 물고기). 둘레에 진짜 물고기가 있으면 안 나온다 */
export function quietFish(seed: number, bob: Vec, slot: number): QuietFish | null {
  const zone = zoneAt(bob);
  if (!zone) return null;
  const bx = Math.round(bob.x);
  const by = Math.round(bob.y);
  const rnd = seeded((seed ^ Math.imul(bx, 73856093) ^ Math.imul(by, 19349663) ^ Math.imul(slot, 83492791)) | 0);
  rnd();
  if (rnd() >= QUIET_RATE) return null;
  const at = slot * QUIET_GAP;
  if (hasFishNear(seed, zone, bob, at)) return null;
  const sp = rollSpecies(zone, dayPart(dayTime(at)), rnd);
  const size = rollSize(sp, rnd);
  const half = shadowLen(size) / 2;
  const angle = rnd() * Math.PI * 2;
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const a = angle + (turn * Math.PI) / 4;
    const x = bob.x + Math.cos(a) * half;
    const y = bob.y + Math.sin(a) * half;
    if (zoneAt({ x, y }) === zone) return { key: `q:${slot}:${bx}:${by}`, sp, size, zone, bob: { x: bob.x, y: bob.y }, at, x, y };
  }
  return null;
}

/** 서버가 기억하는 찌: 자리와 처음 본 때 (마을 시계). 방이 잠들어도 남게 연결에 붙여 둔다 */
export type Cast = { x: number; y: number; at: number };

/** 서버: 사람마다 찌를 놓은 때를 기억하고, 잡았다고 할 때 맞는지 본다 */
export function createQuietCasts(seed: number) {
  const casts = new Map<number, { bob: Vec; at: number }>();
  return {
    watch(seat: number, bob: Vec | null, t: number) {
      const c = casts.get(seat);
      if (!bob) casts.delete(seat);
      else if (!c || !sameBob(c.bob, bob)) casts.set(seat, { bob: { ...bob }, at: t });
    },
    /** 연결에 붙여 둘 것 · 방이 깨어나 되찾기 */
    get(seat: number): Cast | null {
      const c = casts.get(seat);
      return c ? { x: c.bob.x, y: c.bob.y, at: c.at } : null;
    },
    restore(seat: number, c: Cast) {
      casts.set(seat, { bob: { x: c.x, y: c.y }, at: c.at });
    },
    /** 찌 곁이라 남은 물고기를 확인할 때: 찌와 놓은 때 (서버가 늦게 받으니 조금 봐준다) */
    bob(seat: number): (Vec & { since: number }) | null {
      const c = casts.get(seat);
      return c ? { x: c.bob.x, y: c.bob.y, since: c.at - CAST_SLACK } : null;
    },
    claim(seat: number, key: string, t: number): QuietFish | null {
      const c = casts.get(seat);
      const slot = slotOfKey(key);
      if (!c || slot === null) return null;
      const f = quietFish(seed, c.bob, slot);
      if (!f || f.key !== key || f.at < c.at + QUIET_WAIT - CAST_SLACK || t - f.at < FISH_FADE || t - f.at > QUIET_LIFE + BITE_KEEP + 5) return null;
      const when = SPECIES[f.sp].when;
      if (when?.length === 1 && when[0] === 3 && dayPart(dayTime(f.at)) !== 3) return null;
      return f;
    },
  };
}
