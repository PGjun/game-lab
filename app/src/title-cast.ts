import type { Char } from "../../games/fish/src/chardraw";
import { EMOTE_TIME } from "../../games/fish/src/emote";
import { CAST_THROW, type Vec } from "../../games/fish/src/types";
import { castTarget, walk, walkable } from "../../games/fish/src/world";

/**
 * 타이틀 배경 사람들 (화면에만, 서버 없음). 카메라가 오가는 곳 전체(area)를 돌아다닌다.
 * 걷는 사람은 아무 데나 골라 걸어가 잠깐 쉬고, 낚시꾼은 물가를 골라 낚시하다 가끔 다른 물가로 옮긴다.
 * 걷기는 게임의 walk (나무·건물·물에 막히고 미끄러진다), 찌 자리는 게임의 castTarget.
 */
export type Look = Pick<Char, "color" | "hat" | "hair" | "eye" | "blush" | "shape" | "outfit">;
/** 돌아다니는 네모 (마을 좌표) */
export type Area = { x0: number; y0: number; x1: number; y1: number };

/** 산책 속도 (마을 px/초): 게임 걸음보다 느긋하게 */
const STROLL = 70;
/** 걸음 한 번 길이 (게임과 같은 걸음 모양) */
const STEP_LEN = 15;
/** 기분 표시: 하트 · 웃음 · 음표 · 손 흔들기 (emote.ts 의 EMOTES 번호) */
const MOODS = [0, 1, 6, 5];
const FISHER_MOODS = [1, 6, 0];
/** 쉬면서 기분 표시할 확률 · 낚시하며 기분 표시하는 간격 (초) */
const MOOD_CHANCE = 0.22;
const FISH_MOOD: [number, number] = [18, 36];
/** 한 물가에서 낚시하는 시간 (초): 지나면 다른 물가로 옮긴다 */
const FISH_STAY: [number, number] = [35, 70];
/** 걷다가 쉬는 시간 (초) */
const REST: [number, number] = [2, 6];
/** 이만큼 (초) 걸어도 거의 못 가면 막힌 것: 다른 곳을 고른다 */
const STUCK_CHECK = 1.5;
const DIRS: Vec[] = [[1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71], [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71]].map(([x, y]) => ({ x, y }));

const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);
const inArea = (a: Area, p: Vec) => p.x > a.x0 && p.x < a.x1 && p.y > a.y0 && p.y < a.y1;

/** 걸을 수 있는 아무 자리 */
function walkSpot(a: Area): Vec | null {
  for (let i = 0; i < 60; i++) {
    const p = { x: a.x0 + Math.random() * (a.x1 - a.x0), y: a.y0 + Math.random() * (a.y1 - a.y0) };
    if (walkable(p)) return p;
  }
  return null;
}

/** 낚시할 물가 (설 자리 · 찌 · 보는 쪽): 게임처럼 물가에 서서 물 쪽으로 던진다 */
type FishSpot = { at: Vec; bob: Vec; face: Vec };
function fishSpot(a: Area): FishSpot | null {
  for (let i = 0; i < 150; i++) {
    const at = walkSpot(a);
    if (!at) continue;
    for (const dir of DIRS) {
      const bob = castTarget(at, dir, CAST_THROW);
      if (!bob || !inArea(a, bob)) continue;
      const d = Math.hypot(bob.x - at.x, bob.y - at.y);
      return { at, bob, face: { x: (bob.x - at.x) / d, y: (bob.y - at.y) / d } };
    }
  }
  return null;
}

type Person = {
  look: Look;
  pos: Vec;
  face: Vec;
  step: number;
  moving: boolean;
  /** 낚시꾼인가 (물가가 없으면 걷는 사람) */
  fisher: boolean;
  /** 걸어가는 곳 (낚시꾼은 그 물가) · 쉬는 시간 */
  goal: Vec | null;
  spot: FishSpot | null;
  wait: number;
  /** 낚시 중이면 찌, 남은 시간 · 다음 기분 표시까지 */
  bob: Vec | null;
  stay: number;
  moodIn: number;
  mood: { e: number; age: number } | null;
  /** 막힘 재기: 지난번 자리 · 잰 뒤 지난 시간 */
  checkAt: Vec;
  checkT: number;
};

