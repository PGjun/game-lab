import type { Boat } from "./boats";
import { deckWorld, helmOf, kindOf } from "./boats";
import { DROP_BACK } from "./economy";
import { bondLevel, CALL_DELAY, PAT_R, isHungry, type Pet, type PetOrder } from "./pets";
import { WALK_SPEED, type Vec } from "./types";
import { nearWalkable, walk, walkable } from "./world";

/**
 * 펫 움직임 (내 화면에서만, 서버에 보내지 않는다): 주인을 따라가고, 주인이 서 있으면 곁을 돌아다닌다.
 * 주인이 지시하면 (주인 캐릭터의 po, 방 사람 모두 같은 것을 받는다) 그 자리에서 기다리거나 그 둘레를 산책한다.
 * 지시를 거두면 (펫 호출) 뛰어온다 (친밀도가 낮으면 머뭇거린 뒤). 따라오던 펫은 주인이 탄 배 갑판에 같이 탄다.
 * 돌아다닐 자리는 자리 번호와 마을 시계로 정해서 기기마다 거의 같다.
 * 사료를 먹으면 (먹은 때가 바뀌면) 그 자리에서 밥그릇에 고개를 묻고 먹은 뒤 하트, 쓰다듬으면 하트.
 */

/**
 * 그릴 펫 하나. aboard: 주인 배 갑판에 탐, mark: 알아들은 지시 (0 없음 · 1 기다려 · 2 산책해),
 * refuse: 배고파서 안 들음 · sulk: 친밀도가 낮아 안 따름 (둘 다 0 없음 ~ 1 끝)
 */
export type ShownPet = Vec & {
  seat: number; kind: number; name: string; f: number;
  step: number; stride: number; eat: boolean; happy: boolean; hungry: boolean;
  aboard: boolean; mark: 0 | 1 | 2; refuse: number; sulk: number;
};
/** 바닥에 버린 물고기 (who: 버린 사람, left: 남은 시간) */
export type Food = Vec & { who: number; sp: number; size: number; v?: number; shine?: true; left: number };

/** 버린 것이 놓이는 자리: 버린 사람 발 앞 (물가면 걸을 수 있는 곳으로) */
export const dropSpot = (x: number, y: number): Vec => nearWalkable({ x: x + 18, y: y + 10 }, 30) ?? { x, y };

/** 펫을 데리고 다니는 사람 하나: 보이는 자리, 펫, 지시, 탄 배 (없으면 null) */
export type PetOwner = { seat: number; pos: Vec; pet: Pet | null; po: PetOrder | null; boat: Boat | null };

type State = ShownPet & {
  goal: Vec | null; wanderAt: number; eatT: number; heartT: number; markT: number; refuseT: number; sulkT: number; lastFed: number;
  /** 친밀도 단계 · 부름을 받고 머뭇거리는 남은 시간 */
  level: number; callWait: number;
  /** 따라오기 시작해서 곁에 닿을 때까지 · 불러서 뛰어오는 중 · 못 움직인 시간 · 받은 지시 (바뀌었나 보려고) */
  chase: boolean; calling: boolean; stuck: number; order: string;
};

/** 이보다 멀어지면 따라오기 시작해서 STAY_R 까지 붙는다 · 곁 · 곁을 돌아다니는 거리 · 이보다 멀면 곁으로 옮긴다 */
const FOLLOW_R = 208;
/** 내 펫이 이 안이면 펫 버튼이 뜬다 (따라와서 멈추는 STAY_R 보다 안쪽: 펫 쪽으로 다가가야 뜬다) */
export const PET_NEAR = 80;
const STAY_R = 90;
const WANDER_R = 125;
const JUMP_R = 420;
const WANDER_SPEED = 45;
/** 산책: 지시한 자리 둘레 이만큼 · 다음 자리로 가는 간격 (초) · 빠르기 */
const ROAM_R = 320;
const ROAM_STEP = 4.5;
const ROAM_SPEED = WANDER_SPEED * 1.3;
/** 부르면: 빠르기, 이만큼 못 움직이면 (물에 막힘) 곁으로 옮긴다 (초), 이보다 멀면 바로 곁으로 */
const CALL_SPEED = WALK_SPEED * 1.5;
const CALL_STUCK = 0.6;
const CALL_FAR = 1200;
const EAT_TIME = 1.4;
const HEART_TIME = 1.8;
/** 알아들은 표시 · 안 듣는 표시가 머리 위에 떠 있는 시간 (초) */
export const MARK_TIME = 1.2;
export const REFUSE_TIME = 1.2;
export const SULK_TIME = 1.2;
/** 버린 물고기는 이만큼 뒤 사라진다: 버린 사람이 다시 주울 수 있는 동안은 보인다 */
const FOOD_TIME = DROP_BACK;
const STEP = 0.14;

