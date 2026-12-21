import { addRest, BITE_KEEP, bugsAt, FISH_FADE, fishesAt, FLOCK_BITE, noRests, resting, restingFish, underFlock, type Bob } from "./ambient";
import { QUIET_GAP, QUIET_LIFE, QUIET_WAIT, quietFish, quietSlot, sameBob, slotOfKey, type QuietFish } from "./quietbite";
import { findsAt, type Find } from "./finds";
import { BUGS } from "./bugs";
import { sizeRatio, SPECIES } from "./fishes";
import { BIG_FROM, RARE_FROM, type Skill } from "./rank";
import type { Hooked } from "./fishing";
import { NET_R, NOTICE_R, PICK_R, shadowLen, type Bug, type Player, type Shadow, type Vec } from "./types";
import { zoneAt } from "./world";

/** 물고기가 찌를 알아채는 정도 (초당 확률, 미끼면 더), 다가오는 빠르기, 찌 옆에서 망설이는 시간·거리(입 끝에서), 그냥 가 버릴 확률 (밸런스 표 tools/balance 도 이 값을 쓴다) */
export const NOTICE_RATE = 0.12;
/** 찌가 물에 떨어지고 이만큼(초)은 아무 물고기도 알아채지 않는다 */
export const NOTICE_DELAY = 0.5;
export const BAIT_NOTICE = 2;
export const APPROACH = 26;
export const HOVER: [number, number] = [1, 3.5];
export const HOVER_R = 26;
export const GIVE_UP = 0.2;
/** 사라지기 직전 물고기는 안 온다 (오기 시작한 물고기는 생이 끝나도 BITE_KEEP 초 남는다) */
export const MIN_LEFT = 3;
/** 놀란 물고기는 한동안 찌를 무시 (초) */
export const SHY = 10;
/** 찌에서 떠난 물고기가 제 길로 헤엄쳐 돌아가는 빠르기 (멀면 더 빨리) */
const LEAVE_SPEED = 70;
/** 곤충: 사람이 이보다 빨리 다가오면 이 거리 안에서 놀란다 (등급이 높을수록 멀리서), 헛손질하면 이 안이 달아남 */
export const ALERT_R = [0, 46, 56, 66, 76];
const ALERT_RATE = 1.4;
export const SNEAK = 110;
const SCARE_R = 110;
const FLEE_SPEED = 230;
const FLEE_TIME = 1.6;

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
/** a 에서 b 로 speed 로 dt 초 간 자리 (지나치지 않음) */
function toward(a: Vec, b: Vec, d: number): Vec {
  const len = dist(a, b);
  if (len <= d) return { ...b };
  return { x: a.x + ((b.x - a.x) / len) * d, y: a.y + ((b.y - a.y) / len) * d };
}

/**
 * 내 화면의 물고기·곤충·떨어진 것: 모두가 같이 보는 마을(ambient)에 내 화면에서만 생기는 일을 얹는다.
 *  - 내 찌에 물고기가 다가와 망설이다 문다 (물면 bite 로 알림)
 *  - 다른 사람 찌에 오는 물고기 (그 사람이 보낸 fk)
 *  - 잡혀서 없는 것, 놀라 달아나는 곤충
 *  - 조용한 입질 (quietbite.ts): 물고기 없는 데서 찌를 오래 두면 물고기가 찌 곁에서 스르륵 떠올라 문다 (서버에 묻지 않고 셈한다)
 */
