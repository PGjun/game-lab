import { BLOB_R, updateLook } from "@party/art";
import { EMOTE_TIME } from "./emote";
import { createTrail, type Trail } from "./follow";
import type { Char } from "./chardraw";
import { floatTop } from "./floating";
import { createFollower, type Follower } from "./fxart";
import { COIL } from "./digfield";
import type { Tool } from "./detectorart";
import type { Held } from "./sprites";
import { SWING_TIME, type Player, type Vec } from "./types";
import { SEATS } from "./world";

/** 한 사람의 보이는 모습 (내 화면에서만): 부드럽게 따라가는 위치, 눈, 걸음, 든 것, 잠자리채, 감정 */
type Mate = {
  shown: Vec;
  /** 남이면 받은 자리 사이를 고르게 잇는다 (마을 자리, 배 위면 갑판 자리) */
  trail: Trail;
  deckTrail: Trail | null;
  prev: Vec;
  look: Vec;
  step: number;
  stride: number;
  held: Held | null;
  swing: { t: number; dir: Vec } | null;
  emote: { e: number; age: number } | null;
  /** 앉아서 줍는 중: 지난 시간, 주운 쪽 */
  pick: { t: number; dir: Vec } | null;
  /** 모닥불 의자: 번호와 앉은 정도 (0~1, 일어나면 0 이 될 때까지 남는다) */
  sit: { i: number; k: number } | null;
  /** 배에 탔으면 보이는 갑판 자리 (마을 쪽 방향, 다른 사람은 받은 자리로 부드럽게) */
  deck: Vec | null;
  /** 금속탐지기: 쥔 손 (1 오른손 · -1 왼손, 옆으로 걸을 때만 바뀐다), 삽으로 판 지 지난 초 (안 파면 null) */
  f: 1 | -1;
  digT: number | null;
  /** 따라다니는 효과 (번호가 바뀌면 새것이 곁에서 시작한다) */
  fx: { id: number; at: Follower } | null;
};
/** 남의 탐지기 쥔 손을 바꾸는 걸음: 걸은 쪽이 이만큼 넘게 옆일 때 (내 쪽은 detector.ts 의 TURN 과 같다) */
const TURN = 0.6;

/** 남이 이만큼 넘게 옮겨지면 걸어오지 않고 바로 (순간이동·되돌리기) */
const JUMP = 200;
/** 걸은 거리당 걸음 위상, 걷기 시작·멈출 때 빠르기 */
export const STEP = 0.18;
const STRIDE_EASE = 10;
/** 앉아서 줍기: 앉음 · 손 뻗어 집음 · 일어남 (초). 다 하면 손에 들어 보인다 */
const PICK_DOWN = 0.18;
const PICK_GRAB = 0.22;
const PICK_UP = 0.2;
export const PICK_TIME = PICK_DOWN + PICK_GRAB + PICK_UP;
/** 의자에 앉기 · 일어나기 (초) */
const SIT_TIME = 0.22;
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** 줍는 중 자세: 쪼그려 앉은 정도 · 손 뻗은 정도 */
function pickPose(t: number): { crouch: number; reach: number } {
  if (t < PICK_DOWN) return { crouch: ease(t / PICK_DOWN), reach: 0 };
  if ((t -= PICK_DOWN) < PICK_GRAB) return { crouch: 1, reach: ease(t / (PICK_GRAB * 0.6)) };
  const k = 1 - ease((t - PICK_GRAB) / PICK_UP);
  return { crouch: k, reach: k };
}

/** 남이 든 금속탐지기 (불빛은 그 사람만 본다) · 삽질 (파는 동안 앉아 있다) */
function othersTool(m: Mate, dg: Player["dg"]): Tool | null {
  if (!dg) return null;
  const coil = { x: m.shown.x + COIL.dx * m.f, y: m.shown.y + COIL.dy };
  return m.digT !== null ? { k: "dig", f: m.f, spot: coil, e: m.digT } : { k: "det", f: m.f, coil, light: null };
}

