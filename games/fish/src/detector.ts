import type { Fx } from "@party/art";
import { drawHole, drawSparkles, DIG_T, signalColor, STROKES, type Tool } from "./detectorart";
import { COIL, digZone, NEAR_MISS, nearestBuried, type Buried } from "./digfield";
import { digRank, type DigZone } from "./digs";
import type { DigSound } from "./digsound";
import type { Save } from "./economy";
import { bagFull } from "./economy";
import { t } from "./texts";
import type { Catch, Vec, WorldIn } from "./types";

/**
 * 금속탐지기 (내 화면): 들고 서 있으면 탐지기 머리 아래 묻힌 것에 가까울수록 빠르고 높게 삐 (걷는 동안은 안 운다:
 * 늘 들고 다니는 게 이득이 되지 않게). 메인 버튼(파기)으로 머리 아래를 삽으로 푹푹 판 뒤 서버에 묻는다 (villagedig.ts).
 * 걸렸으면 "툭" 소리와 반짝임으로 먼저 알리고(예고) 꺼내 든다. 묻힌 자리는 내 저장(Save.buried), 나온 것은 서버가 정한다.
 */

/** 옆으로 간다고 볼 방향 크기 (조이스틱을 이보다 살살 밀면 쥔 손을 안 바꾼다) */
const TURN = 0.6;
/** 서고 나서 울리기 시작하는 초 */
const STILL_WAIT = 0.15;
/** 삐 간격: 가장 멀 때 · 가장 가까울 때 (초), 세기 흔들림, 불빛이 켜져 있는 초 */
const BEEP_SLOW = 1.05;
const BEEP_FAST = 0.14;
const JITTER = 0.08;
const LIGHT_T = 0.12;
/** 예고: 꺼내기 전 기다리는 초 (잡템 · 유물·주화 · 금괴) */
export const HINT_T = [0.3, 0.75, 1.2];
/** 꽝이면 일어나는 초 */
const RISE_T = 0.18;
/** 다 파고 서버 답을 이만큼 넘게 못 받으면 그만 (초) */
const ANSWER_WAIT = 4;
/** 판 구멍이 사라지는 때 (초), 남은 구멍 수 */
const HOLE_FADE = 90;
const HOLES_MAX = 40;
/** 파낼 때 튀는 흙: 모래 · 잔디 */
const SPRAY: string[][] = [["#e9cf97", "#d2ad70"], ["#9a7650", "#6f5235", "#7fbf5a"]];