/** looks 앞에서 fishers 명은 낚시꾼 */
export function createTitleCast(area: Area, looks: readonly Look[], fishers: number) {
  const people: Person[] = [];
  looks.forEach((look, i) => {
    const spot = i < fishers ? fishSpot(area) : null;
    const pos = spot?.at ?? walkSpot(area);
    if (!pos) return;
    people.push({
      look, pos: { ...pos }, face: spot?.face ?? { x: 0, y: 1 }, step: 0, moving: false, fisher: spot !== null,
      goal: null, spot: null, wait: between([0, 3]),
      bob: spot?.bob ?? null, stay: spot ? between(FISH_STAY) : 0, moodIn: between(FISH_MOOD),
      mood: null, checkAt: { ...pos }, checkT: 0,
    });
  });

  /** 다음 갈 곳: 낚시꾼은 다른 물가, 걷는 사람은 아무 데나 */
  const retarget = (p: Person) => {
    p.spot = p.fisher ? fishSpot(area) : null;
    p.goal = p.spot?.at ?? walkSpot(area);
    p.checkAt = { ...p.pos };
    p.checkT = 0;
  };

  return {
    /** dt 초 만큼 움직인다 */
    update(dt: number) {
      for (const p of people) {
        if (p.mood && (p.mood.age += dt) >= EMOTE_TIME) p.mood = null;
        p.moving = false;
        if (p.bob) {
          // 낚시 중: 가끔 기분 표시, 오래 있으면 다른 물가로
          if ((p.moodIn -= dt) <= 0) {
            p.moodIn = between(FISH_MOOD);
            p.mood = { e: pick(FISHER_MOODS), age: 0 };
          }
          if ((p.stay -= dt) <= 0) {
            p.bob = null;
            retarget(p);
          }
          continue;
        }
        if (p.wait > 0) {
          p.wait -= dt;
          continue;
        }
        if (!p.goal) {
          retarget(p);
          continue;
        }
        const dx = p.goal.x - p.pos.x, dy = p.goal.y - p.pos.y;
        const d = Math.hypot(dx, dy);
        if (d < Math.max(4, STROLL * dt)) {
          // 닿음: 낚시꾼은 던지고, 걷는 사람은 잠깐 쉰다 (가끔 기분 표시)
          p.goal = null;
          if (p.spot) {
            p.face = p.spot.face;
            p.bob = p.spot.bob;
            p.stay = between(FISH_STAY);
          } else {
            p.wait = between(REST);
            if (Math.random() < MOOD_CHANCE) p.mood = { e: pick(MOODS), age: 0 };
          }
          continue;
        }
        const before = { ...p.pos };
        walk(p.pos, { x: dx / d, y: dy / d }, STROLL, dt);
        const moved = Math.hypot(p.pos.x - before.x, p.pos.y - before.y);
        if (moved > 0.01) {
          p.face = { x: (p.pos.x - before.x) / moved, y: (p.pos.y - before.y) / moved };
          p.step += (moved * Math.PI) / STEP_LEN;
          p.moving = true;
        }
        // 막혔으면 (나무·물에 걸려 제자리) 다른 곳으로
        if ((p.checkT += dt) >= STUCK_CHECK) {
          const far = Math.hypot(p.pos.x - p.checkAt.x, p.pos.y - p.checkAt.y);
          p.checkAt = { ...p.pos };
          p.checkT = 0;
          if (far < STROLL * STUCK_CHECK * 0.15) retarget(p);
        }
      }
    },
    /** 그릴 사람들 (게임의 Char 모양) */
    chars(): Char[] {
      return people.map((p, i) => ({
        ...p.look, seat: i, pos: p.pos, look: p.face, step: p.step, stride: p.moving ? 1 : 0,
        bob: p.bob, held: null, swing: null,
        emote: p.mood ? { e: p.mood.e, age: p.mood.age, left: EMOTE_TIME - p.mood.age } : null,
      }));
    },
  };
}