/** 0~1 (자리·시간 칸마다 같은 값) */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 배 위 펫 자리: 키에서 가장 먼 앉는 자리 */
export function petDeck(b: Boat): Vec {
  const h = helmOf(b);
  const spots = kindOf(b).spots;
  let best = spots[0];
  for (const s of spots) if (Math.hypot(s.x - h.x, s.y - h.y) > Math.hypot(best.x - h.x, best.y - h.y)) best = s;
  return deckWorld(b, best);
}

/** 주인 곁 걸을 수 있는 자리 */
const besideOf = (o: Vec): Vec | null => nearWalkable({ x: Math.round(o.x - STAY_R), y: Math.round(o.y + 8) }, 60);

export function createPets() {
  const pets = new Map<number, State>();
  let foods: Food[] = [];

  const place = (seat: number, pet: Pet, at: Vec): State => {
    const p = nearWalkable({ x: Math.round(at.x - STAY_R), y: Math.round(at.y + 8) }, 40) ?? { x: at.x, y: at.y };
    return {
      ...p, seat, kind: pet.kind, name: pet.name, f: 1, step: 0, stride: 0, eat: false, happy: false, hungry: false, aboard: false, mark: 0, refuse: 0, sulk: 0,
      goal: null, wanderAt: 0, eatT: 0, heartT: 0, markT: 0, refuseT: 0, sulkT: 0, lastFed: pet.fed, level: bondLevel(pet), callWait: 0, chase: false, calling: false, stuck: 0, order: "",
    };
  };

  return {
    /**
     * 한 프레임. owners: 펫을 데리고 다니는 사람들 (보이는 자리), now: 서버 시각 (배고픔), clock: 마을 시계 (돌아다닐 자리)
     */
    update(dt: number, owners: PetOwner[], now: number, clock: number) {
      const live = new Set<number>();
      for (const o of owners) {
        if (!o.pet) continue;
        live.add(o.seat);
        let s = pets.get(o.seat);
        if (!s || s.kind !== o.pet.kind) pets.set(o.seat, (s = place(o.seat, o.pet, o.pos)));
        s.name = o.pet.name;
        // 사료를 먹었다 (먹은 때가 바뀜): 그 자리에서 먹고 하트
        if (o.pet.fed !== s.lastFed) {
          s.lastFed = o.pet.fed;
          s.eatT = EAT_TIME;
          s.goal = null;
          s.refuseT = 0;
        }
        s.hungry = isHungry(o.pet, now);
        s.level = bondLevel(o.pet);
        // 지시가 바뀜: 거두면 (펫 호출) 뛰어온다
        const order = o.po ? `${o.po.m},${o.po.x},${o.po.y},${o.po.t}` : "";
        if (order !== s.order) {
          s.calling = !order && !!s.order;
          s.callWait = s.calling ? CALL_DELAY[s.level - 1] ?? 0 : 0;
          s.chase = false;
          s.stuck = 0;
          s.goal = null;
          s.wanderAt = 0;
          s.order = order;
        }
        const ride = !o.po && o.boat ? o.boat : null;
        if (s.aboard && !ride) {
          // 주인이 내렸다 (또는 배에서 지시했다): 곁의 땅으로 같이 내린다
          s.aboard = false;
          const q = besideOf(o.pos) ?? nearWalkable({ x: Math.round(s.x), y: Math.round(s.y) }, 120);
          if (q) Object.assign(s, q);
          s.goal = null;
        }
        if (ride) {
          s.aboard = true;
          s.calling = false;
          s.chase = false;
          s.goal = null;
          Object.assign(s, petDeck(ride));
          s.f = ride.f;
        }

        const far = Math.hypot(o.pos.x - s.x, o.pos.y - s.y);
        if (!s.aboard && !o.po && !s.calling && far > JUMP_R) {
          const q = besideOf(o.pos);
          if (q) Object.assign(s, q, { goal: null, chase: false });
        }

        let speed = 0;
        if (s.eatT > 0) {
          s.goal = null;
          if ((s.eatT -= dt) <= 0) {
            s.eatT = 0;
            s.heartT = HEART_TIME;
          }
        } else if (s.aboard) {
          s.goal = null;
        } else if (o.po?.m === 1) {
          // 기다려: 지시한 자리로 가서 선다
          const d = Math.hypot(o.po.x - s.x, o.po.y - s.y);
          s.goal = d > 4 ? { x: o.po.x, y: o.po.y } : null;
          if (s.goal) speed = WANDER_SPEED;
        } else if (o.po?.m === 2) {
          // 산책해: 지시한 자리 둘레를 정해진 차례로 돌아다닌다 (가끔은 쉰다)
          const n = o.seat * 1000 + Math.floor((clock - o.po.t) / ROAM_STEP);
          if (clock >= s.wanderAt) {
            s.wanderAt = (Math.floor((clock - o.po.t) / ROAM_STEP) + 1) * ROAM_STEP + o.po.t;
            const a = hash(n) * Math.PI * 2;
            const r = 40 + hash(n + 0.5) * ROAM_R;
            const g = { x: o.po.x + Math.cos(a) * r, y: o.po.y + Math.sin(a) * r };
            s.goal = hash(n + 0.25) < 0.8 && walkable(g) ? g : null;
          }
          if (s.goal) speed = ROAM_SPEED;
        } else if (s.calling && s.callWait > 0) {
          // 친밀도가 낮으면 주인을 보고 잠깐 머뭇거린다
          s.callWait = Math.max(0, s.callWait - dt);
          s.goal = null;
          s.stuck = 0;
          s.f = o.pos.x >= s.x ? 1 : -1;
        } else if (s.calling) {
          if (far < STAY_R + 10) {
            s.calling = false;
            s.heartT = HEART_TIME;
            s.goal = null;
          } else if (s.stuck > CALL_STUCK || far > CALL_FAR) {
            // 물에 막혀 못 오면 곁으로 (배에 탄 주인이면 다음 프레임에 갑판으로)
            const q = besideOf(o.pos);
            if (q) Object.assign(s, q);
            s.calling = false;
            s.heartT = HEART_TIME;
            s.goal = null;
          } else {
            s.goal = { ...o.pos };
            speed = CALL_SPEED;
          }
        } else if (s.chase || far > FOLLOW_R) {
          // 멀어지면 따라오기 시작해서, 주인이 계속 걸어도 STAY_R 까지 붙는다
          s.chase = far > STAY_R + 2;
          if (s.chase) {
            const k = STAY_R / far;
            s.goal = { x: o.pos.x + (s.x - o.pos.x) * k, y: o.pos.y + (s.y - o.pos.y) * k };
            speed = Math.min(WALK_SPEED * 1.15, far * 2.6);
          } else s.goal = null;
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
        if (!o.po && !s.calling && !s.chase && s.goal && Math.hypot(s.goal.x - o.pos.x, s.goal.y - o.pos.y) < STAY_R - 1) s.goal = null;
        if (s.goal && !speed) speed = WANDER_SPEED;

        const before = { x: s.x, y: s.y };
        if (s.goal && speed && !s.aboard) {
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
        // 막혀서 못 가면 (물가) 그만 간다 · 부르는 중이면 막힌 시간을 센다
        if (s.calling && speed) s.stuck = moved < speed * dt * 0.3 ? s.stuck + dt : 0;
        else if (s.goal && moved < 0.01 && speed) s.goal = null;
        // 기다리는 펫은 곁에 온 주인을 본다
        if (o.po?.m === 1 && !s.goal && !s.eatT && far < FOLLOW_R) s.f = o.pos.x >= s.x ? 1 : -1;
        s.step += moved * STEP;
        s.stride += ((moved > 15 * dt ? 1 : 0) - s.stride) * (1 - Math.exp(-dt * 10));
        if (s.heartT > 0) s.heartT = Math.max(0, s.heartT - dt);
        if (s.markT > 0) s.markT = Math.max(0, s.markT - dt);
        if (s.refuseT > 0) s.refuseT = Math.max(0, s.refuseT - dt);
        if (s.sulkT > 0) s.sulkT = Math.max(0, s.sulkT - dt);
        s.eat = s.eatT > 0;
        s.happy = s.heartT > 0;
        if (!s.markT) s.mark = 0;
        s.refuse = s.refuseT > 0 ? 1 - s.refuseT / REFUSE_TIME : 0;
        s.sulk = s.sulkT > 0 ? 1 - s.sulkT / SULK_TIME : 0;
      }
      for (const seat of pets.keys()) if (!live.has(seat)) pets.delete(seat);
      for (const f of foods) f.left -= dt;
      foods = foods.filter((f) => f.left > 0);
    },
    /** 누가 물고기를 버림 (그 사람 발 앞 바닥에 잠깐 보인다) */
    dropped(m: { who: number; sp: number; size: number; v?: number; shine?: true; x: number; y: number }) {
      const at = dropSpot(m.x, m.y);
      foods.push({ ...at, who: m.who, sp: m.sp, size: m.size, v: m.v, shine: m.shine, left: FOOD_TIME });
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
      s.markT = s.refuseT = s.sulkT = 0;
      s.goal = null;
      if (from) s.f = from.x >= s.x ? 1 : -1;
    },
    /**
     * 주인이 지시함 (o: 0 이리 와 · 1 기다려 · 2 산책해, r: 0 따름 · 1 배고파서 안 들음 · 2 친밀도가 낮아 안 따름):
     * 따르면 그 지시 아이콘, 안 들으면 주인을 보고 배고픔 표시 (또는 …) 를 흔든다
     */
    order(seat: number, o: 0 | 1 | 2, r: 0 | 1 | 2, from: Vec | null) {
      const s = pets.get(seat);
      if (!s) return;
      s.heartT = 0;
      if (r) {
        s.markT = 0;
        s.refuseT = r === 1 ? REFUSE_TIME : 0;
        s.sulkT = r === 2 ? SULK_TIME : 0;
        if (from) s.f = from.x >= s.x ? 1 : -1;
      } else if (o) {
        s.refuseT = s.sulkT = 0;
        s.mark = o;
        s.markT = MARK_TIME;
      }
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
