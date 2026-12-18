import { DROP_BACK } from "./economy";
import { isHungry, PAT_R, type Pet } from "./pets";
import { WALK_SPEED, type Vec } from "./types";
import { nearWalkable, walk, walkable } from "./world";

/**
 * 펫 움직임 (내 화면에서만, 서버에 보내지 않는다): 주인을 따라가고, 주인이 서 있으면 곁을 돌아다닌다.
 * 돌아다닐 자리는 자리 번호와 마을 시계로 정해서 기기마다 거의 같다.
 * 버린 물고기가 있으면 가서 먹고 (하트), 쓰다듬으면 하트
 */

/** 그릴 펫 하나 */
export type ShownPet = Vec & {
  seat: number; kind: number; name: string; f: number;
  step: number; stride: number; eat: boolean; happy: boolean; hungry: boolean;
};
/** 바닥에 버린 물고기 (left: 남은 시간) */
/** 바닥에 버린 물고기 (who: 버린 사람) */
export type Food = Vec & { who: number; sp: number; size: number; v?: number; shine?: true; left: number };

/** 버린 것이 놓이는 자리: 버린 사람 발 앞 (물가면 걸을 수 있는 곳으로) */
export const dropSpot = (x: number, y: number): Vec => nearWalkable({ x: x + 18, y: y + 10 }, 30) ?? { x, y };

type State = ShownPet & { goal: Vec | null; wanderAt: number; eatT: number; heartT: number; food: Food | null; lastFed: number };

/** 이보다 멀면 따라간다 · 곁에 붙는 거리 · 이보다 멀면 곁으로 옮긴다 */
const FOLLOW_R = 130;
const STAY_R = 90;
const JUMP_R = 420;
const WANDER_R = 125;
const WANDER_SPEED = 45;
const EAT_TIME = 1.4;
const HEART_TIME = 1.8;
/** 버린 물고기는 이만큼 뒤 사라진다 (펫이 없을 때 · 펫이 못 갈 때): 버린 사람이 다시 주울 수 있는 동안은 보인다 */
const FOOD_TIME = DROP_BACK;
const FOOD_WAIT = 10;
const STEP = 0.14;

