import { updateLook } from "@party/art";
import { EMOTE_TIME } from "./emote";
import type { Char, Held } from "./render";
import { SWING_TIME, type Player, type Vec } from "./types";

/** 한 사람의 보이는 모습 (내 화면에서만): 부드럽게 따라가는 위치, 눈, 걸음, 든 것, 잠자리채, 감정 */
type Mate = {
  shown: Vec;
  prev: Vec;
  look: Vec;
  step: number;
  stride: number;
  held: Held | null;
  swing: { t: number; dir: Vec } | null;
  emote: { e: number; age: number } | null;
};

const FOLLOW = 12;
/** 걸은 거리당 걸음 위상, 걷기 시작·멈출 때 빠르기 */
const STEP = 0.18;
const STRIDE_EASE = 10;

/** 섬에 있는 사람들 (자리 번호마다) */
export function createCrowd() {
  const mates = new Map<number, Mate>();
  const make = (p: Vec): Mate => ({ shown: { ...p }, prev: { ...p }, look: { x: 0, y: 1 }, step: 0, stride: 0, held: null, swing: null, emote: null });

  return {
    /** 그 자리 사람 (없으면 null) */
    get: (seat: number) => mates.get(seat) ?? null,
    pos: (seat: number) => mates.get(seat)?.shown ?? null,
    /** 그 사람이 머리 위로 들기 */
    hold(seat: number, h: Held) {
      const m = mates.get(seat);
      if (m) m.held = h;
    },
    swing(seat: number, dir: Vec) {
      const m = mates.get(seat);
      if (m) m.swing = { t: 0, dir };
    },
    emote(seat: number, e: number) {
      const m = mates.get(seat);
      if (m) m.emote = { e, age: 0 };
    },
    /**
     * 한 프레임: 다른 사람은 받은 위치로 부드럽게, 나는 내 화면 위치 그대로.
     * 나간 사람은 지운다. 그릴 캐릭터 목록을 돌려준다
     */
    update(players: (Player | null)[], me: number, mine: Player, myBob: Vec | null, myHeld: Held | null, dt: number): Char[] {
      const k = 1 - Math.exp(-dt * FOLLOW);
      const chars: Char[] = [];
      players.forEach((pl, seat) => {
        const p = seat === me ? mine : pl;
        if (!p) return mates.delete(seat);
        let m = mates.get(seat);
        if (!m) mates.set(seat, (m = make(p)));
        if (seat === me) m.shown = { x: p.x, y: p.y };
        else {
          m.shown.x += (p.x - m.shown.x) * k;
          m.shown.y += (p.y - m.shown.y) * k;
        }
        const bob = seat === me ? myBob : p.bob;
        // 낚는 중에는 찌를, 휘두를 때는 채를 본다
        m.look = m.swing ? m.swing.dir : bob ? updateLook(m.look, m.shown, bob) : updateLook(m.look, m.prev, m.shown);
        const moved = Math.hypot(m.shown.x - m.prev.x, m.shown.y - m.prev.y);
        m.step += moved * STEP;
        const go = moved > 20 * dt ? 1 : 0;
        m.stride += (go - m.stride) * (1 - Math.exp(-dt * STRIDE_EASE));
        m.prev = { ...m.shown };

        if (m.held) {
          m.held.k += dt / 0.45;
          if ((m.held.t -= dt) <= 0) m.held = null;
        }
        if (m.swing && (m.swing.t += dt) >= SWING_TIME) m.swing = null;
        if (m.emote && (m.emote.age += dt) >= EMOTE_TIME) m.emote = null;

        chars.push({
          seat,
          color: p.color ?? seat,
          pos: m.shown,
          look: m.look,
          hat: p.hat,
          hair: p.hair ?? 0,
          outfit: p.outfit ?? -1,
          step: m.step,
          stride: m.stride,
          bob,
          held: (seat === me ? myHeld : null) ?? m.held,
          swing: m.swing ? { k: m.swing.t / SWING_TIME, dir: m.swing.dir } : null,
          emote: m.emote ? { e: m.emote.e, age: m.emote.age, left: EMOTE_TIME - m.emote.age } : null,
        });
      });
      return chars;
    },
  };
}
