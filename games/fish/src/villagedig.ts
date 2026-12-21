import { realMidnightAfter } from "./calendar";
import { buryDay, COIL, COIL_SLACK, digZone, hitAt, zoneOf } from "./digfield";
import { isDirty, pickCondition, pickDig } from "./digs";
import { bagFull, type Save } from "./economy";
import type { Mate, Out } from "./village";
import type { Boat } from "./boats";
import type { NoWhy, WorldIn } from "./types";
import { dist, num } from "./villagemove";
import { nearDigShop } from "./world";

/**
 * 금속탐지기 서버 심판 (village.ts 가 부른다): 다 판 자리에서 나온 것 · 감정 결과는 서버가 굴린다.
 * 묻힌 자리는 사람 저장(Save.buried)에 있어 방이 잠들어도 그대로다. 하루치라 파낸 자리는 다시 안 묻고,
 * 날이 바뀐 뒤(Save.digDay) 들어오거나 · 탐지기를 들거나 · 팔 때 새로 하루치를 묻는다. 타이머 없음: 메시지가 올 때만 셈한다.
 */

/** 같은 사람이 이보다 자주 다 팠다고 할 수 없다 (초, 화면의 파는 시간보다 조금 짧게) */
const DIG_GAP = 0.9;
/** 판 자리가 사람에게서 이만큼 안 (탐지기 머리 자리 + 늦게 온 위치를 봐주는 만큼) */
const DIG_REACH = Math.hypot(COIL.dx, COIL.dy) + COIL_SLACK;

export function createDigJudge(o: {
  no: (seat: number, why: NoWhy, key?: string) => Out[];
  changed: (seat: number, m: Mate) => Out;
  boatOf: (seat: number) => Boat | null | undefined;
}) {
  const { no, changed } = o;
  /** 탐지기를 가졌고 날이 바뀌었으면 하루치를 새로 묻는다 (바뀌었으면 true) */
  function fill(s: Save, away: { x: number; y: number }, now: number): boolean {
    if (!s.detector || now < s.digDay) return false;
    s.buried = buryDay(Math.random, away);
    s.digDay = realMidnightAfter(now, 1);
    return true;
  }

  return {
    fill,
    /** 다 팠다: 탐지기 머리 아래(x, y) */
    dig(seat: number, m: Mate, msg: Extract<WorldIn, { k: "dig" }>, now: number): Out[] {
      if (m.save.detector !== 1 || o.boatOf(seat) || m.p.on || m.p.cabin || m.p.bob) return no(seat, "bad", "dig");
      if (!num(msg.x) || !num(msg.y)) return no(seat, "bad", "dig");
      if (now - (m.digAt ?? 0) < DIG_GAP * 1000) return no(seat, "fast", "dig");
      const spot = { x: Math.round(msg.x), y: Math.round(msg.y) };
      if (dist(spot, m.p) > DIG_REACH || digZone(spot) === null) return no(seat, "far", "dig");
      m.digAt = now;
      // 들고 있던 채 날이 바뀌었으면 새 하루치에서 판다
      const day: Out[] = fill(m.save, m.p, now) ? [changed(seat, m)] : [];
      const i = hitAt(m.save.buried, spot);
      if (i < 0) return [...day, { to: seat, m: { k: "dug", who: seat, sp: null, x: spot.x, y: spot.y } }];
      if (bagFull(m.save)) return [...day, ...no(seat, "full", "dig")];
      const sp = pickDig(zoneOf(i), Math.random());
      m.save.bag.push({ sp, size: 0, dig: true });
      // 하루치: 파낸 자리는 오늘은 비어 있다
      m.save.buried[i] = [0, 0, 0];
      return [changed(seat, m), { to: "all", m: { k: "dug", who: seat, sp, x: spot.x, y: spot.y } }];
    },
    /** 가방 칸 i 의 흙 묻은 유물 감정 (유물가게 앞) */
    appraise(seat: number, m: Mate, msg: Extract<WorldIn, { k: "appraise" }>): Out[] {
      if (o.boatOf(seat) || !nearDigShop(m.p)) return no(seat, "far", "appraise");
      const c = Number.isInteger(msg.i) ? m.save.bag[msg.i] : undefined;
      if (!c?.dig || !isDirty(c)) return no(seat, "bad", "appraise");
      c.cond = pickCondition(Math.random());
      return [changed(seat, m)];
    },
  };
}