/** 0~1 (자리·시간 칸마다 같은 값) */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function createPets() {
  const pets = new Map<number, State>();
  let foods: Food[] = [];

  const place = (seat: number, pet: Pet, at: Vec): State => {
    const p = nearWalkable({ x: Math.round(at.x - STAY_R), y: Math.round(at.y + 8) }, 40) ?? { x: at.x, y: at.y };
    return {
      ...p, seat, kind: pet.kind, name: pet.name, f: 1, step: 0, stride: 0, eat: false, happy: false, hungry: false,
      goal: null, wanderAt: 0, eatT: 0, heartT: 0, food: null, lastFed: pet.fed,
    };
  };

  return {
    /**
     * 한 프레임. owners: 펫을 데리고 다니는 사람들 (보이는 자리), now: 서버 시각 (배고픔), clock: 마을 시계 (돌아다닐 자리)
     */
    update(dt: number, owners: { seat: number; pos: Vec; pet: Pet | null }[], now: number, clock: number) {
      const live = new Set<number>();
      for (const o of owners) {
        if (!o.pet) continue;
        live.add(o.seat);
        let s = pets.get(o.seat);
        if (!s || s.kind !== o.pet.kind) pets.set(o.seat, (s = place(o.seat, o.pet, o.pos)));
        s.name = o.pet.name;
        // 먹은 때가 바뀌었는데 먹으러 갈 물고기가 없으면 (다른 기기에서 버린 게 늦게 옴) 바로 하트
        if (o.pet.fed !== s.lastFed) {
          s.lastFed = o.pet.fed;
          if (!s.food && !s.eatT) s.heartT = HEART_TIME;
        }
        s.hungry = isHungry(o.pet, now);
        const far = Math.hypot(o.pos.x - s.x, o.pos.y - s.y);
        if (far > JUMP_R) {
          const q = nearWalkable({ x: Math.round(o.pos.x - STAY_R), y: Math.round(o.pos.y + 8) }, 40);
          if (q) Object.assign(s, q, { goal: null });
        }

        // 먹으러 가던 물고기가 사라졌으면 (못 가서) 그냥 기뻐한다
        if (s.food && !foods.includes(s.food)) {
          s.food = null;
          s.eatT = 0;
          s.heartT = HEART_TIME;
        }
        let speed = 0;
        if (s.eatT > 0) {
          if ((s.eatT -= dt) <= 0) {
            s.eatT = 0;
            if (s.food) foods = foods.filter((f) => f !== s!.food);
            s.food = null;
            s.heartT = HEART_TIME;
          }
        } else if (s.food) {
          s.goal = { x: s.food.x - 10 * Math.sign(s.food.x - s.x || 1), y: s.food.y };
          speed = WALK_SPEED * 1.1;
          if (Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < 6) {
            s.f = s.food.x >= s.x ? 1 : -1;
            s.eatT = EAT_TIME;
            s.goal = null;
          }
        } else if (far > FOLLOW_R) {
          const k = STAY_R / far;
          s.goal = { x: o.pos.x + (s.x - o.pos.x) * k, y: o.pos.y + (s.y - o.pos.y) * k };
          speed = Math.min(WALK_SPEED * 1.15, far * 2.6);
          s.wanderAt = clock + 2;
        } else if (clock >= s.wanderAt) {
          // 곁을 돌아다닌다 (가끔은 그 자리에서 쉰다)
          const n = o.seat * 1000 + Math.floor(clock / 3.5);
          s.wanderAt = (Math.floor(clock / 3.5) + 1) * 3.5;
          const a = hash(n) * Math.PI * 2;
          const r = STAY_R + hash(n + 0.5) * (WANDER_R - STAY_R);
          const g = { x: o.pos.x + Math.cos(a) * r, y: o.pos.y + Math.sin(a) * r };
          s.goal = hash(n + 0.25) < 0.75 && walkable(g) ? g : null;
        }
        if (!s.food && s.goal && Math.hypot(s.goal.x - o.pos.x, s.goal.y - o.pos.y) < STAY_R - 1) s.goal = null;
        if (s.goal && !speed) speed = WANDER_SPEED;

        const before = { x: s.x, y: s.y };
        if (s.goal && speed) {
          const dx = s.goal.x - s.x;
          const dy = s.goal.y - s.y;
          const d = Math.hypot(dx, dy);
          if (d < 3) s.goal = null;
          else {
            walk(s, { x: dx / d, y: dy / d }, Math.min(speed, d / dt), dt);
            if (Math.abs(dx) > 2) s.f = dx > 0 ? 1 : -1;
          }
        }
        const moved = Math.hypot(s.x - before.x, s.y - before.y);
        // 막혀서 못 가면 (물가) 그만 간다
        if (s.goal && moved < 0.01 && speed) s.goal = null;
        s.step += moved * STEP;
        s.stride += ((moved > 15 * dt ? 1 : 0) - s.stride) * (1 - Math.exp(-dt * 10));
        if (s.heartT > 0) s.heartT = Math.max(0, s.heartT - dt);
        s.eat = s.eatT > 0;
        s.happy = s.heartT > 0;
      }
      for (const seat of pets.keys()) if (!live.has(seat)) pets.delete(seat);
      for (const f of foods) f.left -= dt;
      foods = foods.filter((f) => f.left > 0);
    },
    /** 누가 물고기를 버림 (그 사람 발 앞에). 펫이 먹었으면 그 펫이 가서 먹는다 */
    dropped(m: { who: number; sp: number; size: number; v?: number; shine?: true; x: number; y: number; ate: boolean }) {
      const at = dropSpot(m.x, m.y);
      const s = m.ate ? pets.get(m.who) : undefined;
      const food: Food = { ...at, who: m.who, sp: m.sp, size: m.size, v: m.v, shine: m.shine, left: s ? FOOD_WAIT : FOOD_TIME };
      foods.push(food);
      if (s) {
        if (s.food) foods = foods.filter((f) => f !== s.food);
        s.food = food;
        s.eatT = 0;
      }
    },
    /** 버린 사람이 다시 주움: 그 물고기를 바닥에서 치운다 */
    undropped(m: { who: number; x: number; y: number }) {
      const at = dropSpot(m.x, m.y);
      foods = foods.filter((f) => !(f.who === m.who && Math.hypot(f.x - at.x, f.y - at.y) < 1));
    },
    /** 쓰다듬음 (주인 자리) */
    pat(seat: number, from: Vec | null) {
      const s = pets.get(seat);
      if (!s) return;
      s.heartT = HEART_TIME;
      s.goal = null;
      if (from) s.f = from.x >= s.x ? 1 : -1;
    },
    /** 쓰다듬을 수 있는 가장 가까운 펫 (주인 자리, 없으면 -1) */
    near(p: Vec): number {
      let best = -1;
      let bd = PAT_R;
      for (const s of pets.values()) {
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < bd) {
          bd = d;
          best = s.seat;
        }
      }
      return best;
    },
    get: (seat: number): ShownPet | null => pets.get(seat) ?? null,
    all: (): ShownPet[] => [...pets.values()],
    foods: () => foods,
    clear() {
      pets.clear();
      foods = [];
    },
  };
}
