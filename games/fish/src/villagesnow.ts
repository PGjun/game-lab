import { BLOB_R } from "@party/art/size";
import { BALL_MAX, ballFits, ballSinks, MAN_KINDS, MAN_MAX, merges, PICK_MAX, rolled, SNOW_KEEP, SNOW_REACH, snowByKey, type SnowBall, type SnowState } from "./snowballs";
import { WALK_SPEED, type Vec } from "./types";
import type { Mate, Out } from "./village";
import { gait, NEAR_SLACK, num, stride } from "./villagemove";

/** 같은 사람이 이보다 자주 줍거나 굴릴 수 없다 (ms) */
const PICK_GAP = 250, ROLL_GAP = 1000 / 14;
/** 놓여 있던 시간이 막 끝난 눈덩이도 이만큼(초)은 받아 준다 */
const LATE = 4;

/** 눈덩이 · 눈사람 서버 심판 (village.ts 가 부른다, 타이머 없음). 굴린 눈덩이와 눈사람은 방이 저장한다 */
export function createSnowJudge(o: { seed: number; clock: (now: number) => number; caught: ReadonlyMap<string, number>; remember: (key: string, now: number, keep: number) => void; start: SnowState }) {
  let { balls, men } = o.start;
  let changed = false;
  const state = (to: Out["to"]): Out => ({ to, m: { k: "snow", balls, men } });
  /** 굴리던 것이거나, 아직 아무도 안 건드린 것 */
  const get = (id: unknown, now: number): SnowBall | null => {
    if (typeof id !== "string" || id.length > 20) return null;
    const t = o.clock(now);
    return balls.find((b) => b.id === id) ?? (o.caught.has(id) ? null : snowByKey(o.seed, id, t) ?? snowByKey(o.seed, id, t - LATE));
  };
  const near = (m: Mate, b: SnowBall, r: number) => !m.p.on && Math.hypot(b.x - m.p.x, b.y - m.p.y - BLOB_R) <= r + NEAR_SLACK;
  /** 바닥에서 없앤다 */
  const drop = (id: string, now: number) => {
    if (!o.caught.has(id)) o.remember(id, now, SNOW_KEEP);
    balls = balls.filter((b) => b.id !== id);
    changed = true;
  };

  return {
    state,
    list: (): SnowState => ({ balls, men }),
    /** 줍기: 모두에게 알린다 (이미 없으면 그 사람에게만 없다고) */
    pick(seat: number, m: Mate, id: unknown, now: number): Out[] {
      if (now - (m.snowAt ?? -Infinity) < PICK_GAP) return [];
      m.snowAt = now;
      const b = get(id, now);
      if (!b) return typeof id === "string" ? [{ to: seat, m: { k: "snow-gone", id: id.slice(0, 20), who: -1 } }] : [];
      if (b.r > PICK_MAX || !near(m, b, SNOW_REACH)) return [];
      drop(b.id, now);
      return [{ to: "all", m: { k: "snow-gone", id: b.id, who: seat } }];
    },
    /** 굴리기: 민 사람 기기가 보낸 자리를 걸음 빠르기로 확인하고, 크기는 여기서 셈한다 */
    roll(seat: number, m: Mate, msg: { id: unknown; x: unknown; y: unknown }, now: number): Out[] {
      if (now - (m.rollAt ?? -Infinity) < ROLL_GAP) return [];
      const b = get(msg.id, now);
      if (!b) return typeof msg.id === "string" ? [{ to: seat, m: { k: "snow-gone", id: msg.id.slice(0, 20), who: -1 } }] : [];
      m.rollAt = now;
      const back: Out[] = [{ to: seat, m: { k: "snow-ball", b, who: -1 } }];
      if (!num(msg.x) || !num(msg.y)) return back;
      const at: Vec = { x: Math.round(msg.x), y: Math.round(msg.y) }, sinks = ballSinks(at);
      if (!near(m, b, SNOW_REACH + 30) || (!sinks && !ballFits(at)) || !stride((m.roll ??= gait(now, WALK_SPEED)), Math.hypot(at.x - b.x, at.y - b.y), WALK_SPEED, now)) return back;
      drop(b.id, now);
      if (sinks) return [{ to: "all", m: { k: "snow-gone", id: b.id, who: -1, x: at.x, y: at.y } }];
      const next: SnowBall = { id: b.id, ...at, r: Math.round(rolled(b.r, b, at) * 100) / 100 };
      const hit = balls.find((q) => merges(next, q));
      if (hit) {
        // 서 있던 것이 몸통, 굴려 온 것이 머리 (머리가 더 클 수도 있다). 차림은 바로 앞에 만든 것과 다르게
        const was = men.at(-1)?.k ?? -1;
        const k = was < 0 ? Math.floor(Math.random() * MAN_KINDS) : (was + 1 + Math.floor(Math.random() * (MAN_KINDS - 1))) % MAN_KINDS;
        balls = balls.filter((q) => q !== hit);
        men = [...men, { x: hit.x, y: hit.y, r: hit.r, h: next.r, k }].slice(-MAN_MAX);
        return [state("all")];
      }
      // 막 굴린 것이 맨 뒤: 자리가 모자라면 가장 오래 안 만진 것이 사라진다
      const full = balls.length >= BALL_MAX;
      balls = [...balls, next].slice(-BALL_MAX);
      return [{ to: "all", m: { k: "snow-ball", b: next, who: seat } }, ...(full ? [state("all")] : [])];
    },
    /** 바뀌었으면 저장할 것 (가져가면 비움) */
    take(): SnowState | null {
      if (!changed) return null;
      changed = false;
      return { balls, men };
    },
  };
}