export function createDetector(o: {
  save: Save;
  send: (m: WorldIn) => void;
  sound: DigSound;
  fx: Fx;
  /** 꺼내 들어 보이기 (손에 들기 · 알림) */
  pulled: (c: Catch) => void;
}) {
  let on = false;
  let clock = 0;
  /** 쥔 손 (1 오른손 · -1 왼손), 서 있은 시간 (걸으면 0) */
  let f: 1 | -1 = 1;
  let stillFor = 0;
  let nextBeep = 0;
  let lightUntil = 0;
  let lightColor = signalColor(0);
  let pos: Vec = { x: 0, y: 0 };
  /** 파는 중: 판 자리 · 곳 · 시작 · 푹 소리 낸 수 · 서버에 물었나 · 답 (undefined 아직, null 꽝) */
  let dig: { spot: Vec; zone: DigZone; at: number; strokes: number; asked: boolean; sp?: number | null } | null = null;
  /** 예고 중: 앉은 채 반짝임을 보다가 until 에 꺼낸다 (sp null: 꽝이라 일어나기만) */
  let hint: { spot: Vec; sp: number | null; at: number; until: number } | null = null;
  let holes: { p: Vec; at: number; grass: boolean }[] = [];

  const coilAt = (): Vec => ({ x: Math.round(pos.x + COIL.dx * f), y: Math.round(pos.y + COIL.dy) });
  const busy = () => !!dig || !!hint;
  const buried = (): readonly Buried[] => o.save.buried;

  /** 탐지기 머리 자리에서 가장 센 신호 (0~1) */
  function signalAt(p: Vec): number {
    let s = 0;
    for (const b of buried()) if (b[2]) s = Math.max(s, 1 - Math.hypot(b[0] - p.x, b[1] - p.y) / b[2]);
    if (s <= 0) return 0;
    return Math.min(1, Math.max(0.01, s ** 1.3 + (Math.random() - 0.5) * JITTER));
  }

  function addHole(p: Vec, grass: boolean): void {
    holes.push({ p, at: clock, grass });
    if (holes.length > HOLES_MAX) holes.shift();
  }

  /** 다 팠고 답이 왔다: 걸렸으면 툭 + 예고, 아니면 꽝 */
  function finish(d: NonNullable<typeof dig>): void {
    dig = null;
    addHole(d.spot, d.zone === 1);
    if (d.sp !== null && d.sp !== undefined) {
      const rank = digRank(d.sp);
      o.sound.clink(rank);
      hint = { spot: d.spot, sp: d.sp, at: clock, until: clock + HINT_T[rank] };
      return;
    }
    o.sound.miss();
    hint = { spot: d.spot, sp: null, at: clock, until: clock + RISE_T };
    const near = nearestBuried(buried(), d.spot) <= NEAR_MISS;
    o.fx.float(pos.x, pos.y - 52, near ? t().digNear : t().digMiss, near ? "#ffd75a" : "#fff8e6");
  }

  return {
    on: () => on,
    /** 들기 · 내려놓기 (파는 중이면 그만) */
    set(v: boolean) {
      on = v;
      dig = null;
      hint = null;
      stillFor = 0;
    },
    /** 파는 중 · 예고 중 (걷지 않는다) */
    busy,
    /** 한 프레임: 내 자리, 조이스틱, 걷는 중인가, 들을 수 있나 (창이 열려 있으면 안 운다) */
    update(dt: number, me: Vec, dir: Vec, moving: boolean, listen: boolean) {
      clock += dt;
      pos = me;
      holes = holes.filter((h) => clock - h.at < HOLE_FADE);
      if (!on) return;
      if (!busy() && Math.abs(dir.x) > TURN) f = dir.x > 0 ? 1 : -1;
      stillFor = moving ? 0 : stillFor + dt;
      if (dig) {
        // 삽이 가장 깊이 박힐 때마다 푹 + 흙 튐, 다 파면 서버에 묻고 답을 기다린다
        const e = clock - dig.at;
        const n = Math.floor((e / DIG_T) * STROKES + 0.5);
        if (n > dig.strokes && dig.strokes < STROKES) {
          dig.strokes = n;
          o.sound.thud();
          o.fx.burst(dig.spot.x, dig.spot.y - 2, SPRAY[dig.zone], 4);
        }
        if (e >= DIG_T && !dig.asked) {
          dig.asked = true;
          o.send({ k: "dig", x: dig.spot.x, y: dig.spot.y });
        }
        if (e >= DIG_T && dig.sp !== undefined) finish(dig);
        else if (e >= DIG_T + ANSWER_WAIT) dig = null;
      }
      if (hint && clock >= hint.until) {
        const sp = hint.sp;
        hint = null;
        if (sp !== null) {
          o.sound.found(digRank(sp));
          o.pulled({ sp, size: 0, dig: true });
        }
      }
      // 삐: 서 있어야 운다. 세기에 맞춰 간격을 줄이고, 울릴 때 소리 · 불빛
      const s = listen && !busy() && stillFor > STILL_WAIT ? signalAt(coilAt()) : 0;
      if (s <= 0) {
        nextBeep = 0.05;
        return;
      }
      const gap = BEEP_FAST + (BEEP_SLOW - BEEP_FAST) * (1 - s) ** 1.6;
      nextBeep = Math.min(nextBeep - dt, gap);
      if (nextBeep > 0) return;
      nextBeep = gap * (0.9 + Math.random() * 0.2);
      lightColor = signalColor(s);
      lightUntil = clock + LIGHT_T;
      o.sound.beep(s);
    },
    /** 메인 버튼 모양: 파기 · 못 파는 곳 · 가방 꽉 */
    actKind: (): "dig" | "digNo" | "full" => (busy() ? "digNo" : bagFull(o.save) ? "full" : digZone(coilAt()) !== null ? "dig" : "digNo"),
    /** 메인 버튼: 머리 아래를 판다 */
    act() {
      if (!on || busy()) return;
      const spot = coilAt();
      const zone = digZone(spot);
      if (zone === null || bagFull(o.save)) return;
      dig = { spot, zone, at: clock, strokes: 0, asked: false };
    },
    /** 서버 답: 나온 것 (null 꽝) */
    dug(sp: number | null) {
      if (dig?.asked && dig.sp === undefined) dig.sp = sp;
    },
    /** 서버가 거절 (멂 · 잦음 · 가방 꽉): 그만 */
    refused(full: boolean) {
      if (!dig) return;
      dig = null;
      if (full) o.fx.float(pos.x, pos.y - 52, t().act_full, "#ffd1e3");
    },
    /** 남이 파낸 자리 구멍 */
    holeAt(p: Vec) {
      addHole(p, digZone(p) === 1);
    },
    /** 남에게 보일 모습: 1 들고 있음 · 2 파는 중 */
    dg: (): 1 | 2 | undefined => (on ? (busy() ? 2 : 1) : undefined),
    /** 내 손: 탐지기 또는 삽질 */
    tool(): Tool | null {
      if (!on) return null;
      if (dig) return { k: "dig", f, spot: dig.spot, e: clock - dig.at };
      if (hint) return { k: "dig", f, spot: hint.spot, e: DIG_T, up: hint.until - clock };
      return { k: "det", f, coil: coilAt(), light: clock < lightUntil ? lightColor : null };
    },
    /** 바닥: 판 구멍 (사람보다 먼저) */
    drawGround(ctx: CanvasRenderingContext2D) {
      for (const h of holes) drawHole(ctx, h.p, clock - h.at, HOLE_FADE, h.grass);
    },
    /** 위: 예고 반짝임 (사람 뒤에) */
    drawTop(ctx: CanvasRenderingContext2D) {
      const rank = hint?.sp != null ? digRank(hint.sp) : 0;
      if (hint && rank > 0) drawSparkles(ctx, hint.spot, clock - hint.at, rank as 1 | 2);
    },
  };
}
export type Detector = ReturnType<typeof createDetector>;