/** 내가 보는 곳(섬 또는 선실)에 있는 사람들 (자리 번호마다) */
export function createCrowd() {
  const mates = new Map<number, Mate>();
  const make = (p: Vec): Mate => ({ shown: { ...p }, trail: createTrail(p, JUMP), deckTrail: null, prev: { ...p }, look: { x: 0, y: 1 }, step: 0, stride: 0, held: null, swing: null, emote: null, deck: null, pick: null, sit: null, f: 1, digT: null, fx: null });

  return {
    /** 그 자리 사람 (없으면 null) */
    get: (seat: number) => mates.get(seat) ?? null,
    pos: (seat: number) => mates.get(seat)?.shown ?? null,
    /** 모두 잊는다: 보는 곳이 바뀔 때 (섬 ↔ 선실). 다른 좌표에서 미끄러져 오지 않고 새 자리에서 바로 시작한다 */
    clear: () => mates.clear(),
    /** 그 사람이 포획물을 들어 올리기 */
    hold(seat: number, h: Held, pos: Vec) {
      let m = mates.get(seat);
      if (!m) mates.set(seat, (m = make(pos)));
      m.held = h;
    },
    swing(seat: number, dir: Vec) {
      const m = mates.get(seat);
      if (m) m.swing = { t: 0, dir };
    },
    /** 앉아서 줍기 시작 (dir: 주울 것 쪽) */
    pick(seat: number, dir: Vec) {
      const m = mates.get(seat);
      if (m) m.pick = { t: 0, dir };
    },
    picking: (seat: number) => !!mates.get(seat)?.pick,
    emote(seat: number, e: number) {
      const m = mates.get(seat);
      if (m) m.emote = { e, age: 0 };
    },
    /**
     * 한 프레임: 다른 사람은 받은 위치로 부드럽게, 나는 내 화면 위치 그대로.
     * 배에 탄 사람(seated)은 배를 따라가고, 갑판 위 걸음만 따로 본다 (배가 움직여서 걷는 것처럼 보이지 않게).
     * 나간 사람은 지운다. 그릴 캐릭터 목록을 돌려준다
     */
    update(
      players: (Player | null)[], me: number, mine: Player, myBob: Vec | null, myHeld: Held | null,
      seated: (seat: number) => { pos: Vec; deck: Vec } | null, dt: number, myTool: Tool | null = null,
    ): Char[] {
      const chars: Char[] = [];
      players.forEach((pl, seat) => {
        const p = seat === me ? mine : pl;
        if (!p) return mates.delete(seat);
        let m = mates.get(seat);
        if (!m) mates.set(seat, (m = make(p)));
        const on = seated(seat);
        /** 이번에 걸은 만큼 (배 위면 갑판에서, 아니면 마을에서) */
        let step: Vec;
        if (on) {
          m.sit = null;
          const from = m.deck ?? on.deck;
          let to = on.deck;
          if (seat !== me) {
            if (!m.deckTrail) m.deckTrail = createTrail(on.deck, JUMP);
            m.deckTrail.hear(on.deck.x, on.deck.y);
            to = m.deckTrail.pos();
          }
          step = { x: to.x - from.x, y: to.y - from.y };
          m.deck = to;
          m.shown = { x: on.pos.x - on.deck.x + to.x, y: on.pos.y - on.deck.y + to.y };
        } else {
          // 막 내렸으면 내린 자리에서 이어서 (배에 타기 전 자리에서 미끄러져 오지 않게)
          if (m.deck) m.trail = createTrail(m.shown, JUMP);
          m.deck = null;
          m.deckTrail = null;
          if (seat === me) m.shown = { x: p.x, y: p.y };
          else {
            m.trail.hear(p.x, p.y);
            m.shown = m.trail.pos();
          }
          // 의자에 앉기: 걸어온 자리에서 의자로 옮겨 앉고, 일어나면 그 자리로
          if (p.sit !== undefined) m.sit = { i: p.sit, k: Math.min(1, (m.sit?.i === p.sit ? m.sit.k : 0) + dt / SIT_TIME) };
          else if (m.sit && (m.sit.k -= dt / SIT_TIME) <= 0) m.sit = null;
          if (m.sit) {
            const k = ease(m.sit.k), s = SEATS[m.sit.i];
            m.shown = { x: m.shown.x + (s.x - m.shown.x) * k, y: m.shown.y + (s.y - m.shown.y) * k };
          }
          step = { x: m.shown.x - m.prev.x, y: m.shown.y - m.prev.y };
        }
        const bob = seat === me ? myBob : p.bob;
        // 낚는 중에는 찌를, 휘두를 때는 채를 본다
        m.look = m.pick ? { x: m.pick.dir.x * 0.6, y: 0.9 } : m.swing ? m.swing.dir : m.sit && p.sit !== undefined ? SEATS[m.sit.i].face : bob ? updateLook(m.look, m.shown, bob) : updateLook(m.look, { x: 0, y: 0 }, step);
        const moved = Math.hypot(step.x, step.y);
        m.step += moved * STEP;
        // 남의 금속탐지기: 옆으로 걸을 때 쥔 손을 바꾸고, 파는 동안 (dg 2) 시간을 잰다
        if (p.dg && moved > 0.3 && Math.abs(step.x) > TURN * moved) m.f = step.x > 0 ? 1 : -1;
        m.digT = p.dg === 2 ? (m.digT ?? 0) + dt : null;
        const go = moved > 20 * dt ? 1 : 0;
        m.stride += (go - m.stride) * (1 - Math.exp(-dt * STRIDE_EASE));
        m.prev = { ...m.shown };
        if (p.fx !== m.fx?.id) {
          const at = p.fx === undefined ? null : createFollower(p.fx);
          m.fx = at && { id: p.fx!, at };
        }
        m.fx?.at.move({ x: m.shown.x, y: m.shown.y + BLOB_R }, go ? { x: step.x / moved, y: step.y / moved } : null, dt, !on);

        if (m.held && (m.held.left -= dt) <= 0) m.held = null;
        if (m.swing && (m.swing.t += dt) >= SWING_TIME) m.swing = null;
        if (m.pick && (m.pick.t += dt) >= PICK_TIME) m.pick = null;
        if (m.emote && (m.emote.age += dt) >= EMOTE_TIME) m.emote = null;

        const tool = seat === me ? myTool : othersTool(m, p.dg);
        chars.push({
          seat,
          color: p.color ?? seat,
          pos: m.shown,
          look: m.look,
          hat: p.hat,
          hair: p.hair ?? 0,
          eye: p.eye ?? 0,
          blush: p.blush ?? 0,
          shape: p.shape ?? 0,
          outfit: p.outfit ?? -1,
          step: m.step,
          stride: m.stride,
          bob,
          held: (seat === me ? myHeld : null) ?? m.held,
          ...(m.pick ? pickPose(m.pick.t) : {}),
          ...(m.sit ? { sit: { k: ease(m.sit.k), side: SEATS[m.sit.i].face.x < 0 ? -1 as const : 1 as const } } : {}),
          swing: m.swing ? { k: m.swing.t / SWING_TIME, dir: m.swing.dir } : null,
          emote: m.emote ? { e: m.emote.e, age: m.emote.age, left: EMOTE_TIME - m.emote.age } : null,
          tool,
          rs: p.rs,
          fx: m.fx?.at,
          lift: floatTop({ outfit: p.outfit ?? -1, hat: p.hat, fx: m.fx?.at, tool }),
        });
      });
      return chars;
    },
  };
}