export function createLife() {
  let seed = 0;
  let born = 0;
  /** 서버 시각 - 내 시각 (ms) */
  let offset = 0;
  const caught = new Set<string>();
  /** 곳마다 전설 쉼이 끝나는 때 (잡힌 것 목록의 쉼 이름표, ambient.ts) */
  let rests = noRests();
  const shy = new Map<string, number>();
  const fled = new Map<string, { from: Vec; dir: Vec; at: number }>();
  /** 다른 사람 찌로 오는 물고기: 처음 본 자리 · 때, 마지막으로 본 모습 · 생이 끝난 때 (내 찌처럼 그 사람 낚시가 끝날 때까지 BITE_KEEP 초 남는다) */
  const coming = new Map<string, { from: Vec; at: number; last?: Shadow; gone?: number }>();
  /** 찌 쪽으로 끌려 와 그려진 자리 · 찌에서 떠나 제 길로 돌아가는 중인 자리 (순간이동 안 하게) */
  const steered = new Map<string, Vec>();
  const leaving = new Map<string, Vec>();
  const release = (key: string) => {
    const p = steered.get(key);
    if (p) leaving.set(key, p);
    steered.delete(key);
  };
  /** 내 찌로 오는 물고기. last: 마지막으로 본 모습, gone: 생이 끝난 때 (그 뒤로는 last 로 BITE_KEEP 초까지 남는다) */
  let mine: { key: string; from: Vec; at: number; phase: "come" | "hover" | "bite"; hover: number; told: boolean; last?: Shadow; gone?: number } | null = null;
  let prevMe: Vec | null = null;
  /** 조용한 입질 물고기 (자리마다) · 내 찌를 놓은 때와 마지막으로 본 칸 (찌가 바뀌면 처음부터) */
  const quiet = new Map<number, QuietFish>();
  let cast: { bob: Vec; at: number; slot: number } | null = null;
  /** 물에 있는 찌마다 처음 본 때 (자리마다): 생이 끝난 물고기가 찌 곁이라 남는지 셈한다 */
  const bobs = new Map<number, Bob>();

  const flee = (b: Bug, from: Vec, t: number) => {
    if (fled.has(b.key)) return;
    const d = dist(b, from) || 1;
    fled.set(b.key, { from: { x: b.x, y: b.y }, dir: { x: (b.x - from.x) / d, y: (b.y - from.y) / d }, at: t });
  };

  return {
    /**
     * 들어왔을 때 서버가 준 것. myBob: 지금 내 찌.
     * 같은 마을이고 서버가 내 찌를 기억하면(서버가 잠들었다 깼을 뿐) 낚시 중이던 화면을 그대로 둔다
     */
    sync(s: { seed: number; born: number; now: number; caught: string[]; bob: Vec | null }, myBob: Vec | null) {
      const same = s.seed === seed && s.born === born && sameBob(s.bob, myBob);
      seed = s.seed;
      born = s.born;
      offset = s.now - Date.now();
      caught.clear();
      rests = noRests();
      s.caught.forEach((k) => {
        caught.add(k);
        addRest(rests, k);
      });
      if (same) return;
      mine = null;
      steered.clear();
      leaving.clear();
      quiet.clear();
      cast = null;
      bobs.clear();
    },
    /** 마을 시계 (초) */
    clock: () => (Date.now() + offset - born) / 1000,
    /** 서버 시각 (ms) */
    now: () => Date.now() + offset,
    seedOf: () => seed,
    caught(key: string) {
      caught.add(key);
      addRest(rests, key);
      for (const [s, f] of quiet) if (f.key === key) quiet.delete(s);
    },
    /** 내 찌의 물고기를 놓침: 한동안 안 온다 */
    lost(key: string, t: number) {
      shy.set(key, t + SHY);
      for (const [s, f] of quiet) if (f.key === key) quiet.delete(s);
      if (mine?.key === key) {
        release(key);
        mine = null;
      }
    },
    /** 내 찌에 오는 물고기 이름표 (다른 사람에게 보낸다) */
    target: () => mine?.key ?? null,
    /** 헛손질: 둘레 곤충이 달아난다 */
    scare(at: Vec, bugs: Bug[], t: number) {
      for (const b of bugs) if (dist(b, at) < SCARE_R) flee(b, at, t);
    },
    /** 곤충이 달아남 (서버가 안 받아 준 것 등) */
    flee(b: Bug, from: Vec, t: number) {
      flee(b, from, t);
    },
    /**
     * 한 프레임: 보일 물고기·곤충, 내 찌를 문 물고기 (한 번만)
     * waiting: 내 찌가 물에서 기다리는 중, bait: 미끼가 있음, skill: 내 숙련 효과 (입질 빠르기 · 귀한·큰 물고기 끌림, rank.ts)
     */
    frame(t: number, dt: number, me: number, players: (Player | null)[], myPos: Vec, bob: Vec | null, waiting: boolean, bait: boolean, skill: Skill) {
      let bite: Hooked | null = null;
      const others = new Map<string, Vec>();
      players.forEach((p, s) => {
        if (s !== me && p?.bob && p.fk) others.set(p.fk, p.bob);
      });
      if (!bob && mine) {
        release(mine.key);
        mine = null;
      }

      // 조용한 입질: 내 찌는 같은 자리에서 QUIET_WAIT 초 기다린 뒤 칸마다 한 번 셈한다 (오는 물고기가 없을 때).
      // 다른 사람 것은 그 사람이 보낸 이름표(fk)로 같은 셈을 한다
      if (!bob || !waiting) cast = null;
      else {
        if (!cast || !sameBob(cast.bob, bob)) cast = { bob: { ...bob }, at: t, slot: quietSlot(t) };
        const slot = quietSlot(t);
        if (slot !== cast.slot) {
          cast.slot = slot;
          const q = !mine && !quiet.has(me) && slot * QUIET_GAP >= cast.at + QUIET_WAIT ? quietFish(seed, bob, slot) : null;
          if (q && !caught.has(q.key)) quiet.set(me, q);
        }
      }
      players.forEach((p, s) => {
        if (s === me || !p?.bob || !p.fk?.startsWith("q:") || quiet.get(s)?.key === p.fk) return;
        const slot = slotOfKey(p.fk);
        const q = slot === null ? null : quietFish(seed, p.bob, slot);
        if (q && q.key === p.fk) quiet.set(s, q);
      });
      const fish: Shadow[] = [];
      for (const [s, q] of quiet) {
        const qb = s === me ? bob : (players[s]?.bob ?? null);
        const age = t - q.at;
        // 문 물고기는 (내 것이든 남의 것이든) 낚시가 끝날 때까지 남는다
        const hooked = s === me ? mine?.key === q.key : players[s]?.fk === q.key;
        const life = hooked ? QUIET_LIFE + BITE_KEEP : QUIET_LIFE;
        if (!sameBob(qb, q.bob) || age > life || caught.has(q.key) || resting(rests, q.zone, q.sp, q.at)) {
          quiet.delete(s);
          if (mine?.key === q.key) mine = null;
          continue;
        }
        const up = age >= FISH_FADE;
        if (s === me && up && !mine) {
          mine = { key: q.key, from: { x: q.x, y: q.y }, at: t, phase: "bite", hover: 0, told: true };
          bite = { key: q.key, sp: q.sp, size: q.size };
        }
        fish.push({
          key: q.key, n: q.at, sp: q.sp, size: q.size, zone: q.zone, x: q.x, y: q.y, tx: q.bob.x, ty: q.bob.y,
          alpha: Math.min(1, age / FISH_FADE), left: QUIET_LIFE - age, biting: up,
        });
      }

      // 물에 있는 찌들 (처음 본 때부터): 찌 곁에서 생이 끝난 물고기는 남는다
      players.forEach((p, s) => {
        const b = s === me ? bob : (p?.bob ?? null);
        if (!b) bobs.delete(s);
        else if (!sameBob(bobs.get(s) ?? null, b)) bobs.set(s, { x: b.x, y: b.y, since: t });
      });
      const present = fishesAt(seed, t, [...bobs.values()]).filter((f) => !restingFish(seed, rests, f));
      if (mine && !mine.key.startsWith("q:") && !present.some((f) => f.key === mine?.key)) {
        // 생이 끝난 내 물고기: 낚시가 끝날 때까지 마지막 모습으로 남는다
        mine.gone ??= t;
        if (bob && mine.last && !caught.has(mine.key) && t - mine.gone < BITE_KEEP) present.push(mine.last);
        else {
          release(mine.key);
          mine = null;
        }
      }
      // 생이 끝난 남의 찌 물고기도 그 사람 낚시가 끝날 때까지
      for (const [key, c] of coming) {
        if (!others.has(key) || !c.last || caught.has(key) || present.some((f) => f.key === key)) continue;
        c.gone ??= t;
        if (t - c.gone < BITE_KEEP) present.push(c.last);
      }
      for (const f of present) {
        if (caught.has(f.key)) continue;
        if (mine?.key === f.key && bob) {
          const m = mine;
          m.last = f;
          let p: Vec;
          // 몸 가운데는 입 끝보다 몸길이 절반 뒤: 물면 입 끝이 찌에 닿고, 망설일 땐 입 끝이 찌에서 HOVER_R
          const half = shadowLen(f.size) / 2;
          if (m.phase === "bite") p = toward(bob, m.from, half);
          else {
            const goal = toward(bob, m.from, HOVER_R + half);
            p = toward(m.from, goal, (t - m.at) * APPROACH);
            if (m.phase === "come" && dist(p, goal) < 1) {
              m.phase = "hover";
              m.hover = t + HOVER[0] + Math.random() * (HOVER[1] - HOVER[0]);
            } else if (m.phase === "hover" && t >= m.hover) {
              if (Math.random() < GIVE_UP) {
                shy.set(m.key, t + SHY);
                release(m.key);
                mine = null;
              } else m.phase = "bite";
            }
          }
          if (m.phase === "bite" && !m.told) {
            m.told = true;
            bite = { key: f.key, sp: f.sp, size: f.size };
          }
          if (mine) steered.set(f.key, p);
          fish.push({ ...f, x: p.x, y: p.y, tx: bob.x, ty: bob.y, alpha: 1, biting: m.phase === "bite" });
          continue;
        }
        const ob = others.get(f.key);
        if (ob) {
          let c = coming.get(f.key);
          if (!c) coming.set(f.key, (c = { from: { x: f.x, y: f.y }, at: t }));
          c.last = f;
          // 남의 찌도 입 끝이 닿는 자리까지만
          const mouth = toward(ob, c.from, shadowLen(f.size) / 2);
          const p = toward(c.from, mouth, (t - c.at) * APPROACH);
          steered.set(f.key, p);
          fish.push({ ...f, x: p.x, y: p.y, tx: ob.x, ty: ob.y, alpha: 1, biting: dist(p, mouth) < 1 });
          continue;
        }
        const back = leaving.get(f.key);
        if (back) {
          // 제 길 위의 지금 자리로 헤엄쳐 간다 (닿으면 그때부터 원래대로)
          const d = dist(back, f);
          const p = toward(back, f, Math.max(LEAVE_SPEED, d * 1.5) * dt);
          if (dist(p, f) < 1) leaving.delete(f.key);
          else leaving.set(f.key, p);
          fish.push({ ...f, x: p.x, y: p.y, tx: f.x, ty: f.y });
          continue;
        }
        fish.push(f);
      }
      for (const k of coming.keys()) {
        if (others.has(k)) continue;
        coming.delete(k);
        release(k);
      }
      // 물에서 사라진 것(수명 끝·잡힘)은 기억에서도
      for (const k of leaving.keys()) if (!fish.some((f) => f.key === k)) leaving.delete(k);

      // 내 찌: 근처 물고기가 가끔 알아챈다 (미끼·입질 효과 · 먼바다 새 떼 아래면 자주, 미끼·끌림 효과면 귀한 것·큰 것이 먼저. 밸런스 표 tools/balance 와 같은 셈)
      const flock = bob && zoneAt(bob) === "open" && underFlock(seed, bob, t) ? FLOCK_BITE : 1;
      if (bob && waiting && cast && t - cast.at >= NOTICE_DELAY && !mine && Math.random() < NOTICE_RATE * (bait ? BAIT_NOTICE : 1) * (1 + skill.bite) * flock * dt) {
        const z = zoneAt(bob);
        const near = fish.filter(
          (f) => f.zone === z && f.alpha >= 1 && f.left > MIN_LEFT && !others.has(f.key) && (shy.get(f.key) ?? 0) < t && dist(f, bob) < NOTICE_R,
        );
        if (near.length) {
          const w = near.map(
            (f) =>
              (bait ? 1 + SPECIES[f.sp].rarity : 1) * (SPECIES[f.sp].rarity >= RARE_FROM ? 1 + skill.rare : 1) * (sizeRatio(f.sp, f.size) >= BIG_FROM ? 1 + skill.big : 1),
          );
          let r = Math.random() * w.reduce((a, b) => a + b, 0);
          const pick = near.find((_, k) => (r -= w[k]) <= 0) ?? near[0];
          mine = { key: pick.key, from: { x: pick.x, y: pick.y }, at: t, phase: "come", hover: 0, told: false };
        }
      }

      // 곤충: 뛰어오면 귀한 것이 놀란다. 달아나는 건 내 화면에서만
      const speed = prevMe && dt > 0 ? dist(myPos, prevMe) / dt : 0;
      prevMe = { ...myPos };
      const bugs: Bug[] = [];
      for (const b of bugsAt(seed, t)) {
        if (caught.has(b.key)) continue;
        const r = ALERT_R[BUGS[b.sp].rarity];
        if (speed > SNEAK && r && dist(b, myPos) < r && Math.random() < ALERT_RATE * dt) flee(b, myPos, t);
        const f = fled.get(b.key);
        if (!f) {
          bugs.push(b);
          continue;
        }
        const k = t - f.at;
        if (k > FLEE_TIME) continue;
        const x = f.from.x + f.dir.x * FLEE_SPEED * k;
        const y = f.from.y + f.dir.y * FLEE_SPEED * k;
        bugs.push({ ...b, x, y, tx: x + f.dir.x * 60, ty: y + f.dir.y * 60, rest: 0, life: Math.min(b.life, FLEE_TIME - k) });
      }
      // 오래된 기억 지우기
      if (fled.size > 60) for (const [k, f] of fled) if (t - f.at > 120) fled.delete(k);
      if (shy.size > 60) for (const [k, u] of shy) if (u < t) shy.delete(k);
      const finds = findsAt(seed, t).filter((f) => !caught.has(f.key));
      return { fish, bugs, finds, bite };
    },
    /** 발밑에서 주울 수 있는 가장 가까운 것 (없으면 null) */
    findNear(finds: Find[], p: Vec): Find | null {
      let best: Find | null = null;
      let bd = PICK_R;
      for (const f of finds) {
        const d = dist(f, p);
        if (d < bd && f.left > 0.3) {
          bd = d;
          best = f;
        }
      }
      return best;
    },
    /** 내 둘레에서 잡을 수 있는 가장 가까운 곤충 (없으면 null) */
    bugNear(bugs: Bug[], p: Vec): Bug | null {
      let best: Bug | null = null;
      let bd = NET_R;
      for (const b of bugs) {
        if (fled.has(b.key) || b.age < 0.5 || b.life < 0.5) continue;
        const d = dist(b, p);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
      return best;
    },
  };
}
export type Life = ReturnType<typeof createLife>;
