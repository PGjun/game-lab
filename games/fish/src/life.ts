import { bugsAt, fishesAt } from "./ambient";
import { findsAt, type Find } from "./finds";
import { BUGS } from "./bugs";
import { SPECIES } from "./fishes";
import type { Hooked } from "./fishing";
import { NET_R, NOTICE_R, PICK_R, type Bug, type Player, type Shadow, type Vec } from "./types";
import { zoneAt } from "./world";

/** 물고기가 찌를 알아채는 정도 (초당 확률, 미끼면 더), 다가오는 빠르기, 찌 옆에서 망설이는 시간·거리, 그냥 가 버릴 확률 */
const NOTICE_RATE = 0.15;
const BAIT_NOTICE = 2;
const APPROACH = 26;
const HOVER: [number, number] = [1, 3.5];
const HOVER_R = 26;
const GIVE_UP = 0.2;
/** 곧 사라질 물고기는 안 온다 (낚는 사이 생이 끝나지 않게) */
const MIN_LEFT = 25;
/** 놀란 물고기는 한동안 찌를 무시 (초) */
const SHY = 10;
/** 곤충: 사람이 이보다 빨리 다가오면 이 거리 안에서 놀란다 (등급이 높을수록 멀리서), 헛손질하면 이 안이 달아남 */
const ALERT_R = [0, 46, 56, 66, 76];
const ALERT_RATE = 1.4;
const SNEAK = 110;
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
 */
export function createLife() {
  let seed = 0;
  let born = 0;
  /** 서버 시각 - 내 시각 (ms) */
  let offset = 0;
  const caught = new Set<string>();
  const shy = new Map<string, number>();
  const fled = new Map<string, { from: Vec; dir: Vec; at: number }>();
  /** 다른 사람 찌로 오는 물고기: 처음 본 자리 · 때 */
  const coming = new Map<string, { from: Vec; at: number }>();
  let mine: { key: string; from: Vec; at: number; phase: "come" | "hover" | "bite"; hover: number; told: boolean } | null = null;
  let prevMe: Vec | null = null;

  const flee = (b: Bug, from: Vec, t: number) => {
    if (fled.has(b.key)) return;
    const d = dist(b, from) || 1;
    fled.set(b.key, { from: { x: b.x, y: b.y }, dir: { x: (b.x - from.x) / d, y: (b.y - from.y) / d }, at: t });
  };

  return {
    /** 들어왔을 때 서버가 준 것 */
    sync(s: { seed: number; born: number; now: number; caught: string[] }) {
      seed = s.seed;
      born = s.born;
      offset = s.now - Date.now();
      caught.clear();
      s.caught.forEach((k) => caught.add(k));
      mine = null;
    },
    /** 마을 시계 (초) */
    clock: () => (Date.now() + offset - born) / 1000,
    seedOf: () => seed,
    caught: (key: string) => caught.add(key),
    /** 내 찌의 물고기를 놓침: 한동안 안 온다 */
    lost(key: string, t: number) {
      shy.set(key, t + SHY);
      if (mine?.key === key) mine = null;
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
     * waiting: 내 찌가 물에서 기다리는 중, bait: 미끼가 있음
     */
    frame(t: number, dt: number, me: number, players: (Player | null)[], myPos: Vec, bob: Vec | null, waiting: boolean, bait: boolean) {
      let bite: Hooked | null = null;
      const others = new Map<string, Vec>();
      players.forEach((p, s) => {
        if (s !== me && p?.bob && p.fk) others.set(p.fk, p.bob);
      });
      if (!bob && mine) mine = null;

      const fish: Shadow[] = [];
      for (const f of fishesAt(seed, t)) {
        if (caught.has(f.key)) continue;
        if (mine?.key === f.key && bob) {
          const m = mine;
          let p: Vec;
          if (m.phase === "bite") p = bob;
          else {
            const goal = toward(bob, m.from, HOVER_R);
            p = toward(m.from, goal, (t - m.at) * APPROACH);
            if (m.phase === "come" && dist(p, goal) < 1) {
              m.phase = "hover";
              m.hover = t + HOVER[0] + Math.random() * (HOVER[1] - HOVER[0]);
            } else if (m.phase === "hover" && t >= m.hover) {
              if (Math.random() < GIVE_UP) {
                shy.set(m.key, t + SHY);
                mine = null;
              } else m.phase = "bite";
            }
          }
          if (m.phase === "bite" && !m.told) {
            m.told = true;
            bite = { key: f.key, sp: f.sp, size: f.size };
          }
          fish.push({ ...f, x: p.x, y: p.y, tx: bob.x, ty: bob.y, alpha: 1, biting: m.phase === "bite" });
          continue;
        }
        const ob = others.get(f.key);
        if (ob) {
          let c = coming.get(f.key);
          if (!c) coming.set(f.key, (c = { from: { x: f.x, y: f.y }, at: t }));
          const p = toward(c.from, ob, (t - c.at) * APPROACH);
          fish.push({ ...f, x: p.x, y: p.y, tx: ob.x, ty: ob.y, alpha: 1, biting: dist(p, ob) < 1 });
          continue;
        }
        fish.push(f);
      }
      for (const k of coming.keys()) if (!others.has(k)) coming.delete(k);

      // 내 찌: 근처 물고기가 가끔 알아챈다 (미끼면 자주, 귀한 것이 먼저)
      if (bob && waiting && !mine && Math.random() < NOTICE_RATE * (bait ? BAIT_NOTICE : 1) * dt) {
        const z = zoneAt(bob);
        const near = fish.filter(
          (f) => f.zone === z && f.alpha >= 1 && f.left > MIN_LEFT && !others.has(f.key) && (shy.get(f.key) ?? 0) < t && dist(f, bob) < NOTICE_R,
        );
        if (near.length) {
          const w = near.map((f) => (bait ? 1 + SPECIES[f.sp].rarity : 1));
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
